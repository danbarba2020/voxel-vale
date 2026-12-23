// The in-game computer's internet. ?q= searches the web, ?u= loads one page so it can be shown inside the game.
// Only the game itself can use it: browsers say where a request came from, and anything that isn't this site's own page is turned away, so it can't be used as a general-purpose proxy.
// A page is sent back with its own scripts taken out and locked in a sandbox (no cookies, no access to the game, nothing you type is posted anywhere).
// Pictures and styles load straight from the site they belong to. No cookies are sent or kept, so signing in doesn't work and nobody's account is involved.
const UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36';
const HD={'user-agent':UA,'accept':'text/html,application/xhtml+xml,*/*;q=0.8','accept-language':'en-GB,en;q=0.9'};
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'private, max-age=300'}});
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',middot:'·',hellip:'…',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”'};
const dec=s=>String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,e)=>{if(e[0]==='#'){const n=/^#x/i.test(e)?parseInt(e.slice(2),16):+e.slice(1);return n>0&&n<1114112?String.fromCodePoint(n):''}return ENT[e.toLowerCase()]??m}).replace(/\s+/g,' ').trim();
const get=(u,ms=8000)=>fetch(u,{headers:HD,redirect:'follow',signal:AbortSignal.timeout(ms)});
// the address is a public web site, not this one and not something on a private network
export function okUrl(u,self){let U;try{U=new URL(u)}catch(e){return null}const h=U.hostname.toLowerCase();if(!/^https?:$/.test(U.protocol)||U.username||U.password||U.port&&!/^(80|443)$/.test(U.port))return null;
  if(!h.includes('.')||/^[\d.]+$/.test(h)||h.includes(':')||h.startsWith('[')||/\.(local|internal|localhost|home|lan|arpa)$/.test(h)||h===self||h.endsWith('.'+self))return null;return U}

// ---- search: engines that publish their results as a feed, one after another until one has something. (Their ordinary results pages turn servers away) ----
const tag=(x,t)=>{const m=x.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>','i'));return m?dec(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'')):''};
const wiki=async q=>{const r=await get('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=12&srsearch='+q),j=await r.json();return j.query.search.map(s=>({t:s.title,u:'https://en.wikipedia.org/wiki/'+encodeURIComponent(s.title.replace(/ /g,'_')),d:dec(s.snippet.replace(/<[^>]*>/g,''))}))};
const ENGINES=[
  ['Bing',async q=>{const r=await get('https://www.bing.com/search?format=rss&adlt=strict&setlang=en-gb&cc=gb&count=14&q='+q,5000),x=await r.text();if(!/<rss/i.test(x))throw new Error('not a feed '+r.status);return(x.match(/<item>[\s\S]*?<\/item>/gi)||[]).map(i=>({t:tag(i,'title'),u:tag(i,'link'),d:tag(i,'description').slice(0,280)})).filter(q=>/^https?:/.test(q.u))}],
  ['Marginalia',async q=>{const r=await get('https://api.marginalia.nu/public/search/'+q+'?count=12',5000);if(!r.ok)throw new Error('status '+r.status);return((await r.json()).results||[]).map(s=>({t:dec(s.title||s.url).slice(0,140),u:s.url,d:dec(s.description||'').slice(0,280)}))}],
  ['DuckDuckGo',async q=>{const r=await get('https://api.duckduckgo.com/?format=json&no_html=1&skip_disambig=1&kp=1&q='+q,4000),j=await r.json(),o=[];if(j.AbstractURL)o.push({t:j.Heading,u:j.AbstractURL,d:(j.AbstractText||'').slice(0,280)});for(const s of(j.Results||[]).concat(j.RelatedTopics||[]))if(s.FirstURL)o.push({t:dec(s.Text||'').slice(0,90),u:s.FirstURL,d:dec(s.Text||'').slice(0,280)});return o}],
  ['Wikipedia',wiki]];
async function search(q,only){const e=encodeURIComponent(q),tried=[];for(const[by,f]of ENGINES){if(only&&only!==by)continue;try{const r=await f(e);if(r.length)return json({by,r,tried});tried.push(by+': none')}catch(x){tried.push(by+': '+String(x&&x.message||x).slice(0,60))}}return json({r:[],tried},200)}

// ---- a page ----
// what runs inside it: tells the browser window where it is, and hands it every link and search box, since the page can't go anywhere by itself
const INSIDE=`(()=>{const S=o=>parent.postMessage(Object.assign({pcos:1},o),'*'),go=(u,n)=>{if(/^https?:/i.test(u))S({t:'go',u,n:!!n})};S({t:'at',u:PG.u,live:PG.live,st:PG.st});
const link=e=>{const a=e.target.closest&&e.target.closest('a[href],area[href]');if(!a||e.button>1)return;const h=a.getAttribute('href')||'';e.preventDefault();if(e.type==='auxclick'&&e.button!==1)return;if(/^\\s*javascript:/i.test(h))return;const u=new URL(a.href,PG.u);if(u.hash&&u.href.split('#')[0]===PG.u.split('#')[0]){const id=decodeURIComponent(u.hash.slice(1)),el=id&&(document.getElementById(id)||document.getElementsByName(id)[0]);if(el){el.scrollIntoView();return}if(!id||id==='top'){scrollTo(0,0);return}}go(u.href,e.ctrlKey||e.metaKey||e.button===1||a.target==='_blank')};
addEventListener('click',link,true);addEventListener('auxclick',link,true);
addEventListener('submit',e=>{e.preventDefault();const f=e.target;if((f.getAttribute('method')||'get').toLowerCase()!=='get'){S({t:'post'});return}const u=new URL(f.getAttribute('action')||PG.u,document.baseURI),d=new FormData(f,e.submitter||undefined),q=new URLSearchParams();for(const[k,v]of d)if(typeof v==='string')q.append(k,v);u.search=q;go(u.href)},true);
addEventListener('keydown',e=>{if(e.key==='Escape')S({t:'esc'})});
addEventListener('DOMContentLoaded',()=>{for(const i of document.querySelectorAll('img[data-src],img[data-lazy-src],img[data-original]'))if(!i.getAttribute('src')||/^data:/.test(i.getAttribute('src')))i.src=i.dataset.src||i.dataset.lazySrc||i.dataset.original;for(const i of document.querySelectorAll('[data-srcset]'))if(!i.srcset)i.srcset=i.dataset.srcset;
for(const p of document.querySelectorAll('input[type=password]')){p.disabled=true;p.placeholder='Not available here'}
const n=(document.body&&document.body.innerText||'').trim().length;S({t:'ready',title:document.title.slice(0,120),n,im:document.images.length});if(location.hash){}if(PG.u.includes('#')){const el=document.getElementById(decodeURIComponent(PG.u.split('#')[1]));if(el)el.scrollIntoView()}
setTimeout(()=>{for(const x of[document.documentElement,document.body]){if(!x)continue;const c=getComputedStyle(x);if(c.visibility==='hidden')x.style.setProperty('visibility','visible','important');if(+c.opacity<.1)x.style.setProperty('opacity','1','important');if(c.display==='none')x.style.setProperty('display','block','important')}},700)})})()`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const heads=(n,type)=>({'content-type':type||'text/html; charset=utf-8','content-security-policy':"sandbox allow-scripts allow-forms; default-src https: data: blob:; style-src https: data: 'unsafe-inline'; script-src 'nonce-"+n+"'; object-src 'none'; form-action 'none'; frame-ancestors 'self'; upgrade-insecure-requests",'referrer-policy':'no-referrer','cache-control':'private, max-age=120','x-robots-tag':'noindex, nofollow','x-content-type-options':'nosniff'});
const inside=(n,o)=>'<script nonce="'+n+'">const PG='+JSON.stringify(o).replace(/</g,'\\u003c')+';'+INSIDE+'</script>';
const plain=(n,o,body)=>new Response('<!doctype html><meta charset="utf-8">'+inside(n,o)+'<style>body{margin:0;padding:24px;font:15px/1.5 system-ui,sans-serif;color:#23262b;background:#f6f3ea}img{max-width:100%;display:block;margin:auto}pre{white-space:pre-wrap;word-break:break-word}</style>'+body,{headers:heads(n)});
// may the site itself be shown in a frame?
function framable(h){const x=(h.get('x-frame-options')||'').trim();if(x)return false;const m=(h.get('content-security-policy')||'').match(/frame-ancestors([^;]*)/i);return!m||/(^|\s)(\*|https:)(\s|$)/.test(m[1])}
async function page(u,self){const n=crypto.randomUUID().replace(/-/g,'');const U=okUrl(u,self);if(!U)return plain(n,{u:String(u).slice(0,500),live:false,st:0},'');
  let r;try{r=await get(U.href,12000)}catch(e){return plain(n,{u:U.href,live:false,st:-1},'')}
  const F=okUrl(r.url||U.href,self);if(!F)return plain(n,{u:U.href,live:false,st:0},'');const at=F.href.split('#')[0]+(F.hash||U.hash||''),o={u:at,live:F.protocol==='https:'&&framable(r.headers),st:r.status},type=(r.headers.get('content-type')||'').toLowerCase(),size=+(r.headers.get('content-length')||0);
  if(/^image\//.test(type))return plain(n,o,'<img src="'+esc(at)+'" alt="">');
  if(/^(text\/plain|application\/json)/.test(type)&&size<2e6)return plain(n,o,'<pre>'+esc((await r.text()).slice(0,400000))+'</pre>');
  if(!/html/.test(type)&&type||size>8e6)return plain(n,Object.assign(o,{st:-2}),'');
  let put=false;const head='<base href="'+esc(at)+'">'+inside(n,o),drop={element(e){e.remove()}},skip={t:''};
  const res=new HTMLRewriter()
    .on('head',{element(e){if(!put){put=true;e.prepend(head,{html:true})}}})
    .on('body',{element(e){if(!put){put=true;e.prepend(head,{html:true})}}})
    .on('script',drop).on('meta[http-equiv]',{element(e){if(!/content-type/i.test(e.getAttribute('http-equiv')||''))e.remove()}}).on('object',drop).on('embed',drop)
    .on('link',{element(e){const rel=(e.getAttribute('rel')||'').toLowerCase();e.removeAttribute('integrity');e.removeAttribute('crossorigin');if(rel==='preload'&&e.getAttribute('as')==='style'&&e.getAttribute('onload'))e.setAttribute('rel','stylesheet');else if(/preload|prefetch|preconnect|manifest/.test(rel))e.remove();if(/stylesheet/.test(rel)&&e.getAttribute('onload')&&/print|only x/.test(e.getAttribute('media')||''))e.setAttribute('media','all')}})
    .on('img[crossorigin]',{element(e){e.removeAttribute('crossorigin')}})
    .on('noscript',{element(e){skip.t='';e.removeAndKeepContent()},text(t){skip.t+=t.text;if(t.lastInTextNode){t.replace(skip.t.replace(/<meta[^>]*>/gi,'').replace(/<script[\s\S]*?(<\/script>|$)/gi,''),{html:true});skip.t=''}else t.remove()}})
    .onDocument({end(d){if(!put)d.append(head,{html:true})}}).transform(r);
  return new Response(res.body,{status:200,headers:heads(n,/charset/.test(type)?type:'text/html')})}

export async function onRequestGet({request}){const U=new URL(request.url),q=(U.searchParams.get('q')||'').trim().slice(0,160),u=U.searchParams.get('u');
  if(request.headers.get('sec-fetch-site')!=='same-origin')return new Response('Only for the computer in the game.',{status:403});
  if(u){if(request.headers.get('sec-fetch-dest')!=='iframe')return new Response('Only for the computer in the game.',{status:403});return page(u.slice(0,2000),U.hostname)}
  return q?search(q,U.searchParams.get('by')):json({r:[]},400)}
