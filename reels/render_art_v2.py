#!/usr/bin/env python3
"""Render unapproved Reels V2 art tests using the repository's original engines."""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "kit"))
import anim
from art_v2 import audio, native
from production import episode, voice

BRANDS = {
    "whyomaly": ("Whyomaly", 8, [.65, 2.25, 2.90, 4.31, 6.2]),
    "clue_after_dark": ("Clue_After_Dark", 10, [1.25, 3.7, 5.51, 7.57, 9.16]),
    "perilvote": ("Perilvote", 17, [0.8, 2.2, 3.9, 5.2, 7.1, 9.1, 10.1, 16.7]),
}


def report(path, data):
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def ff(*args, capture=False, out=None):
    if out:
        with out.open("w") as log:
            return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *map(str, args)],
                                  check=True, stdout=log, stderr=subprocess.STDOUT)
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", *map(str, args)],
                          check=True, capture_output=capture, text=True)


def sheet(frames, output):
    cmd = ["-filter_complex_threads", "1"]
    for path in frames:
        cmd.extend(["-i", path])
    parts = [f"[{i}:v]scale=240:426,setsar=1,format=rgb24[v{i}]" for i in range(len(frames))]
    labels = "".join(f"[v{i}]" for i in range(len(frames)))
    if len(frames) <= 6:
        layout = f"{labels}hstack=inputs={len(frames)}"
    else:
        grid = "|".join(f"{i%5*240}_{i//5*426}" for i in range(len(frames)))
        layout = f"{labels}xstack=inputs={len(frames)}:layout={grid}:fill=0x101114"
    graph = ";".join(parts + [layout])
    ff("-v", "error", "-y", *cmd, "-filter_complex", graph, "-frames:v", 1, "-threads", 1, output)


def loudnorm(text):
    return json.loads(text[text.rfind("{"):text.rfind("}") + 1])


def finish(raw, final, out, *, narration=None, captions=None, brand=None):
    mix = "[1:a][2:a]amix=inputs=2:normalize=0"
    inputs = ["-i", raw, "-i", out / "music.wav", "-i", out / "effects.wav"]
    video_filter = "scale=1080:1920:in_range=auto:out_range=tv,setsar=1,fps=30,format=yuv420p"
    if narration:
        inputs += ["-i", narration]
        mix = ("[1:a]volume=.5[music];[2:a]volume=.5[effects];"
               "[3:a]acompressor=threshold=.10:ratio=4:attack=4:release=100:makeup=1.5[voice];"
               "[music][effects][voice]amix=inputs=3:duration=first:normalize=0")
    if captions:
        accent = {"whyomaly":"5AF6C9","clue_after_dark":"65AAD8","perilvote":"7879FF"}[brand]
        video_filter += (f",subtitles='{captions}':force_style='FontName=DejaVu Sans,FontSize=16,PrimaryColour=&H00{accent},"
                         "OutlineColour=&H00201410,BorderStyle=1,Outline=2,Alignment=2,MarginV=74'")
    target = "loudnorm=I=-14:TP=-1.55:LRA=9"
    dry = loudnorm(ff(*inputs, "-filter_complex", f"{mix},{target}:print_format=json[a]",
                      "-map", "[a]", "-f", "null", "-", capture=True).stderr)
    measured = ":".join(f"{key}={dry[src]}" for key, src in {
        "measured_I": "input_i", "measured_TP": "input_tp", "measured_LRA": "input_lra",
        "measured_thresh": "input_thresh", "offset": "target_offset",
    }.items())
    report(out / "mix-analysis.json", dry)
    ff("-v", "error", "-filter_threads", 2, "-filter_complex_threads", 2, "-y", *inputs,
       "-filter_complex", f"{mix},{target}:{measured}:linear=true[a]", "-map", "0:v:0", "-map", "[a]",
       "-vf", video_filter,
       "-color_range", "tv", "-c:v", "libx264", "-threads", 4, "-preset", "fast", "-crf", 17,
       "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", 48000, "-ac", 2,
       "-shortest", "-movflags", "+faststart", final)


def top_level_atoms(path):
    atoms = []
    with path.open("rb") as f:
        end = path.stat().st_size
        while f.tell() <= end - 8:
            start = f.tell()
            size = int.from_bytes(f.read(4), "big")
            atoms.append(f.read(4).decode("ascii", "replace"))
            if size == 1:
                size = int.from_bytes(f.read(8), "big")
            if size == 0:
                break
            if size < 8 or start + size > end:
                raise RuntimeError(f"Invalid MP4 atom size at byte {start}: {size}")
            f.seek(start + size)
    return atoms


def validate(final, out, duration):
    result = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(final)],
                            capture_output=True, text=True)
    (out / "ffprobe.json").write_text(result.stdout, encoding="utf-8")
    (out / "ffprobe.stderr.txt").write_text(result.stderr, encoding="utf-8")
    if result.returncode:
        raise RuntimeError(f"FFprobe failed for {final.name}: {result.stderr}")
    probe = json.loads(result.stdout)
    video = [s for s in probe["streams"] if s["codec_type"] == "video"]
    audio_stream = [s for s in probe["streams"] if s["codec_type"] == "audio"]
    if len(video) != 1 or len(audio_stream) != 1:
        raise RuntimeError(f"Expected one video and one audio stream, got {len(video)} and {len(audio_stream)}")
    errors = []
    for stream, expected in [
        (video[0], {"width": 1080, "height": 1920, "codec_name": "h264", "pix_fmt": "yuv420p",
                    "color_range": "tv", "sample_aspect_ratio": "1:1", "display_aspect_ratio": "9:16",
                    "r_frame_rate": "30/1", "avg_frame_rate": "30/1", "nb_frames": str(duration * 30)}),
        (audio_stream[0], {"codec_name": "aac", "sample_rate": "48000", "channels": 2, "channel_layout": "stereo"}),
    ]:
        for key, value in expected.items():
            actual = stream.get(key)
            if actual != value:
                errors.append(f"{stream['codec_type']} {key}: expected {value}, got {actual}")
        actual_duration = float(stream.get("duration", -1))
        if abs(actual_duration - duration) > .05:
            errors.append(f"{stream['codec_type']} duration: expected {duration}, got {actual_duration}")
    if "mp4" not in probe["format"]["format_name"].split(","):
        errors.append(f"Expected MP4, got {probe['format']['format_name']}")
    atoms = top_level_atoms(final)
    if "moov" not in atoms or "mdat" not in atoms or atoms.index("moov") > atoms.index("mdat"):
        errors.append(f"Fast-start MP4 requires moov before mdat, got {atoms}")
    decode = out / "decode.txt"
    ff("-xerror", "-i", final, "-vf", "blackdetect=d=0:pix_th=0.04:pic_th=0.999",
       "-af", "silencedetect=n=-55dB:d=0.5", "-f", "null", "-", out=decode)
    logs = decode.read_text()
    if "black_start:" in logs:
        errors.append("Black frames detected; see decode.txt")
    if "silence_start:" in logs:
        errors.append("At least 0.5 seconds of silence detected; see decode.txt")
    loud = loudnorm(ff("-i", final, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-",
                       capture=True).stderr)
    integrated, peak = float(loud["input_i"]), float(loud["input_tp"])
    if abs(integrated + 14) > .65:
        errors.append(f"Encoded audio loudness: expected −14 ±0.65 LUFS, got {integrated}")
    if peak > -1:
        errors.append(f"Encoded audio true peak: expected ≤ −1 dBTP, got {peak}")
    report(out / "technical-qa.json", {"loudness_lufs": integrated, "true_peak_dbtp": peak, "atoms": atoms,
                                     "full_decode": "passed", "errors": errors})
    if errors:
        raise RuntimeError("\n".join(errors))


def compare(brand, baseline, out, times, duration):
    old_video = baseline if baseline.is_file() else baseline / f"{brand}_ART_TEST.mp4"
    old_duration = anim.duration(old_video)
    before = out / "before"
    before.mkdir(exist_ok=True)
    for i, t in enumerate(times):
        anim.still(old_video, old_duration * t / duration, before / f"v1-{i:02}.jpg")
    sheet(sorted(before.iterdir()), out / "before-sheet.jpg")
    ff("-v", "error", "-filter_complex_threads", 1, "-y", "-i", out / "before-sheet.jpg",
       "-i", out / "contact-sheet.jpg", "-filter_complex", "[0:v][1:v]vstack=inputs=2",
       "-frames:v", 1, "-threads", 1, out / "V1-top_V2-bottom.jpg")



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("brand", choices=BRANDS)
    parser.add_argument("output", type=Path)
    parser.add_argument("--stills-only", action="store_true")
    parser.add_argument("--compare", type=Path, help="Build a comparison from an unpacked V1 artifact or baseline MP4")
    parser.add_argument("--variant", choices=("rig","flood"), help="Perilvote rig demo or corrected flood-control edit")
    parser.add_argument("--script", type=Path, help="External text, Markdown or JSON episode")
    parser.add_argument("--decision", type=Path, help="Decision JSON for text or Markdown without frontmatter")
    parser.add_argument("--scene", type=Path, help="Optional authored scene-description JSON")
    parser.add_argument("--plan-only", action="store_true", help="Validate and stage the external script and scene")
    parser.add_argument("--voice", action="store_true", help="Use local Kokoro and recognize word times from the generated waveform")
    parser.add_argument("--production-review", action="store_true", help="Produce voiced review and clean masters, both pending approval")
    args = parser.parse_args()
    if args.production_review and (not args.voice or args.plan_only or args.stills_only):
        parser.error("--production-review requires a full --voice render")
    if args.variant and (args.brand != "perilvote" or args.script):
        parser.error("--variant is for Perilvote built-in tests")
    if (args.scene or args.decision or args.plan_only or args.voice) and not args.script:
        parser.error("--scene, --decision, --plan-only and --voice require --script")
    if args.compare and (args.script or args.variant):
        parser.error("--compare is available for the standard V2 deliverables")
    title, duration, times = BRANDS[args.brand]
    out = args.output.resolve()
    if args.compare:
        compare(args.brand, args.compare, out, times, duration)
        return
    plan, script, narration, captions, words = None, None, None, None, None
    if args.variant:
        title = {"rig":"Perilvote_Rig_Demo", "flood":"Perilvote_Flood_Control"}[args.variant]
        if args.variant == "rig":
            duration, times = 15, [.23,.64,1.08,1.52,2.1,2.93,3.55,4.23,5.51,6.12,7.88,8.52,9.36,10.43,11.06,11.14,11.56,12.42,13.43,14.2]
    if args.script:
        script = episode.load(args.script, brand=args.brand, decision=json.loads(args.decision.read_text()) if args.decision else None)
        if script["brand"] != args.brand:
            parser.error("Script brand differs from the selected engine")
        title = script["episode_id"]
        duration = script.get("duration", duration)
        if args.scene:
            plan = json.loads(args.scene.read_text())
            episode.validate_scene(plan,script)
            duration = plan["duration"]
    out.mkdir(parents=True, exist_ok=False)
    report(out / "ART_TEST.json", {
        "version": 2, "brand_slug": args.brand, "approved": False,
        "status": "production_review_pending_approval" if args.production_review else "art_test_not_publishable",
        "duration_seconds": duration, "workflow_run_id": os.getenv("GITHUB_RUN_ID"),
        "workflow_attempt": os.getenv("GITHUB_RUN_ATTEMPT"), "source_sha": os.getenv("GITHUB_SHA"),
        "narration": "local Kokoro, audio-verified words" if args.voice else None,
        "captions": "audio-aligned word captions" if args.voice else "timed scene text",
        "audio": "original temporary score and effects",
        "external_script": args.script is not None, "variant": args.variant,
    })
    cues = None
    if script:
        report(out / "episode.json", script)
        shutil.copyfile(args.script, out / f"script-original{args.script.suffix}")
        if args.voice:
            narration,captions,words = voice.synthesize(script["narration"],out/"voice")
            length = anim.duration(narration)
            story_duration = (plan["duration"] if plan else duration) - (7 if args.brand == "perilvote" else 0)
            if length > story_duration:
                if plan or "duration" in script:
                    raise ValueError(f"Narration lasts {length:.2f}s. Allow at least that much time before the decision hold.")
                import math
                duration = math.ceil(length)+(7 if args.brand == "perilvote" else 0)
        if not plan:
            plan = episode.storyboard(script,duration,words)
        episode.validate_scene(plan,script)
        cues = [(shot["start"]+cue["at"],cue["cue"]) for shot in plan["shots"] for cue in shot.get("sound",[])]
        if any(cue not in audio.VOICES for _,cue in cues):
            raise ValueError("The scene references an unknown sound cue")
        report(out / "scene.json",plan)
        metadata = json.loads((out / "ART_TEST.json").read_text())
        metadata["duration_seconds"] = duration
        report(out / "ART_TEST.json",metadata)
        if args.voice:
            for shot in plan["shots"]:
                if "caption" in shot:
                    shot["caption"]["text"] = ""
        times = [round(shot["start"]+(shot["end"]-shot["start"])*fraction,2)
                 for shot in plan["shots"] for fraction in (.25,.7)]
        if args.plan_only:
            return

    start = time.monotonic()
    with tempfile.TemporaryDirectory(prefix="reels-v2-") as directory:
        work = Path(directory) / "native"
        runner = native.stage(args.brand, work, duration, plan=plan, variant=args.variant)
        raw = Path(directory) / "silent.mp4"
        native.capture(args.brand, work, runner, times, raw, duration)
        stills = out / "preflight"
        shutil.copytree(work / "stills", stills)
        sheet(sorted(stills.iterdir(), key=lambda p: float(p.stem.split("_")[1])), out / "preflight-sheet.jpg")
        if args.stills_only:
            return
        begin_video = time.monotonic()
        native.capture(args.brand, work, runner, [], raw, duration)
        rendered = time.monotonic()
        if args.variant == "rig":
            cues = [(1.48,"step"),(3.43,"tick"),(5.77,"relay"),(8.49,"metal"),(11.04,"tick"),(13.71,"metal")]
        audio.stems(args.brand, out, duration, scene_cues=cues)
        final = out / (f"{title}_V2_Preview.mp4" if not args.variant and not script else f"{title}.mp4")
        # The filter receives a generated path inside this temporary directory.
        if captions:
            staged_captions = Path(directory) / "narration.srt"
            shutil.copyfile(captions,staged_captions)
            captions=staged_captions
        finish(raw, final, out, narration=narration, captions=captions, brand=args.brand)
        validate(final, out, duration)
        if args.production_review:
            clean = out / (final.stem + "_Clean.mp4")
            clean_qa = out / "clean-master-qa"
            clean_qa.mkdir()
            for stem in ("music.wav","effects.wav"):
                os.link(out / stem,clean_qa / stem)
            finish(raw,clean,clean_qa,narration=narration)
            validate(clean,clean_qa,duration)
            for stem in ("music.wav","effects.wav"):
                (clean_qa / stem).unlink()
            shutil.copyfile(out / "ART_TEST.json",final.with_suffix(".json"))
        frames = out / "frames"
        frames.mkdir()
        for t in times:
            anim.still(final, t, frames / f"frame-{t:05.2f}.jpg")
        sheet(sorted(frames.iterdir()), out / "contact-sheet.jpg")
        if args.variant == "rig":
            with (out / "animation-regression.txt").open("w") as log:
                subprocess.run(["node", str(ROOT / "reels/tests/animation.test.mjs")],check=True,stdout=log)
            shutil.copyfile(ROOT / "reels/tests/animation.test.mjs", out / "animation.test.mjs")
        shutil.copytree(ROOT / "reels/art_v2" / args.brand, out / "source" / args.brand)
        for file in ("native.py", "audio.py", "capture_low_poly.mjs", "README.md", "VISUAL_QA.md"):
            shutil.copyfile(ROOT / "reels/art_v2" / file, out / "source" / file)
        shutil.copyfile(Path(__file__), out / "source" / Path(__file__).name)
        if script:
            shutil.copytree(ROOT / "reels/production", out / "source/production",
                            ignore=shutil.ignore_patterns("__pycache__"))
        report(out / "render-timing.json", {
            "preflight_seconds": round(begin_video - start, 2),
            "native_video_seconds": round(rendered - begin_video, 2),
            "total_seconds": round(time.monotonic() - start, 2),
        })


if __name__ == "__main__":
    main()
