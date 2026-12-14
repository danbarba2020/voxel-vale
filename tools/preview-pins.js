#!/usr/bin/env node
// Previews the bowling pins from the game's own generator, block grouping and formation (public/index.html), no browser game needed:
// draws one pin and the set from above, then knocks them about with the same physics library (needs: npm i cannon-es@0.20.0).
// usage: node tools/preview-pins.js [out.svg]
const fs=require('fs'),vm=require('vm'),path=require('path'),CANNON=require('cannon-es');
const L=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8').split('\n');
const at=s=>{const i=L.findIndex(l=>l.startsWith(s));if(i<0)throw new Error('not found: '+s);return i};
const block=(a,b)=>L.slice(at(a),at(b)).join('\n');
const ctx={CARVE:255,pc_:h=>h,out:{}};vm.createContext(ctx);
const grab=name=>{const i=at(name);let j=i+1;while(L[j]!=='}')j++;return L.slice(i,j+1).join('\n')};
// the game's voxel builder, formation and pin model
vm.runInContext(block('function G(){','function packMapC')+'\n'+L[at('function pinSpots(')]+'\nout.PF={'+L[at('bowling(t){')]+'};out.pinSpots=pinSpots',ctx);
const {PF,pinSpots}=ctx.out,r=PF.bowling(''),m=r.g.m,sc=r.sc;
const vox=[...m].map(([k,c])=>k.split(',').map(Number).concat(c)),min=[0,1,2].map(i=>Math.min(...vox.map(v=>v[i]))),n=[0,1,2].map(i=>Math.max(...vox.map(v=>v[i]))-min[i]+1);
const spots=pinSpots(10);
// ---- picture: one pin from the side, the set from above ----
const side=new Map();for(const[x,y,z,c]of vox)if(!side.has(x+','+y)||z>side.get(x+','+y)[1])side.set(x+','+y,[c,z]);
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="300"><rect width="640" height="300" fill="#6b7a8f"/>';
for(const[k,[c]]of side){const[x,y]=k.split(',').map(Number);svg+=`<rect x="${110+x*16}" y="${260-y*16}" width="16" height="16" fill="${c}" stroke="#0003"/>`}
for(const[s,b]of spots)svg+=`<circle cx="${430+s*150}" cy="${150-b*150}" r="${n[0]*sc*75}" fill="#f4f4f4" stroke="#d8352a" stroke-width="4"/>`;
fs.writeFileSync(process.argv[2]||'/tmp/pins.svg',svg+'</svg>');
console.log('pin',n.join('x'),'voxels =',(n[1]*sc).toFixed(2),'blocks tall,');
// ---- physics: pin settings read from the game's pinTune, ball as ballThrow makes a bowling ball ----
const tune=L[at('function pinTune(')],num=re=>+tune.match(re)[1];
const hw=num(/Vec3\((\.\d+)\*k,h/),mass=num(/b\.mass=(\.\d+)/),ad=num(/angularDamping=(\.\d+)/),sl=num(/sleepSpeedLimit=(\.\d+)/),st=num(/sleepTimeLimit=(\d+)/),h=n[1]*sc/2;
function run(label,poke){const w=new CANNON.World({gravity:new CANNON.Vec3(0,-24,0)});w.broadphase=new CANNON.SAPBroadphase(w);w.allowSleep=true;w.solver.iterations=8;w.defaultContactMaterial.friction=.45;w.defaultContactMaterial.restitution=.12;
  const floor=new CANNON.Body({mass:0,shape:new CANNON.Plane()});floor.quaternion.setFromEuler(-Math.PI/2,0,0);w.addBody(floor);
  const pins=spots.map(([s,b])=>{const body=new CANNON.Body({mass,position:new CANNON.Vec3(s,h+.01,-b),linearDamping:.05,angularDamping:ad,sleepSpeedLimit:sl,sleepTimeLimit:st});body.addShape(new CANNON.Box(new CANNON.Vec3(hw,h,hw)));w.addBody(body);return body});
  const step=t=>{for(let i=0;i<t*60;i++)w.step(1/60)};step(1.5);if(poke)poke(pins,w);step(5);
  const down=pins.map((p,i)=>[i,p.quaternion.vmult(new CANNON.Vec3(0,1,0)).y]).filter(q=>q[1]<.7).map(q=>q[0]+1);console.log(label+':',down.length,'down',down.join(','))}
run('left alone',null);
run('one back corner pin tapped',p=>{p[9].wakeUp();p[9].applyImpulse(new CANNON.Vec3(mass*2.2,0,0),new CANNON.Vec3(0,.3,0))});
for(const x of[-.2,0,.2])run('ball rolled at x='+x,(p,w)=>{const b=new CANNON.Body({mass:3,shape:new CANNON.Sphere(.31),position:new CANNON.Vec3(x,.5,3.8),linearDamping:.08,angularDamping:.15});b.velocity.set(0,1,-11);w.addBody(b)});
