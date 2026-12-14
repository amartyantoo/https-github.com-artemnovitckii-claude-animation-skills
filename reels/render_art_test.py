#!/usr/bin/env python3
"""Render ORIGINAL art tests through the fork's native tools. Never publish."""
import argparse, json, math, os, shutil, subprocess, sys, wave, struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
KIT=ROOT/"kit"
sys.path.insert(0,str(KIT))
import anim
SCENES=json.loads((ROOT/"reels/art_test_scenes.json").read_text())
DURS={"whyomaly":5,"clue_after_dark":5,"perilvote":12}
def run(*a,**kw):
    subprocess.run([str(x) for x in a],check=True,**kw)
def edit(p,fn):
    p.write_text(fn(p.read_text(encoding="utf-8")),encoding="utf-8")
def render(brand,work,raw):
    if brand=="whyomaly":
        src=ROOT/"skills/zach-d-films/engine"
        shutil.copytree(src,work)
        (work/"node_modules").symlink_to(KIT/"node_modules",target_is_directory=True)
        (work/"src/shots.js").write_text(SCENES["why"],encoding="utf-8")
        edit(work/"index.html",lambda s:s.replace("color: #fff;","color: #C9F65A;"))
        # Screen-space vector diagram layer, separate from the 3D geometry.
        edit(work/"src/main.js",lambda s:s+"""
const diagram=document.createElement('div');
diagram.style.cssText='position:absolute;inset:0;pointer-events:none;color:#C9F65A';
diagram.innerHTML='<svg viewBox="0 0 720 1280" width="720" height="1280"><g fill="none" stroke="#C9F65A" stroke-width="2"><path d="M75 310V715 M65 310H85 M65 715H85" stroke-dasharray="6 5"/><path d="M635 310V715 M625 310H645 M625 715H645" stroke-dasharray="6 5"/></g><text x="360" y="220" text-anchor="middle" fill="#F5F4E3" font-family="Cap,sans-serif" font-size="24">EQUAL START &amp; END HEIGHTS</text></svg>';
document.getElementById('stage').appendChild(diagram);
const nativeRender=window.renderAt;window.renderAt=t=>{const r=nativeRender(t);diagram.style.display=t>=2.5?'block':'none';return r;};
""")
        run("node","render.mjs","video",raw,24,0,5,cwd=work,env={**os.environ,"GL":"swiftshader"})
    elif brand=="clue_after_dark":
        base=(ROOT/"skills/low-poly/template.html").read_text(encoding="utf-8")
        prefix=base.split("// ------------------------------------------------------------ pixel textures")[0]
        if len(prefix)==len(base): raise RuntimeError("PS1 template layout changed")
        prefix=prefix.replace("#fff21a","#D8AA65")
        # Remove the center section of the end wall so the opening is real.
        body=SCENES["cad"].replace("b(3.4,3.2,.2,0,1.5,-13,wall);","b(1.0,3.2,.2,-1.2,1.5,-13,wall);b(1.0,3.2,.2,1.2,1.5,-13,wall);b(1.4,.5,.2,0,2.95,-13,wall);b(3.4,3.2,.2,0,1.5,-15,wall);")
        template=work.parent/"cad.html"
        template.write_text(prefix+body,encoding="utf-8")
        anim.prepare(template,{"lines":["It was locked","From inside"],"snow":False},5,work,True)
        anim.render(work,raw)
    else:
        engine=ROOT/"skills/stick-figure/engine"
        shutil.copytree(engine/"template",work)
        web=work/"web"
        (web/"shots.js").write_text(SCENES["pv"],encoding="utf-8")
        (web/"words.js").write_text("const WORDS = [];\n",encoding="utf-8")
        (web/"warp.js").write_text("window.WARP = null;\n",encoding="utf-8")
        edit(web/"lib.js",lambda s:s.replace("#221c22","#101114"))
        edit(web/"chars.js",lambda s:s.replace("#f6f2ea","#F5F5EF").replace("#dcd5ca","#c4c6ca").replace("rgba(40,20,30,.22)","rgba(16,17,20,.35)").replace("#fff","#F5F5EF"))
        # Caption-like visual labels are illustrative only; native caption compositor sees no fake word timings.
        run("node",engine/"tools/render.js","video",raw,cwd=work,env={**os.environ,"NODE_PATH":str(KIT/"node_modules")})
def audio(brand,out,dur):
    # Original temporary tonal design, not the approved soundtrack files.
    rate=48000
    notes={"whyomaly":[130.81,164.81,196,261.63],"clue_after_dark":[73.42,110,146.83],"perilvote":[73.42,110,174.61]}[brand]
    cues={"whyomaly":[.6,2.5,3.8],"clue_after_dark":[2.5,4.2],"perilvote":[2.5,5]}[brand]
    music=bytearray();fx=bytearray()
    for i in range(round(rate*dur)):
        t=i/rate;env=min(1,t/.2,(dur-t)/.3)
        m=.085*env*sum(math.sin(2*math.pi*f*t+.08*math.sin(2*math.pi*.2*t)) for f in notes)/len(notes)
        e=sum(.1*math.sin(2*math.pi*(660 if brand=="whyomaly" else 146.83)*(t-c))*math.exp(-13*(t-c))*min(1,(t-c)*100) for c in cues if 0<=t-c<.45)
        for buf,v in [(music,m),(fx,e)]:
            v=int(max(-1,min(1,v))*32767);buf.extend(struct.pack("<hh",v,v))
    for name,data in [("music.wav",music),("effects.wav",fx)]:
        with wave.open(str(out/name),"wb") as w:
            w.setparams((2,2,rate,0,"NONE","not compressed"));w.writeframes(data)
def main():
    p=argparse.ArgumentParser();p.add_argument("brand",choices=DURS);p.add_argument("out",type=Path);a=p.parse_args()
    out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
    work=out.parent/("work-"+a.brand);raw=out.parent/(a.brand+"-raw.mp4")
    render(a.brand,work,raw)
    audio(a.brand,out,DURS[a.brand])
    final=out/(a.brand+"_ART_TEST.mp4")
    run("ffmpeg","-v","error","-y","-i",raw,"-i",out/"music.wav","-i",out/"effects.wav","-filter_complex","[1:a][2:a]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]","-map","0:v:0","-map","[a]","-vf","scale=1080:1920:in_range=auto:out_range=tv,setsar=1,format=yuv420p","-color_range","tv","-c:v","libx264","-preset","fast","-crf","18","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-ar","48000","-shortest","-movflags","+faststart",final)
    run("ffmpeg","-v","error","-xerror","-i",final,"-f","null","-")
    probe=json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(final)]))
    streams=probe["streams"];v=next(s for s in streams if s["codec_type"]=="video");au=next(s for s in streams if s["codec_type"]=="audio")
    (out/"ffprobe.json").write_text(json.dumps(probe,indent=2))
    print("Final video:", json.dumps({k:v.get(k) for k in ("width","height","codec_name","pix_fmt","color_range","sample_aspect_ratio")}), flush=True)
    print("Final audio:", json.dumps({k:au.get(k) for k in ("codec_name","sample_rate","channels")}), flush=True)
    assert (v["width"],v["height"])==(1080,1920), f"Invalid dimensions: {v['width']}x{v['height']}"
    assert v["codec_name"]=="h264", f"Invalid codec: {v['codec_name']}"
    assert v["pix_fmt"]=="yuv420p", f"Invalid pixel format: {v['pix_fmt']}"
    assert v.get("color_range")=="tv", f"Invalid color range: {v.get('color_range')}"
    assert v.get("sample_aspect_ratio")=="1:1", f"Invalid sample aspect ratio: {v.get('sample_aspect_ratio')}"
    assert au["codec_name"]=="aac" and int(au["sample_rate"])==48000, f"Invalid audio stream: {au}"
    assert abs(float(probe["format"]["duration"])-DURS[a.brand])<.25, f"Unexpected duration: {probe['format']['duration']}"
    anim.sheet(final,out/"contact-sheet.jpg",4 if a.brand!="perilvote" else 6)
    for t in ([.7,2.8,4.4] if a.brand!="perilvote" else [1,3.5,6,10]):
        anim.still(final,t,out/("frame-%04d.jpg"%int(t*100)))
    (out/"ART_TEST.json").write_text(json.dumps({"brand_slug":a.brand,"status":"art_test_not_publishable","approved":False,"duration_seconds":DURS[a.brand],"audio":"original temporary synthesized tonal music and effects; approved tracks unavailable","narration":"none; visual test only","captions":"illustrative labels, not word-aligned","qa":"ffprobe and full decode passed; visual and listening review pending"},indent=2))
if __name__=="__main__":main()
