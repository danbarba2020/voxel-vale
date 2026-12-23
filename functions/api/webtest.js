// temporary
export async function onRequestGet({request}){if(request.headers.get('sec-fetch-site')!=='same-origin')return new Response('no',{status:403});
 const r=await fetch('https://www.bbc.co.uk/news',{headers:{'user-agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36'}}),x=await r.text();
 return new Response((x.match(/<img[^>]*>/g)||[]).slice(0,4).join('\n\n')+'\n'+(r.headers.get('content-security-policy')||''))}
