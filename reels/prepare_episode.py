#!/usr/bin/env python3
"""Stage a native-engine Reels episode for art development, never for publishing."""
import argparse
import json
import re
import shutil
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROFILES = Path(__file__).with_name("brand_profiles.json")
ENGINES = {
    "stick-figure": ("skills/stick-figure/engine/template", "web/shots.js", "full"),
    "zach-d-films": ("skills/zach-d-films/engine", "src/shots.js", "full"),
    "low-poly": ("skills/low-poly", "template.html", "single-scene"),
    "kurzgesagt": ("skills/kurzgesagt", "template.html", "single-scene"),
    "breakdown": ("skills/breakdown", "template.html", "single-scene"),
    "graph": ("skills/graph", "template.html", "single-scene"),
}

def load_profiles():
    return json.loads(PROFILES.read_text(encoding="utf-8"))

def validate(config):
    for slug, p in config["brands"].items():
        assert p["parts"] == 1, slug
        assert p["caption_accent"] in p["palette"].values(), slug
        assert all(re.fullmatch(r"#[0-9A-F]{6}", c) for c in p["palette"].values()), slug
        for e in [p["candidate_primary"], *p["candidate_secondary"]]:
            folder, entry, _ = ENGINES[e]
            if not (ROOT / folder / entry).is_file():
                raise FileNotFoundError(f"Native source missing: {folder}/{entry}")
    pv = config["brands"]["perilvote"]
    assert pv["choices"] == 3 and pv["no_outcome"] and pv["no_rain_audio"]
    assert pv["simultaneous_choices"] and 6 <= pv["decision_hold_seconds"] <= 8

def prepare(config, brand, engine, episode_id, output):
    p = config["brands"][brand]
    if engine not in [p["candidate_primary"], *p["candidate_secondary"]]:
        raise ValueError(f"{engine} is not a candidate for {brand}")
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,95}", episode_id):
        raise ValueError("Invalid episode ID")
    dest = output.resolve() / episode_id
    if dest.exists():
        raise FileExistsError(dest)
    output.mkdir(parents=True, exist_ok=True)
    source, entry, kind = ENGINES[engine]
    tmp = Path(tempfile.mkdtemp(prefix=".reels-stage-", dir=output))
    try:
        # Keep the upstream example isolated; never present it as original footage.
        shutil.copytree(ROOT / source, tmp / "native_reference",
                        ignore=shutil.ignore_patterns("node_modules", ".venv", "*.mp4", "*.wav", "*.mp3", "*.m4a", "seg", "stills"))
        plan = {"status": "NOT_RENDERED_NOT_PUBLISHABLE",
                "art_approval": "pending", "brand_slug": brand,
                "episode_id": episode_id, "engine": engine,
                "native_kind": kind, "native_entry": entry,
                "native_source": source, "profile": p,
                "export": config["export"], "captions": config["captions"],
                "audio": config["audio"], "publishing": config["publishing"],
                "required_before_render": ["original script", "original scene code",
                  "approved palette and style", "narration alignment", "music and effects"],
                "required_before_delivery": ["inspect every shot", "verify audio and captions",
                  "ffprobe and decode", "individual publishing metadata", "inventory ID check"]}
        (tmp / "episode_plan.json").write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
        (tmp / "README.md").write_text(
            "# Reels development workspace\n\n"
            "This is a native reference, NOT an original rendered episode. "
            "Never publish the copied example. Replace the example story, shot code, captions "
            "and audio before rendering. Apply the brand profile to actual art and lighting. "
            "For quick skills, create new templates and compose multiple scenes. "
            "Use the repository's original engine tools for rendering. "
            "No publishable MP4 or approved metadata is created by this command.\n",
            encoding="utf-8")
        # No overwrite; directory must be unused.
        if dest.exists():
            raise FileExistsError(dest)
        tmp.rename(dest)
    finally:
        if tmp.exists():
            shutil.rmtree(tmp)
    return dest

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate profile and native source paths")
    parser.add_argument("--brand", choices=["whyomaly", "clue_after_dark", "perilvote"])
    parser.add_argument("--engine", choices=ENGINES)
    parser.add_argument("--id", dest="episode_id")
    parser.add_argument("--output", type=Path, default=ROOT / "reels" / "work")
    args = parser.parse_args()
    config = load_profiles()
    validate(config)
    if args.check:
        print("Reels profiles and native source paths validated.")
        return
    if not all([args.brand, args.engine, args.episode_id]):
        parser.error("--brand, --engine and --id are required to stage an episode")
    print(prepare(config, args.brand, args.engine, args.episode_id, args.output))

if __name__ == "__main__":
    main()
