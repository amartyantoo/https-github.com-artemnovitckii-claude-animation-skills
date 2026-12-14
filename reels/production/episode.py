"""Load external narration and build a reviewable, engine-neutral episode plan."""
import json
import re
from pathlib import Path

BRANDS = ("whyomaly", "clue_after_dark", "perilvote")
DEFAULTS = {
    "whyomaly": ("science_studio", ["pendulum"], ["establish", "mechanism", "payoff"]),
    "clue_after_dark": ("service_wing", ["drill_key", "dummy"], ["establish", "approach", "evidence", "reveal"]),
    "perilvote": ("relay_room", ["dispatch", "relay"], ["establish", "interaction", "evidence", "decision"]),
}
ACTIONS = ("walk", "run", "turn", "reach", "grab", "hold", "release", "point", "press", "push", "pull", "react", "look")


def lines(text):
    return [x for x in re.split(r"(?<=[.!?])\s+|\n\s*\n", text.strip()) if x]


def load(path, *, brand=None, episode_id=None, title=None, decision=None):
    text = path.read_bytes().decode("utf-8-sig")
    if path.suffix.lower() == ".json":
        data = json.loads(text)
        if not isinstance(data, dict):
            raise ValueError("JSON input must be an episode object")
        data = dict(data)
    elif path.suffix.lower() in {".txt", ".md", ".markdown"}:
        data = {"narration": text}
        # Only explicit YAML-style JSON frontmatter is metadata. Markdown body
        # and line endings are preserved as supplied.
        frontmatter = re.match(r"\A---\r?\n(.*?)\r?\n---\r?\n", text, re.S)
        if frontmatter:
            data.update(json.loads(frontmatter[1]))
            data["narration"] = text[frontmatter.end():]
    else:
        raise ValueError("Script must be a .txt, .md, .markdown or .json file")
    for key, value in (("brand", brand), ("episode_id", episode_id), ("internal_title", title),
                       ("decision", decision)):
        if value is not None:
            data.setdefault(key, value)
    data.setdefault("episode_id", re.sub(r"[^a-zA-Z0-9_-]+", "-", path.stem).strip("-"))
    data.setdefault("internal_title", path.stem.replace("-", " ").replace("_", " "))
    data.setdefault("characters", [])
    data.setdefault("story_beats", [])
    data.setdefault("dialogue", [])
    data.setdefault("visual_instructions", "")
    validate(data)
    return data


def findings(data):
    text = data["narration"].lower()
    result = []
    if data["brand"] == "whyomaly":
        checks = (
            (r"heavier .{0,30} fall faster in (?:a )?vacuum", "Mass alone does not increase free-fall acceleration in a vacuum."),
            (r"pendulum.{0,70}(?:fastest|maximum speed).{0,24}(?:top|highest)", "An ideal pendulum released from rest reaches its maximum speed at the bottom."),
            (r"perpetual motion .{0,35}(?:creates|produces) energy", "A perpetual motion machine cannot create energy."),
        )
        result.extend(msg for pattern, msg in checks if re.search(pattern, text))
    if data["brand"] == "clue_after_dark" and re.search(r"\b(?:follow for|watch|wait for|find out in) part (?:2|two)\b", text):
        result.append("Clue After Dark needs an in-episode resolution and twist. Remove the Part 2 dependency.")
    seen = {}
    for beat in data["story_beats"]:
        for fact, value in beat.get("facts", {}).items():
            if fact in seen and seen[fact] != value:
                result.append(f"Conflicting story fact {fact!r}: {seen[fact]!r} and {value!r}.")
            seen[fact] = value
    return result


def validate(data):
    if data.get("brand") not in BRANDS:
        raise ValueError(f"Unknown brand {data.get('brand')!r}")
    if not isinstance(data.get("episode_id"), str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}", data["episode_id"]):
        raise ValueError("Episode ID must start with a letter or digit and use at most 96 letters, digits, hyphens or underscores")
    for field in ("internal_title", "narration"):
        if not isinstance(data.get(field), str) or not data[field].strip():
            raise ValueError(f"{field} must be a nonempty string")
    for field in ("characters", "story_beats", "dialogue"):
        if not isinstance(data.get(field), list) or any(not isinstance(x, dict) for x in data[field]):
            raise ValueError(f"{field} must be an array of objects")
    if len({c.get("id") for c in data["characters"]}) != len(data["characters"]) or any(not c.get("id") for c in data["characters"]):
        raise ValueError("Character IDs must be present and unique")
    if any(not isinstance(b.get("facts", {}), dict) for b in data["story_beats"]):
        raise ValueError("story_beats facts must be objects describing invariant story facts")
    if "duration" in data and (type(data["duration"]) is not int or not 1 <= data["duration"] <= 180):
        raise ValueError("Optional duration must be an integer from 1 to 180 seconds")
    if data["brand"] == "perilvote":
        vote = data.get("decision")
        if not isinstance(vote, dict) or not isinstance(vote.get("question"), str) or not 1 <= len(vote["question"].strip()) <= 105:
            raise ValueError("Perilvote requires a decision question of up to 105 characters")
        choices = vote.get("choices")
        if not isinstance(choices, list) or len(choices) != 3 or any(
            not isinstance(v, str) or not v.strip() for v in choices
        ) or len({v.strip().casefold() for v in choices}) != 3:
            raise ValueError("Perilvote requires exactly three distinct nonempty choices")
        if data.get("duration", 15) <= 7:
            raise ValueError("Perilvote requires time for the story before the seven-second decision")
    problems = findings(data)
    if problems:
        raise ValueError("\n".join(problems))


def storyboard(episode, duration, word_timing=None):
    brand = episode["brand"]
    environment, props, presets = DEFAULTS[brand]
    story_window = duration-7 if brand=="perilvote" else duration
    raw_beats = episode["story_beats"] or [{"text": x} for x in lines(episode["narration"])]
    count = len(presets) - (brand=="perilvote")
    grouped = [[] for _ in range(count)]
    for i, beat in enumerate(raw_beats):
        grouped[min(count-1, i*count//len(raw_beats))].append(beat)
    boundaries = [i*story_window/count for i in range(count+1)]
    if word_timing and not episode["story_beats"]:
        cursor = 0
        for i, beats in enumerate(grouped):
            if i and cursor<len(word_timing):
                onset = word_timing[cursor]["s"]
                if boundaries[i-1]+.3 < onset < story_window-.3*(count-i):
                    boundaries[i] = onset
            cursor += sum(sum(any(ch.isalnum() for ch in token) for token in beat["text"].split()) for beat in beats)
        if any(b<=a for a,b in zip(boundaries,boundaries[1:])):
            boundaries = [i*story_window/count for i in range(count+1)]
    shots = []
    for i, preset in enumerate(presets):
        start, end = (boundaries[i],boundaries[i+1]) if i<count else (story_window,duration)
        beats = grouped[i] if i<count else []
        caption = " ".join(b.get("caption", b.get("text", "")) for b in beats).strip()
        authored = beats[0] if beats else {}
        shots.append({
            "start": round(start,6), "end": round(end,6), "transition": "cut",
            "camera": authored.get("camera", {"preset":preset}), "environment": episode.get("environment", environment),
            "caption": {"text":caption,"start":round(start,6),"end":round(end,6)},
            "assets": authored.get("assets", [{"id":key} for key in episode.get("props", props)]),
            "actors": authored.get("actors", []), "lighting":authored.get("lighting", {}),
            "effects":authored.get("effects",[]), "sound":authored.get("sound",[]),
        })
    return {
        "version":1,"brand":brand,"episode_id":episode["episode_id"],"title":episode["internal_title"],
        "duration":duration,"characters":episode["characters"],"shots":shots,
        "decision":episode.get("decision"),"visual_instructions":episode["visual_instructions"],
        "word_timing_source":"measured audio" if word_timing else None,
        "review_notes":["Compare the selected assets, storyboard and the complete original narration before approval."],
    }


def validate_scene(plan, episode):
    if plan.get("brand") != episode["brand"] or plan.get("episode_id") != episode["episode_id"]:
        raise ValueError("Scene brand and episode ID must match the episode")
    if type(plan.get("duration")) is not int or not 1 <= plan["duration"] <= 180:
        raise ValueError("Scene duration must be an integer from 1 to 180")
    shots=plan.get("shots")
    if not shots or not isinstance(shots,list):
        raise ValueError("Scene requires a nonempty shot timeline")
    previous=0
    environment, props, cameras=DEFAULTS[episode["brand"]]
    catalogs={"whyomaly":{"science_studio"}, "clue_after_dark":{"service_wing"}, "perilvote":{"relay_room","control_room"}}
    for i, shot in enumerate(shots):
        start,end=shot["start"],shot["end"]
        if abs(start-previous)>.00001 or end<=start or end>plan["duration"]:
            raise ValueError(f"Shot {i+1} must follow the prior shot and end within the episode")
        previous=end
        if shot.get("transition","cut") not in ("cut","fade"):
            raise ValueError(f"Shot {i+1} has an unsupported transition")
        if shot.get("environment",environment) not in catalogs[episode["brand"]]:
            raise ValueError(f"Shot {i+1} refers to an environment outside the available catalog")
        if shot.get("camera",{}).get("preset") not in cameras:
            raise ValueError(f"Shot {i+1} has an unsupported camera preset")
        if any(a.get("id") not in props for a in shot.get("assets",[])):
            raise ValueError(f"Shot {i+1} has an unknown prop ID")
        for actor in shot.get("actors",[]):
            if actor.get("action", "look") not in ACTIONS:
                raise ValueError(f"Shot {i+1} has an unsupported character action")
        for cue in shot.get("sound",[]):
            if not isinstance(cue.get("at"),(int,float)) or not 0 <= cue["at"] < end-start:
                raise ValueError(f"Shot {i+1} sound cue falls outside its shot")
    if previous != plan["duration"]:
        raise ValueError("Scene timeline must cover the entire duration")
    if episode["brand"]=="perilvote":
        if plan.get("decision")!=episode["decision"] or shots[-1]["camera"]["preset"]!="decision" or shots[-1]["end"]-shots[-1]["start"]!=7:
            raise ValueError("Scene must use the exact scripted choices in a final seven-second decision shot")
