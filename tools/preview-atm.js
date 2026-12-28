#!/usr/bin/env node
// Renders the cash machine (the plaza block and the spawned prop share it) from the game's own voxel builder and atmG(), no browser needed.
// usage: node tools/preview-atm.js [out.png]    (needs python3 + PIL)
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const lines=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8').split('\n'),out=process.argv[2]||'/tmp/atm.png';
const at=s=>{const i=lines.findIndex(l=>l.startsWith(s));if(i<0)throw new Error('could not find '+s);return i};
const ctx={CARVE:255,console,Math,Map,Set,Array,Object,String,Number,JSON,gcol:h=>h,gglow:h=>h};vm.createContext(ctx);
const g0=at('function G(){'),a=at('function atmModel(');
let b=a;while(!lines[b].startsWith('  return g}'))b++;
vm.runInContext(lines.filter(l=>/^(const|let) GK\b|^function GK\(/.test(l)).concat(lines.slice(g0,at('const VEH_GEN='))).join('\n')+'\n'+lines.slice(a,b+1).join('\n')+'\nthis.m=atmG().m;',ctx);
const vox=[...ctx.m].map(([k,c])=>[(k&1023)-512,(k>>10&1023)-512,(k>>20&1023)-512,c]);
console.log('voxels',vox.length);
cp.execFileSync('python3',['-c',`
import json,sys
from PIL import Image,ImageDraw
V=json.load(sys.stdin);S=14
def col(c,f):
    return tuple(int(int(c[i:i+2],16)*f) for i in (1,3,5))
im=Image.new('RGB',(760,560),(120,150,180));d=ImageDraw.Draw(im)
# front view, then a three-quarter view
for x,y,z,c in sorted(V,key=lambda v:v[2]):
    px,py=40+(x+8)*S,500-y*S;d.rectangle([px,py,px+S-1,py+S-1],fill=col(c,1))
def P(x,y,z):return (500+(x*.82+z*.57)*S*1.0,480-y*S+(-x*.2+z*.3)*S)
for x,y,z,c in sorted(V,key=lambda v:-v[0]*.57+v[2]*.82+v[1]*.01):
    for f,q in ((1,[(0,0,1),(1,0,1),(1,1,1),(0,1,1)]),(.72,[(0,0,0),(0,0,1),(0,1,1),(0,1,0)]),(1.0,[(0,1,0),(0,1,1),(1,1,1),(1,1,0)])):
        d.polygon([P(x+a,y+b,z+e) for a,b,e in q],fill=col(c,f))
im.save(sys.argv[1])
`,out],{input:JSON.stringify(vox)});
console.log('wrote',out);
