// Run with cannon-es@0.20.0 and three@0.128.0 installed, or set TEST_DEPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const deps=path.resolve(process.env.TEST_DEPS||'.');
const CANNON=require(require.resolve('cannon-es',{paths:[deps]})),THREE=require(require.resolve('three',{paths:[deps]}));
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
const world=new CANNON.World({gravity:new CANNON.Vec3(0,0,0)}),scene=new THREE.Scene(),dyn=[],RAGS=new Set();
let time=1000,wakes=0;
const ctx={CANNON,THREE,world,scene,dyn,RAGS,ragMat:new CANNON.Material(),G_RAG:16,G_STATIC:1,G_BODY:4,
  RAG_JOINTS:[['torso','legL',.9,.3],['torso','legR',.9,.3]],console,
  P:{vel:{x:5,z:0},pos:{x:0,y:0,z:0}},CARRY:{r:null},CORPSES:[],performance:{now:()=>time},
  corpseRags:()=>[r],ragWake:()=>{wakes++}};
vm.createContext(ctx);
vm.runInContext(section('function ragPairAllowed(', 'function safeNpcRagdoll(')+
  section('const _rtU=', 'function ragAir(')+section('function ragWalkPush(', '// a body sometimes'),ctx);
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
const r=ctx.makeRagdoll(R,{artLegs:true});assert(r.articulated);assert(r.pieces.shinL&&r.pieces.shinR);
const q=r.pieces.shinL.b.quaternion;
assert(original.angleTo(new THREE.Quaternion(q.x,q.y,q.z,q.w))<1e-5,'initial shin pose is preserved');
assert(!ctx.ragPairAllowed(r.pieces.legL.b,r.pieces.shinR.b),'same ragdoll cannot self-launch');
assert(ctx.ragPairAllowed(r.pieces.legL.b,new CANNON.Body({mass:1})),'external contacts remain enabled');
function angle(){const a=r.pieces.legL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0)),b=r.pieces.shinL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0));return Math.acos(Math.max(-1,Math.min(1,a.dot(b))))}
const before=angle();
for(let i=0;i<30;i++)world.step(1/60);
assert(Math.abs(angle()-before)<.03,'no spring forces straighten a bent knee');
// Apply a bend to the shin. The socket stays connected while the knee moves.
r.pieces.shinL.b.angularVelocity.x=4;
for(let i=0;i<12;i++)world.step(1/60);
assert(Math.abs(angle()-before)>.1,'knee can bend under motion');
for(const j of r.joints){const a=j.A.pointToWorldFrame(j.pa),b=j.B.pointToWorldFrame(j.pb);assert(a.distanceTo(b)<.1,'joint sockets stay connected')}
// Put every part in contact with the player and verify a single horizontal push.
for(const e of r.bodies){e.b.position.set(0,.5,0);e.b.velocity.set(0,-1,0)}
ctx.corpseKick(1/60);assert.equal(wakes,1);
for(const e of r.bodies){assert.equal(e.b.velocity.y,-1);assert(e.b.velocity.x>0&&e.b.velocity.x<=2.8)}
ctx.corpseKick(1/60);assert.equal(wakes,1,'cooldown applies to the whole ragdoll');
for(let i=0;i<20;i++){time+=200;ctx.corpseKick(1/60)}
for(const e of r.bodies){assert.equal(e.b.velocity.y,-1);assert(e.b.velocity.x<=2.8,'push is bounded')}
// A standing body must fall and its knees must move under gravity and contact.
for(const c of r.cons)world.removeConstraint(c);
for(const e of r.bodies)world.removeBody(e.b);
RAGS.delete(r);
const standing=new THREE.Group(),body=new THREE.Group();scene.add(standing);standing.position.y=1;
standing.add(body);body.position.y=.3;body.add(mesh(.5,.6,.3));
const S={torso:body};
for(const [side,x]of [['L',-.15],['R',.15]]){
  const leg=new THREE.Group(),knee=new THREE.Group(),thigh=mesh(.16,.45,.2),shin=mesh(.15,.45,.18);
  standing.add(leg);leg.position.x=x;thigh.position.y=-.225;leg.add(thigh,knee);
  knee.userData.knee=1;knee.position.y=-.45;shin.position.y=-.225;knee.add(shin);S['leg'+side]=leg;
}
standing.updateMatrixWorld(true);
const standingRag=ctx.makeRagdoll(S,{artLegs:true});standingRag.fall=[1,0];
const ground=new CANNON.Body({mass:0,shape:new CANNON.Plane()});
ground.quaternion.setFromEuler(-Math.PI/2,0,0);world.addBody(ground);
const broad=world.broadphase.needBroadphaseCollision;
world.broadphase.needBroadphaseCollision=function(a,b){return ctx.ragPairAllowed(a,b)&&broad.call(this,a,b)};
world.gravity.set(0,-24,0);
let maxBend=0;
for(let i=0;i<180;i++){
  ctx.ragTopple(standingRag,1/60);world.step(1/60);
  const a=standingRag.pieces.legL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0));
  const b=standingRag.pieces.shinL.b.quaternion.vmult(new CANNON.Vec3(0,-1,0));
  maxBend=Math.max(maxBend,Math.acos(Math.max(-1,Math.min(1,a.dot(b)))));
}
assert(standingRag.torso.position.y<.7,'standing corpse topples onto the floor');
assert(maxBend>.2,'knees bend during the fall');
console.log('Passive leg articulation and corpse contact regressions passed');
