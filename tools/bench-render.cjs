// Local, fixed-camera render comparison. Run check.js --boot first to install
// the test dependencies, then node tools/bench-render.cjs.
// Set CHROME to a Chromium executable if Playwright's browser is unavailable.
const fs=require('fs'),path=require('path'),os=require('os'),http=require('http');
const dir=path.join(os.homedir(),'.cache/blockwise-check/node_modules');
const req=m=>require(path.join(dir,m));
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8').replace(/\r\n/g,'\n');
const anchor='\nloadingOn();\n(async()=>{';
if(!html.includes(anchor))throw Error('Game startup anchor not found');
const page=html.replace('let seed=Math.floor(Math.random()*1e9),forcedMode=null','let seed=4242,forcedMode="city"')
  .replace(anchor,'\nwindow.__bench=s=>eval(s);'+anchor);
const lib={
  'three.min.js':'three/build/three.min.js','cannon-es.js':'cannon-es/dist/cannon-es.js',
  'peerjs.min.js':'peerjs/dist/peerjs.min.js','CSS3DRenderer.js':'three/examples/js/renderers/CSS3DRenderer.js'
};
const server=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(page)});
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.ceil(a.length*p)-1)];
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try{
    browser=await req('playwright-core').chromium.launch({executablePath:process.env.CHROME||undefined,
      args:['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
    const pg=await browser.newPage({viewport:{width:960,height:540}});
    const errors=[];pg.on('pageerror',e=>errors.push(e.message));
    pg.on('console',m=>{if(m.type()==='error'&&/THREE.WebGLProgram|Shader Error|GL_INVALID/.test(m.text()))errors.push(m.text())});
    const url='http://127.0.0.1:'+server.address().port+'/';
    await pg.route('**/*',r=>{const u=r.request().url().split('?')[0];if(u===url)return r.continue();
      for(const k in lib)if(u.endsWith(k))return r.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(dir,lib[k]))});
      return r.abort()});
    const D=s=>pg.evaluate(s=>window.__bench(s),s);
    await pg.goto(url);await pg.waitForFunction('typeof window.__bench==="function"',null,{timeout:60000});
    await pg.waitForFunction('window.__bench("typeof menuOpen!==\'undefined\'&&!WBUSY&&!PREWARM")',null,{timeout:240000});
    await D('closeMenu();1');await pg.waitForFunction('window.__bench("WREADY&&!menuOpen&&!WBUSY&&!PREWARM")',null,{timeout:240000});
    if(!await D('RAYT.ok'))throw Error('WebGL2 unavailable');
    await D('raySet(1);1');await pg.waitForFunction('window.__bench("RAYT.ready")',null,{timeout:120000});
    // Freeze simulation and camera so each mode sees the same scene.
    await D('WREADY=false;1');
    const results=[];
    for(const mode of ['full','half','off','half','full']){
      const r=await D(`(()=>{
        RAYT.on=${mode==='off'?0:1};RAYT.quality='${mode==='off'?'full':mode}';
        const gl=renderer.getContext(),cpu=[],wall=[];
        for(let i=0;i<3;i++){drawFrame();gl.finish()}
        for(let i=0;i<10;i++){const t=performance.now();drawFrame();const u=performance.now();gl.finish();
          cpu.push(u-t);wall.push(performance.now()-t)}
        return {cpu,wall,draws:renderer.info.render.calls}
      })()`);
      results.push({mode,cpuP50:percentile(r.cpu,.5).toFixed(2),wallP50:percentile(r.wall,.5).toFixed(2),
        wallP95:percentile(r.wall,.95).toFixed(2),draws:r.draws});
    }
    if(errors.length)throw Error(errors.join('\n'));
    console.log(JSON.stringify({note:'Fixed camera, local browser; wall time includes gl.finish(). Hardware dependent.',results},null,2));
  }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
