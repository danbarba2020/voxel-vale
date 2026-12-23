// Debug recordings: with "Debug" switched on in the settings, the game notes what was going on whenever the frame rate dips, and sends it here.
// Counts and timings only (people, cars, bullets, how long each part of a frame took, the graphics card): no names, chat, codes or addresses. Nothing can be read back from here, only from the database itself.
const H={'content-type':'application/json','cache-control':'no-store'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
let ready=false;
async function setup(db){if(ready)return;await db.prepare('CREATE TABLE IF NOT EXISTS perf (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, sess TEXT, version TEXT, data TEXT)').run();ready=true}
const clean=(s,n)=>String(s==null?'':s).replace(/[^\w .-]/g,'').trim().slice(0,n);
export async function onRequest({request,env}){
  if(request.method!=='POST')return json({error:'method not allowed'},405);
  if(!env.DB)return json({error:'no-db'},503);
  const o=request.headers.get('origin');if(!o||new URL(request.url).origin!==o)return json({error:'forbidden'},403);
  const raw=await request.text();if(raw.length>60000)return json({error:'too big'},413);
  let b;try{b=JSON.parse(raw)}catch(e){return json({error:'bad json'},400)}
  if(!b||typeof b!=='object'||!Array.isArray(b.ev))return json({error:'bad report'},400);
  const db=env.DB,now=Date.now();
  try{await setup(db);
    const c=await db.prepare('SELECT COUNT(*) AS n FROM perf WHERE at>?').bind(now-86400000).first();if(c&&c.n>=2000)return json({error:'enough for today'},429);
    await db.prepare('INSERT INTO perf (at,sess,version,data) VALUES (?,?,?,?)').bind(now,clean(b.s,12),clean(b.v,12),raw).run();
    if(Math.random()<.03)await db.prepare('DELETE FROM perf WHERE at<?').bind(now-14*86400000).run()}catch(e){return json({error:'db'},500)}
  return json({ok:true})}
