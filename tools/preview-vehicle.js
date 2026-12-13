#!/usr/bin/env node
// Renders a vehicle straight from the game's own generator code (public/index.html), no browser needed.
// usage: node tools/preview-vehicle.js <variant> [out.ppm-prefix]   e.g. node tools/preview-vehicle.js pickup /tmp/pickup
// Writes <prefix>_top.png and <prefix>_side.png (needs python3 + PIL for the PNG step) and prints a layer dump of the bed.
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const lines=html.split('\n');
const a=lines.findIndex(l=>l.startsWith('function G(){')),b=lines.findIndex(l=>l.startsWith('const VEH_GEN='));
if(a<0||b<0)throw new Error('could not find the generator block');
const src=lines.slice(a,b).join('\n');
const ctx={CARVE:255,console,Math,Map,Set,Array,Object,String,Number,JSON,Uint8Array,Uint16Array,Int32Array,
  gcol:h=>String(h||'#cccccc').toLowerCase(),gglow:h=>'*'+String(h||'#fff4c2').toLowerCase(), // colours stay as hex strings (glow marked with *)
  tone:(h,f)=>{const n=parseInt(h.slice(1),16);let r=n>>16&255,g=n>>8&255,bl=n&255;if(f>1){const k=Math.min(1,f-1);r+=(255-r)*k;g+=(255-g)*k;bl+=(255-bl)*k}else{r*=f;g*=f;bl*=f}return'#'+[r,g,bl].map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('')},
  packMapC:m=>({list:[...m.entries()].map(([k,c])=>k.split(',').map(Number).concat([c]))}),packMap:m=>({list:[...m.entries()].map(([k,c])=>k.split(',').map(Number).concat([c]))})};
vm.createContext(ctx);
// the block between G() and VEH_GEN uses gcol/tone at load time only inside functions, so it evaluates cleanly
vm.runInContext(src.replace(/^function G\(\)/m,'function G()')+'\nthis.genCar=genCar;this.CAR_TYPES=CAR_TYPES;',ctx);
const variant=process.argv[2]||'pickup',prefix=process.argv[3]||'/tmp/veh_'+variant;
const st={type:'car',variant,colors:['#1f9a8a','#f2f2f2','#2a2d33'],_wheels:null};
const stW=Object.assign({},st,{_wheels:[]}); // like spawnVehicle: wheels are recorded separately and drawn as their own meshes
const md=ctx.genCar(stW);
// the game draws the recorded wheels with gWheel into the same grid only when _wheels is null; do that here so they show up
const stFull=Object.assign({},st);const mdFull=ctx.genCar(stFull);
const vox=mdFull.list;let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const v of vox)for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],v[i]);mx[i]=Math.max(mx[i],v[i])}
const T=ctx.CAR_TYPES[variant];
console.log(variant,'voxels',vox.length,'bounds',mn,mx,'ride',T.ride,'belt',T.belt);
if(T.bed){const z0=Math.round(T.bed[0]*(T.L-1))+1,z1=Math.round(T.bed[1]*(T.L-1))-1;
  console.log('bed z',z0,'..',z1,'floor y',T.ride+1);
  const off=mdFull.min||[0,0,0],has=new Set(vox.map(v=>(v[0]+off[0])+','+(v[1]+off[1])+','+(v[2]+off[2])));
  for(const y of[T.ride,T.ride+1,T.ride+2]){let miss=0,tot=0;for(let z=z0;z<=z1;z++)for(let x=-Math.floor((T.W-1)/2)+2;x<=Math.floor((T.W-1)/2)-2;x++){tot++;if(!has.has(x+','+y+','+z))miss++}console.log(' layer y='+y,'missing',miss,'of',tot)}}
fs.writeFileSync(prefix+'.json',JSON.stringify({mn,mx,vox}));
const py=`
import json,sys
from PIL import Image
d=json.load(open('${prefix}.json'));mn=d['mn'];mx=d['mx'];vox=d['vox']
S=14
def col(c):
    c=str(c)
    g=c.startswith('*');c=c.lstrip('*')
    return tuple(int(c[i:i+2],16) for i in (1,3,5))
# top view: x across, z up the screen (front of the vehicle at the top); keep the highest voxel per column
W=(mx[0]-mn[0]+1);H=(mx[2]-mn[2]+1)
top={}
for x,y,z,c in vox:
    k=(x,z)
    if k not in top or y>top[k][0]: top[k]=(y,c)
im=Image.new('RGB',(W*S,H*S),(60,60,64))
for (x,z),(y,c) in top.items():
    px=(mx[0]-x)*S;py=(mx[2]-z)*S
    im.paste(col(c),(px,py,px+S,py+S))
im.save('${prefix}_top.png')
# side view: z across, y up
W2=(mx[2]-mn[2]+1);H2=(mx[1]-mn[1]+1)
side={}
for x,y,z,c in vox:
    k=(z,y)
    if k not in side or x>side[k][0]: side[k]=(x,c)
im=Image.new('RGB',(W2*S,H2*S),(60,60,64))
for (z,y),(x,c) in side.items():
    px=(mx[2]-z)*S;py=(mx[1]-y)*S
    im.paste(col(c),(px,py,px+S,py+S))
im.save('${prefix}_side.png')
`;
cp.execSync('python3 -',{input:py});console.log('wrote',prefix+'_top.png',prefix+'_side.png');
