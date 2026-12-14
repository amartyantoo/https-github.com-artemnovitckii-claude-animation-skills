// run from a reel folder: node <engine>/tools/render.js stills 1.5,3.2 | segments 0,4,8 | video out.mp4
// (Playwright comes from kit/node_modules: make.sh sets NODE_PATH, or it is resolved from kit/ automatically)
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const kitPlaywright = path.resolve(fs.realpathSync(__dirname), '../../../../kit/node_modules/playwright');
let chromium;
try { ({ chromium } = require(kitPlaywright)); } catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
  ({ chromium } = require('playwright'));
}

async function encodeFrames(ffArgs, from, to, renderFrameAt, onProgress) {
  const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
  let spawnErr = null, closed = false;
  ff.stdin.on('error', () => { closed = true; });
  const done = new Promise(resolve => {
    ff.on('error', e => { spawnErr = e; closed = true; resolve(-1); });
    ff.on('close', code => { closed = true; resolve(code); });
  });
  for (let f = from; f < to; f++) {
    if (closed) break;
    const d = await renderFrameAt(f);
    if (closed) break;
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) {
      await new Promise(r => {
        const wake = () => { ff.stdin.off('drain', wake); ff.stdin.off('close', wake); ff.stdin.off('error', wake); r(); };
        ff.stdin.once('drain', wake); ff.stdin.once('close', wake); ff.stdin.once('error', wake);
      });
    }
    if (onProgress) onProgress(f);
  }
  ff.stdin.end();
  const code = await done;
  if (spawnErr) throw spawnErr;
  return code;
}

(async () => {
  const mode = process.argv[2];
  if ((mode === 'stills' || mode === 'segments') && !process.argv[3]) {
    console.error('usage: node render.js stills 1.5,3.2 | segments 0,4,8 | video [out.mp4]');
    process.exit(1);
  }
  // On Windows use the installed Chrome, falling back to Playwright's Chromium when it isn't there.
  // ANIM_BROWSER=msedge / chrome / bundled picks one (CHROME overrides the executable path directly).
  const launchArgs = ['--allow-file-access-from-files'];
  const BR = process.env.ANIM_BROWSER || (process.platform === 'win32' ? 'chrome' : 'bundled');
  const launch = br => chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : br === 'bundled' ? {} : { channel: br }),
    args: launchArgs,
  });
  const browser = await launch(BR).catch(e => {
    if (process.env.CHROME || process.env.ANIM_BROWSER || BR === 'bundled') throw e;
    console.log(`[render] could not start ${BR}; using Playwright's Chromium`);
    return launch('bundled');
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    page.on('console', m => console.log('[page]', m.text()));
    page.on('pageerror', e => console.log('[err]', e.message));
    await page.goto(pathToFileURL(path.resolve('web', 'index.html')).href);
    await page.evaluate(async () => { await document.fonts.load('700 40px Poppins'); await document.fonts.load('700 40px Lora'); await document.fonts.load('600 40px Lora'); });
    const total = await page.evaluate(() => window.TOTAL_FRAMES);
    const grabFrame = q => f => page.evaluate(([n, qual]) => { renderFrame(n); return grab(qual); }, [f, q]);
    if (mode === 'stills') {
      const times = process.argv[3].split(',').map(Number);
      fs.mkdirSync('stills', { recursive: true });
      for (const t of times) {
        const d = await grabFrame(.9)(Math.round(t * 30));
        fs.writeFileSync(path.join('stills', `s_${t.toFixed(2)}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
      }
    } else if (mode === 'segments') {
      // node render.js segments i,j,k  -> renders those shot indices to seg/shot_XX.mp4
      const ids = process.argv[3].split(',').map(Number);
      const shots = await page.evaluate(() => window.SHOT_SPANS || SHOTS.map(s => [s.start, s.end]));
      fs.mkdirSync('seg', { recursive: true });
      for (const id of ids) {
        const f0 = Math.round(shots[id][0] * 30), f1 = id === shots.length - 1 ? total : Math.round(shots[id][1] * 30);
        const base = `shot_${String(id).padStart(2, '0')}`;
        const tmp = path.join('seg', `${base}.part.mp4`), fin = path.join('seg', `${base}.mp4`);
        const code = await encodeFrames(
          ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', tmp],
          f0, f1, grabFrame(.95),
        );
        if (code !== 0) throw new Error(`ffmpeg failed on shot ${id} (exit ${code})`);
        fs.renameSync(tmp, fin);
        console.log('done shot', id, f1 - f0, 'frames');
      }
    } else {
      const outF = process.argv[3] || 'out_silent.mp4';
      const t0 = Date.now();
      const code = await encodeFrames(
        ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', outF],
        0, total, grabFrame(.95),
        f => { if (f % 100 === 0) console.log(`frame ${f}/${total} ${((Date.now() - t0) / 1000).toFixed(0)}s`); },
      );
      if (code !== 0) throw new Error(`ffmpeg failed (exit ${code})`);
    }
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e.message || e); process.exit(1); });
