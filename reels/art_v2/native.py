"""Stage the V2 scenes in isolated copies of the original engine entry points."""
import json
import os
import shutil
import subprocess
from pathlib import Path
import anim

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "kit"
LAYER = Path(__file__).resolve().parent


def read(path):
    return path.read_text(encoding="utf-8")


def replace(text, old, new):
    if old not in text:
        raise RuntimeError(f"Native template seam changed: {old[:90]!r}")
    return text.replace(old, new, 1)


def inject_plan(html, plan):
    payload = json.dumps(plan, ensure_ascii=True).replace("<", "\\u003c")
    return replace(html, "</head>", f"<script>window.REELS_PLAN={payload};</script></head>")


def stage(brand, work, duration, *, plan=None, variant=None):
    source = LAYER / brand
    if brand == "whyomaly":
        engine = ROOT / "skills/zach-d-films/engine"
        shutil.copytree(engine, work)
        (work / "node_modules").symlink_to(KIT / "node_modules", target_is_directory=True)
        for file in source.glob("*.js"):
            shutil.copyfile(file, work / "src" / file.name)
        # Use locally bundled typography available to all three scenes.
        shutil.copyfile(KIT / "fonts/inter-700-normal.woff2", work / "Inter.woff2")
        html = work / "index.html"
        document = replace(read(html), "node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff2", "Inter.woff2")
        html.write_text(inject_plan(document, plan) if plan else document)
        entry = work / "src/main.js"
        js = replace(read(entry), "  bloom.strength =", "  bloom.enabled = (r.bloom ?? .35) > 0;\n  bloom.strength =")
        entry.write_text(js)
        runner = work / "render.mjs"
        js = replace(read(runner), "chromium.launch({", "chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),")
        js = replace(js, "  const T0 = Date.now();", "  const T0 = Date.now();\n  let previousTime, previousFrame;")
        js = replace(js, """    await page.evaluate(t => window.renderAt(t), n / fps);
    const buf = await shot();""", """    // The title and turning-point shots are deliberate freeze frames.
    const seek = n / fps;
    const t = seek < 1.05 ? 0 : Math.min(seek, 4.8);
    if (t !== previousTime) {
      await page.evaluate(t => window.renderAt(t), t);
      previousFrame = await shot();
      previousTime = t;
    }
    const buf = previousFrame;""")
        if plan:
            js = replace(js, "const t = seek < 1.05 ? 0 : Math.min(seek, 4.8);", "const t = seek;")
        runner.write_text(js)
        return runner
    if brand == "clue_after_dark":
        base = read(ROOT / "skills/low-poly/template.html")
        # Keep PS1 shaders, texture utilities and bitmap lettering. Supply an original set.
        before, sep, after = base.partition("const T = {};")
        _, sep2, alphabet = after.partition("// --- bitmap font")
        alphabet, sep3, _ = alphabet.partition("T.sign =")
        if not (sep and sep2 and sep3):
            raise RuntimeError("The native low-poly template structure changed")
        before = replace(before, "</style>", """
.cad-title,.cad-caption{position:absolute;left:105px;color:#F5F4E3;text-shadow:0 2px 6px #101c22,0 0 7px #101c22}
.cad-title{top:237px;padding:0 0 14px;font:700 29px Inter,sans-serif;letter-spacing:.16em;border-bottom:3px solid #D8AA65}
.cad-caption{top:1350px;max-width:866px;border-left:5px solid #D8AA65;padding:16px 21px;background:rgba(16,28,34,.84);font:700 38px/1.26 Inter,sans-serif}
.cad-caption strong{color:#D8AA65}
</style>""")
        scene = before + "// --- bitmap font" + alphabet + "\n".join(read(source / name) for name in ("assets.js", "scene.js"))
        template = work.parent / "clue-v2.html"
        template.write_text(inject_plan(scene, plan) if plan else scene, encoding="utf-8")
        anim.prepare(template, {"lines": ["", ""]}, duration, work, True)
        return LAYER / "capture_low_poly.mjs"

    engine = ROOT / "skills/stick-figure/engine"
    shutil.copytree(engine / "template", work, ignore=shutil.ignore_patterns("audio"))
    web = work / "web"
    for file in source.glob("*.js"):
        shutil.copyfile(file, web / file.name)
    (web / "words.js").write_text("const WORDS = [];\n")
    (web / "warp.js").write_text("window.WARP = null;\n")
    html = web / "index.html"
    for font in ["inter-700-normal.woff2", "inter-tight-latin-700-normal.woff2", "jetbrains-mono-latin-500-normal.woff2"]:
        shutil.copyfile(KIT / "fonts" / font, web / "fonts" / font)
    html.write_text(replace(read(html), '<script src="shots.js">', """
<style>
@font-face{font-family:Inter;src:url(fonts/inter-700-normal.woff2);font-weight:700}
@font-face{font-family:'Inter Tight';src:url(fonts/inter-tight-latin-700-normal.woff2);font-weight:700}
@font-face{font-family:Mono;src:url(fonts/jetbrains-mono-latin-500-normal.woff2);font-weight:700}
</style>
<script src="assets.js"></script><script src="wardrobe.js"></script><script src="motion.js"></script><script src="actors.js"></script><script src="shots.js">"""))
    if plan or variant == "rig":
        document = replace(read(html), '<script src="shots.js">', '<script src="scene_player.js"></script><script src="shots.js">')
        html.write_text(inject_plan(document, plan) if plan else document)
    if plan and plan.get("native_compiler") == "perilvote_production_v1":
        doc = read(html)
        doc = replace(doc, '<script src="shots.js"></script>',
                      '<script src="production_sets.js"></script><script src="production_props.js"></script><script src="production_scene.js"></script>')
        html.write_text(doc)
    elif plan:
        (web / "shots.js").write_text("const SHOTS=sceneShots(window.REELS_PLAN);\n")
    if variant == "rig":
        shutil.copyfile(source / "rig_demo.js", web / "shots.js")
    lib = web / "lib.js"
    lib.write_text(read(lib).replace("#221c22", "#101114"))
    chars = web / "chars.js"
    rig = read(chars).replace("#f6f2ea", "#F5F5EF").replace("#dcd5ca", "#bfc2c6").replace("rgba(40,20,30,.22)", "rgba(0,0,0,.54)")
    rig = replace(rig, "    shadeShape(ctx, torso", "    if(o.kit) {ctx.save();torso();ctx.clip();jacket(ctx,o.kit);ctx.restore();}\n    shadeShape(ctx, torso")
    rig = replace(rig, "  const bounce = o.bob || 0;", """  const bounce = o.bob || 0;
  const solved = o.solved;
  const dressedArm = k => {
    if (k === o.hiddenArm) return;
    sleeve(ctx, o.kit, solved.arms[k]);
    if (k === o.pointingArm) handPoint(ctx,solved.arms[k]);
  };""")
    rig = replace(rig, "  ctx.scale(s * flip, s * (o.squash || 1));", "  ctx.scale(s * flip * (o.profile || 1), s * (o.squash || 1));")
    rig = replace(rig, "const p = limbPts(side * .055, hipY, side, a1, a2, .155, .155);", "const p = solved?.legs[k] ?? limbPts(side * .055, hipY, side, a1, a2, .155, .155);")
    rig = replace(rig, "  // torso (bean)", "  if(solved) dressedArm(solved.armBack);\n  // torso (bean)")
    rig = replace(rig, "  const handP = {};", "  if(solved) dressedArm(solved.armBack==='L'?'R':'L');\n  const handP = {};")
    rig = replace(rig, "  for (const [k, side] of [['L', -1], ['R', 1]]) {\n    const al", "  if(!solved) for (const [k, side] of [['L', -1], ['R', 1]]) {\n    const al")
    rig = replace(rig, "  // torso (bean)", "  ctx.save();if(o.profile)ctx.scale(Math.max(.45,o.profile)/o.profile,1);\n  // torso (bean)")
    rig = replace(rig, "  // arms", "  ctx.restore();\n  // arms")
    rig = replace(rig, "  // head", "  ctx.save();if(o.profile)ctx.scale(Math.max(.76,o.profile)/o.profile,1);\n  // head")
    rig = replace(rig, "  drawFace(ctx, hx, hy, hr, o.face || {}, o, sil);\n  ctx.restore();", "  drawFace(ctx, hx, hy, hr, o.face || {}, o, sil);\n  ctx.restore();\n  ctx.restore();")
    rig = replace(rig, "  drawFace(ctx, hx, hy, hr, o.face || {}, o, sil);",
                  "  drawFace(ctx, hx, hy, hr, o.face || {}, o, sil);\n  if(o.kit) headKit(ctx,o.kit,hx,hy,hr);")
    chars.write_text(rig)
    runner = work / "render.cjs"
    java = read(engine / "tools/render.js")
    java = replace(java, "await page.goto('file://' + process.cwd() + '/web/index.html');", """
  const web = require('node:path').resolve('web');
  await page.route('http://127.0.0.1:17891/**', async route => {
    const path = require('node:path');
    const file = path.resolve(web, '.' + new URL(route.request().url()).pathname);
    if (!file.startsWith(web + path.sep)) return route.abort();
    await route.fulfill({ path: file });
  });
  await page.goto('http://127.0.0.1:17891/index.html');""")
    java = replace(java, "await document.fonts.load('600 40px Lora');", """await document.fonts.load('600 40px Lora');
      await Promise.all(['700 40px Inter','700 40px "Inter Tight"','700 40px Mono'].map(f=>document.fonts.load(f)));""")
    # Keep the native frame capture, avoiding a full-range intermediate for JPEG input.
    seam = "'-c:v', 'libx264', '-preset',"
    java = java.replace(seam, "'-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-color_range', 'tv', " + seam)
    runner.write_text(java)
    return runner


def capture(brand, work, runner, stills, raw, duration):
    times = ",".join(f"{time:g}" for time in stills)
    env = {**os.environ, "GL": "swiftshader", "NODE_PATH": str(KIT / "node_modules")}
    if brand == "whyomaly":
        command = ["stills", times, work / "stills"] if stills else ["video", raw, 30, 0, duration]
    elif brand == "clue_after_dark":
        # Playwright captures the native seekable PS1 canvas for fast preflight. The
        # complete Actions render also uses the same scene in the native HyperFrames pipeline.
        if not stills and os.environ.get("REELS_HYPERFRAMES") == "1":
            three = KIT / "node_modules/three/build/three.core.js"
            if three.exists():
                anim.link(three, work / "vendor/three/three.core.js")
            return anim.render(work, raw)
        command = [work, "stills", times] if stills else [work, "video", raw, duration]
    else:
        command = ["stills", times] if stills else ["video", raw]
    subprocess.run(["node", str(runner), *map(str, command)], env=env, cwd=work, check=True)
