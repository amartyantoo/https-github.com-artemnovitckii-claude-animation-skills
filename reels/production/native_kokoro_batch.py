#!/usr/bin/env python3
"""Native Perilvote external batch with Kokoro-first timing and review-gated export."""
import argparse, hashlib, json, math, os, shutil, tempfile
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/"reels"))
from production import episode
from production.universal import plans
from production.finish_kokoro import synthesize, captions, mix, norm, report, FPS, VOICE, SPEED
from render_art_v2 import ff, validate, sheet
from art_v2 import native,audio

BATCH=ROOT/"reels/batches/pv_61_70"
def read(path):return json.loads(path.read_text(encoding="utf-8"))
def source_digest(folder):
    h=hashlib.sha256()
    files=list(folder.glob("*"))
    for d in (ROOT/"reels/art_v2",ROOT/"reels/production/universal",ROOT/"skills/stick-figure/engine/template/web"):
        files.extend(p for p in d.rglob("*") if p.is_file() and p.suffix in {".js",".py",".json",".html",".woff2"})
    files.extend([ROOT/"reels/production/records/assets.json",ROOT/"reels/production/episode.py",
                  ROOT/"reels/production/finish_kokoro.py",Path(__file__),ROOT/"reels/render_art_v2.py",
                  ROOT/"skills/stick-figure/engine/tools/render.js"])
    for p in sorted(set(files)):
        if not p.is_file():continue
        h.update(str(p.relative_to(ROOT)).encode()+b"\0"+p.read_bytes()+b"\0")
    return h.hexdigest()
def get_folder(n):
    folders=[p for b in (BATCH,ROOT/"reels/batches/pv_91_100",ROOT/"reels/batches/pv_101_110") for p in b.glob(f"PV_{n}_*")]
    if len(folders)!=1:raise ValueError(f"Unknown or ambiguous episode {n}")
    return folders[0]
def preflight(folder,out):
    ep=episode.load(folder/"episode.json")
    scene=read(folder/"scene.json")
    plans.validate(scene,ep)
    out.mkdir(parents=True,exist_ok=False)
    for p in folder.iterdir():
        if p.is_file():shutil.copyfile(p,out/p.name)
    (out/"narration.txt").write_text(ep["narration"],encoding="utf-8")
    report(out/"kokoro-script.json",[ep["narration"]])
    lines=ep["narration"].splitlines()
    words,starts,vo_seconds=synthesize(lines,out)
    if [x["w"] for x in words]!=[x for x in ep["narration"].split() if norm(x)]:
        raise ValueError("Exact narration coverage failed")
    duration=math.ceil(vo_seconds+.25)+7
    frames=[round(t*FPS) for t in starts]+[(duration-7)*FPS,duration*FPS]
    if len(frames)!=len(scene["shots"])+1 or any(b<=a for a,b in zip(frames,frames[1:])):
        raise ValueError("Invalid measured shot timeline")
    for i,shot in enumerate(scene["shots"]):
        old=shot["end"]-shot["start"]
        shot["start"],shot["end"]=frames[i]/FPS,frames[i+1]/FPS
        new=shot["end"]-shot["start"]
        shot["sound"]=[{**cue,"at":min(new-1/FPS,cue["at"]*new/old)} for cue in shot.get("sound",[])]
    scene["duration"]=duration
    plans.validate(scene,ep)
    if words[-1]["e"]>duration-7:raise ValueError("Narration overlaps vote")
    captions(words,out)
    report(out/"scene.json",scene)
    report(out/"voice-configuration.json",{"model":"Kokoro-82M v1.0 via kokoro==0.9.4","voice":VOICE,"speed":SPEED,
           "caption_timing":"Kokoro model token intervals; not independently acoustically aligned"})
    stamps=sorted({round(s["start"]+(s["end"]-s["start"])*f,2) for s in scene["shots"] for f in (.22,.62)})
    with tempfile.TemporaryDirectory(prefix="pv-preflight-") as directory:
        work=Path(directory)/"native"
        worker=native.stage("perilvote",work,duration,plan=scene)
        native.capture("perilvote",work,worker,stamps,Path(directory)/"unused.mp4",duration)
        shutil.copytree(work/"stills",out/"preflight")
    stills=sorted((out/"preflight").iterdir(),key=lambda p:float(p.stem.split("_")[1]))
    if len(stills)!=len(stamps):raise ValueError("Preflight count mismatch")
    for i in range(0,len(stills),12):sheet(stills[i:i+12],out/f"preflight-sheet-{i//12+1}.jpg")
    report(out/"preflight.json",{"episode_id":ep["episode_id"],"input_digest":source_digest(folder),
           "duration":duration,"narration_seconds":vo_seconds,"shots":len(scene["shots"]),"sampled_frames":len(stills),
           "state":"awaiting_actual_visual_review","approved":False,"workflow_run":os.getenv("GITHUB_RUN_ID")})
def render(folder,out,authorization):
    ep=episode.load(folder/"episode.json")
    record=read(out/"preflight.json")
    review=read(authorization).get(ep["episode_id"])
    if not review or review.get("visual_preflight")!="pass" or review.get("critical_defects") or review.get("input_digest")!=source_digest(folder) or record["input_digest"]!=source_digest(folder):
        raise ValueError("No matching actual visual preflight review; full render blocked")
    scene=read(out/"scene.json")
    plans.validate(scene,ep)
    if read(out/"episode.json")["narration"]!=ep["narration"]:raise ValueError("Preflight source changed")
    duration=scene["duration"]
    with tempfile.TemporaryDirectory(prefix="pv-native-") as directory:
        work=Path(directory)/"native"
        raw=Path(directory)/"silent.mp4"
        worker=native.stage("perilvote",work,duration,plan=scene)
        native.capture("perilvote",work,worker,[],raw,duration)
        cues=[(s["start"]+cue["at"],cue["cue"]) for s in scene["shots"] for cue in s.get("sound",[])]
        audio.stems("perilvote",out,duration,scene_cues=cues)
        master=mix(raw,out,duration)
        final=out/f"{ep['episode_id']}.mp4"
        ass=Path(directory)/"captions.ass";shutil.copyfile(out/"subtitles.ass",ass)
        ff("-v","error","-y","-filter_threads",2,"-i",master,"-vf",f"ass='{ass}'","-map","0:v:0","-map","0:a:0","-c:v","libx264","-crf",18,"-preset","veryfast","-threads",4,"-pix_fmt","yuv420p","-color_range","tv","-c:a","copy","-movflags","+faststart",final)
        cleanqa=out/"clean-qa";cleanqa.mkdir(exist_ok=True)
        validate(master,cleanqa,duration);validate(final,out,duration)
    metadata=read(folder/f"{ep['episode_id']}.json")
    metadata.update(approved=False,status="voiced_review_pending_visual_approval",duration_seconds=duration,voice_in_preview=True,caption_timing="Kokoro model token intervals",narrator=VOICE,narrator_speed=SPEED,soundtrack="original temporary substitute; approved reference unavailable")
    report(out/f"{ep['episode_id']}.json",metadata)
    frames=out/"final-review-frames";frames.mkdir(exist_ok=True)
    for i,s in enumerate(scene["shots"]):
        ff("-v","error","-y","-ss",(s["start"]+s["end"])/2,"-i",final,"-vf","scale=540:960","-frames:v",1,frames/f"shot-{i+1:02d}.jpg")
    sheet(sorted(frames.iterdir()),out/"final-contact-sheet.jpg")
    report(out/"quality.json",{"technical":"passed","exact_script_word_coverage":True,"choices_preserved":True,
           "final_vote_seconds":7,"duration":duration,"narrator":VOICE,"caption_timing":"Kokoro model token intervals",
           "preflight_review":review,"final_visual":"pending actual encoded-frame inspection","approved":False,
           "soundtrack":"temporary original substitute","publishing":"not attempted"})
def recheck(folder,out):
    ep=episode.load(folder/"episode.json")
    original=read(out/"episode.json")
    if original["narration"]!=ep["narration"] or original["decision"]!=ep["decision"]:
        raise ValueError("Source changed; existing Kokoro recording cannot be reused")
    scene=read(out/"scene.json")
    plans.validate(scene,ep)
    duration=scene["duration"]
    stamps=sorted({round(s["start"]+(s["end"]-s["start"])*f,2) for s in scene["shots"] for f in (.22,.62)})
    with tempfile.TemporaryDirectory(prefix="pv-recheck-") as directory:
        work=Path(directory)/"native"
        worker=native.stage("perilvote",work,duration,plan=scene)
        native.capture("perilvote",work,worker,stamps,Path(directory)/"unused.mp4",duration)
        shutil.rmtree(out/"preflight",ignore_errors=True)
        shutil.copytree(work/"stills",out/"preflight")
    stills=sorted((out/"preflight").iterdir(),key=lambda p:float(p.stem.split("_")[1]))
    if len(stills)!=len(stamps):raise ValueError("Recheck frame count mismatch")
    for p in out.glob("preflight-sheet-*.jpg"):p.unlink()
    for i in range(0,len(stills),12):sheet(stills[i:i+12],out/f"preflight-sheet-{i//12+1}.jpg")
    previous=read(out/"preflight.json")
    report(out/"preflight.json",{**previous,"input_digest":source_digest(folder),
           "state":"awaiting_actual_visual_review","approved":False,"workflow_run":os.getenv("GITHUB_RUN_ID"),
           "source_voice_reused":True,"sampled_frames":len(stills)})
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("phase",choices=["preflight","recheck","render"]);p.add_argument("--episode",type=int,required=True)
    p.add_argument("--output",type=Path,required=True);p.add_argument("--authorization",type=Path)
    a=p.parse_args();folder=get_folder(a.episode)
    if a.phase=="preflight":preflight(folder,a.output)
    elif a.phase=="recheck":recheck(folder,a.output)
    else:
        if not a.authorization:raise ValueError("Actual preflight review required")
        render(folder,a.output,a.authorization)
if __name__=="__main__":main()
