// Run before every push:  node tools/check.js          (about 10 seconds: syntax, names that don't exist, dead branches, version bump)
//                         node tools/check.js --boot   (also starts the game headless and does a full save and restore, about a minute)
// Installs what it needs into ~/.cache/blockwise-check the first time. Exits 1 if anything is wrong.
const fs=require('fs'),os=require('os'),path=require('path'),cp=require('child_process'),http=require('http');
const ROOT=path.join(__dirname,'..'),PAGE=path.join(ROOT,'public/index.html'),DIR=path.join(os.homedir(),'.cache/blockwise-check'),boot=process.argv.includes('--boot');
fs.mkdirSync(DIR,{recursive:true});
const has=m=>fs.existsSync(path.join(DIR,'node_modules',m)),need=['eslint@8',...(boot?['three@0.128.0','cannon-es@0.20.0','peerjs@1.5.5','playwright-core']:[])].filter(p=>!has(p.replace(/@[\d.]+$/,'')));
if(need.length){console.log('installing '+need.join(' '));if(!fs.existsSync(DIR+'/package.json'))fs.writeFileSync(DIR+'/package.json','{"private":true}');cp.execSync('npm i --no-audit --no-fund '+need.join(' '),{cwd:DIR,stdio:'pipe'})}
// 0. the loading pictures are kept by browsers for a day, so their address carries a stamp of what's in them
{const M=path.join(ROOT,'public/menu'),h=require('crypto').createHash('sha1');for(const f of fs.readdirSync(M).filter(f=>f.startsWith('l-')).sort())h.update(f).update(fs.readFileSync(path.join(M,f)));const v="var LPV='?"+h.digest('hex').slice(0,8)+"'",p=fs.readFileSync(PAGE,'utf8'),q=p.replace(/var LPV='[^']*'/,v);if(q!==p){fs.writeFileSync(PAGE,q);console.log('loading pictures stamped')}}
const req=m=>require(path.join(DIR,'node_modules',m)),errs=[],html=fs.readFileSync(PAGE,'utf8');

// 1. syntax and scope
const {ESLint}=req('eslint'),rules={'no-undef':2,'no-const-assign':2,'no-dupe-args':2,'no-dupe-else-if':2,'no-duplicate-case':2,'use-isnan':2,'valid-typeof':2,'no-unsafe-negation':2};
const lint=es=>new ESLint({useEslintrc:false,cwd:DIR,allowInlineConfig:false,overrideConfig:{env:{browser:true,es2022:true,node:es},globals:{THREE:'readonly',Peer:'readonly',HTMLRewriter:'readonly',LPV:'readonly'},parserOptions:{ecmaVersion:2022,sourceType:'module'},rules}});
async function code(name,src,line,node){for(const r of await lint(node).lintText(src))for(const m of r.messages)if(m.severity===2)errs.push(name+':'+(m.line+line)+' '+m.message)}
async function statics(){
  const re=/<script([^>]*)>([\s\S]*?)<\/script>/g;let m;while(m=re.exec(html))if(m[2].trim())await code('public/index.html',m[2],html.slice(0,m.index+m[0].indexOf('>')+1).split('\n').length-1,false);
  const api=path.join(ROOT,'functions/api');for(const f of fs.readdirSync(api))if(f.endsWith('.js'))await code('functions/api/'+f,fs.readFileSync(path.join(api,f),'utf8'),0,true);
  // a building or model generator nothing uses any more means its entry in a table was deleted by accident
  for(const[,n]of html.matchAll(/^function (gen[A-Z]\w*)/gm))if(html.match(new RegExp('\\b'+n+'\\b','g')).length<2)errs.push('nothing uses '+n+': was its table entry removed?');
  // 2. version bump
  const v=t=>+(/class="lver">v1\.(\d+)/.exec(t)||[])[1];if(!v(html))errs.push('no version number in public/index.html');
  try{const old=cp.execSync('git show origin/main:public/index.html',{cwd:ROOT,maxBuffer:5e7,stdio:['ignore','pipe','ignore']}).toString();if(old!==html&&v(html)<=v(old))errs.push('version not bumped: still v1.'+v(html))}catch(e){}}

// 3. start it, then save and restore
async function run(){
  const lib=f=>fs.readFileSync(path.join(DIR,'node_modules',f)),MAP={'three.min.js':'three/build/three.min.js','cannon-es.js':'cannon-es/dist/cannon-es.js','peerjs.min.js':'peerjs/dist/peerjs.min.js','CSS3DRenderer.js':'three/examples/js/renderers/CSS3DRenderer.js'};
  const a="\nloadingOn();\n(async()=>{",b='let seed=Math.floor(Math.random()*1e9),forcedMode=null';
  const pageHtml=html.replace(/\r\n/g,'\n');
  if(!pageHtml.includes(a)||!pageHtml.includes(b)){errs.push('boot test: start-up code has moved, update tools/check.js');return}
  const page=pageHtml.replace(b,'let seed=4242,forcedMode="plains"').replace(a,'\nwindow.__dbg=s=>eval(s);'+a);
  const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(page)}).listen(0,'127.0.0.1');await new Promise(r=>srv.once('listening',r));
  const pw='/opt/pw-browsers/chromium',exe=process.env.CHROME||(fs.existsSync(pw)&&fs.statSync(pw).isFile()?pw:undefined),br=await req('playwright-core').chromium.launch({executablePath:exe,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{const pg=await br.newPage({viewport:{width:480,height:270}}),url='http://127.0.0.1:'+srv.address().port+'/';
    pg.on('pageerror',e=>errs.push('boot: '+String(e.message).slice(0,200)));
    pg.on('console',m=>{const t=m.text();if(m.type()==='error'&&/(Reference|Type|Range|Syntax)Error|THREE.WebGLProgram|Shader Error|GL_INVALID/.test(t))errs.push('boot: '+t.slice(0,240))});
    await pg.route('**/*',r=>{const u=r.request().url().split('?')[0];if(u===url)return r.continue();for(const k in MAP)if(u.endsWith(k))return r.fulfill({contentType:'application/javascript',body:lib(MAP[k])});return r.abort()});
    const D=s=>pg.evaluate(s=>window.__dbg(s),s);
    await pg.goto(url);await pg.waitForFunction('typeof window.__dbg==="function"',null,{timeout:60000});
    await pg.waitForFunction('window.__dbg("typeof menuOpen!==\'undefined\'&&!WBUSY&&!PREWARM")',null,{timeout:240000});if(await D('WREADY'))errs.push('boot: the title menu built a world before Play was pressed');await D('closeMenu();1');await pg.waitForFunction('window.__dbg("WREADY&&!menuOpen&&!WBUSY&&!PREWARM")',null,{timeout:240000});await pg.waitForTimeout(4000);
    // Compile both ray quality paths on WebGL2, including a small grid patch.
    if(await D('RAYT.ok')){
      await D("RAYT.quality='half';raySet(1);dbgSet(1);DBG.drawN=59;1");
      await pg.waitForFunction('window.__dbg("RAYT.ready")',null,{timeout:120000});
      await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await D("rayMark(I(Math.floor(P.pos.x),Math.max(0,Math.min(95,Math.floor(P.pos.y))),Math.floor(P.pos.z)));1");
      await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await D("RAYT.quality='full';1");
      await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await D('raySet(0);dbgSet(0);1');
    }
    // Exercise the snow shader and its track texture on the actual renderer.
    await D('window.__snow0=[SNOWU.value,SNOWD.v];SNOWU.value=1;SNOWD.v=.3;snowTick(1/60,false);1');
    await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await D('SNOWU.value=window.__snow0[0];SNOWD.v=window.__snow0[1];if(SNM)SNM.visible=false;1');
    const r=await D(`(()=>{addItem({name:'Trophy',type:'misc',count:1,model:IT.trophy('').g.pack()});spawnPropFromText('a chair',P.pos.x+3,P.pos.y,P.pos.z,true);spawnVehicle(detectVehicle('tank'));
      const cnt=()=>[inv.filter(Boolean).length,dyn.filter(e=>!e.veh&&e.saveT).length,dyn.filter(e=>e.veh).length].join(),s=structuredClone(snapshotWorld('check')),was=cnt();
      inv.fill(null);for(const e of[...dyn]){if(e.m)scene.remove(e.m);try{world.removeBody(e.b)}catch(x){}}dyn.length=0;restoreGear(s);restoreEnts(s);window.__cnt=cnt;return was})()`);
    let now='';for(let i=0;i<10&&now!==r;i++){await pg.waitForTimeout(1500);now=await D('window.__cnt()')}
    if(now!==r)errs.push('save and restore: had items,props,vehicles '+r+' but got back '+now)
  }catch(e){errs.push('boot: '+String(e.message||e).slice(0,400))}finally{await br.close().catch(()=>{});srv.close()}}
(async()=>{await statics();if(boot&&!errs.length)await run();if(errs.length){console.log([...new Set(errs)].slice(0,40).join('\n'));console.log('\nNOT OK: '+errs.length+' problem'+(errs.length>1?'s':''));process.exit(1)}console.log('OK')})();
