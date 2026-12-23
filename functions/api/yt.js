// YouTube search for in-game TVs, without an API key: fetch the public results page and read the video list out of it.
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':o.results&&o.results.length?'public, max-age=600':'no-store','access-control-allow-origin':'*'}});
function walk(o,out){if(!o||typeof o!=='object'||out.length>=12)return;if(o.videoRenderer){const v=o.videoRenderer;const id=v.videoId,title=v.title&&(v.title.runs?v.title.runs.map(r=>r.text).join(''):v.title.simpleText);
    if(id&&title&&/^[A-Za-z0-9_-]{11}$/.test(id))out.push({id,title:String(title).slice(0,120),ch:((v.ownerText||v.longBylineText||{}).runs||[{}])[0].text||'',len:(v.lengthText&&v.lengthText.simpleText)||(v.badges?'Live':''),views:(v.shortViewCountText&&v.shortViewCountText.simpleText)||''});return}
  if(Array.isArray(o)){for(const x of o)walk(x,out);return}for(const k in o)walk(o[k],out)}
const H={'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36','accept-language':'en-GB,en;q=0.9'};
// the results page. In the UK and Europe YouTube puts a cookie question in front of it, so say no to the optional ones up front
export async function byPage(q){const r=await fetch('https://www.youtube.com/results?hl=en&gl=GB&search_query='+encodeURIComponent(q),{headers:{...H,cookie:'SOCS=CAI'},signal:AbortSignal.timeout(7000)}),html=await r.text(),m=html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s)||html.match(/ytInitialData"\]\s*=\s*(\{.+?\});/s),out=[];if(m)walk(JSON.parse(m[1]),out);return out}
// the same search the way the page itself asks for more results
export async function byData(q){const d=new Date(Date.now()-2*864e5).toISOString().slice(0,10).replace(/-/g,''),r=await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false',{method:'POST',headers:{...H,'content-type':'application/json'},body:JSON.stringify({context:{client:{clientName:'WEB',clientVersion:'2.'+d+'.01.00',hl:'en',gl:'GB'}},query:q}),signal:AbortSignal.timeout(7000)}),out=[];walk(await r.json(),out);return out}
export async function onRequestGet({request}){const q=(new URL(request.url).searchParams.get('q')||'').trim().slice(0,100);if(!q)return json({error:'empty search'},400);
  let bad=0;for(const f of[byPage,byData,byPage])try{const results=await f(q);if(results.length)return json({results})}catch(e){bad++}
  return bad===3?json({error:'search failed'},502):json({results:[]})}
