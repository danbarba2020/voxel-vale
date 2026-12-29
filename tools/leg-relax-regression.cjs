// Run with cannon-es@0.20.0 and three@0.128.0 installed, or set TEST_DEPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const deps=path.resolve(process.env.TEST_DEPS||'.');
const CANNON=require(require.resolve('cannon-es',{paths:[deps]})),THREE=require(require.resolve('three',{paths:[deps]}));
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
const world=new CANNON.World({gravity:new CANNON.Vec3(0,0,0)}),scene=new THREE.Scene(),dyn=[],RAGS=new Set();
const ctx={CANNON,THREE,world,scene,dyn,RAGS,ragMat:new CANNON.Material(),G_RAG:16,G_STATIC:1,G_BODY:4,
  RAG_JOINTS:[['torso','legL',.9,.3],['torso','legR',.9,.3]],console};
vm.createContext(ctx);
vm.runInContext(section('function ragLegSources(', 'function safeNpcRagdoll(')+
  section('const _rlA=', 'function ragTopple('),ctx);
const root=new THREE.Group(),torso=new THREE.Group();scene.add(root);root.position.y=3;root.add(torso);
function mesh(x,y,z){return new THREE.Mesh(new THREE.BoxGeometry(x,y,z),new THREE.MeshBasicMaterial())}
torso.add(mesh(.5,.6,.3));
const R={torso};
for(const [side,x]of [['L',-.15],['R',.15]]){
  const leg=new THREE.Group(),knee=new THREE.Group(),thigh=mesh(.16,.45,.2),shin=mesh(.15,.45,.18);
  root.add(leg);leg.position.x=x;leg.rotation.x=-1.1;
  thigh.position.y=-.225;leg.add(thigh,knee);knee.userData.knee=1;knee.position.y=-.45;knee.rotation.x=1.9;
  shin.position.y=-.225;knee.add(shin);R['leg'+side]=leg;
}
root.updateMatrixWorld(true);
const original=R.legL.children[1].getWorldQuaternion(new THREE.Quaternion());
const r=ctx.makeRagdoll(R,{artLegs:true});assert(r.legRelax);assert(r.pieces.shinL&&r.pieces.shinR);
const q=r.pieces.shinL.b.quaternion;
assert(original.angleTo(new THREE.Quaternion(q.x,q.y,q.z,q.w))<1e-5,'initial shin pose is preserved');
function angle(){const a=r.pieces.legL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0)),b=r.pieces.shinL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0));return Math.acos(Math.max(-1,Math.min(1,a.dot(b))))}
function hipAngle(){const a=r.pieces.torso.b.quaternion.vmult(new CANNON.Vec3(0,-1,0)),b=r.pieces.legL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0));return Math.acos(Math.max(-1,Math.min(1,a.dot(b))))}
const hipBefore=hipAngle();
const before=angle();
for(let i=0;i<90;i++){ctx.ragLegRelax(r,1/60);r.age+=1/60;world.step(1/60)}
assert(angle()<before*.5,'bent knees relax toward straight');
assert(hipAngle()<hipBefore,'hips release the tucked pose');
for(const j of r.joints){const a=j.A.pointToWorldFrame(j.pa),b=j.B.pointToWorldFrame(j.pb);assert(a.distanceTo(b)<.1,'joint sockets stay connected')}
console.log('Articulated leg relaxation regression passed');
