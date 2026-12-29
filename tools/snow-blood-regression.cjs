const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
function section(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return html.slice(i,j)}
function tracks(maxTextureSize){
  const ctx={renderer:{capabilities:{maxTextureSize}}};vm.createContext(ctx);
  vm.runInContext(section('const _md=', 'function hmTick(')+section('const TRC=', 'const snowAt='),ctx);
  const run=s=>vm.runInContext(s,ctx);
  run('TRD=new Uint8Array(TRN*TRN);trCX=-TRC/2;trCZ=-TRC/2');
  return {run}
}
for(const max of [2048,8192]){
  const {run}=tracks(max);
  assert.equal(run('TRS'),max>=3072?8:4);
  run('trStamp(150.5,.5,0,.2,.3,255)');
  assert(run('TRD.some(v=>v===255)'),'tracks can be recorded beyond the old radius');
  run('trShift(-191,-192)');
  assert(run('TRD.some(v=>v===255)'),'moving the cache preserves existing tracks');
  run('trDecay(3)');
  assert(run('TRD.some(v=>v===252)'),'snow gradually fills tracks');
  run('trShift(500,500)');
  assert(!run('TRD.some(v=>v!==0)'),'teleports clear wrapped tracks');
}
const bursts=[],P={pos:{x:4,y:2,z:6},sizeK:1},MP={role:'client'};
let enabled=true;
const ctx={P,MP,bloodOn:()=>enabled,bloodBurst:(...args)=>bursts.push(args),Math,Number};
vm.createContext(ctx);vm.runInContext(section('function playerBlood(', 'function hurt('),ctx);
ctx.playerBlood(20,'Shot by someone',{x:3,z:6},3,[4,3,6]);
assert.equal(bursts.length,1);assert.deepEqual(bursts[0].slice(0,3),[4,3,6]);assert.equal(P.flOut.blood,1);
ctx.playerBlood(20,'Starved',null,null);assert.equal(bursts.length,1);
enabled=false;ctx.playerBlood(20,'Slashed by someone',null,null);assert.equal(bursts.length,1);
console.log('Snow distance and player blood regression checks passed');
