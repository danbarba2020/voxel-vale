// YouTube search for in-game TVs, without an API key: fetch the public results page and read the video list out of it.
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'public, max-age=600','access-control-allow-origin':'*'}});
function walk(o,out){if(!o||typeof o!=='object'||out.length>=12)return;if(o.videoRenderer){const v=o.videoRenderer;const id=v.videoId,title=v.title&&(v.title.runs?v.title.runs.map(r=>r.text).join(''):v.title.simpleText);
    if(id&&title&&/^[A-Za-z0-9_-]{11}$/.test(id))out.push({id,title:String(title).slice(0,120),ch:((v.ownerText||v.longBylineText||{}).runs||[{}])[0].text||'',len:(v.lengthText&&v.lengthText.simpleText)||(v.badges?'Live':''),views:(v.shortViewCountText&&v.shortViewCountText.simpleText)||''});return}
  if(Array.isArray(o)){for(const x of o)walk(x,out);return}for(const k in o)walk(o[k],out)}
export async function onRequestGet({request}){
  const q=(new URL(request.url).searchParams.get('q')||'').trim().slice(0,100);if(!q)return json({error:'empty search'},400);
  try{const r=await fetch('https://www.youtube.com/results?hl=en&gl=GB&search_query='+encodeURIComponent(q),{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36','accept-language':'en-GB,en;q=0.9'}});
    const html=await r.text();const m=html.match(/var ytInitialData\s*=\s*(\{.+?\});\s*<\/script>/s)||html.match(/ytInitialData"\]\s*=\s*(\{.+?\});/s);if(!m)return json({results:[]});
    const out=[];walk(JSON.parse(m[1]),out);return json({results:out})}
  catch(e){return json({error:'search failed'},502)}}
