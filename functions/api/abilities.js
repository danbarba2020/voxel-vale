// Each player's abilities, kept per world in the same D1 database (binding DB) as accounts.
// Signed-in players are recognised by their session token; guests by a hash of their random device ID.
const H={'content-type':'application/json','cache-control':'no-store'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
let ready=false;
export async function onRequest({request,env}){
  if(!env.DB)return json({error:'no-db'},503);
  if(request.method!=='POST')return json({error:'method not allowed'},405);
  let b;try{b=JSON.parse((await request.text()).slice(0,3000))}catch(e){return json({error:'bad json'},400)}
  const db=env.DB,world=String(b.world||'');
  if(!/^[A-Za-z0-9_-]{1,40}$/.test(world))return json({error:'bad world'},400);
  try{
    if(!ready){await db.prepare('CREATE TABLE IF NOT EXISTS abilities (world TEXT NOT NULL, owner TEXT NOT NULL, list TEXT NOT NULL, updated INTEGER, PRIMARY KEY (world,owner))').run();ready=true}
    let owner='';
    if(b.token){const s=/^[a-f0-9]{64}$/.test(String(b.token))&&await db.prepare('SELECT rid FROM sessions WHERE tok=?').bind(await sha(b.token)).first();
      if(!s)return json({error:'signed out'},401);owner='a:'+s.rid}
    else if(/^[a-z0-9]{8,40}$/.test(String(b.dev||'')))owner='d:'+await sha(b.dev);
    else return json({error:'who are you'},400);
    if(b.op==='get'){const r=await db.prepare('SELECT list FROM abilities WHERE world=? AND owner=?').bind(world,owner).first();return json({ok:true,list:r?JSON.parse(r.list):[]})}
    if(b.op==='set'){const list=(Array.isArray(b.list)?b.list:[]).filter(k=>/^[a-z]{2,24}$/.test(k)).slice(0,60);
      await db.prepare('INSERT INTO abilities (world,owner,list,updated) VALUES (?,?,?,?) ON CONFLICT(world,owner) DO UPDATE SET list=excluded.list,updated=excluded.updated').bind(world,owner,JSON.stringify(list),Date.now()).run();
      return json({ok:true})}
    return json({error:'bad op'},400);
  }catch(e){return json({error:String(e&&e.message||e).slice(0,160)},500)}
}
