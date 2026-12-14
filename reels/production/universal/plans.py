"""Compile the requested shots with verified native registry keys."""
import json
import math
from pathlib import Path
import re

from .catalog import CAST, INSERTS, MOTION, WORLDS
from .stories import REPO

RECORDS=REPO/"reels/production/records"
PLAYER="reels/art_v2/perilvote/production_scene.js"
SETS="reels/art_v2/perilvote/production_sets.js"
PROPS="reels/art_v2/perilvote/production_props.js"
ACTIONS={"hold","walk","look","reach","point","press","pull","push","kneel","sit","grab","react","run"}


def asset_registry():
    entries=[]
    for group, source, items in (("environment",SETS,WORLDS),("prop",PROPS,MOTION)):
        for id,value in sorted(items.items()):
            fields={"light":value[1],"dark":value[2],"family":value[0],"feature":value[3]} if group=="environment" else {}
            entries.append({"asset_id":id,"version":1,"category":group,
                            "description":id.replace("_"," "),"compatible_brands":["perilvote"],
                            "style":"cinematic native Canvas","native_source":source,"parameters":fields,
                            "dimensions":{"units":"stage pixels","scale":"configurable"},"materials":[],
                            "textures":["procedural canvas facets and grain"] if group=="environment" else [],
                            "rig":"articulated_nonhuman" if id in {"dragon","dragon_eye","alien"} else None,
                            "attachment_sockets":["grip"] if group=="prop" else [],
                            "supported_actions":[MOTION[id]] if group=="prop" else [],
                            "dependencies":[PLAYER],"technical_validation":"candidate",
                            "visual_quality":"unapproved"})
    return {"schema_version":1,"assets":entries}


def catalog():
    source=json.loads((RECORDS/"assets.json").read_text())
    ids={}
    for entry in source["assets"]:
        key=entry["asset_id"]
        if key in ids: raise ValueError(f"Duplicate registry ID {key}")
        for name in [entry["native_source"],*entry["dependencies"]]:
            path=(REPO/name).resolve()
            if not path.is_relative_to(REPO) or not path.is_file():
                raise ValueError(f"Asset {key} source missing: {name}")
        ids[key]=entry
    return ids


def requirements(plan):
    required={}
    supported=catalog()
    for shot in plan["shots"]:
        keys={"environment":[shot["environment"]],"prop":[a["id"] for a in shot.get("assets",[])]}
        for category,names in keys.items():
            for asset in names:
                item=supported.get(asset)
                if not item or item["category"]!=category or plan["brand"] not in item["compatible_brands"]:
                    required.setdefault((category,asset),[]).append(shot["start"])
    return [{"category":c,"asset_id":a,"shot_starts":times,"state":"needs_native_authoring_and_visual_QA"}
            for (c,a),times in sorted(required.items())]


def validate(plan, source):
    if (plan["brand"],plan["episode_id"])!=(source["brand"],source["episode_id"]):
        raise ValueError("Source and executable scene identity must match")
    if plan["native_compiler"]!="perilvote_production_v1":
        raise ValueError("No enabled native production compiler")
    if plan["decision"]!=source["decision"]:
        raise ValueError("Executable plan changed a decision")
    if requirements(plan):
        raise ValueError("Missing or incompatible native assets: "+json.dumps(requirements(plan)))
    ids={c["id"] for c in source["characters"]}
    previous=0
    for shot in plan["shots"]:
        if previous!=shot["start"] or shot["end"]<=shot["start"]:
            raise ValueError("Executable shot intervals must be positive and contiguous")
        if any(a["id"] not in ids or a["action"] not in ACTIONS for a in shot["actors"]):
            raise ValueError("Executable actor must name a staged identity and supported motion")
        if shot["visual"]["asset"] not in [a["id"] for a in shot["assets"]]:
            raise ValueError("Visual props must be declared in shot requirements")
        previous=shot["end"]
    if previous!=plan["duration"] or plan["duration"]-plan["shots"][-1]["start"]!=7:
        raise ValueError("Final decision must occupy exactly seven seconds")
    if plan["shots"][-1]["camera"]["preset"]!="decision":
        raise ValueError("Last visual must be the decision")
    text="\n".join(s["caption"]["text"] for s in plan["shots"] if s["caption"]["text"])
    if text!=source["narration"]:
        raise ValueError("Shot captions and narration differ from the original source")


def framing(camera):
    camera=camera.lower()
    if "over shoulder" in camera or "behind" in camera:return "over"
    if "extreme" in camera or "macro" in camera or "insert" in camera:return "macro"
    if "wide" in camera or "establish" in camera:return "wide"
    if "tracking" in camera or "time-lapse" in camera:return "tracking"
    if "close" in camera or "reaction" in camera:return "evidence"
    return "medium"


def compile_plan(source, briefs, *, timing=None):
    number=source.get("source_number",61)
    if number not in INSERTS:
        return None
    original=briefs["shots"][:-1]
    if len(original)!=len(INSERTS[number]):
        raise ValueError("The authored coverage map does not match the source shot count")
    result=[]
    last=briefs["shots"][-1]
    duration=briefs["duration"]
    for i,brief in enumerate(original+[last]):
        is_vote=i==len(original)
        if is_vote:
            prop,label=INSERTS[number][-1]
            cast=CAST[number][-1]
        else:
            prop,label=INSERTS[number][i]
            cast=CAST[number][i]
        actors=[{"id":source["characters"][x]["id"],"action":"look" if is_vote else MOTION[prop]} for x in cast]
        environment=brief["environment"]
        result.append({"start":round(brief["start"],6),"end":round(brief["end"],6),
                       "environment":environment,"transition":"cut","camera":{"preset":"decision" if is_vote else framing(brief["camera"])},
                       "assets":[{"id":prop}],"actors":actors,
                       "caption":{"text":brief.get("narration","")},"sound":brief.get("sound",[]),
                       "effects":[{"id":"hazard_pulse"}] if prop in {"trace","switch"} else [],
                       "visual":{"asset":prop,"label":label,"layout":"wide" if is_vote else framing(brief["camera"]),
                                 "intensity":.28+(i%3)*.125,"side":-1 if i%2 else 1},
                       "source_direction":brief["action"]})
    if timing:
        cursor=0
        starts=[0]
        for s in result[:-2]:
            cursor+=sum(any(c.isalnum() for c in word) for word in s["caption"]["text"].split())
            starts.append(timing[cursor]["s"])
        duration=max(duration,math.ceil(timing[-1]["e"]+.25)+7)
        starts += [duration-7,duration]
        for shot,start,end in zip(result,starts,starts[1:]):
            shot["start"],shot["end"]=start,end
    plan={"episode_id":source["episode_id"],"brand":source["brand"],"title":source["internal_title"],
          "duration":duration,"characters":source["characters"],"shots":result,"decision":source["decision"],
          "native_compiler":"perilvote_production_v1","registry":{"worlds":{
            k:dict(zip(("family","light","dark","feature"),v)) for k,v in WORLDS.items()}}}
    validate(plan,source)
    return plan


def autonomous_briefs(chosen):
    if chosen["environment"]!="acoustic_archive":
        return None
    lines=chosen["narration"].splitlines()
    shots=[]
    for i,(line,width) in enumerate(zip(lines,("macro","over shoulder","medium","evidence close-up","tracking"))):
        shots.append({"start":i*4.2,"end":(i+1)*4.2,"narration":line,"environment":"acoustic_archive",
                      "camera":width,"action":["The original reels roll inside the sealed archive.",
                      "The receiver shows the archive channel.","The archivist reads the time stamp and signals the examiner.",
                      "The source seal is visible before a copy is made.","The reels continue turning while both people wait."][i],
                      "sound":[{"at":.3,"cue":("motor","relay","tick","metal","motor")[i]}]})
    shots.append({"start":21,"end":28,"environment":"acoustic_archive","camera":"stable",
                  "action":"Keep all options equally weighted over the live archive."})
    return {"duration":28,"shots":shots}
