// Avatars players have shared, and which avatars are being worn the most. Uses the same D1 database (binding DB) as accounts.
// A wear counts once a day for each network, whatever anybody sends, and is kept as a salted hash. Trending is the last seven days.
import{setup as acctSetup,who,sha,pepper,limited,checkName,OWN}from'./account.js';
const H={'content-type':'application/json','cache-control':'no-store'},DAY=864e5,WEEK=7,MAXEACH=12;
const json=(o,s=200,h)=>new Response(JSON.stringify(o),{status:s,headers:{...H,...h}});
// What the lists start with, so nobody opens the game to empty ones. They belong to accounts of the game's own: real player IDs, next in line when this first ran, whose
// password is not a hash of anything, so nobody can sign in to them, register their names or be given their numbers. They start with no wears and no plays, like anyone else's.
const STARTERS=[['Marlow','Lion Keeper',{body:'human',skin:'#d9a066',hair:'#5a3622',hairStyle:'short',beard:'full',hat:'pith',hatC:'#c9a14a',top:'uniform',topC:'#8a7a4a',top2:'#5a3622',bottom:'shorts',botC:'#6b6238',shoes:'#3a2b1a',belt:'#3a2b1a',eyes:'happy',mouth:'grin'},'zoo'],
  ['Wrenna','Moth Queen',{body:'human',skin:'#f4f4f4',hair:'#1d1f24',hairStyle:'long',hat:'tiara',hatC:'#9aa3ad',top:'dress',topC:'#3a3e46',top2:'#7d3cc8',bottom:'dress',botC:'#1d1f24',shoes:'#1d1f24',cape:'#26357a',eye:'#7d3cc8',eyes:'lashes',mouth:'smirk',lip:'#8c1a2a'},'haunted'],
  ['Aldous','Ember Knight',{body:'human',skin:'#8d5524',hair:'#1d1f24',hairStyle:'short',beard:'moustache',hat:'roman',hatC:'#8c1a2a',top:'armor',topC:'#9aa3ad',top2:'#8c1a2a',bottom:'armor',botC:'#3a3e46',shoes:'#3a3e46',cape:'#8c1a2a',belt:'#c9a14a',eyes:'normal',mouth:'neutral'},'castle'],
  ['Juniper Moss','Mushroom Hunter',{body:'human',skin:'#f0bf93',hair:'#a0522d',hairStyle:'ponytail',hat:'straw',hatC:'#c9a14a',top:'cardigan',topC:'#2f7a4a',top2:'#f4f4f4',bottom:'overalls',botC:'#5a3622',shoes:'#3a2b1a',glasses:true,eyes:'big',mouth:'smile',freckles:true}],
  ['Kestrel','Night Courier',{body:'human',skin:'#5c3a21',hair:'#5ad1ff',hairStyle:'spiky',hat:'headphones',hatC:'#1d1f24',top:'hoodie',topC:'#1d1f24',top2:'#5ad1ff',bottom:'pants',botC:'#26357a',shoes:'#f4f4f4',mask:'#22252b',eye:'#5ad1ff',eyes:'normal',mouth:'neutral'}],
  ['Odalys','Storm Captain',{body:'human',skin:'#a0522d',hair:'#3a2b1a',hairStyle:'long',hat:'tricorn',hatC:'#26357a',top:'coat',topC:'#26357a',top2:'#e0b13a',bottom:'pants',botC:'#f4f4f4',shoes:'#3a2b1a',belt:'#5a3622',scar:true,eyes:'normal',brows:'angry',mouth:'smirk'}],
  ['Barnaby Brick','Tin Gardener',{body:'robot',skin:'#9aa3ad',hair:'#9aa3ad',hairStyle:'bald',hat:'straw',hatC:'#e0b13a',top:'apron',topC:'#4cbb3c',top2:'#f4f4f4',bottom:'pants',botC:'#3a3e46',shoes:'#5a3622',eye:'#5ad1ff',eyes:'glow',mouth:'smile'}],
  ['Tove','Frost Warden',{body:'human',skin:'#f4f4f4',hair:'#f4f4f4',hairStyle:'bun',ears:'pointy',hat:'none',hatC:'#9aa3ad',top:'robe',topC:'#5ad1ff',top2:'#f4f4f4',bottom:'robe',botC:'#2a6bd1',shoes:'#9aa3ad',cape:'#f4f4f4',belt:'#9aa3ad',eye:'#2a6bd1',eyes:'normal',mouth:'neutral'}],
  ['Rocco P','Midnight Chef',{body:'skeleton',skin:'#f4f4f4',hair:'#1d1f24',hairStyle:'bald',hat:'chef',hatC:'#f4f4f4',top:'chef',topC:'#f4f4f4',top2:'#d8352a',bottom:'pants',botC:'#1d1f24',shoes:'#1d1f24',eye:'#f39a2b',eyes:'glow',mouth:'teeth'}],
  ['Suki Vale','Sunset Drifter',{body:'human',skin:'#f0bf93',hair:'#e05aa8',hairStyle:'mohawk',hat:'none',hatC:'#e05aa8',top:'vest',topC:'#f39a2b',top2:'#8c1a2a',bottom:'pants',botC:'#26357a',shoes:'#8c1a2a',belt:'#1d1f24',glasses:'dark',eyes:'wink',mouth:'grin'}]];
// The second lot, and the worlds that came after the first three: [type, name, whose]. Each goes in once, the first time the site runs with it here.
const MORE=[['Molly Brine','Kraken Captain',{body:'human',skin:'#d9a066',hair:'#8f2f24',hairStyle:'dreads',beard:'none',hat:'tricorn',hatC:'#1d1f24',top:'pirate',topC:'#1f5f5c',top2:'#e0b13a',bottom:'pants',botC:'#3a2b1a',shoeT:'tallboots',shoes:'#1d1f24',belt:'#5a3622',mask:'patch',eyes:'normal',brows:'angry',mouth:'grin',freckles:true}],
  ['Sable Reyes','Dust Marshal',{body:'human',skin:'#8d5524',hair:'#1d1f24',hairStyle:'long',beard:'none',hat:'cowboy',hatC:'#3a2b1a',top:'coat',topC:'#7a4a2a',top2:'#c9a14a',bottom:'jeans',botC:'#3a3e46',shoeT:'cowboy',shoes:'#5a3622',belt:'#1d1f24',mask:'bandana',maskC:'#8c1a2a',eyes:'angry',eye:'#4cbb3c',mouth:'neutral'}],
  ['Pip Sugar','Gumdrop Jester',{body:'goblin',skin:'#e88fb0',skinDye:true,hair:'#5ad1ff',hairStyle:'bald',hat:'jester',hatC:'#2a9d8f',top:'clown',topC:'#f4e6c8',top2:'#d8352a',bottom:'shorts',botC:'#2a9d8f',shoeT:'hightops',shoes:'#d8352a',eyes:'star',eyeS:'#f5d33f',mouth:'tongue'}],
  ['Aurelio','Cloud Pilot',{body:'human',skin:'#5c3a21',hair:'#f4f4f4',hairStyle:'afro',beard:'goatee',hat:'none',top:'bomber',topC:'#a0522d',top2:'#f1e6c8',bottom:'cargo',botC:'#6b6238',shoeT:'workboots',shoes:'#3a2b1a',scarf:'#f4f4f4',glasses:'aviator',specC:'#e0b13a',back:'backpack',backC:'#6b4a2e',eyes:'happy',mouth:'smile'}],
  ['Sergeant Button','Windup Soldier',{body:'robot',skin:'#e8c9a0',skinDye:true,hair:'#1d1f24',hairStyle:'bald',beard:'handlebar',hat:'peaked',hatC:'#26357a',top:'uniform',topC:'#b3263a',top2:'#e0b13a',bottom:'pants',botC:'#26357a',shoeT:'tallboots',shoes:'#1d1f24',belt:'#f4f4f4',eyes:'round',eye:'#2a6bd1',mouth:'smile',back:'wings',backC:'#e0b13a'}],
  ['Nerissa Deep','Abyss Diver',{body:'alien',skin:'#3fa6a0',skinDye:true,hair:'#26357a',hairStyle:'bald',hat:'scuba',hatC:'#c9a14a',top:'wetsuit',topC:'#1b2a44',top2:'#5ad1ff',bottom:'pants',botC:'#1b2a44',shoeT:'flippers',shoes:'#5ad1ff',back:'tank',backC:'#c9a14a',belt:'#9aa3ad',eye:'#5ad1ff',eyes:'glow',mouth:'neutral',bodC:'#5ad1ff'}],
  ['Grimble','Bog Alchemist',{body:'troll',skin:'#6c7f4a',skinDye:true,hair:'#3a2b1a',hairStyle:'spiky',beard:'braided',hat:'wizard',hatC:'#4a2f6b',top:'apron',topC:'#5a3622',top2:'#4f6b3a',bottom:'pants',botC:'#3a3e46',barefoot:true,belt:'#c9a14a',glasses:'round',specC:'#c9a14a',eyes:'side',eye:'#f5d33f',mouth:'gap',ears:'big'}],
  ['Seraphine','Fallen Halo',{body:'demon',skin:'#8c2436',skinDye:true,hair:'#f4f4f4',hairStyle:'bob',hat:'halo',hatC:'#f5d33f',top:'suit',topC:'#f4f4f4',top2:'#8c1a2a',bottom:'suit',botC:'#f4f4f4',shoeT:'heels',shoes:'#e0b13a',back:'wings',backC:'#1d1f24',eye:'#f5d33f',eyes:'lashes',mouth:'smirk',lip:'#1d1f24'}],
  ['Hollis Crane','Harvest Reaper',{body:'skeleton',skin:'#e8e4d8',hair:'#1d1f24',hairStyle:'bald',hat:'pumpkin',hatC:'#d9772a',top:'plaid',topC:'#5f3a2a',top2:'#c9a14a',bottom:'overalls',botC:'#2f3a4a',shoeT:'workboots',shoes:'#3a2b1a',cape:'#1d1f24',scarf:'#8c1a2a',eye:'#f39a2b',eyes:'glow',mouth:'teeth'}],
  ['Kaede','Petal Ronin',{body:'human',skin:'#f0bf93',hair:'#1d1f24',hairStyle:'ponytail',hat:'kabuto',hatC:'#a8536f',top:'gi',topC:'#ffb6c8',top2:'#5a1f33',bottom:'armor',botC:'#3a2433',shoeT:'sandals',shoes:'#5a3622',belt:'#5a1f33',cape:'#a8536f',eyes:'cat',eye:'#7d3cc8',mouth:'neutral',scar:true}]];
const LATER=[['pirate','Cutlass Cove','Molly Brine'],['gulch','Copperhead Gulch','Sable Reyes'],['candy','Sugarplum Hollow','Pip Sugar'],['cloud','Cloudrest','Aurelio'],['toybox','The Big Bedroom','Sergeant Button'],['pearl','Pearl Deep','Nerissa Deep']];
export const LOCKED='!';
export async function starters(db){if(await db.prepare("SELECT v FROM config WHERE k='starters'").first())return;
  const now=Date.now(),q=[db.prepare("INSERT INTO config (k,v) VALUES ('starters','1')")]; // all in one go, and only once: a second copy of the site doing this at the same moment trips over this row and undoes the lot
  await db.prepare('CREATE TABLE IF NOT EXISTS worlds (id INTEGER PRIMARY KEY AUTOINCREMENT, rid INTEGER NOT NULL, name TEXT NOT NULL, mode TEXT NOT NULL, tpl TEXT, data TEXT, thumb TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL)').run();
  const WN={zoo:'Hollow Creek Zoo',haunted:'Blackthorn Manor',castle:'Ravenhold'};
  for(let i=0;i<STARTERS.length;i++){const[name,av,look,w]=STARTERS[i];let n=name;for(let k=2;k<20&&await db.prepare('SELECT rid FROM accounts WHERE lname=?').bind(n.toLowerCase()).first();k++)n=name+' '+k;const l=n.toLowerCase();
    q.push(db.prepare('INSERT INTO accounts (name,lname,pw,salt,created) VALUES (?,?,?,?,?)').bind(n,l,LOCKED,LOCKED,now));
    q.push(db.prepare('INSERT INTO avatars (rid,name,look,created) SELECT rid,?,?,? FROM accounts WHERE lname=?').bind(av,JSON.stringify(look),now-i,l));
    if(w)q.push(db.prepare('INSERT INTO worlds (rid,name,mode,tpl,created,updated) SELECT rid,?,?,?,?,? FROM accounts WHERE lname=?').bind(WN[w],w,w,now-i,now-i,l))}
  try{await db.batch(q)}catch(e){if(!await db.prepare("SELECT v FROM config WHERE k='starters'").first())throw e}}
const once=async(db,k,q)=>{try{await db.batch([db.prepare("INSERT INTO config (k,v) VALUES (?,'1')").bind(k),...q])}catch(e){if(!await db.prepare('SELECT v FROM config WHERE k=?').bind(k).first())throw e}};
async function additions(db){const has=new Set(((await db.prepare("SELECT k FROM config WHERE k='starters2' OR k LIKE 'w:%'").all()).results||[]).map(r=>r.k)),now=Date.now();
  if(!has.has('starters2')){const q=[];for(let i=0;i<MORE.length;i++){const[name,av,look]=MORE[i];let n=name;for(let k=2;k<20&&await db.prepare('SELECT rid FROM accounts WHERE lname=?').bind(n.toLowerCase()).first();k++)n=name+' '+k;const l=n.toLowerCase();
      q.push(db.prepare('INSERT INTO accounts (name,lname,pw,salt,created) VALUES (?,?,?,?,?)').bind(n,l,LOCKED,LOCKED,now),db.prepare('INSERT INTO avatars (rid,name,look,created) SELECT rid,?,?,? FROM accounts WHERE lname=?').bind(av,JSON.stringify(look),now-i,l))}await once(db,'starters2',q)}
  for(const[m,n,by]of LATER)if(!has.has('w:'+m)){const a=await db.prepare('SELECT rid FROM accounts WHERE pw=? AND (lname=? OR lname LIKE ?) ORDER BY rid LIMIT 1').bind(LOCKED,by.toLowerCase(),by.toLowerCase()+' %').first();if(a)await once(db,'w:'+m,[db.prepare('INSERT INTO worlds (rid,name,mode,tpl,created,updated) VALUES (?,?,?,?,?,?)').bind(a.rid,n,m,m,now,now)])}}
let ready=false;
async function setup(db){if(ready)return;await acctSetup(db);
  await db.prepare('CREATE TABLE IF NOT EXISTS avatars (id INTEGER PRIMARY KEY AUTOINCREMENT, rid INTEGER NOT NULL, name TEXT NOT NULL, look TEXT NOT NULL, created INTEGER NOT NULL)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS avatars_rid ON avatars(rid)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS avatar_wear (k TEXT NOT NULL, w TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (k,w,day))').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS avatar_wear_day ON avatar_wear(day)').run();await starters(db);await additions(db);ready=true}
// a look is a flat list of short names, colors and yes/nos; the game checks every value again before it draws one
function cleanLook(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};let n=0;for(const k of Object.keys(o)){if(!/^[A-Za-z0-9]{2,12}$/.test(k))continue;const v=o[k];if(v===null||typeof v==='boolean'||typeof v==='string'&&/^#?[A-Za-z0-9]{0,16}$/.test(v)){r[k]=v;if(++n>60)return null}}return n>=6?r:null}
const row=(x,me)=>{let look=null;try{look=JSON.parse(x.look)}catch(e){}return{id:x.id,name:x.name,by:x.by||null,look,wears:x.n||0,mine:me?x.rid===me:undefined}};
async function gallery(db,me){const from=Math.floor(Date.now()/DAY)-WEEK+1;
  const top=(await db.prepare('SELECT k,COUNT(DISTINCT w) AS n FROM avatar_wear WHERE day>=? GROUP BY k ORDER BY n DESC,MAX(day) DESC LIMIT 60').bind(from).all()).results||[];
  const shared=(await db.prepare("SELECT v.id,v.rid,v.name,v.look,v.created,a.name AS by,(SELECT COUNT(DISTINCT w) FROM avatar_wear WHERE k='s:'||v.id AND day>=?) AS n FROM avatars v LEFT JOIN accounts a ON a.rid=v.rid ORDER BY n DESC,v.created DESC LIMIT 120").bind(from).all()).results||[];
  return{presets:top.filter(t=>t.k.startsWith('p:')).map(t=>({id:t.k.slice(2),wears:t.n})),shared:shared.map(x=>row(x,me))}}
export{setup as avatarSetup};
export async function onRequest({request,env}){
  if(!env.DB)return json({error:'no-db'},503);const db=env.DB;
  try{await setup(db)}catch(e){return json({error:'db setup failed'},500)}
  try{
    if(request.method==='GET')return json(await gallery(db,null),200,{'cache-control':'public, max-age=45'});
    if(request.method!=='POST')return json({error:'method not allowed'},405);
    let b;try{b=JSON.parse((await request.text()).slice(0,4000))}catch(e){return json({error:'bad json'},400)}
    const ip=request.headers.get('cf-connecting-ip')||'0.0.0.0',op=String(b.op||'');
    if(op==='wear'){const k=String(b.k||'');if(!/^(p:[a-z0-9_]{2,24}|s:\d{1,9})$/.test(k))return json({error:'bad avatar'},400);
      const w=(await sha((await pepper(db))+'wear'+ip)).slice(0,20);if(await limited(db,'wear:'+w,40,3600e3))return json({ok:true});
      if(k[0]==='s'&&!await db.prepare('SELECT id FROM avatars WHERE id=?').bind(+k.slice(2)).first())return json({error:'gone'},404);
      const day=Math.floor(Date.now()/DAY);await db.prepare('INSERT OR IGNORE INTO avatar_wear (k,w,day) VALUES (?,?,?)').bind(k,w,day).run();
      if(Math.random()<.02)await db.prepare('DELETE FROM avatar_wear WHERE day<?').bind(day-30).run();return json({ok:true})}
    const me=await who(db,b.token);if(!me)return json({error:'Sign in to share avatars'},401);
    if(op==='list')return json(await gallery(db,me.rid));
    if(op==='share'){const[n,err]=checkName(b.name);if(err)return json({error:err},400);const look=cleanLook(b.look);if(!look)return json({error:'bad look'},400);
      if(await limited(db,'avshare:'+me.rid,10,3600e3))return json({error:'Too many at once. Try again later.'},429);
      const c=await db.prepare('SELECT COUNT(*) AS n FROM avatars WHERE rid=?').bind(me.rid).first();if(c&&c.n>=MAXEACH)return json({error:'You can share up to '+MAXEACH+'. Remove one first.'},409);
      const js=JSON.stringify(look),same=await db.prepare('SELECT id FROM avatars WHERE look=?').bind(js).first();if(same)return json({error:'That avatar is already shared'},409);
      const r=await db.prepare('INSERT INTO avatars (rid,name,look,created) VALUES (?,?,?,?) RETURNING id').bind(me.rid,n,js,Date.now()).first();return json({ok:true,id:r&&r.id})}
    if(op==='remove'){const id=b.id|0,x=await db.prepare('SELECT rid FROM avatars WHERE id=?').bind(id).first();if(!x)return json({ok:true});if(x.rid!==me.rid&&!OWN.has(me.rid))return json({error:'That one isn\'t yours'},403);
      await db.prepare('DELETE FROM avatars WHERE id=?').bind(id).run();await db.prepare('DELETE FROM avatar_wear WHERE k=?').bind('s:'+id).run();return json({ok:true})}
    return json({error:'bad op'},400);
  }catch(e){return json({error:String(e&&e.message||e).slice(0,160)},500)}
}
