// Bimajin accounts + join tickets. Uses the same D1 database (binding DB) as the server list.
// Accounts: everyone starts as a Guest; registering gives an official game ID and a name the player picks (Player<ID> if an old copy of the game sends none), which can be changed later.
// Tickets: a joining player asks for a one-time ticket; the host redeems it to learn a salted hash of the joiner's IP (never the IP itself),
// their account ID and device ID, so bans survive new accounts.
const H={'content-type':'application/json','cache-control':'no-store'};
const CATS=new Set(['Props','Items','Weapons','Wearables','Vehicles','Buildings','Animals','People']);
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:H});
// Player IDs count up from 100: the first account is 100, the next 101. OWN: the game's own accounts, which see the whole spawner
const ID0=99,OWN=new Set([1,2]);let ready=false;
async function setup(db){if(ready)return;
  await db.prepare('CREATE TABLE IF NOT EXISTS accounts (rid INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, lname TEXT NOT NULL UNIQUE, pw TEXT NOT NULL, salt TEXT NOT NULL, created INTEGER, renamed INTEGER)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS sessions (tok TEXT PRIMARY KEY, rid INTEGER NOT NULL, created INTEGER)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS tickets (tk TEXT PRIMARY KEY, iph TEXT, rid INTEGER, dev TEXT, created INTEGER)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS attempts (k TEXT PRIMARY KEY, n INTEGER, t INTEGER)').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS spawned (rid INTEGER NOT NULL, name TEXT NOT NULL, cat TEXT, t INTEGER, PRIMARY KEY (rid,name))').run();
  await db.prepare('CREATE TABLE IF NOT EXISTS campaign (rid INTEGER PRIMARY KEY, v TEXT NOT NULL, n INTEGER NOT NULL, t INTEGER)').run();ready=true}
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return hex(a)};
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
// stored as "rounds$hash"; a bare hash is from when it was 20000, and is redone the next time its owner signs in. 100000 is the most Cloudflare allows
const ROUNDS=100000;
async function pbk(pw,salt,n=ROUNDS){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);return n+'$'+hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:n},k,256))}
// With the PW_PEPPER secret set, the stored value is "p$rounds$HMAC(pepper, hash)": a copy of the database alone can't be used to guess passwords.
// The secret lives in Cloudflare, never in the database or this repo. Changing or losing it locks out every peppered account
async function hmac(key,s){const k=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,enc.encode(s)))}
async function seal(pw,salt,pep,n=ROUNDS){const h=await pbk(pw,salt,n);return pep?'p$'+n+'$'+await hmac(pep,h.slice(h.indexOf('$')+1)):h}
async function pwOk(pw,row,pep){if(row.pw.startsWith('p$')){if(!pep)throw new Error('Sign-in is unavailable: the server is missing its password secret');return await seal(pw,row.salt,pep,parseInt(row.pw.slice(2),10))===row.pw}
  const old=!row.pw.includes('$'),n=old?20000:parseInt(row.pw,10);return await pbk(pw,row.salt,n)===(old?n+'$':'')+row.pw}
// redone at sign-in: too few rounds, or no pepper yet
const stale=(v,pep)=>pep?!v.startsWith('p$'+ROUNDS+'$'):!v.startsWith('p$')&&!v.startsWith(ROUNDS+'$')
async function pepper(db){let r=await db.prepare('SELECT v FROM config WHERE k=?').bind('ipsalt').first();if(r)return r.v;const v=rnd(24);await db.prepare('INSERT OR IGNORE INTO config (k,v) VALUES (?,?)').bind('ipsalt',v).run();r=await db.prepare('SELECT v FROM config WHERE k=?').bind('ipsalt').first();return r.v}
// names: 3-16 letters, numbers, spaces, _ - ; no swearing; Guest/Player prefixes are reserved
const BAD=['fuck','shit','cunt','bitch','nigg','faggot','retard','rapist','nazi','hitler','whore','slut','wank','twat','pussy','asshole','penis','vagina','porn','dildo','pedo','paedo','molest','kike','spastic','tranny','jizz','bollock','killyourself','motherf','cocksuck'];
const BADW=['sex','cum','anal','arse','dick','cock','tits','boob','piss','prick','fag','paki','dyke','kys','bastard','rape','chink','nonce','smeg'];
function norm(t){return String(t).toLowerCase().replace(/0/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/[4@]/g,'a').replace(/[5$]/g,'s').replace(/7/g,'t')}
function badName(n){const t=norm(n),flat=t.replace(/[^a-z]/g,'');if(BAD.some(w=>flat.includes(w)))return true;const words=t.split(/[^a-z]+/).filter(Boolean);return words.some(w=>BADW.includes(w)||BADW.some(b=>w===b+'s'))}
function checkName(n){n=String(n||'').replace(/\s+/g,' ').trim();if(n.length<3)return[null,'Names need at least 3 characters'];if(n.length>16)return[null,'Names can be up to 16 characters'];if(!/^[A-Za-z0-9 _-]+$/.test(n))return[null,'Use letters, numbers, spaces, _ or - only'];if(/^(gu[e3][s5][t7]|p[l1i][a4]y[e3]r)[s5]?\d*$/i.test(n.replace(/[ _-]/g,''))||/^(admin|moderator|mod|host|server|system|bimajin|anthropic|claude)$/i.test(n))return[null,'That name is reserved'];if(/^\d+$/.test(n))return[null,'Names need at least one letter'];if(badName(n))return[null,"That name isn't allowed"];return[n,null]}
async function limited(db,key,max,win){const now=Date.now(),r=await db.prepare('SELECT n,t FROM attempts WHERE k=?').bind(key).first();if(r&&now-r.t<win&&r.n>=max)return true;if(!r||now-r.t>=win)await db.prepare('INSERT INTO attempts (k,n,t) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=1,t=excluded.t').bind(key,now).run();else await db.prepare('UPDATE attempts SET n=n+1 WHERE k=?').bind(key).run();return false}
async function who(db,tok){if(!/^[a-f0-9]{64}$/.test(String(tok||'')))return null;const s=await db.prepare('SELECT a.rid,a.name FROM sessions s JOIN accounts a ON a.rid=s.rid WHERE s.tok=?').bind(await sha(tok)).first();return s?{id:ID0+s.rid,rid:s.rid,name:s.name}:null}
async function newSession(db,rid){const tok=rnd(32);await db.prepare('INSERT INTO sessions (tok,rid,created) VALUES (?,?,?)').bind(await sha(tok),rid,Date.now()).run();return tok}
// shared with avatars.js
export{setup,who,sha,pepper,limited,checkName,badName,ID0,OWN};
export async function onRequest({request,env}){
  if(!env.DB)return json({error:'Accounts need the DB binding'},503);
  if(request.method!=='POST')return json({error:'method not allowed'},405);
  const db=env.DB;try{await setup(db)}catch(e){return json({error:'db setup failed'},500)}
  let b;try{b=JSON.parse((await request.text()).slice(0,6000))}catch(e){return json({error:'bad json'},400)}
  const ip=request.headers.get('cf-connecting-ip')||request.headers.get('x-forwarded-for')||'0.0.0.0',ipk='ip:'+(await sha(ip)).slice(0,24);
  const op=String(b.op||'');
  try{
    if(op==='register'){let want=null;if(b.name!==undefined){const[n,err]=checkName(b.name);if(err)return json({error:err},400);if(await db.prepare('SELECT rid FROM accounts WHERE lname=?').bind(n.toLowerCase()).first())return json({error:'Someone already has that name'},409);want=n}
      if(String(b.password||'').length<8)return json({error:'Passwords need 8 to 100 characters'},400);
      if(await limited(db,ipk+':reg',5,3600e3))return json({error:'Too many new accounts from here. Try again later.'},429);
      const pw=String(b.password||'');if(pw.length<8||pw.length>100)return json({error:'Passwords need 8 to 100 characters'},400);
      const salt=rnd(16),hash=await seal(pw,salt,env.PW_PEPPER),tmp='pending-'+rnd(8);
      await db.prepare('INSERT INTO accounts (name,lname,pw,salt,created) VALUES (?,?,?,?,?)').bind(tmp,tmp,hash,salt,Date.now()).run();
      const row=await db.prepare('SELECT rid FROM accounts WHERE lname=?').bind(tmp).first();const name=want||'Player'+(ID0+row.rid);
      try{await db.prepare('UPDATE accounts SET name=?,lname=? WHERE rid=?').bind(name,name.toLowerCase(),row.rid).run()}catch(e){await db.prepare('DELETE FROM accounts WHERE rid=?').bind(row.rid).run();if(/unique/i.test(String(e&&e.message)))return json({error:'Someone already has that name'},409);throw e}
      return json({ok:true,id:ID0+row.rid,name,token:await newSession(db,row.rid)})}
    if(op==='login'){if(await limited(db,ipk+':login',12,600e3))return json({error:'Too many tries. Wait a few minutes.'},429);
      const u=String(b.user||'').trim();let row=null;if(/^\d{3,9}$/.test(u))row=await db.prepare('SELECT rid,name,pw,salt FROM accounts WHERE rid=?').bind(+u-ID0).first();if(!row)row=await db.prepare('SELECT rid,name,pw,salt FROM accounts WHERE lname=?').bind(u.toLowerCase()).first();
      if(!row||row.pw.length<20||!await pwOk(String(b.password||''),row,env.PW_PEPPER))return json({error:'Wrong name/ID or password'},401);
      if(stale(row.pw,env.PW_PEPPER))try{await db.prepare('UPDATE accounts SET pw=? WHERE rid=? AND pw=?').bind(await seal(String(b.password),row.salt,env.PW_PEPPER),row.rid,row.pw).run()}catch(e){} // failing to upgrade never stops a sign-in
      return json({ok:true,id:ID0+row.rid,name:row.name,own:OWN.has(row.rid),token:await newSession(db,row.rid)})}
    if(op==='me'){const w=await who(db,b.token);return w?json({ok:true,id:w.id,name:w.name,own:OWN.has(w.rid)}):json({error:'signed out'},401)}
    // everything this account has ever spawned, on any server. Sent new names, it adds them; either way it answers with the lot
    if(op==='spawned'){const w=await who(db,b.token);if(!w)return json({error:'signed out'},401);
      const add=(Array.isArray(b.add)?b.add:[]).slice(0,40).map(q=>Array.isArray(q)?[String(q[0]||'').toLowerCase().replace(/[^a-z0-9 '$€.,&+#-]/g,'').trim().slice(0,60),CATS.has(q[1])?q[1]:'Items']:null).filter(q=>q&&q[0]&&!badName(q[0]));
      if(add.length){const n=(await db.prepare('SELECT COUNT(*) n FROM spawned WHERE rid=?').bind(w.rid).first()).n,now=Date.now();if(n<4000)await db.batch(add.map((q,i)=>db.prepare('INSERT INTO spawned (rid,name,cat,t) VALUES (?,?,?,?) ON CONFLICT(rid,name) DO UPDATE SET t=excluded.t').bind(w.rid,q[0],q[1],now+i)))}
      if(b.quiet)return json({ok:true});
      const r=await db.prepare('SELECT name,cat,t FROM spawned WHERE rid=? ORDER BY t DESC LIMIT 4000').bind(w.rid).all();return json({ok:true,own:OWN.has(w.rid),list:(r.results||[]).map(q=>[q.name,q.cat,q.t])})}
    // how far through the campaign this account is. n counts the saves: a save only goes in on top of the one it was made from, otherwise the newer one comes back instead
    if(op==='campaign'){const w=await who(db,b.token);if(!w)return json({error:'signed out'},401);
      const cur=await db.prepare('SELECT v,n FROM campaign WHERE rid=?').bind(w.rid).first(),out=c=>({ok:true,n:c?c.n:0,v:c?JSON.parse(c.v):null});if(b.v===undefined)return json(out(cur));
      const v=b.v,t=v&&typeof v==='object'&&!Array.isArray(v)?JSON.stringify(v):'';if(!t||t.length>5000||!Number.isInteger(v.at)||v.at<0||v.at>200)return json({error:'bad save'},400);
      if((cur?cur.n:0)!==(b.n|0))return json(Object.assign(out(cur),{old:true}));
      const r=cur?await db.prepare('UPDATE campaign SET v=?,n=n+1,t=? WHERE rid=? AND n=?').bind(t,Date.now(),w.rid,cur.n).run():await db.prepare('INSERT OR IGNORE INTO campaign (rid,v,n,t) VALUES (?,?,1,?)').bind(w.rid,t,Date.now()).run();
      if(!(r.meta&&r.meta.changes))return json(Object.assign(out(await db.prepare('SELECT v,n FROM campaign WHERE rid=?').bind(w.rid).first()),{old:true}));return json({ok:true,n:(cur?cur.n:0)+1})}
    // a new password needs the old one, and signs every other computer out
    if(op==='password'){const w=await who(db,b.token);if(!w)return json({error:'Sign in again'},401);if(await limited(db,'pw:'+w.rid,6,600e3))return json({error:'Too many tries. Wait a few minutes.'},429);
      const nx=String(b.next||'');if(nx.length<8||nx.length>100)return json({error:'Passwords need 8 to 100 characters'},400);const row=await db.prepare('SELECT pw,salt FROM accounts WHERE rid=?').bind(w.rid).first();
      if(!row||!await pwOk(String(b.old||''),row,env.PW_PEPPER))return json({error:'That is not your current password'},401);const salt=rnd(16);
      await db.prepare('UPDATE accounts SET pw=?,salt=? WHERE rid=?').bind(await seal(nx,salt,env.PW_PEPPER),salt,w.rid).run();await db.prepare('DELETE FROM sessions WHERE rid=? AND tok<>?').bind(w.rid,await sha(b.token)).run();return json({ok:true})}
    if(op==='logout'){if(/^[a-f0-9]{64}$/.test(String(b.token||'')))await db.prepare('DELETE FROM sessions WHERE tok=?').bind(await sha(b.token)).run();return json({ok:true})}
    if(op==='rename'){const w=await who(db,b.token);if(!w)return json({error:'Sign in again'},401);const[n,err]=checkName(b.name);if(err)return json({error:err},400);
      if(await limited(db,'rn:'+w.rid,6,3600e3))return json({error:'Too many name changes. Try later.'},429);
      const ex=await db.prepare('SELECT rid FROM accounts WHERE lname=?').bind(n.toLowerCase()).first();if(ex&&ex.rid!==w.rid)return json({error:'Someone already has that name'},409);
      await db.prepare('UPDATE accounts SET name=?,lname=?,renamed=? WHERE rid=?').bind(n,n.toLowerCase(),Date.now(),w.rid).run();return json({ok:true,id:w.id,name:n})}
    if(op==='checkname'){const[n,err]=checkName(b.name);if(err)return json({ok:false,error:err});const ex=await db.prepare('SELECT rid FROM accounts WHERE lname=?').bind(n.toLowerCase()).first();return json({ok:!ex,error:ex?'Someone already has that name':null})}
    // join tickets
    if(op==='ticket'){const w=b.token?await who(db,b.token):null,dev=/^[a-z0-9]{8,40}$/.test(String(b.dev||''))?b.dev:'';const tk=rnd(20);
      await db.prepare('INSERT INTO tickets (tk,iph,rid,dev,created) VALUES (?,?,?,?,?)').bind(tk,(await sha((await pepper(db))+ip)).slice(0,32),w?w.rid:null,dev,Date.now()).run();
      if(Math.random()<.05)await db.prepare('DELETE FROM tickets WHERE created<?').bind(Date.now()-3600e3).run();return json({ok:true,ticket:tk,id:w?w.id:null,name:w?w.name:null})}
    if(op==='redeem'){const tk=String(b.ticket||'');if(!/^[a-f0-9]{40}$/.test(tk))return json({error:'bad ticket'},400);const t=await db.prepare('SELECT t.iph,t.rid,t.dev,t.created,a.name FROM tickets t LEFT JOIN accounts a ON a.rid=t.rid WHERE t.tk=?').bind(tk).first();
      if(!t||Date.now()-t.created>600e3)return json({error:'expired'},404);await db.prepare('DELETE FROM tickets WHERE tk=?').bind(tk).run();
      return json({ok:true,iph:t.iph,id:t.rid!=null?ID0+t.rid:null,name:t.name||null,dev:t.dev||''})}
    return json({error:'bad op'},400);
  }catch(e){return json({error:String(e&&e.message||e).slice(0,160)},500)}
}
