"""Synthesize locally and align against the actual recorded audio."""
import difflib
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "kit"


def normalize(word):
    return "".join(x.casefold() for x in word if x.isalnum())


def matched(script, heard, duration):
    authored = re.findall(r"[^\s]+", script)
    authored = [word for word in authored if normalize(word)]
    matcher = difflib.SequenceMatcher(a=list(map(normalize, authored)),
                                      b=[normalize(w[0]) for w in heard], autojunk=False)
    mapping = {i+n:j+n for i,j,length in matcher.get_matching_blocks() for n in range(length)}
    missing = [w for i,w in enumerate(authored) if i not in mapping]
    if missing:
        raise ValueError(f"Alignment could not verify these spoken words: {', '.join(missing)}")
    output = []
    for i, word in enumerate(authored):
        start = heard[mapping[i]][1]
        end = heard[mapping[i]+1][1] if mapping[i]+1 < len(heard) else duration
        if not 0 <= start < end <= duration+.001:
            raise ValueError(f"Non-monotonic measured timing for {word!r}: {start}, {end}")
        output.append({"w":word,"s":round(start,3),"e":round(min(end,start+1.2),3)})
    return output


def timecode(t):
    ms=round(t*1000)
    return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"


def srt(words, path):
    with path.open("w",encoding="utf-8") as file:
        for i, word in enumerate(words,1):
            file.write(f"{i}\n{timecode(word['s'])} --> {timecode(word['e'])}\n{word['w']}\n\n")


def synthesize(narration, destination, *, speaker="am_onyx", speed=1.05):
    python=KIT/".venv/bin/python"
    if not python.is_file():
        raise RuntimeError("Local voice toolkit is missing. Run bash kit/setup.sh --voice.")
    destination.mkdir(parents=True,exist_ok=True)
    (destination/"script.json").write_text(json.dumps([narration],ensure_ascii=False),encoding="utf-8")
    generator=ROOT/"skills/stick-figure/engine/tools/tts_kokoro.py"
    subprocess.run([python,generator,speaker,str(speed)],cwd=destination,check=True)
    wave=destination/"audio/vo_kokoro.wav"
    subprocess.run([python,Path(__file__).resolve(),"align",wave,destination/"script.json",destination],check=True)
    timing=json.loads((destination/"word-timing.json").read_text())
    return wave, destination/"narration.srt", timing


def align(wave, script, out):
    import sys
    sys.path.insert(0,str(KIT))
    import words
    signal=words.load(str(wave))
    timing=matched(json.loads(script.read_text())[0],words.recognise(signal),len(signal)/words.SR)
    (out/"word-timing.json").write_text(json.dumps(timing,ensure_ascii=False,indent=2),encoding="utf-8")
    srt(timing,out/"narration.srt")


if __name__=="__main__":
    import sys
    if len(sys.argv)!=5 or sys.argv[1]!="align":
        raise SystemExit("Internal CLI: voice.py align AUDIO SCRIPT OUTPUT")
    align(*map(Path,sys.argv[2:]))
