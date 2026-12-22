// Crash reports. A tab that runs out of memory can't say so itself: the game keeps a small note of how it was doing, and the next time it opens it sends the note left behind by a session that never closed properly.
// Technical details only (version, browser, graphics card, memory, frame rate, errors): no names, chat, codes or addresses. Nothing can be read back from here, only from the database itself.
const H={'content-type':'application/json','cache-control':'no-store'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
let ready=false;
async function setup(db){if(ready)return;await db.prepare('CREATE TABLE IF NOT EXISTS crashes (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT, version TEXT, role TEXT, minutes REAL, gpu TEXT, ua TEXT, data TEXT)').run();ready=true}
const clean=(s,n)=>String(s==null?'':s).replace(/[<>\u0000-\u001f]/g,' ').trim().slice(0,n);
export async function onRequest({request,env}){
  if(request.method!=='POST')return json({error:'method not allowed'},405);
  if(!env.DB)return json({error:'no-db'},503);
  const o=request.headers.get('origin');if(!o||new URL(request.url).origin!==o)return json({error:'forbidden'},403);
  const raw=await request.text();if(raw.length>9000)return json({error:'too big'},413);
  let b;try{b=JSON.parse(raw)}catch(e){return json({error:'bad json'},400)}
  if(!b||typeof b!=='object'||Array.isArray(b))return json({error:'bad report'},400);
  const db=env.DB,now=Date.now();
  try{await setup(db);
    const c=await db.prepare('SELECT COUNT(*) AS n FROM crashes WHERE at>?').bind(now-86400000).first();if(c&&c.n>=400)return json({error:'enough for today'},429);
    await db.prepare('INSERT INTO crashes (at,kind,version,role,minutes,gpu,ua,data) VALUES (?,?,?,?,?,?,?,?)').bind(now,b.kind==='gpu'?'gpu':'crash',clean(b.v,12),clean(b.role,10),Math.max(0,Math.min(1e5,+b.min||0)),clean(b.gpu,160),clean(request.headers.get('user-agent'),240),raw).run();
    if(Math.random()<.05)await db.prepare('DELETE FROM crashes WHERE at<?').bind(now-60*86400000).run()}catch(e){return json({error:'db'},500)}
  return json({ok:true})}
