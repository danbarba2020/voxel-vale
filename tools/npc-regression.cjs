// Run from the project directory after installing cannon-es@0.20.0 and three@0.128.0.
// Optionally set GAME_HTML and TEST_DEPS to override the file and module paths.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const deps=process.env.TEST_DEPS||'';
const CANNON=require(require.resolve('cannon-es',{paths:[path.resolve(deps||'.')]}));
const THREE=require(require.resolve('three',{paths:[path.resolve(deps||'.')]}));
const html=fs.readFileSync(process.env.GAME_HTML||'public/index.html','utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
const vox=new Map(),key=(x,y,z)=>[x,y,z].join(',');
for(let x=0;x<20;x++)for(let z=0;z<20;z++)vox.set(key(x,2,z),1);
const world=new CANNON.World({gravity:new CANNON.Vec3(0,-24,0)}),scene=new THREE.Scene(),dyn=[],RAGS=new Set();
const ctx={CANNON,THREE,world,scene,dyn,RAGS,worldGroup:{},RAG_GREV:0,W:20,D:20,H:96,WLS:9.82,SHP:{size:0},NONSOLID:new Set(),FURN:new Set([40]),
  G_RAG:16,G_STATIC:1,G_BODY:4,ragMat:new CANNON.Material(),RAG_JOINTS:[['torso','head',.5,.5]],
  getRaw:(x,y,z)=>vox.get(key(x,y,z))||0,shGet:()=>0,shBoxes:()=>[],console,
  P:{mount:null},freeObj:()=>{},mobs:[],KNOCK:[],CORPSES:[],performance:{now:()=>1},setTimeout:()=>{},
  animalRag:()=>null,buskDrop:()=>{},dropPockets:()=>{},fallInit:()=>{},lifeSnap:()=>null,noteFallen:()=>null,npcDropHeld:()=>{},npcHasItem:()=>false,dropPocketItem:()=>{},bodyQuiet:false,saveLife:()=>{},saveBodies:()=>{}};
vm.createContext(ctx);
vm.runInContext(section('function bodyInWater(', 'function makeRagdoll(')+section('function makeRagdoll(', '// legs are stiff')+
  section('function ragExtentY(', '// ================= MELEE WEIGHT')+
  section('function animalBulletDamage(', 'function isHeadKillGun(')+
  section('function killMob(m,from,imp){','// ---- NPC held items:'),ctx);
const call=(name,...args)=>ctx[name](...args);
assert.equal(call('bodyFloor',4.5,4.5,0,9),3);
// A ceiling must never be mistaken for the floor underneath it.
vox.set(key(4,8,4),1);
assert.equal(call('bodyFloor',4.5,4.5,2.9,4),3);
assert.equal(call('bodyFloor',4.5,4.5,4,7.9),null);
vox.delete(key(4,8,4));
assert.equal(call('bodyInWater',{x:4.5,y:1,z:4.5}),false);
vox.set(key(4,5,4),38);
assert.equal(call('bodyInWater',{x:4.5,y:5.5,z:4.5}),true);
assert.equal(call('bodyInWater',{x:4.5,y:1,z:4.5}),false);
assert.equal(call('animalBulletDamage',{spec:{k:'animal'}},12,true),36);
assert.equal(call('animalBulletDamage',{spec:{k:'person'}},12,true),12);
assert.equal(call('animalBulletDamage',{spec:{k:'animal'}},12,false),12);
function makeRig(x=5,y=5,z=5){const root=new THREE.Group(),torso=new THREE.Group(),head=new THREE.Group();
  torso.add(new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.4)));head.add(new THREE.Mesh(new THREE.BoxGeometry(.3,.3,.3)));
  head.position.y=.6;root.add(torso,head);root.position.set(x,y,z);scene.add(root);root.updateMatrixWorld(true);
  return {root,rig:{torso,head}}}
const {root,rig}=makeRig(),rag=call('makeRagdoll',rig);
assert.equal(rag.bodies.length,2);
call('ragGroundGuard',rag);
for(let i=0;i<120;i++){world.step(1/60);call('ragGroundGuard',rag)}
assert(rag.torso.position.y>=3,'body stays above floor without a physics collider');
const before=rag.torso.position.y;
rag.bodies[1].b.position.y=-50;call('ragGroundGuard',rag);
assert(Math.abs(rag.torso.position.y-before)<.5,'invalid limb restores the whole rig');
assert(rag.bodies.every(e=>e.b.position.y>=2.9),'all limbs remain above floor');
call('removeRagdoll',rag,true);assert.equal(RAGS.size,0);assert.equal(dyn.length,0);
const {root:person,rig:personRig}=makeRig(8,3.5,8);person.userData.rag=personRig;
const mob={g:person,pos:new THREE.Vector3(8,3.5,8),spec:{k:'person'},rig:{height:2}};
ctx.mobs.push(mob);call('killMob',mob);
assert(mob.dead);assert.equal(ctx.mobs.length,0);assert.equal(RAGS.size,1);
call('killMob',mob);assert.equal(RAGS.size,1,'death is idempotent');
for(const r of RAGS)call('removeRagdoll',r,true);
// If ragdoll creation fails, the visible corpse remains in the world.
const fallback=makeRig(9,3,9);fallback.root.userData.rag=fallback.rig;
const fallbackMob={g:fallback.root,pos:new THREE.Vector3(9,3,9),spec:{k:'person'},rig:{height:2}};
const originalMake=ctx.makeRagdoll;ctx.makeRagdoll=()=>{throw Error('expected test failure')};
ctx.console={...console,error:()=>{}};
ctx.mobs.push(fallbackMob);call('killMob',fallbackMob);
assert.equal(ctx.CORPSES.at(-1).g,fallback.root);
assert.equal(fallback.root.parent,scene);
ctx.makeRagdoll=originalMake;
const npc={pos:new THREE.Vector3(4.5,-8,4.5),home:new THREE.Vector3(4.5,3,4.5),g:new THREE.Group()};
call('npcGroundGuard',npc);assert.equal(npc.pos.y,3);
call('npcGroundGuard',npc);npc.pos.y=1.5;call('npcGroundGuard',npc);
assert.equal(npc.pos.y,3,'a live NPC that crosses the floor is restored');
// Walking through furniture, or stepping down into it, must not lift anyone on top of it.
vox.set(key(6,3,6),40);
for(const was of[3,4]){const walker={pos:new THREE.Vector3(6.5,3,6.5),home:new THREE.Vector3(6.5,3,6.5),g:new THREE.Group(),_groundSafe:{x:6.5,y:was,z:6.5}};
  call('npcGroundGuard',walker);assert.equal(walker.pos.y,3,'furniture does not lift a live NPC');}
vox.delete(key(6,3,6));
console.log('NPC recovery and bullet damage regression checks passed');
