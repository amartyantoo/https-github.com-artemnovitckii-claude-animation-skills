// Capture the native low-poly compositor. Sample times are the same as HyperFrames.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const [project,mode,out,duration]=process.argv.slice(2);
const root=resolve(project);
const mime={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2'};
const server=createServer(async (req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://127.0.0.1').pathname);
  if(!path.startsWith(root+sep)){res.writeHead(403).end();return;}
  try {
    const bytes=await readFile(path);
    res.writeHead(200,{'content-type':mime[extname(path)]??'application/octet-stream'}).end(bytes);
  } catch {res.writeHead(404).end();}
}).listen(0,'127.0.0.1');
await once(server,'listening');
let browser,encoder;
try {
  browser=await chromium.launch({
    ...(process.env.CHROME?{executablePath:process.env.CHROME}:{}),
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
  });
  const page=await browser.newPage({viewport:{width:1080,height:1920}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  await page.waitForFunction(()=>window.renderAt || false,null,{timeout:15000}).catch(error=>{
    throw new Error([...errors,error.message].join('\n'));
  });
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  const frame=async t=>{
    await page.evaluate(t=>window.renderAt(t),t);
    if(errors.length) throw new Error(errors.join('\n'));
    return page.screenshot({type:'png'});
  };
  if(mode==='stills'){
    const dir=resolve(root,'stills');
    await mkdir(dir,{recursive:true});
    for(const t of out.split(',').map(Number))
      await writeFile(resolve(dir,`t_${t.toFixed(2)}.png`),await frame(t));
  } else {
    encoder=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-c:v','png','-i','-',
      '-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});
    const exit=once(encoder,'close');
    for(let n=0;n<Number(duration)*30;n++){
      if(!encoder.stdin.write(await frame(n/30))) await once(encoder.stdin,'drain');
      if(n%60===0) console.log('PS1 frame',n);
    }
    encoder.stdin.end();
    if((await exit)[0]!==0) throw new Error('PS1 video encoder failed');
  }
} finally {
  if(encoder?.exitCode===null) encoder.kill();
  await browser?.close();
  server.close();
}
