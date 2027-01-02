// Bimajin public server list. Needs a D1 database bound as DB (Pages → Settings → Bindings).
// Games are peer-to-peer: this only lists who is hosting. Hosts check passwords themselves.
const H={'content-type':'application/json','cache-control':'no-store'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
const LIVE=75000;let ready=false;
async function setup(db){if(ready)return;await db.prepare('CREATE TABLE IF NOT EXISTS servers (id TEXT PRIMARY KEY, secret TEXT NOT NULL, code TEXT NOT NULL, name TEXT NOT NULL, host TEXT, mode TEXT, players INTEGER, max INTEGER, locked INTEGER, updated INTEGER NOT NULL)').run();
  // visits: how many people have come in since it opened (every rise in the head count)
  for(const c of['visits INTEGER DEFAULT 1','since INTEGER'])try{await db.prepare('ALTER TABLE servers ADD COLUMN '+c).run()}catch(e){}
  await db.prepare('CREATE INDEX IF NOT EXISTS servers_updated ON servers(updated)').run();ready=true}
const clean=(s,n)=>String(s||'').replace(/[<>&`\u0000-\u001f]/g,'').trim().slice(0,n);
export async function onRequest({request,env}){
  if(!env.DB)return json({error:'no-db'},503);
  const db=env.DB,now=Date.now();
  try{await setup(db)}catch(e){return json({error:'db setup failed'},500)}
  if(request.method==='GET'){
    const r=await db.prepare('SELECT code,name,host,mode,players,max,locked,visits,since FROM servers WHERE updated>? ORDER BY players DESC, updated DESC LIMIT 100').bind(now-LIVE).all();
    return json({servers:(r.results||[]).map(x=>({code:x.code,name:x.name,host:x.host,mode:x.mode,players:x.players,max:x.max,locked:!!x.locked,visits:x.visits||1,up:x.since?Math.max(0,Math.round((now-x.since)/60000)):0}))})}
  if(request.method!=='POST')return json({error:'method not allowed'},405);
  let b;try{b=JSON.parse((await request.text()).slice(0,4000))}catch(e){return json({error:'bad json'},400)}
  const id=String(b.id||''),secret=String(b.secret||'');
  if(!/^s[a-z0-9]{6,16}$/.test(id)||!/^[a-f0-9]{32}$/.test(secret))return json({error:'bad id'},400);
  if(b.op==='down'){await db.prepare('DELETE FROM servers WHERE id=? AND secret=?').bind(id,secret).run();return json({ok:true})}
  if(b.op!=='up')return json({error:'bad op'},400);
  const code=String(b.code||'').toUpperCase();if(!/^[A-Z0-9]{6}$/.test(code))return json({error:'bad code'},400);
  const max=Math.max(2,Math.min(32,b.max|0)),players=Math.max(1,Math.min(max,b.players|0));
  const ex=await db.prepare('SELECT secret FROM servers WHERE id=?').bind(id).first();
  if(ex&&ex.secret!==secret)return json({error:'forbidden'},403);
  if(!ex){const c=await db.prepare('SELECT COUNT(*) AS n FROM servers WHERE updated>?').bind(now-LIVE).first();if(c&&c.n>=300)return json({error:'the server list is full'},429)}
  await db.prepare('INSERT INTO servers (id,secret,code,name,host,mode,players,max,locked,updated,visits,since) VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET visits=COALESCE(servers.visits,1)+MAX(0,excluded.players-servers.players),since=COALESCE(servers.since,excluded.since),code=excluded.code,name=excluded.name,host=excluded.host,mode=excluded.mode,players=excluded.players,max=excluded.max,locked=excluded.locked,updated=excluded.updated')
    .bind(id,secret,code,clean(b.name,32)||'Blockwise world',clean(b.host,16)||'Monk',['city','village','plains','ultraplains','disaster','desert','jungle','space','zoo','haunted','castle','pirate','gulch','candy','cloud','toybox','pearl','turtle','watch','book','glow','ember'].includes(b.mode)?b.mode:'village',players,max,b.locked?1:0,now,players,now).run();
  if(Math.random()<.05)await db.prepare('DELETE FROM servers WHERE updated<?').bind(now-600000).run();
  return json({ok:true})}
