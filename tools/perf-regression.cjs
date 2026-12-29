// Exercise the voxel cache against a fresh encoding, without a GPU or game server.
// Run with node tools/perf-regression.cjs.
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const start=html.indexOf('function rayCell('),end=html.indexOf('const RT_LOW=',start);
assert(start>=0&&end>start,'ray cache functions missing');
class Vector3{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){Object.assign(this,{x,y,z});return this}}
class DataTexture3D{constructor(data,width,height,depth){this.image={data,width,height,depth}}}
class Box3{constructor(min,max){Object.assign(this,{min,max})}}
const W=256,D=256,H=96,S=160,vox=new Uint8Array(W*D*H);
const I=(x,y,z)=>x+W*(z+D*y);
for(let y=0;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++)vox[I(x,y,z)]=(x*3+y*5+z*7)%11<4?1+(x+y+z)%4:0;
let copies=0;
const ctx={W,D,vox,I,COL:[[0,0,0],[.1,.2,.3],[.4,.5,.6],[.7,.8,.9],[1,.5,.1]],
  SHP:new Map(),GLOW:new Set([4]),FURN:new Set(),NONSOLID:new Set(),
  THREE:{Vector3,DataTexture3D,Box3},P:{pos:{x:128,z:128}},worldGroup:{},
  RAYT:{S,org:new Vector3(1e9,0,0),ready:false,wg:null,bo:null,data:null},
  RT_EDIT:false,RT_EDITS:new Set(),
  renderer:{properties:{get:()=>({__webglTexture:{}})},copyTextureToTexture3D:(box,pos,src,dst)=>{
    assert.strictEqual(src,dst);assert.deepStrictEqual(box.min,box.max);copies++}}};
vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);
const tick=()=>ctx.rayGrid();
function complete(){for(let i=0;i<100&&!ctx.RAYT.ready;i++)tick();assert(ctx.RAYT.ready)}
function check(){
  const R=ctx.RAYT,expected=new Uint8Array(4);
  for(let j=0;j<30000;j++){
    const x=(j*73)%S,y=(j*29+Math.floor(j/17))%H,z=(j*47+Math.floor(j/7))%S;
    ctx.rayCell(expected,0,R.org.x+x,y,R.org.z+z);
    const i=(x+S*(y+H*z))*4;
    assert.deepStrictEqual(Array.from(R.data.subarray(i,i+4)),Array.from(expected),'cell '+[x,y,z]);
  }
}
complete();check();
// Edit the live cache, then edit while an overlapping shift is in progress.
const k=I(128,15,128);vox[k]=vox[k]?0:2;ctx.RT_EDITS.add(k);tick();check();assert(copies>0);
ctx.P.pos.x=151;tick();assert(ctx.RAYT.bo);
const k2=I(100,21,52);vox[k2]=vox[k2]?0:3;ctx.RT_EDITS.add(k2);
for(let i=0;i<30&&ctx.RAYT.bo;i++)tick();assert(!ctx.RAYT.bo);check();
ctx.P.pos.z=153;tick();for(let i=0;i<30&&ctx.RAYT.bo;i++)tick();check();
// A world replacement must discard the old origin and never reuse its data.
ctx.worldGroup={};vox.fill(2);tick();assert(!ctx.RAYT.ready);complete();check();
ctx.RT_EDIT=true;vox.fill(3);tick();assert(!ctx.RAYT.ready);complete();check();
console.log('Voxel cache regression OK');
// Ensure shader derivation still produces the premultiplied effect path.
const a=html.indexOf('const RT_GRID='),b=html.indexOf('function raySetup(){',a);
const shaders=Function(html.slice(a,b)+';return {RT_LOW,RT_COMPOSITE}')();
assert(shaders.RT_LOW.includes('col=rc;F=')&&shaders.RT_LOW.includes('o=vec4(col*w,w)'));
assert(shaders.RT_COMPOSITE.includes('texelFetch(tFx')&&shaders.RT_COMPOSITE.includes('gl_FragDepth'));
console.log('Ray shader structure OK');

// Frozen ragdolls may skip the expensive floor scan only while their poses
// and terrain revision remain unchanged. Active bodies must always be checked.
const ga=html.indexOf('function ragGroundGuard('),gb=html.indexOf('function removeRagdoll(',ga);
assert(ga>=0&&gb>ga);
let floor=0,scans=0,moves=0;
const guard={worldGroup:{},RAG_GREV:0,performance:{now:()=>100},
  ragPose:b=>({x:b.position.x,y:b.position.y,z:b.position.z,qx:b.quaternion.x,qy:b.quaternion.y,qz:b.quaternion.z,qw:b.quaternion.w}),
  ragPoseValid:p=>!!p&&Number.isFinite(p.y),ragExtentY:()=>.5,
  bodyFloor:()=>{scans++;return floor},ragMoved:()=>moves++};
vm.createContext(guard);vm.runInContext(html.slice(ga,gb),guard);
const body={position:{x:10,y:.5,z:10},quaternion:{x:0,y:0,z:0,w:1},
  velocity:{y:0}};
const rag={frozen:true,bodies:[{b:body}]};
guard.ragGroundGuard(rag);assert.strictEqual(scans,1);
guard.ragGroundGuard(rag);assert.strictEqual(scans,1);
floor=1;guard.RAG_GREV++;guard.ragGroundGuard(rag);
assert.strictEqual(scans,2);assert(body.position.y>=1.5);assert(moves>0);
body.position.y=2;guard.ragGroundGuard(rag);assert.strictEqual(scans,3);
rag.frozen=false;guard.ragGroundGuard(rag);assert.strictEqual(scans,4);
console.log('Frozen ground guard regression OK');
