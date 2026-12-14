#!/usr/bin/env python3
"""Stage and render isolated native review episodes. Publication is a separate user action."""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

from render_art_v2 import ROOT, anim, ff, finish, sheet, validate
from art_v2 import audio, native
from production import episode, voice
from production.universal import plans, stories

AUTHORING = ROOT/"reels/production/universal"
BRANDS = episode.BRANDS


def report(path,data):
    temp=path.with_suffix(path.suffix+".tmp")
    temp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    temp.replace(path)


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def checkpoint(out,key,scene):
    path=out/"state.json"
    if path.exists():
        state=read(path)
        if state["input_digest"]!=key:
            raise ValueError(f"{out.name} has checkpoints from different source or engine bytes. Use a fresh output directory.")
        return state
    return {"episode_id":scene["episode_id"],"input_digest":key,"stage":"staged","steps":[],
            "approved":False,"workflow_run":os.getenv("GITHUB_RUN_ID")}


def stamp(out,state,name,values=None):
    state["stage"]=name
    if name not in state["steps"]:
        state["steps"].append(name)
    if values:
        state.update(values)
    report(out/"state.json",state)


def digest(source,brief,method,custom_scene=None):
    content=hashlib.sha256(json.dumps([source,brief,method],sort_keys=True).encode())
    if custom_scene is not None:
        content.update(b"\0custom-scene\0")
        content.update(json.dumps(custom_scene,sort_keys=True).encode())
    for directory in (AUTHORING,ROOT/"reels/art_v2"):
        for suffix in ("*.js","*.py","*.json"):
            for path in sorted(directory.rglob(suffix)):
                content.update(path.read_bytes())
    content.update((ROOT/"reels/production/records/assets.json").read_bytes())
    return content.hexdigest()


def subtitles(scene,path,words=None):
    if words:
        voice.srt(words,path)
        return
    with path.open("w",encoding="utf-8") as file:
        seq=0
        for shot in scene["shots"]:
            text=shot.get("caption",{}).get("text","")
            tokens=text.split()
            if not tokens:continue
            groups=[" ".join(tokens[i:i+4]) for i in range(0,len(tokens),4)]
            for i,group in enumerate(groups):
                seq+=1
                start=shot["start"]+(shot["end"]-shot["start"])*i/len(groups)
                end=shot["start"]+(shot["end"]-shot["start"])*(i+1)/len(groups)
                file.write(f"{seq}\n{voice.timecode(start)} --> {voice.timecode(end)}\n{group}\n\n")


def burn(master,final,srt):
    with tempfile.TemporaryDirectory(prefix="reel-title-") as directory:
        caption=Path(directory)/"subtitles.srt"
        shutil.copyfile(srt,caption)
        filt=(f"subtitles='{caption}':force_style='FontName=DejaVu Sans,FontSize=12,Bold=1,"
              "PrimaryColour=&H00EFF5F5,OutlineColour=&H00141110,BorderStyle=1,Outline=2,"
              "Alignment=2,MarginV=74'")
        ff("-v","error","-y","-filter_threads",2,"-i",master,"-vf",filt,"-map","0:v:0","-map","0:a:0",
           "-c:v","libx264","-preset","veryfast","-crf",19,"-threads",4,
           "-pix_fmt","yuv420p","-color_range","tv","-c:a","copy","-movflags","+faststart",final)


def media_sample(video,t,file):
    ff("-v","error","-y","-ss",f"{t:.3f}","-i",video,"-vf","scale=540:960","-frames:v",1,"-threads",1,file)


def emit_asset_request(source,out):
    specs=source.get("required_environments") or [source.get("environment",source["internal_title"])]
    requests=[]
    for val in specs:
        requests.append({"asset_id":val,"brand":source["brand"],"category":"environment",
                         "state":"needs_native_authoring_and_visual_QA","source_direction":source.get("visual_instructions","")})
    report(out/"asset-creation-requests.json",requests)


def render(out,source,brief,args,audit=None,original=None,metadata=None):
    out.mkdir(parents=True,exist_ok=True)
    supplied_scene=read(args.scene) if args.scene else None
    if args.scene and not isinstance(supplied_scene,dict):
        raise ValueError("An explicit scene must be a JSON object")
    state=checkpoint(out,digest(source,brief,args.timing,supplied_scene),source)
    if state["stage"]=="packaged":
        return state
    if original:
        shutil.copyfile(original,out/f"script-original{original.suffix}")
    report(out/"episode.json",source)
    (out/"narration.txt").write_text(source["narration"],encoding="utf-8")
    report(out/"kokoro-script.json",[source["narration"]])
    if audit:
        report(out/"editorial.json",audit)
    report(out/"story-registration.json",stories.story_record(source,"staged_review"))
    if not brief and not args.scene:
        emit_asset_request(source,out)
        stamp(out,state,"blocked_missing_authored_scene")
        return state
    if args.scene:
        scene=supplied_scene
        custom=scene.get("native_compiler")=="perilvote_production_v1"
        if custom:
            if (scene.get("brand"),scene.get("episode_id"))!=(source["brand"],source["episode_id"]):
                raise ValueError("Source and executable scene identity must match")
            if not isinstance(scene.get("shots"),list) or not scene["shots"]:
                raise ValueError("The executable native scene requires a nonempty shot timeline")
            needs=plans.requirements(scene)
            if needs:
                report(out/"asset-creation-requests.json",needs)
                stamp(out,state,"blocked_missing_native_assets")
                return state
            plans.validate(scene,source)
        else:
            episode.validate_scene(scene,source)
    else:
        scene=plans.compile_plan(source,brief)
    word_times=None
    failure=None
    if args.timing=="kokoro":
        try:
            if (out/"voice/word-timing.json").is_file():
                word_times=read(out/"voice/word-timing.json")
            else:
                _,_,word_times=voice.synthesize(source["narration"],out/"voice")
            if not args.scene:
                scene=plans.compile_plan(source,brief,timing=word_times)
        except (ValueError,RuntimeError,IndexError,subprocess.CalledProcessError) as error:
            failure=str(error)
            word_times=None
    srt=out/"subtitles.srt"
    # Generic native scene adapters preserve their own caption schema.
    subtitles(scene,srt,word_times)
    if not srt.stat().st_size:
        raise ValueError("The scene supplies no subtitle events")
    timings={"source":"kokoro_parakeet_measured" if word_times else "estimated_per_shot",
             "mixed_narration":False,"notes":failure}
    report(out/"caption-timing.json",timings)
    report(out/"scene.json",scene)
    approved_record={**(metadata or {}),"video_id":source["episode_id"],"story_id":source["episode_id"],
                     "brand_slug":source["brand"],"internal_title":source["internal_title"],"duration_seconds":scene["duration"],
                     "decision":source.get("decision"),"approved":False,"status":"unapproved_review_copy",
                     "publisher_schema":"unverified","show_outcome":False,"voice_in_preview":False,
                     "soundtrack":"original temporary substitute; approved reference unavailable",
                     "caption_timing":timings["source"]}
    report(out/f"{source['episode_id']}.json",approved_record)
    clock=time.monotonic()
    stamps=sorted({round(s["start"]+(s["end"]-s["start"])*u,2) for s in scene["shots"] for u in (.30,.70)})
    work=out/".work"
    work.mkdir(exist_ok=True)
    raw=work/"silent.mp4"
    if not (out/"preflight-sheet.jpg").exists():
        with tempfile.TemporaryDirectory(prefix="reel-stage-") as directory:
            nt=Path(directory)/"native"
            runner=native.stage(source["brand"],nt,scene["duration"],plan=scene)
            native.capture(source["brand"],nt,runner,stamps,raw,scene["duration"])
            preflight=out/"private-preflight"
            shutil.copytree(nt/"stills",preflight,dirs_exist_ok=True)
        files=sorted(preflight.iterdir(),key=lambda p:float(p.stem.split("_")[1]))
        if len(files)!=len(stamps):
            raise ValueError(f"Native preflight expected {len(stamps)} stills, got {len(files)}")
        for i in range(0,len(files),15):
            sheet(files[i:i+15],out/("preflight-sheet.jpg" if i==0 else f"preflight-sheet-{i//15+1}.jpg"))
        stamp(out,state,"preflight",{"preflight_seconds":round(time.monotonic()-clock,2)})
    if args.stills_only:
        return state
    if not args.review:
        stamp(out,state,"awaiting_preflight_review")
        return state
    decision=read(args.review).get(source["episode_id"])
    if (not decision or decision.get("critical_defects") or decision.get("visual_preflight")!="pass"
            or decision.get("input_digest")!=state["input_digest"]):
        stamp(out,state,"blocked_visual_preflight")
        return state
    if "native_render" not in state["steps"] or not raw.is_file():
        before=time.monotonic()
        with tempfile.TemporaryDirectory(prefix="reel-stage-") as directory:
            nt=Path(directory)/"native"
            runner=native.stage(source["brand"],nt,scene["duration"],plan=scene)
            capture=work/"silent.partial.mp4"
            native.capture(source["brand"],nt,runner,[],capture,scene["duration"])
            if abs(anim.duration(capture)-scene["duration"])>.05:
                raise ValueError("Native capture duration differs from the scene")
            capture.replace(raw)
        stamp(out,state,"native_render",{"native_render_seconds":round(time.monotonic()-before,2)})
    scene_cues=[(s["start"]+cue["at"],cue["cue"]) for s in scene["shots"] for cue in s.get("sound",[])]
    if not (out/"music.wav").exists() or not (out/"effects.wav").exists():
        audio.stems(source["brand"],out,scene["duration"],scene_cues=scene_cues)
    master=out/f"{source['episode_id']}_Clean.mp4"
    preview=out/f"{source['episode_id']}.mp4"
    clean_qa=out/"clean-qa"
    clean_qa.mkdir(exist_ok=True)
    if "technical_QA" not in state["steps"]:
        finish(raw,master,out)
        validate(master,clean_qa,scene["duration"])
        burn(master,preview,srt)
        validate(preview,out,scene["duration"])
        stamp(out,state,"technical_QA")
    frames=out/"frames"
    frames.mkdir(exist_ok=True)
    samples=[round((s["start"]+s["end"])/2,2) for s in scene["shots"]]
    for i,t in enumerate(samples):
        frame=frames/f"shot-{i+1:02d}.jpg"
        if not frame.exists():media_sample(preview,t,frame)
    sheet(sorted(frames.iterdir()),out/"contact-sheet.jpg")
    report(out/"quality.json",{"preflight_review":decision,"technical":"passed",
          "final_visual":"pending encoded-frame review","editorial":"unapproved",
          "specification_compliance":"not evaluated; authoritative references unavailable","approved":False})
    shutil.copyfile(ROOT/"reels/production/records/assets.json",out/"asset-registry.json")
    record=stories.story_record(source,"rendered_unapproved")
    record["video_ids"]=[source["episode_id"]]
    report(out/"story-registration.json",record)
    stamp(out,state,"packaged",{"elapsed_current_run_seconds":round(time.monotonic()-clock,2)})
    return state


def selected(args):
    if args.batch:
        folders=sorted(stories.BATCH.glob("PV_*"))
        for folder in folders:
            raw=folder/"episode.json"
            source=episode.load(raw)
            if args.episode and source["source_number"]!=args.episode:continue
            metadata=read(next(folder.glob("*.metadata-draft.json")))
            briefs=read(folder/"storyboard.preproduction.json")
            yield source,briefs,{"mode":"external","review_note":briefs["review_note"],"exact_text":True},folder/"script-original.txt",metadata
    elif args.script:
        source=episode.load(args.script,brand=args.brand,decision=read(args.decision) if args.decision else None)
        warnings=stories.collisions(source,stories.inventory())
        if warnings:
            raise ValueError("External originality conflict: "+"; ".join(warnings))
        staged=args.script.with_name("storyboard.preproduction.json")
        brief=read(staged) if staged.is_file() and source.get("source_number") in plans.INSERTS else None
        yield source,brief,{"mode":"external","exact_text":True,"editorial_review":"pending"},args.script,None
    else:
        local=args.output/"generated-stories.json"
        records=stories.inventory()
        carried=read(local) if local.is_file() else {}
        if args.review:
            for review in read(args.review).values():
                selection=review.get("autonomous_selection")
                if selection:
                    candidate, audit = selection
                    carried.setdefault(f"{candidate['brand']}-1",[candidate,audit])
        for brand in BRANDS if args.brand=="all" else (args.brand,):
            for i in range(args.count):
                key=f"{brand}-{i+1}"
                if key in carried:
                    source,audit=carried[key]
                else:
                    history=[{**entry,"story_id":"historical:"+entry["story_id"]} for entry in records]
                    source,audit=stories.generate(brand,history,i+1,endpoint=args.ollama,model=args.model)
                    carried[key]=[source,audit]
                    report(local,carried)
                records.append(stories.story_record(source))
                brief=plans.autonomous_briefs(source)
                if brief:
                    brief["duration"]=24
                    for n,shot in enumerate(brief["shots"][:-1]):
                        shot["start"],shot["end"]=n*3.4,(n+1)*3.4
                    brief["shots"][-1].update(start=17,end=24)
                yield source,brief,audit,None,None


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output",type=Path)
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--batch",action="store_true",help="Render the staged Perilvote 51–60 source")
    mode.add_argument("--script",type=Path)
    mode.add_argument("--autonomous",action="store_true")
    parser.add_argument("--brand",choices=(*BRANDS,"all"),default="perilvote")
    parser.add_argument("--decision",type=Path)
    parser.add_argument("--episode",type=int)
    parser.add_argument("--count",type=int,default=1)
    parser.add_argument("--scene",type=Path)
    parser.add_argument("--ollama",help="Optional local Ollama base URL")
    parser.add_argument("--model")
    parser.add_argument("--timing",choices=("estimate","kokoro"),default="estimate")
    parser.add_argument("--stills-only",action="store_true")
    parser.add_argument("--review",type=Path)
    args=parser.parse_args()
    args.output=args.output.resolve()
    args.output.mkdir(parents=True,exist_ok=True)
    if bool(args.ollama)!=bool(args.model):
        parser.error("--ollama and --model must be supplied together")
    results={}
    failures=0
    try:
        for source,brief,audit,original,metadata in selected(args):
            name=source["episode_id"]
            try:
                results[name]=render(args.output/name,source,brief,args,audit,original,metadata)
                print(name,results[name]["stage"],flush=True)
            except (ValueError,RuntimeError,OSError,subprocess.CalledProcessError) as error:
                results[name]={"episode_id":name,"stage":"failed","error":str(error),"approved":False}
                failures+=1
                print(name, str(error),flush=True)
            finally:report(args.output/"batch-manifest.json",results)
    except ValueError as error:
        print(str(error),flush=True)
        failures+=1
    return int(bool(failures))


if __name__=="__main__":
    raise SystemExit(main())
