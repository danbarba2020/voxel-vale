// A way in for players whose network blocks direct connections: short-lived passes for Cloudflare's relay (Realtime TURN).
// The game only asks after a direct connection has failed, so hardly anybody uses it. The first 1,000 GB a month are free, and the limits here keep it far below that.
// Needs TURN_KEY_ID and TURN_KEY_API_TOKEN (Pages → Settings → Variables) and the D1 database bound as DB. Addresses are only kept scrambled, for a day, to count by.
const H={'content-type':'application/json','cache-control':'no-store'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
const A_DAY=100,EACH=10,TTL=6*3600;let ready=false;const check={t:0,ok:false};
const pass=(env,ttl)=>fetch('https://rtc.live.cloudflare.com/v1/turn/keys/'+env.TURN_KEY_ID+'/credentials/generate-ice-servers',{method:'POST',headers:{authorization:'Bearer '+env.TURN_KEY_API_TOKEN,'content-type':'application/json'},body:JSON.stringify({ttl}),signal:AbortSignal.timeout(6000)});
async function setup(db){if(ready)return;await db.prepare('CREATE TABLE IF NOT EXISTS turn_use (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day,who))').run();ready=true}
export async function onRequest({request,env}){
  if(request.method==='GET'){ // is it working? Says yes or no, never hands out a pass
    if(!check.t||Date.now()-check.t>600000){check.t=Date.now();check.ok=false;try{const r=await pass(env,60);check.ok=r.ok}catch(e){}}return json({relay:check.ok})}
  if(request.method!=='POST')return json({error:'method not allowed'},405);
  const o=request.headers.get('origin');if(!o||new URL(request.url).origin!==o)return json({error:'forbidden'},403);
  if(!env.TURN_KEY_ID||!env.TURN_KEY_API_TOKEN||!env.DB)return json({error:'no relay'},503);
  try{await setup(env.DB);const day=new Date().toISOString().slice(0,10),ip=request.headers.get('cf-connecting-ip')||'',b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+ip+env.TURN_KEY_ID)),who=[...new Uint8Array(b)].slice(0,8).map(v=>v.toString(16).padStart(2,'0')).join('');
    const c=await env.DB.prepare('SELECT COALESCE(SUM(n),0) AS t, COALESCE(SUM(CASE WHEN who=? THEN n END),0) AS m FROM turn_use WHERE day=?').bind(who,day).first();if(c.t>=A_DAY||c.m>=EACH)return json({error:'enough for today'},429);
    await env.DB.prepare('INSERT INTO turn_use (day,who,n) VALUES (?,?,1) ON CONFLICT(day,who) DO UPDATE SET n=n+1').bind(day,who).run();if(Math.random()<.1)await env.DB.prepare('DELETE FROM turn_use WHERE day<?').bind(day).run()}catch(e){return json({error:'db'},500)}
  try{const r=await pass(env,TTL);if(!r.ok)return json({error:'relay'},502);
    const j=await r.json(),L=[].concat(j.iceServers||[]).map(s=>{const urls=[].concat(s.urls||[]).filter(u=>/^stun:.*:3478$|:3478\?transport=udp$|:80\?transport=tcp$|^turns:.*:443\?transport=tcp$/.test(u));return s.username?{urls,username:s.username,credential:s.credential}:{urls}}).filter(s=>s.urls.length);
    return json({iceServers:L})}catch(e){return json({error:'relay'},502)}}
