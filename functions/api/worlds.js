// Worlds players have published. Anyone can pick one and host their own copy; nobody's copy changes the original. Uses the same D1 database (binding DB) as accounts.
// A play counts once a day for each network, like a wear does, and is kept as a salted hash. A like is one for each account, or for each network when nobody's signed in.
// Trending is the last seven days of both, with a like worth three plays.
import{who,sha,pepper,limited,badName,OWN,ID0}from'./account.js';
import{avatarSetup}from'./avatars.js';
const H={'content-type':'application/json','cache-control':'no-store'},DAY=864e5,WEEK=7,MAXEACH=5,MAXDATA=1500000,MAXTHUMB=60000;
const MODES=new Set(['village','ultraplains','city','desert','jungle','space','plains','zoo','haunted','castle','pirate','gulch','candy','cloud','toybox','pearl','turtle','watch','book','glow','ember']);
const json=(o,s=200,h)=>new Response(JSON.stringify(o),{status:s,headers:{...H,...h}});
let ready=false;
async function setup(db){if(ready)return;const all=await avatarSetup(db); // false while there's still something of the game's own to put in, so the next visit carries on
  await db.prepare('CREATE TABLE IF NOT EXISTS worlds (id INTEGER PRIMARY KEY AUTOINCREMENT, rid INTEGER NOT NULL, name TEXT NOT NULL, mode TEXT NOT NULL, tpl TEXT, data TEXT, thumb TEXT, created INTEGER NOT NULL, updated INTEGER NOT NULL)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS worlds_rid ON worlds(rid)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS world_play (id INTEGER NOT NULL, w TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (id,w,day))').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS world_play_day ON world_play(day)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS world_like (id INTEGER NOT NULL, w TEXT NOT NULL, day INTEGER NOT NULL, PRIMARY KEY (id,w))').run();ready=all}
async function list(db,me){const from=Math.floor(Date.now()/DAY)-WEEK+1;
  const r=(await db.prepare("SELECT v.id,v.rid,v.name,v.mode,v.tpl,v.updated,v.thumb IS NOT NULL AS pic,a.name AS by,(SELECT COUNT(DISTINCT w) FROM world_play p WHERE p.id=v.id AND p.day>=?) AS n,(SELECT COUNT(*) FROM world_like l WHERE l.id=v.id) AS lk,(SELECT COUNT(*) FROM world_like l WHERE l.id=v.id AND l.day>=?) AS lr,EXISTS(SELECT 1 FROM world_like l WHERE l.id=v.id AND l.w=?) AS ld FROM worlds v LEFT JOIN accounts a ON a.rid=v.rid ORDER BY n+3*lr DESC,lk DESC,v.created DESC LIMIT 100").bind(from,from,me?'a'+me:'').all()).results||[];
  return{worlds:r.map(x=>({id:x.id,name:x.name,by:x.by||null,pid:ID0+x.rid,mode:x.mode,tpl:x.tpl||null,plays:x.n||0,likes:x.lk||0,liked:me?!!x.ld:undefined,pic:x.pic?x.updated:0,mine:me?x.rid===me:undefined}))}}
export async function onRequest({request,env}){
  if(!env.DB)return json({error:'no-db'},503);const db=env.DB;
  try{await setup(db)}catch(e){return json({error:'db setup failed'},500)}
  try{const url=new URL(request.url);
    if(request.method==='GET'){const pic=url.searchParams.get('pic'),id=url.searchParams.get('id');
      if(pic){const x=await db.prepare('SELECT thumb FROM worlds WHERE id=?').bind(pic|0).first();if(!x||!x.thumb)return new Response('',{status:404});const b=Uint8Array.from(atob(x.thumb),c=>c.charCodeAt(0));return new Response(b,{headers:{'content-type':'image/jpeg','x-content-type-options':'nosniff','cache-control':'public, max-age=86400'}})}
      if(id){const x=await db.prepare('SELECT data,mode FROM worlds WHERE id=?').bind(id|0).first();return x&&x.data?json({ok:true,mode:x.mode,data:x.data}):json({error:'That world is gone'},404)}
      return json(await list(db,null),200,{'cache-control':'public, max-age=30'})}
    if(request.method!=='POST')return json({error:'method not allowed'},405);
    if(+(request.headers.get('content-length')||0)>MAXDATA+MAXTHUMB+4000)return json({error:'This world is too big to publish'},413);
    let b;try{b=JSON.parse(await request.text())}catch(e){return json({error:'bad json'},400)}
    const ip=request.headers.get('cf-connecting-ip')||'0.0.0.0',op=String(b.op||'');
    if(op==='play'){const id=b.id|0,w=(await sha((await pepper(db))+'play'+ip)).slice(0,20);if(await limited(db,'play:'+w,40,3600e3))return json({ok:true});
      if(!await db.prepare('SELECT id FROM worlds WHERE id=?').bind(id).first())return json({error:'gone'},404);const day=Math.floor(Date.now()/DAY);
      await db.prepare('INSERT OR IGNORE INTO world_play (id,w,day) VALUES (?,?,?)').bind(id,w,day).run();if(Math.random()<.02)await db.prepare('DELETE FROM world_play WHERE day<?').bind(day-30).run();return json({ok:true})}
    if(op==='like'){const id=b.id|0,u=b.token?await who(db,b.token):null,w=u?'a'+u.rid:(await sha((await pepper(db))+'like'+ip)).slice(0,20);if(await limited(db,'like:'+w,60,3600e3))return json({error:'Too many at once. Try again later.'},429);
      if(!await db.prepare('SELECT id FROM worlds WHERE id=?').bind(id).first())return json({error:'That world is gone'},404);
      if(b.on)await db.prepare('INSERT OR IGNORE INTO world_like (id,w,day) VALUES (?,?,?)').bind(id,w,Math.floor(Date.now()/DAY)).run();else await db.prepare('DELETE FROM world_like WHERE id=? AND w=?').bind(id,w).run();
      const c=await db.prepare('SELECT COUNT(*) AS n FROM world_like WHERE id=?').bind(id).first();return json({ok:true,likes:c&&c.n||0})}
    const me=await who(db,b.token);if(!me)return json({error:'Sign in to publish worlds'},401);
    if(op==='list')return json(await list(db,me.rid));
    if(op==='publish'){const nm=String(b.name||'').replace(/[^A-Za-z0-9 _-]/g,'').replace(/\s+/g,' ').trim();let n=null;
      if(nm.length<3||nm.length>32)return json({error:'World names need 3 to 32 characters'},400);if(badName(nm))return json({error:"That name isn't allowed"},400);n=nm;
      if(!MODES.has(b.mode))return json({error:'bad world type'},400);
      const data=String(b.data||''),th=String(b.thumb||'');if(data.length<40||data.length>MAXDATA)return json({error:data.length>40?'This world is too big to publish':'Nothing to publish'},data.length>40?413:400);if(!/^H4sI[A-Za-z0-9+/=]+$/.test(data))return json({error:'bad world'},400);
      const thumb=th&&th.length<=MAXTHUMB&&/^\/9j\/[A-Za-z0-9+/=]+$/.test(th)?th:null,now=Date.now();
      if(await limited(db,'wpub:'+me.rid,12,3600e3))return json({error:'Too many at once. Try again later.'},429);
      if(b.id){const x=await db.prepare('SELECT rid FROM worlds WHERE id=?').bind(b.id|0).first();if(!x||x.rid!==me.rid)return json({error:'That one isn\'t yours'},403);await db.prepare('UPDATE worlds SET name=?,mode=?,data=?,thumb=COALESCE(?,thumb),updated=? WHERE id=?').bind(n,b.mode,data,thumb,now,b.id|0).run();return json({ok:true,id:b.id|0})}
      const c=await db.prepare('SELECT COUNT(*) AS n FROM worlds WHERE rid=?').bind(me.rid).first();if(c&&c.n>=MAXEACH)return json({error:'You can publish up to '+MAXEACH+'. Remove one first.'},409);
      const r=await db.prepare('INSERT INTO worlds (rid,name,mode,data,thumb,created,updated) VALUES (?,?,?,?,?,?,?) RETURNING id').bind(me.rid,n,b.mode,data,thumb,now,now).first();return json({ok:true,id:r&&r.id})}
    if(op==='remove'){const id=b.id|0,x=await db.prepare('SELECT rid FROM worlds WHERE id=?').bind(id).first();if(!x)return json({ok:true});if(x.rid!==me.rid&&!OWN.has(me.rid))return json({error:'That one isn\'t yours'},403);
      await db.prepare('DELETE FROM worlds WHERE id=?').bind(id).run();await db.prepare('DELETE FROM world_play WHERE id=?').bind(id).run();await db.prepare('DELETE FROM world_like WHERE id=?').bind(id).run();return json({ok:true})}
    return json({error:'bad op'},400);
  }catch(e){return json({error:String(e&&e.message||e).slice(0,160)},500)}
}
