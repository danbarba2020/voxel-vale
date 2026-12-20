#!/usr/bin/env node
// Renders a furniture block (crate 45, barrel 46, table 39 ...) straight from the game's own furnModel() in public/index.html, no browser needed,
// and checks it against the 8x8x8 voxel block it lives in. Two of them stacked should touch with no gap.
// usage: node tools/preview-furn.js <id> [out-prefix]    e.g. node tools/preview-furn.js 45 /tmp/crate     (needs python3 + PIL)
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8'),lines=html.split('\n');
const id=+(process.argv[2]||45),prefix=process.argv[3]||'/tmp/furn_'+id;
const a=lines.findIndex(l=>l.startsWith('function G(){')),b=lines.findIndex(l=>l.startsWith('const VEH_GEN='));
const start=html.indexOf('function furnModel(');if(a<0||b<0||start<0)throw new Error('could not find the voxel builder or furnModel');
let i=html.indexOf('{',start),d=0;for(;i<html.length;i++){if(html[i]==='{')d++;else if(html[i]==='}'){d--;if(!d)break}}
const ctx={CARVE:255,console,Math,Map,Set,Array,Object,String,Number,JSON,gcol:h=>String(h||'#cccccc').toLowerCase(),gglow:h=>'*'+String(h||'#fff4c2').toLowerCase(),tone:(h,f)=>h,
  FW:'#b08048',FWD:'#7a5028',FWL:'#c99a5e',HLEAF:new Map(),DECOR:-1,DECOR_T:-2,decorModel:()=>null,doorLeaf(){}};
vm.createContext(ctx);
vm.runInContext(lines.slice(a,b).join('\n')+'\n'+html.slice(start,i+1)+'\nthis.gen=furnModel;',ctx);
const md=ctx.gen(id,0),vox=md.list;if(!vox||!vox.length)throw new Error('furnModel('+id+') made nothing');
const mn=[0,1,2].map(k=>Math.min(...vox.map(v=>v[k]))),mx=[0,1,2].map(k=>Math.max(...vox.map(v=>v[k])));
console.log('furnModel',id,'voxels',vox.length,'bounds',mn,mx,'size',mx.map((v,k)=>v-mn[k]+1),'(a full block is 8x8x8)');
const full=mx.every((v,k)=>v-mn[k]===7);console.log(full?'OK: fills its block, a second one stacked on top touches it':'NOTE: smaller than the block, stacked copies will leave a gap or look off-centre');
fs.writeFileSync(prefix+'.json',JSON.stringify({mn,mx,vox}));
cp.execSync('python3 -',{input:`
import json
from PIL import Image
d=json.load(open('${prefix}.json'));mn=d['mn'];mx=d['mx'];vox=d['vox'];S=14
def col(c):
    c=str(c).lstrip('*');return tuple(int(c[i:i+2],16) for i in (1,3,5))
W=8;H=16;im=Image.new('RGB',(W*S,H*S),(60,60,64))   # front view, two blocks stacked: block 0 at the bottom, block 1 above it
best={}
for v in vox:
    k=(v[0],v[1])
    if k not in best or v[2]>best[k][0]:best[k]=(v[2],v[3])
for lvl in (0,1):
    for (x,y),(z,c) in best.items():
        px=(x-(-4))*S;py=(H-1-(y+lvl*8))*S
        if 0<=px<W*S and 0<=py<H*S:im.paste(col(c),(px,py,px+S,py+S))
im.save('${prefix}_stack.png')`});
console.log('wrote',prefix+'_stack.png');
