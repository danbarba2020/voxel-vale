// Run with cannon-es@0.20.0 and three@0.128.0 installed, or set TEST_DEPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const deps=path.resolve(process.env.TEST_DEPS||'.');
const CANNON=require(require.resolve('cannon-es',{paths:[deps]}));
const THREE=require(require.resolve('three',{paths:[deps]}));
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-24,0),allowSleep:true}),dyn=[],P={drive:null,van:null};
const ctx={CANNON,THREE,world,dyn,P,G_STATIC:1,G_BODY:4,
  bodyFloor:(x,z,lo,hi)=>x>=0&&x<10&&z>=0&&z<10&&lo<=0&&hi>=0?0:null};
vm.createContext(ctx);
vm.runInContext(section('function vehicleSupported(', 'function settleTick(')+
  section('const posedMob=', 'function headKillDmg('),ctx);
const get=n=>vm.runInContext(n,ctx);
const supported=get('vehicleSupported'),guard=get('vehicleGroundGuard'),poseHit=get('poseHit'),posed=get('posedMob');
function body(x,y,z,type=CANNON.Body.DYNAMIC){const b=new CANNON.Body({mass:10,type,shape:new CANNON.Box(new CANNON.Vec3(1,.5,1)),position:new CANNON.Vec3(x,y,z),collisionFilterGroup:4});world.addBody(b);return b}
const floor=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(2,.5,2)),position:new CANNON.Vec3(20,-.5,5),collisionFilterGroup:1});
world.addBody(floor);
const onGround=body(5,.5,5),onBox=body(20,.5,5),air=body(8,8,8),parked=body(12,8,12,CANNON.Body.KINEMATIC);
assert(supported(onGround));assert(supported(onBox),'supports on non-voxel bodies count');assert(!supported(air));
air.sleep();onGround.sleep();onBox.sleep();
for(const b of [onGround,onBox,air,parked])dyn.push({b,veh:{st:{},info:{}}});
for(let i=0;i<3;i++)guard(.4);
assert.equal(onGround.sleepState,CANNON.Body.SLEEPING);assert.equal(onBox.sleepState,CANNON.Body.SLEEPING);
assert.equal(air.sleepState,CANNON.Body.AWAKE);assert.equal(parked.type,CANNON.Body.DYNAMIC);
const start=air.position.y;for(let i=0;i<15;i++)world.step(1/60);
assert(air.position.y<start-.3,'unsupported sleeping vehicle falls again');
// Network-owned and flying vehicles retain their controllers.
const remote=body(30,8,30,CANNON.Body.KINEMATIC),fly=body(32,8,32,CANNON.Body.KINEMATIC);
dyn.push({b:remote,veh:{st:{},info:{}},fromNet:true},{b:fly,veh:{st:{},info:{air:true}}});
for(let i=0;i<3;i++)guard(.4);
assert.equal(remote.type,CANNON.Body.KINEMATIC);assert.equal(fly.type,CANNON.Body.KINEMATIC);
const root=new THREE.Group(),head=new THREE.Group(),torso=new THREE.Group();
head.add(new THREE.Mesh(new THREE.BoxGeometry(.3,.3,.3)));torso.add(new THREE.Mesh(new THREE.BoxGeometry(.45,.55,.25)));
head.position.y=1.1;torso.position.y=.65;root.add(head,torso);root.userData.rag={head,torso};
const mob={g:root,pos:new THREE.Vector3(),spec:{k:'person'},_cr:0};
assert(!posed(mob));mob._cr=1;assert(posed(mob));
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
assert.equal(poseHit(mob,v(0,1.1,-2),v(0,1.1,2),0).part,'head');
head.position.y=.65;torso.position.y=.3;
assert.equal(poseHit(mob,v(0,.65,-2),v(0,.65,2),0).part,'head','head follows the kneeling rig');
assert.equal(poseHit(mob,v(0,1.1,-2),v(0,1.1,2),0),null,'standing head location is empty');
assert.equal(poseHit(mob,v(20,.65,-2),v(20,.65,2),0),null,'distant poses are rejected');
console.log('Vehicle support and kneeling pose regression checks passed');
