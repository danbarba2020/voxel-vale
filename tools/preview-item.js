#!/usr/bin/env node
// Renders a hand-held / throwable item model straight from the game's own generator function (public/index.html), no browser needed.
// usage: node tools/preview-item.js <generatorName> [out-prefix]   e.g. node tools/preview-item.js genNuke /tmp/nuke
// Works for any zero-argument model generator that uses G() and returns g.pack() (genNuke). Writes <prefix>_top.png, _side.png and _front.png (needs python3 + PIL).
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const lines=html.split('\n');
const name=process.argv[2]||'genNuke',prefix=process.argv[3]||'/tmp/item_'+name;
const a=lines.findIndex(l=>l.startsWith('function G(){')),b=lines.findIndex(l=>l.startsWith('const VEH_GEN='));
if(a<0||b<0)throw new Error('could not find the voxel builder block');
const start=html.indexOf('function '+name+'(');if(start<0)throw new Error('no function '+name);
let i=html.indexOf('{',start),d=0;for(;i<html.length;i++){if(html[i]==='{')d++;else if(html[i]==='}'){d--;if(!d)break}}
const fsrc=html.slice(start,i+1);
const ctx={CARVE:255,console,Math,Map,Set,Array,Object,String,Number,JSON,gcol:h=>String(h||'#cccccc').toLowerCase(),gglow:h=>'*'+String(h||'#fff4c2').toLowerCase(),
  tone:(h,f)=>h};
vm.createContext(ctx);
vm.runInContext(lines.slice(a,b).join('\n')+'\n'+fsrc+'\nthis.gen='+name+';',ctx);
const md=ctx.gen(),vox=md.list;const mn=[0,0,0],mx=[md.nx-1,md.ny-1,md.nz-1]; // the game's packMapC moves the model to start at 0
console.log(name,'voxels',vox.length,'bounds',mn,mx,'size',mx.map((v,k)=>v-mn[k]+1));
fs.writeFileSync(prefix+'.json',JSON.stringify({mn,mx,vox}));
const py=`
import json
from PIL import Image
d=json.load(open('${prefix}.json'));mn=d['mn'];mx=d['mx'];vox=d['vox']
S=14
def col(c):
    c=str(c).lstrip('*');return tuple(int(c[i:i+2],16) for i in (1,3,5))
def view(ax,up,depth,flipx,name):
    W=mx[ax]-mn[ax]+1;H=mx[up]-mn[up]+1;best={}
    for v in vox:
        k=(v[ax],v[up])
        if k not in best or (v[depth]>best[k][0]):best[k]=(v[depth],v[3])
    im=Image.new('RGB',(W*S,H*S),(60,60,64))
    for (a,u),(dep,c) in best.items():
        px=((mx[ax]-a) if flipx else (a-mn[ax]))*S;py=(mx[up]-u)*S;im.paste(col(c),(px,py,px+S,py+S))
    im.save('${prefix}_'+name+'.png')
view(0,2,1,True,'top')      # x across, z up the screen (looking down, highest y wins)
view(2,1,0,True,'side')     # z across, y up
view(0,1,2,True,'front')    # x across, y up
`;
cp.execSync('python3 -',{input:py});console.log('wrote',prefix+'_top.png',prefix+'_side.png',prefix+'_front.png');
