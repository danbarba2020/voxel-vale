const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const a=html.indexOf('function faceDot('),b=html.indexOf('function buildPerson(',a);
assert(a>=0&&b>a);
const ctx={};vm.createContext(ctx);vm.runInContext(html.slice(a,b),ctx);
const P={E:'eye',W:'white',S:'skin',SD:'shade',M:'mouth',B:'brow',K:'cheek',D:'dark',T:'tongue',X:'scar'};
const dot=(brows,eyes,x,y)=>ctx.faceDot({brows,eyes},x,y,P);
for(const x of [1,2,6,7]){
  const inner=x===2||x===6;
  assert.equal(dot('angry','normal',x,5)===P.B,inner);
  assert.equal(dot('angry','normal',x,6),inner?P.S:P.B);
  assert.equal(dot('worried','normal',x,5)===P.B,!inner);
  assert.equal(dot('worried','normal',x,6),inner?P.B:P.S);
  assert.equal(dot('none','big',x,6),P.S,'large eyes do not restore hidden brows');
}
assert.equal(dot('unibrow','normal',4,6),P.B);
assert.equal(dot('thick','normal',2,7),P.B);
assert.equal(dot('normal','happy',2,4),P.E);
assert.equal(dot('normal','happy',1,3),P.E);
const mouth=(x,y)=>ctx.faceDot({mouth:'teeth'},x,y,P);
for(const y of [1,2]){
  for(const x of [3,4,5])assert.equal(mouth(x,y),P.W,'big grin has a continuous tooth surface');
  for(const x of [2,6])assert.equal(mouth(x,y),P.D,'mouth corners frame the teeth');
}
for(const x of [3,4,5])assert.equal(mouth(x,0),P.D,'the lower edge is dark');
console.log('Avatar expression regression checks passed');
