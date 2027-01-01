// Avatars players have shared, and which avatars are being worn the most. Uses the same D1 database (binding DB) as accounts.
// A wear counts once a day for each network, whatever anybody sends, and is kept as a salted hash. Trending is the last seven days.
import{setup as acctSetup,who,sha,pepper,limited,checkName,OWN}from'./account.js';
const H={'content-type':'application/json','cache-control':'no-store'},DAY=864e5,WEEK=7,MAXEACH=12;
const json=(o,s=200,h)=>new Response(JSON.stringify(o),{status:s,headers:{...H,...h}});
let ready=false;
async function setup(db){if(ready)return;await acctSetup(db);
  await db.prepare('CREATE TABLE IF NOT EXISTS avatars (id INTEGER PRIMARY KEY AUTOINCREMENT, rid INTEGER NOT NULL, name TEXT NOT NULL, look TEXT NOT NULL, created INTEGER NOT NULL)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS avatars_rid ON avatars(rid)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS avatar_wear (k TEXT NOT NULL, w TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (k,w,day))').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS avatar_wear_day ON avatar_wear(day)').run();ready=true}
// a look is a flat list of short names, colors and yes/nos; the game checks every value again before it draws one
function cleanLook(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};let n=0;for(const k of Object.keys(o)){if(!/^[A-Za-z0-9]{2,12}$/.test(k))continue;const v=o[k];if(v===null||typeof v==='boolean'||typeof v==='string'&&/^#?[A-Za-z0-9]{0,16}$/.test(v)){r[k]=v;if(++n>40)return null}}return n>=6?r:null}
const row=(x,me)=>{let look=null;try{look=JSON.parse(x.look)}catch(e){}return{id:x.id,name:x.name,by:x.by||null,look,wears:x.n||0,mine:me?x.rid===me:undefined}};
async function gallery(db,me){const from=Math.floor(Date.now()/DAY)-WEEK+1;
  const top=(await db.prepare('SELECT k,COUNT(DISTINCT w) AS n FROM avatar_wear WHERE day>=? GROUP BY k ORDER BY n DESC,MAX(day) DESC LIMIT 60').bind(from).all()).results||[];
  const shared=(await db.prepare("SELECT v.id,v.rid,v.name,v.look,v.created,a.name AS by,(SELECT COUNT(DISTINCT w) FROM avatar_wear WHERE k='s:'||v.id AND day>=?) AS n FROM avatars v LEFT JOIN accounts a ON a.rid=v.rid ORDER BY n DESC,v.created DESC LIMIT 120").bind(from).all()).results||[];
  return{presets:top.filter(t=>t.k.startsWith('p:')).map(t=>({id:t.k.slice(2),wears:t.n})),shared:shared.map(x=>row(x,me))}}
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
