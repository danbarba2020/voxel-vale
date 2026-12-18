#!/usr/bin/env node
// Previews the Build tab (shape rail + block grid) without loading the game.
// It lifts the game's own pieces straight out of public/index.html: the palette, the shape box geometry (shBoxes / shapeItemModel),
// the voxel builder G(), BLOCK_CAT, and the real menu code and CSS. Only the icon renderer is swapped for a tiny isometric 2D one.
// usage: node tools/preview-build.js [out-prefix] [scene,scene,...]      scenes: top picked stairs doors special search searchboth hover
// Writes <prefix>_<scene>.png (needs python3 playwright with chromium) and <prefix>.html (the harness page).
const fs=require('fs'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const prefix=process.argv[2]||'/tmp/build',scenes=(process.argv[3]||'top,picked,stairs,doors,special,search,searchboth,hover').split(',');
const cut=(a,b,keepEnd)=>{const i=html.indexOf(a);if(i<0)throw new Error('missing start: '+a);const j=html.indexOf(b,i+a.length);if(j<0)throw new Error('missing end: '+b);return html.slice(i,keepEnd?html.indexOf('\n',j):j)};
const fn=name=>{const s=html.indexOf('function '+name+'(');if(s<0)throw new Error('no function '+name);let i=html.indexOf('{',s),d=0;for(;i<html.length;i++){if(html[i]==='{')d++;else if(html[i]==='}'){d--;if(!d)break}}return html.slice(s,i+1)};
const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
const tab=(html.match(/^\s*<div class="panel" id="tabBuild"[^\n]*$/m)||[''])[0];
if(!tab)throw new Error('could not find the #tabBuild markup');
const game=[
  cut('const COL=[null','function colorId(',true), // palette + colorId
  cut('const SH={SLAB:1','// work out the shape code for a placement'), // shape ids, shBoxes, shapeItemModel, shapedItem
  fn('G'),fn('packMapC'),
  cut('const BLOCK_CAT=[','// "64 red blocks"'), // catalog, blockItem
  cut('// pick a shape, then click any material','// ================= PREFAB LIBRARY') // the menu itself
].join('\n');
const stubs=`
const CARVE=255,gcol=h=>colorId(h),gglow=h=>colorIdGlow(h),tone=(h,f)=>h,$=id=>document.getElementById(id);
const get=()=>0,getRaw=()=>0,inB=()=>false,HLEAF=new Map(),DECOR=103,DECOR_T=104,SFX={play(){}},addItem=()=>{},renderInv=()=>{};
const oneVoxC=(id)=>({nx:1,ny:1,nz:1,grid:new Uint8Array([id]),list:[[0,0,0,id]],min:[0,0,0]});
const furnModel=id=>{const g=G();if(id===58||(id>=68&&id<=102))g.box(0,0,0,5,8,1,id);else g.box(0,0,0,6,6,6,id);return g.pack()};
const decorModel=()=>oneVoxC(30),doubleDoorModel=()=>furnModel(68),slidingDoubleModel=()=>furnModel(72),doorPairModel=()=>furnModel(58);
const PF={spawnpad:t=>{const g=G();g.box(0,0,0,7,1,7,colorId(CWS[(t.match(/red|blue|green|yellow|orange|purple|pink|white|black|cyan/)||['white'])[0]]));return{name:'Spawn',g,sc:1/16}}};
const CWS={red:'#d8352a',blue:'#2f5fd0',green:'#2f8a3a',yellow:'#f5d33f',orange:'#f08a24',purple:'#7d3cc8',pink:'#f28dc2',white:'#f4f4f4',black:'#24262c',cyan:'#2fb8c8'};
function makeIcon(md){ // tiny isometric painter standing in for the game's WebGL icon renderer
  const c=document.createElement('canvas');c.width=c.height=92;const x=c.getContext('2d'),L=md.list.slice();if(!L.length)return c.toDataURL();
  const px=v=>{const q=COL[v[3]]||[.8,.8,.8];return q},P=(a,b,cc)=>[(a-cc)*.866,(a+cc)*.5-b];
  let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;for(const v of L)for(const[dx,dy,dz]of[[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]]){const p=P(v[0]+dx,v[1]+dy,v[2]+dz);mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0]);mny=Math.min(mny,p[1]);mxy=Math.max(mxy,p[1])}
  const k=78/Math.max(mxx-mnx,mxy-mny),ox=46-(mnx+mxx)/2*k,oy=46-(mny+mxy)/2*k;
  L.sort((a,b)=>(a[0]+a[2]+a[1]*1.01)-(b[0]+b[2]+b[1]*1.01));
  const poly=(pts,col,f)=>{x.beginPath();pts.forEach((p,i)=>{const q=P(...p);i?x.lineTo(ox+q[0]*k,oy+q[1]*k):x.moveTo(ox+q[0]*k,oy+q[1]*k)});x.closePath();x.fillStyle='rgb('+col.map(v=>Math.round(Math.min(1,v*f)*255)).join(',')+')';x.fill()};
  for(const v of L){const[a,b,cc]=v,col=px(v);poly([[a,b+1,cc],[a+1,b+1,cc],[a+1,b+1,cc+1],[a,b+1,cc+1]],col,1.08);poly([[a,b,cc+1],[a+1,b,cc+1],[a+1,b+1,cc+1],[a,b+1,cc+1]],col,.82);poly([[a+1,b,cc],[a+1,b,cc+1],[a+1,b+1,cc+1],[a+1,b+1,cc]],col,.6)}
  return c.toDataURL();
}
`;
const page=`<!doctype html><meta charset="utf-8"><title>Build tab preview</title><style>${css}
html,body{background:#0b0f18;margin:0}#invUI{position:static!important;display:block!important;background:none!important;padding:16px;width:1180px}#invUI .invwrap{width:1148px;margin:0}</style>
<div id="invUI" style="--invH:600px"><div class="invwrap">${tab.replace(' hidden>','>')}</div></div>
<script>${stubs}\n${game}\nbuildCatalog();window.__ok=true;</script>`;
fs.writeFileSync(prefix+'.html',page);
const py=`
import sys,json
from playwright.sync_api import sync_playwright
prefix=${JSON.stringify(prefix)};scenes=${JSON.stringify(scenes)}
S={
 'top':"0",
 'picked':"(()=>{const t=[...document.querySelectorAll('.btile.shp')];t[1].pick.sel.value='c_red';t[1].pick.sel.dispatchEvent(new Event('change'));t[2].querySelectorAll('.barr')[1].dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));t[3].pick.sel.value='goldb';t[3].pick.sel.dispatchEvent(new Event('change'))})()",
 'stairs':"(()=>{const g=document.getElementById('buildGrid'),s=[...g.querySelectorAll('.bsec.lab')][1];g.scrollTop=s.offsetTop-g.offsetTop})()",
 'doors':"(()=>{const g=document.getElementById('buildGrid'),s=[...g.querySelectorAll('.bsec.lab')].find(s=>s.dataset.t==='Doors');g.scrollTop=s.offsetTop-g.offsetTop})()",
 'special':"(()=>{const g=document.getElementById('buildGrid'),s=[...g.querySelectorAll('.bsec.lab')].find(s=>s.dataset.t==='Special');g.scrollTop=s.offsetTop-g.offsetTop})()",
 'hover':"(()=>{const d=document.querySelector('.btile.shp');d.dispatchEvent(new MouseEvent('mouseenter'));pushRecent('granite',0);pushRecent('c_red',1)})()",
 'search':"(()=>{const i=document.getElementById('bgSearch');if(!i)return;i.value='red';i.dispatchEvent(new Event('input'))})()",
 'searchboth':"(()=>{const i=document.getElementById('bgSearch');if(!i)return;i.value='teal stairs';i.dispatchEvent(new Event('input'))})()",
}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']);pg=b.new_page(viewport={'width':1220,'height':680})
    pg.on('pageerror',lambda e:print('PAGEERROR',str(e)[:300]));pg.on('console',lambda m:m.type=='error' and print('CONSOLE',m.text[:200]))
    for sc in scenes:
        pg.goto('file://'+prefix+'.html');pg.wait_for_function('window.__ok===true',timeout=15000);pg.wait_for_timeout(250)
        pg.evaluate("document.getElementById('tabBuild').hidden=false")
        if sc in S:pg.evaluate(S[sc])
        pg.wait_for_timeout(500);pg.screenshot(path=prefix+'_'+sc+'.png',clip={'x':0,'y':0,'width':1220,'height':680});print('wrote',prefix+'_'+sc+'.png')
    b.close()
`;
cp.execFileSync('python3',['-c',py],{stdio:'inherit'});
