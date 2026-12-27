#!/usr/bin/env node
// Previews a building/structure generator without loading the game: lifts the palette, G()/GB(), packMapC, rotateMd and the
// real block-shape geometry (shBoxes, rotB, shConn) straight out of public/index.html and paints every box isometrically.
// usage: node tools/preview-structure.js <generatorName> [out-prefix] [angles e.g. 0,1,2,3] [text passed to the generator] [cutaway]
//   cutaway looks inside: comma-separated limits on the model's own coordinates, e.g. ymax=8,z=44-81,x=8-24 (drops the roof and crops to one wing)
//   e.g. node tools/preview-structure.js genBazaar /tmp/bazaar 0,2
// Writes <prefix>_<angle>.png (needs python3 playwright with chromium) and prints the model size and any md.vend spots.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const name=process.argv[2]||'genBazaar',prefix=process.argv[3]||'/tmp/struct_'+name,angles=(process.argv[4]||'0,2').split(',').map(Number),text=process.argv[5]||'',cutaway=Object.fromEntries((process.argv[6]||'').split(',').filter(Boolean).map(q=>{const[k,v]=q.split('=');return[k,v.split('-').map(Number)]}));
const cut=(a,b,keepEnd)=>{const i=html.indexOf(a);if(i<0)throw new Error('missing start: '+a);const j=html.indexOf(b,i+a.length);if(j<0)throw new Error('missing end: '+b);return html.slice(i,keepEnd?html.indexOf('\n',j):j)};
const fn=n=>{const s=html.indexOf('function '+n+'(');if(s<0)throw new Error('no function '+n);let i=html.indexOf('(',s),pd=0;for(;i<html.length;i++){if(html[i]==='(')pd++;else if(html[i]===')'&&!--pd)break}i=html.indexOf('{',i);let d=0;for(;i<html.length;i++){if(html[i]==='{')d++;else if(html[i]==='}'){d--;if(!d)break}}return html.slice(s,i+1)}; // (skips a parameter list that itself has braces)
const gk=html.match(/^const GK=.*(?:\n(?!function|const|let|var|\/\/).*)*/m);
const head=[gk?gk[0]:'',cut('const COL=[null','function colorId(',true),fn('colorIdGlow'),(html.match(/^const DEC=\{.*$/m)||[''])[0],(html.match(/const RD_C=\{[^;]*?\};/)||[''])[0],(html.match(/^const DECT=\{.*$/m)||[''])[0],(html.match(/^const rideBooth=.*$/m)||[''])[0],(html.match(/^const cOf=.*$/m)||[''])[0].replace(/cOf=[^,]*,/,''),cut('const SH={SLAB:1','// work out the shape code for a placement')];
// pull in the top-level helpers the generator calls (e.g. lux(), venueFence()), a few levels deep and only at real call sites, so any generator previews
const allFns=new Set([...html.matchAll(/^function (\w+)\(/gm)].map(m=>m[1])),have=new Set(['G','packMapC','GB','rotateMd','boxer']),order=['G','packMapC','GB','rotateMd','boxer'].map(fn),todo=[[name,0]];
const stubbed=new Set(['tone','partColors','bodyColorWords','inB','get','getRaw','shGet','boxesOf','render','gcol','gglow','I']); // defined by the harness below
while(todo.length){const[n,dep]=todo.shift();if(have.has(n)||stubbed.has(n)||!allFns.has(n)||head.some(h=>h.includes('function '+n+'(')))continue;have.add(n);const src=fn(n);order.push(src);
  const local=w=>new RegExp('(?:^|[\\s,;({])'+w+'\\s*=\\s*(?:\\(|[A-Za-z_$][\\w$]*\\s*=>|function)').test(src)||new RegExp('(?:const|let|var)\\s+'+w+'\\b').test(src); // a helper the generator defines itself (e.g. its own rail()) shadows the game's
  if(dep<3)for(const m of src.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)){const w=m[1];if(allFns.has(w)&&!have.has(w)&&!local(w))todo.push([w,dep+1])}}
const game=head.concat(order).join('\n');
const stubs=`
const CARVE=255,pc_=h=>colorId(h),gcol=h=>colorId(h),glassCol=h=>colorId(h),gglow=h=>colorIdGlow(h),tone=(h,f)=>{const n=parseInt(String(h).slice(1),16);let r=n>>16&255,g=n>>8&255,b=n&255;const k=v=>Math.round(Math.max(0,Math.min(255,f>1?v+(255-v)*Math.min(1,f-1):v*f)));return'#'+[r,g,b].map(k).map(v=>v.toString(16).padStart(2,'0')).join('')};
const partColors=()=>({}),bodyColorWords=()=>[],W=4096,D=4096,H=256,CS=16,NCX=256,I=(x,y,z)=>0,inB=()=>true,LEAF=new Set(),NONSOLID=new Set([38]),HLEAF=new Map(),DECOR=103,DECOR_T=104,undoRec=null,MP={},editsOn=false;
let MODEL=new Map(),MSH=new Map();
`;
const tail=`
// the model is the world: shapes connect to what is next to them in the model
function get(x,y,z){return MODEL.get(x+','+y+','+z)||0}function getRaw(x,y,z){return get(x,y,z)}function shGet(x,y,z){return MSH.get(x+','+y+','+z)||0}
// furniture stands in as rough boxes (sixteenths) so the layout reads
const FBOX={39:[[1,13,1,15,16,15],[2,0,2,4,13,4],[12,0,12,14,13,14],[2,0,12,4,13,14],[12,0,2,14,13,4]],40:[[3,0,3,13,8,13],[3,8,11,13,18,13]],41:[[0,0,0,16,15,16]],42:[[0,0,2,16,16,14]],44:[[1,5,3,15,8,13],[2,0,4,4,5,12],[12,0,4,14,5,12]],
  45:[[1,0,1,15,14,15]],46:[[2,0,2,14,15,14]],48:[[4,0,4,12,7,12],[3,7,3,13,14,13]],63:[[7,0,7,9,60,9],[5,58,5,11,64,11]],36:[[0,0,0,16,9,16]],57:[[6,0,6,10,16,10]]};
function boxesOf(md){const out=[];MODEL=new Map();MSH=new Map();for(const v of md.list){if(v[3]===CARVE)continue;MODEL.set(v[0]+','+v[1]+','+v[2],v[3]);if(v[5])MSH.set(v[0]+','+v[1]+','+v[2],v[5])}
  for(const v of md.list){const[x,y,z,id]=v;if(id===CARVE)continue;const col=COL[id]||[.8,.8,.8],glow=GLOW.has(id);let bx;
    if(v[5])bx=shBoxes(v[5],x,y,z,false);else if(FURN.has(id))bx=(FBOX[id]||[[2,0,2,14,14,14]]).map(b=>rotB(b,(v[4]||0)&3));else if(id===38)bx=[[0,0,0,16,14,16]];else bx=[[0,0,0,16,16,16]];
    for(const b of bx)out.push({b:[x+b[0]/16,y+b[1]/16,z+b[2]/16,x+b[3]/16,y+b[4]/16,z+b[5]/16],col,glow,water:id===38})}for(let i=0;i<TRACK.length;i+=4){const[p,q,r]=TRACK[i];out.push({track:1,b:[p-.2,q-.15,r-.2,p+.2,q,r+.2],col:[.9,.15,.1]})}return out}
// blocks standing where the cars and riders go: within .9 of the line and up to 1.8 above it
function inWay(md){const hits=new Set();if(TRACK.length)for(const o of boxesOf(md)){if(o.track)continue;const[a0,b0,c0,a1,b1,c1]=o.b;if(b1<=1)continue;if(TRACK.some(([x,y,z])=>Math.hypot(Math.max(a0-x,0,x-a1),Math.max(c0-z,0,z-c1))<.9&&b1>y+.05&&b0<y+1.8))hits.add(Math.floor(a0)+','+Math.floor(b0)+','+Math.floor(c0))}return[...hits]}
function render(md,ang){const c=document.createElement('canvas');c.width=1400;c.height=1100;const x=c.getContext('2d');x.fillStyle='#1b2232';x.fillRect(0,0,c.width,c.height);
  let L=boxesOf(rotateMd(md,ang));const P=(a,b,cc)=>[(a-cc)*.866,(a+cc)*.5-b];
  let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;for(const o of L){const[a0,b0,c0,a1,b1,c1]=o.b;for(const[a,b,cc]of[[a0,b0,c0],[a1,b1,c1],[a1,b0,c0],[a0,b0,c1],[a0,b1,c0],[a1,b1,c0]]){const p=P(a,b,cc);mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0]);mny=Math.min(mny,p[1]);mxy=Math.max(mxy,p[1])}}
  const k=Math.min(1340/(mxx-mnx),1040/(mxy-mny)),ox=700-(mnx+mxx)/2*k,oy=550-(mny+mxy)/2*k;
  L.sort((p,q)=>(p.b[0]+p.b[3]+p.b[2]+p.b[5]+(p.b[1]+p.b[4])*1.01)-(q.b[0]+q.b[3]+q.b[2]+q.b[5]+(q.b[1]+q.b[4])*1.01));
  const poly=(pts,col,f,al)=>{x.beginPath();pts.forEach((p,i)=>{const q=P(...p);i?x.lineTo(ox+q[0]*k,oy+q[1]*k):x.moveTo(ox+q[0]*k,oy+q[1]*k)});x.closePath();x.fillStyle='rgba('+col.map(v=>Math.round(Math.min(1,v*f)*255)).join(',')+','+(al||1)+')';x.fill();x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=.6;x.stroke()};
  for(const o of L){const[a0,b0,c0,a1,b1,c1]=o.b,g=o.glow?1.25:1,al=o.water?.75:1;
    poly([[a0,b1,c0],[a1,b1,c0],[a1,b1,c1],[a0,b1,c1]],o.col,1.08*g,al);poly([[a0,b0,c1],[a1,b0,c1],[a1,b1,c1],[a0,b1,c1]],o.col,.82*g,al);poly([[a1,b0,c0],[a1,b0,c1],[a1,b1,c1],[a1,b1,c0]],o.col,.62*g,al)}
  // vendor spots
  const rm=rotateMd(md,ang);for(const v of rm.vend||[]){const p=P(v.x,1,v.z);x.fillStyle={food:'#ff5a5a',trade:'#5ab8ff',buy:'#ffd23f'}[v.kind]||'#fff';x.beginPath();x.arc(ox+p[0]*k,oy+p[1]*k,7,0,7);x.fill();
    const q=P(v.x+v.dx*1.2,1,v.z+v.dz*1.2);x.strokeStyle=x.fillStyle;x.lineWidth=3;x.beginPath();x.moveTo(ox+p[0]*k,oy+p[1]*k);x.lineTo(ox+q[0]*k,oy+q[1]*k);x.stroke()}
  return c.toDataURL()}
const MD=${name}(${JSON.stringify(text)});{const Q=${JSON.stringify(cutaway)};MD.list=MD.list.filter(v=>(!Q.ymax||v[1]<=Q.ymax[0])&&(!Q.z||v[2]>=Q.z[0]&&v[2]<=Q.z[1])&&(!Q.x||v[0]>=Q.x[0]&&v[0]<=Q.x[1]))}window.__info={nx:MD.nx,ny:MD.ny,nz:MD.nz,n:MD.list.length,vend:MD.vend||null,inWay:inWay(MD)};window.__shots={};for(const a of ${JSON.stringify(angles)})window.__shots[a]=render(MD,a);window.__ok=true;
`;
// the roller coaster's line is laid at run time, so it's lifted too: drawn over the model, and anything in the train's way is listed (needs npm i three@0.128)
let TRACK=[];if(name==='genCoaster'){const THREE=require('three');TRACK=eval('(()=>{let RCT=null;'+fn('rcTrack')+';return rcTrack()})()').P.map(p=>[p.x,p.y,p.z])}
const page=`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#1b2232"><script>const TRACK=${JSON.stringify(TRACK)};\n${stubs}\n${game}\n${tail}</script>`;
fs.writeFileSync(prefix+'.html',page);
const py=`
import json,base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']);pg=b.new_page()
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:400]))
    pg.goto('file://'+${JSON.stringify(prefix)}+'.html');pg.wait_for_function('window.__ok===true',timeout=30000)
    print(json.dumps(pg.evaluate('window.__info')))
    for a,u in pg.evaluate('window.__shots').items():
        f=${JSON.stringify(prefix)}+'_'+a+'.png';open(f,'wb').write(base64.b64decode(u.split(',')[1]));print('wrote',f)
    b.close()
`;
cp.execFileSync('python3',['-c',py],{stdio:'inherit'});
