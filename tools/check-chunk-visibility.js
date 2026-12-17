#!/usr/bin/env node
// Guards against the "blocks went transparent" bug: chunk meshes hidden while building must always be revealed, and the
// streaming fog must never close in tight. Static checks on public/index.html. usage: node tools/check-chunk-visibility.js
const fs=require('fs'),path=require('path'),cp=require('child_process'),os=require('os');
const html=fs.readFileSync(path.join(__dirname,'..','public','index.html'),'utf8');
const bad=[];const need=(ok,msg)=>{if(!ok)bad.push(msg)};
need(/function revealChunk\(ci\)\{[^}]*chunkMeshes\[ci\][^}]*chunkWater\[ci\][^}]*chunkInt\[ci\]/.test(html),'revealChunk must reveal ground, water and interior meshes');
need(/function cullChunk\(ci\)\{[^]*?revealChunk\(ci\)/.test(html),'cullChunk must call revealChunk');
need(/for\(const ci of loaded\)cullChunk\(ci\)/.test(html),'cullTick must visit every loaded chunk');
need(/readyRadius\(dt\),scene\.fog\.far\*\.[4-9]/.test(html),'streaming fog needs a floor of at least 40% of the normal fog distance');
// every mesh kind hidden by buildChunkAtomicGen's hide() must be covered by revealChunk or cullChunk
const hide=(html.match(/const hide=v=>\{for\(const m of\[([^\]]*)\]\)/)||[])[1]||'';
for(const k of hide.split(',').map(x=>x.trim().replace(/\[ci\]/,''))){
  const covered=new RegExp('(revealChunk\\(ci\\)\\{[^}]*'+k+'|cullChunk\\(ci\\)\\{[^]*?'+k+')').test(html);
  need(covered,'hide() hides '+k+' but nothing reveals it');
}
// the whole script must still parse
const scripts=[...html.matchAll(/<script(?![^>]*src)[^>]*>([^]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach((c,i)=>{const f=path.join(os.tmpdir(),'vv-check-'+i+'.mjs');fs.writeFileSync(f,c);try{cp.execFileSync(process.execPath,['--check',f],{stdio:'pipe'})}catch(e){bad.push('script '+i+' does not parse: '+String(e.stderr).split('\n').slice(0,4).join(' '))}});
if(bad.length){console.error('FAIL\n- '+bad.join('\n- '));process.exit(1)}
console.log('ok: chunk visibility safety net in place,',scripts.length,'scripts parse');
