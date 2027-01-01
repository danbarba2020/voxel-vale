// ================= THE TITLE MENU'S BUILD: a windmill and its cottage on a sea stack, a bridge over to a second one, and whoever you are standing out front =================
// Half-block voxels, built here in code and meshed once (shading baked into the corners), so there's nothing to download and it only costs one draw
function msVox(small){const W=small?64:210,H=small?34:118,D=small?40:150,g=new Uint8Array(W*H*D),pal=[null],id={},C=h=>id[h]||(id[h]=pal.push(h)-1),I=(x,y,z)=>x+W*(z+D*y),inn=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<W&&y<H&&z<D;
  const set=(x,y,z,c)=>{x|=0;y|=0;z|=0;if(inn(x,y,z))g[I(x,y,z)]=c?C(c):0},get=(x,y,z)=>inn(x,y,z)?g[I(x,y,z)]:0;
  const box=(x0,y0,z0,x1,y1,z1,c)=>{for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)set(x,y,z,typeof c==='function'?c(x,y,z):c)};
  const h3=(x,y,z)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(z|0,2147483647)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
  const GRN0=['#3f7d3a','#4c8d42','#5b9c4a','#6dad55'];
  const sm=t=>t*t*(3-2*t),vn=(x,y,z)=>{const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z),u=sm(x-a),v=sm(y-b),w=sm(z-c),L=(p,q,t)=>p+(q-p)*t;return L(L(L(h3(a,b,c),h3(a+1,b,c),u),L(h3(a,b+1,c),h3(a+1,b+1,c),u),v),L(L(h3(a,b,c+1),h3(a+1,b,c+1),u),L(h3(a,b+1,c+1),h3(a+1,b+1,c+1),u),v),w)};
  const pick=(L,r)=>L[Math.min(L.length-1,Math.floor(r*L.length))];
  const ROCK=['#8c8a86','#98958f','#837f7b','#a19c93'],ROCKD=['#6f6d6c','#777370','#67656a'],SAND=['#d8c392','#cdb684'],GRASS=['#67994a','#6fa250','#5f9044','#77aa57'],DIRT=['#8a6240','#7d5838'];
  const SEA=small?0:12;
  // a stack of rock with a green top: r is its radius, top its height, lean how much it bellies out below the lip
  const stack=(cx,cz,rx,rz,top,o)=>{o=o||{};for(let z=Math.max(0,cz-rz*1.5|0);z<Math.min(D,cz+rz*1.5);z++)for(let x=Math.max(0,cx-rx*1.5|0);x<Math.min(W,cx+rx*1.5);x++){const a=Math.atan2((z-cz)/rz,(x-cx)/rx),d=Math.hypot((x-cx)/rx,(z-cz)/rz),e=.16*(vn(Math.cos(a)*2.1+9+cx,Math.sin(a)*2.1+5,1.3)-.5)*2;
      const ty=Math.round(top+(vn(x*.06,3,z*.06)-.5)*5*(o.hill??1)-Math.max(0,d-.72)*(o.fall||6));
      for(let y=0;y<=ty;y++){const t=(y-SEA)/(top-SEA),ledge=Math.floor(y/5+vn(x*.03,0,z*.03)*2),k=1+e+.12*(h3(ledge,7,cx)-.5)+(t<.25?(.25-t)*.42:0)+.13*(vn(x*.05+20,y*.07,z*.05)-.5)+.07*(h3(x>>2,y>>2,z>>2)-.5)-.16*Math.sin(Math.max(0,Math.min(1,t))*Math.PI)+.2*(vn(x*.11,y*.16,z*.11)-.5);
        if(d>k)continue;const edge=d>k-.06;let c;if(y===ty)c=t<.16?pick(SAND,h3(x,y,z)):pick(GRASS,vn(x*.16,1,z*.16)*.7+h3(x,y,z)*.3);else if(y>=ty-2&&t>.2)c=pick(DIRT,h3(x,y,z));else{const s=vn(x*.05,y*.34,z*.05);c=s<.36?pick(ROCKD,h3(x,y>>1,z)):pick(ROCK,h3(x>>1,y>>1,z>>1)*.6+s*.4)}
        if(y<=SEA+1&&y<ty)c=pick(ROCKD,h3(x,y,z));set(x,y,z,c)}}};
  const topAt=(x,z)=>{for(let y=H-1;y>0;y--)if(get(x,y,z))return y;return 0};
  const blob=(cx,cy,cz,r,L,k)=>{for(let y=-r-1;y<=r+1;y++)for(let z=-r-1;z<=r+1;z++)for(let x=-r-1;x<=r+1;x++){const d=Math.hypot(x,y*1.25,z)+(h3(cx+x>>1,cy+y>>1,cz+z>>1)-.5)*(k||2.2);if(d<r)set(cx+x,cy+y,cz+z,pick(L,Math.max(0,Math.min(.99,.5+y/(r*2.6)+(h3(cx+x,cy+y,cz+z)-.5)*.5))))}};
  const tree=(x,z,h,r,L,bark)=>{const y0=topAt(x,z)+1,B=bark||['#6a4a30','#5e412a'];for(let y=0;y<h;y++){const w=y<2?2:1;for(let a=-w+1;a<=w;a++)for(let b=-w+1;b<=w;b++)if(w===1||Math.abs(a-.5)+Math.abs(b-.5)<2.6)set(x+a,y0+y,z+b,pick(B,h3(x+a,y,z+b)))}
    for(const[a,b,c,q]of[[0,0,0,1],[-.62,-.22,.25,.68],[.66,-.12,-.1,.72],[.1,-.1,.62,.66],[-.2,.5,-.2,.66],[.15,-.2,-.6,.62]])blob(Math.round(x+a*r),Math.round(y0+h+b*r),Math.round(z+c*r),Math.round(r*q),L)};
  const pine=(x,z,h,r)=>{const y0=topAt(x,z)+1;for(let y=0;y<h;y++){set(x,y0+y,z,'#5a4230');if(y<h*.16)continue;const t=(y-h*.16)/(h*.84),q=(1-t)*r*(.72+.28*((h-y)%4)/3)+.5;for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(Math.hypot(a,b)<q-(h3(x+a,y,z+b)*.7))set(x+a,y0+y,z+b,pick(['#2f5f3c','#376b43','#2a5536'],h3(x+a,y,z+b)))}set(x,y0+h,z,'#376b43')};
  // the ledge in front, where you are
  if(small){stack(32,16,20,12,24,{hill:.25,fall:3});blob(46,topAt(46,16)+1,16,4,GRN0,1.6);blob(17,topAt(17,20)+1,20,3,GRN0,1.4);
    for(let i=0;i<150;i++){const x=10+Math.floor(h3(i,1,1)*44),z=4+Math.floor(h3(i,2,2)*26),q=topAt(x,z);if(q>18&&GRASS.includes(pal[get(x,q,z)])&&Math.hypot(x-31,z-22)>4)set(x,q+1,z,i%3?pick(['#56873d','#7cab57','#67994a'],h3(i,3,3)):pick(['#e9e2d0','#e8b64c','#d9738a','#8a7fd0'],h3(i,4,4)))}
    return{g,W,H,D,pal,get,topAt,SEA:3,stand:[31,topAt(31,22)+1,22],glow:new Set()}}
  // ---------------- the land
  stack(104,62,40,33,46,{hill:.5,fall:10});stack(166,84,19,17,38,{hill:.6,fall:7});stack(72,98,15,11,21,{fall:3});stack(128,112,11,9,17,{fall:2});stack(31,64,13,11,27,{fall:4});stack(188,40,12,12,30,{fall:4});
  for(const[x,z,r,t]of[[52,120,4,15],[95,122,5,14],[150,114,4,16],[16,98,4,15],[182,112,5,15]])stack(x,z,r,r,t,{hill:0,fall:0});
  const GY=46;box(74,GY+1,38,138,GY+12,90,0);for(let z=40;z<=84;z++)for(let x=74;x<=136;x++){const t=topAt(x,z);if(t>GY-5&&t<=GY){for(let y=t+1;y<=GY;y++)set(x,y,z,y===GY?pick(GRASS,vn(x*.16,1,z*.16)*.7+h3(x,y,z)*.3):DIRT[0])}}
  // ---------------- the windmill: a tapering stone tower, a wooden gallery round it, a shingled cap
  const MX=92,MZ=56,ST=['#d9d2c3','#cfc7b6','#e0dacd','#c6bdab'];
  for(let y=-3;y<=38;y++){const r=10.4-Math.max(0,y)*.105,n=10;for(let z=-13;z<=13;z++)for(let x=-13;x<=13;x++){const d=Math.max(Math.hypot(x,z),.0);if(d<=r){const wall=d>r-1.9;let c=y<3?pick(['#8d8a86','#9b978f','#827e7a'],h3(MX+x>>1,y>>1,MZ+z)):pick(ST,h3((MX+x)*.5,y>>1,(MZ+z)*.5));if(y===21||y===37)c='#7a5638';set(MX+x,GY+y,MZ+z,wall||y<=0||y===38?c:0)}}}
  for(let z=-16;z<=16;z++)for(let x=-16;x<=16;x++){const d=Math.hypot(x,z);if(d<13.2&&d>7.6)set(MX+x,GY+15,MZ+z,(x+40)%3?'#8a6542':'#7a5638');if(d<13.2&&d>12.2){set(MX+x,GY+18,MZ+z,'#6b4a30');if((Math.round(Math.atan2(z,x)*8/Math.PI*2)&1)===0){set(MX+x,GY+16,MZ+z,'#6b4a30');set(MX+x,GY+17,MZ+z,'#6b4a30')}}}
  for(let a=0;a<8;a++){const t=a*Math.PI/4+.39;for(let k=0;k<5;k++)set(Math.round(MX+Math.cos(t)*(9+k*.85)),GY+10+k,Math.round(MZ+Math.sin(t)*(9+k*.85)),'#6b4a30')}
  const win=(x,y,z,w,h,lit)=>{for(let b=0;b<h;b++)for(let a=0;a<w;a++)for(let q=-1;q<=3;q++)if(get(x+a,y+b,z+q)){const first=!get(x+a,y+b,z+q+1);if(first){set(x+a,y+b,z+q,lit?'#ffd37a':'#5b7f94');break}}};
  for(const[y,w]of[[6,3],[24,3],[30,2]]){const r=Math.round(10.4-y*.105);for(let b=-1;b<=4;b++)for(let a=-1;a<=w;a++){const fr=b<0||b>3||a<0||a>=w,zz=MZ+Math.round(Math.sqrt(Math.max(0,(r)**2-(a-1)**2)));set(MX-1+a,GY+y+b,zz,fr?'#6b4a30':'#ffd37a');if(!fr)set(MX-1+a,GY+y+b,zz+1,0)}}
  for(let b=0;b<7;b++)for(let a=-2;a<=2;a++){const fr=Math.abs(a)===2||b===6;set(MX+a-6,GY+16+b,MZ+Math.round(Math.sqrt(Math.max(1,8.8**2-(a-6)**2)))+(fr?1:0),fr?'#6b4a30':'#4f6f5a')}
  for(let y=0;y<=12;y++){const r=11-y*.25-(y>6?(y-6)*1.15:0);for(let z=-12;z<=13;z++)for(let x=-12;x<=12;x++)if(Math.hypot(x,z*.94)<=r&&(y>1||Math.hypot(x,z)<=r))set(MX+x,GY+39+y,MZ+z,(y%2?h3(x>>1,y,z>>1)<.5:h3(x+1>>1,y,z+1>>1)<.5)?'#3f5a6b':'#4a6778')}
  box(MX-1,GY+42,MZ+8,MX+1,GY+44,MZ+15,'#5e412a');set(MX,GY+52,MZ,'#c9a14a');set(MX,GY+53,MZ,'#c9a14a');
  // ---------------- the cottage: stone below, timber and plaster above, a steep clay roof with a dormer and a chimney
  const x0=103,x1=128,z0=46,z1=66,TB='#6b4a30',PL=['#efe5cf','#e9dec5','#f3ead7'],RF=['#b5573c','#a94e36','#c06246','#9f4832'];
  box(x0,GY-3,z0,x1,GY+8,z1,(x,y,z)=>x>x0&&x<x1&&z>z0&&z<z1&&y>GY?0:pick(['#9b958a','#a8a195','#8f897f'],h3(x>>1,y>>1,z>>1)));
  box(x0-1,GY+9,z0-1,x1+1,GY+9,z1+1,TB);
  box(x0-1,GY+10,z0-1,x1+1,GY+19,z1+1,(x,y,z)=>{const ex=x===x0-1||x===x1+1,ez=z===z0-1||z===z1+1;if(!ex&&!ez)return 0;const u=ez?x-x0+1:z-z0+1,v=y-GY-10,n=ez?x1-x0+2:z1-z0+2;if(v===9||v===0||u===0||u===n||u%9===0||(u%9===v&&u<9)||(n-u)%9===v&&n-u<9)return TB;return pick(PL,h3(x>>1,y>>1,z>>1))});
  const rz=(z0+z1)/2;for(let k=0;k<=13;k++){const y=GY+19+k,a=z0-4+k,b=z1+4-k;if(a>b)break;for(let x=x0-4;x<=x1+4;x++){for(const z of[a,a+1,b-1,b])set(x,y,z,pick(RF,h3(x+(y&1)>>1,y,z>>1)));if((x===x0-1||x===x1+1))for(let z=a+2;z<=b-2;z++)set(x,y,z,z===Math.round(rz)||k===0?TB:pick(PL,h3(x,y>>1,z>>1)))}for(const x of[x0-4,x1+4])for(const z of[a,b])set(x,y,z,'#7f3a28')}
  box(x0-4,GY+33,Math.floor(rz)-1,x1+4,GY+33,Math.ceil(rz)+1,'#7f3a28');
  const wf=(x,y,z,w,h,d)=>{for(let b=-1;b<=h;b++)for(let a=-1;a<=w;a++){const fr=b<0||b===h||a<0||a===w||(w>3&&a===w>>1);const px=d?x:x+a,pz=d?z+a:z;set(px+(d?1:0),y+b,pz+(d?0:1),fr?'#5e412a':0);if(!fr)set(px,y+b,pz,'#ffd37a')}};
  wf(x0+3,GY+3,z1,4,4);wf(x1-7,GY+3,z1,4,4);wf(x0+4,GY+12,z1+1,4,5);wf(x0+11,GY+12,z1+1,4,5);wf(x1-6,GY+12,z1+1,4,5);wf(x1,GY+3,z0+5,4,4,1);wf(x1+1,GY+12,z0+4,4,5,1);wf(x1+1,GY+12,z0+12,4,5,1);wf(x1+1,GY+22,Math.round(rz)-1,3,4,1);
  box(x0+11,GY+1,z1,x0+15,GY+7,z1,'#4f6f5a');box(x0+10,GY+1,z1+1,x0+10,GY+8,z1+1,'#5e412a');box(x0+16,GY+1,z1+1,x0+16,GY+8,z1+1,'#5e412a');box(x0+10,GY+8,z1+1,x0+16,GY+8,z1+1,'#5e412a');set(x0+14,GY+4,z1+1,'#c9a14a');
  for(let k=0;k<4;k++)box(x0+8,GY+10-k,z1+2+k,x0+18,GY+10-k,z1+2+k,(x)=>pick(RF,h3(x>>1,k,3)));for(const x of[x0+8,x0+18])box(x,GY+1,z1+5,x,GY+6,z1+5,TB);
  for(const x of[x0+3,x1-7])for(let a=-1;a<=4;a++){set(x+a,GY+2,z1+2,'#6b4a30');set(x+a,GY+3,z1+2,pick(['#d86a7c','#e9b44a','#6fae46','#e4e0d4'],h3(x+a,9,1)))}
  // a dormer over the door
  for(let k=0;k<=5;k++){const w=5-k;box(x0+13-w,GY+26+k,z1-9,x0+13+w,GY+26+k,z1+2,(x)=>Math.abs(x-x0-13)>=w-1||k===5?pick(RF,h3(x,k,1)):pick(PL,h3(x,k,2)))}box(x0+9,GY+21,z1-6,x0+17,GY+25,z1+1,(x,y,z)=>x===x0+9||x===x0+17||z===z1+1?pick(PL,h3(x,y,z)):0);wf(x0+12,GY+22,z1+1,3,4);
  box(x1-6,GY+22,z0+4,x1-3,GY+38,z0+7,(x,y,z)=>pick(['#8d8a86','#9b978f','#7f7b77'],h3(x>>1,y>>1,z>>1)));box(x1-7,GY+39,z0+3,x1-2,GY+39,z0+8,'#6f6d6c');
  // ---------------- yard: path, fence, woodpile, barrels, hay, lanterns
  const path=(x,z)=>{const t=topAt(x,z);if(t>GY-6&&t<GY+2)set(x,t,z,pick(['#c9b58c','#bda87f','#d2bf98'],h3(x,1,z)))};for(let i=0;i<=40;i++){const t=i/40,px=x0+13+t*16+Math.sin(t*3)*3,pz=z1+6+t*9;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(a*a+b*b<6)path(Math.round(px+a),Math.round(pz+b))}for(let i=0;i<=16;i++)for(let a=-1;a<=2;a++)path(MX+2+i,z1+6+a);
  const lamp=(x,z,y0)=>{const y=y0||topAt(x,z)+1;for(let k=0;k<8;k++)set(x,y+k,z,'#3a3f46');box(x-1,y+8,z-1,x+1,y+10,z+1,(a,b,c)=>b===y+8&&0?0:'#ffdb8a');box(x-1,y+11,z-1,x+1,y+11,z+1,'#3a3f46');set(x,y+12,z,'#3a3f46')};
  lamp(x0+22,z1+10);lamp(MX-9,MZ+20);
  for(let i=0;i<9;i++)for(let k=0;k<4-(i%2?0:0);k++)for(let q=0;q<4;q++)set(x1+4+(k>>0)%2+0,GY+1+k,z0+3+i,(i+k)%2?'#8f6a45':'#a57d54');
  for(const[x,z]of[[MX+13,MZ+17],[MX+17,MZ+16]])box(x,GY+1,z,x+2,GY+4,z+2,(a,b)=>b===GY+2||b===GY+4?'#4b4e55':'#8a6542');
  for(const[x,y,z]of[[MX-16,GY+1,MZ+12],[MX-12,GY+1,MZ+14],[MX-15,GY+4,MZ+13]])box(x,y,z,x+3,y+2,z+3,(a,b,c)=>pick(['#dcbf6a','#d2b35c','#e6cb7c'],h3(a,b,c)));
  {const fx=82;for(let z=70;z<=100;z++)for(let x=fx-4;x<=fx+4;x++){const t=topAt(x,z);if(t<SEA+6)continue;if(t>GY-9){const e=Math.abs(x-fx)>=4||z<=70;if(e)set(x,GY-2,z,pick(ROCK,h3(x,1,z)));for(let y=GY-1+(e?1:0);y<=t+2;y++)set(x,y,z,0);for(let y=GY-7;y<GY-2;y++)if(get(x,y,z))set(x,y,z,pick(ROCKD,h3(x,y,z)))}}
    var fall={x:fx,top:GY-2,z:[]};for(let y=SEA;y<=GY-2;y++){let m=0;for(let x=fx-3;x<=fx+3;x++)for(let z=D-1;z>40;z--)if(get(x,y,z)){if(z<100)m=Math.max(m,z);break}fall.z.push(m)}for(let i=fall.z.length-2;i>=0;i--)fall.z[i]=Math.max(fall.z[i],fall.z[i+1])}
  // ---------------- the bridge over to the second stack: a stone arch with a parapet
  {const ax=133,az=78,bx=156,bz=84,n=46;for(let i=-8;i<=n+6;i++){const t=i/n,px=ax+(bx-ax)*t,pz=az+(bz-az)*t,dy=Math.round(GY-(GY-38)*t+Math.sin(Math.max(0,Math.min(1,t))*Math.PI)*2.5),arch=Math.sqrt(Math.max(0,1-((t-.5)/.5)**2)),dep=Math.round(3+(1-arch)*(t<0||t>1?4:10));for(let w=-4;w<=4;w++){const x=Math.round(px-w*.25),z=Math.round(pz+w);for(let y=dy;y>dy-dep;y--){set(x,y,z,y===dy?pick(['#b9ab8f','#c3b599','#aea085'],h3(x,y,z)):pick(['#9b978f','#a8a49b','#8d8a86'],h3(x>>1,y>>1,z>>1)))}for(let y=dy+1;y<dy+7;y++)if(Math.abs(w)<4)set(x,y,z,0);if(Math.abs(w)===4){set(x,dy+1,z,'#a8a49b');set(x,dy+2,z,(i%6)<1||i%6===1?'#8d8a86':'#b5b1a7');if(i%12===0)set(x,dy+3,z,'#8d8a86')}}}}
  // ---------------- planting
  const AUT=['#b8482c','#cf6330','#dd7f38','#e89a45'],GRN=['#3f7d3a','#4c8d42','#5b9c4a','#6dad55'],PNK=['#c87f96','#d896a9','#e6adbb','#f0c4cd'];
  tree(168,82,15,10,AUT);tree(119,40,12,8,GRN);tree(72,66,10,7,PNK);tree(32,64,11,7,GRN);tree(140,58,8,6,GRN);pine(80,36,24,6);pine(70,45,18,5);pine(134,42,22,6);pine(188,40,20,5);pine(181,36,14,4);pine(24,58,15,4);pine(178,94,12,4);pine(68,95,12,4);
  for(const[x,z]of[[86,80],[90,84],[134,66],[136,70],[128,72],[78,74],[160,94],[174,92],[126,112],[40,68]]){const y=topAt(x,z);if(y>SEA+2)blob(x,y+1,z,3,GRN,1.4)}
  for(let i=0;i<520;i++){const x=Math.floor(h3(i,1,1)*W),z=Math.floor(h3(i,2,2)*D),y=topAt(x,z),c=pal[get(x,y,z)];if(GRASS.includes(c)&&y<H-2)set(x,y+1,z,i%4?pick(['#56873d','#7cab57','#67994a'],h3(i,3,3)):pick(['#e9e2d0','#e8b64c','#d9738a','#8a7fd0'],h3(i,4,4)))}
  // vines and moss spilling over the lip
  for(let i=0;i<900;i++){const x=Math.floor(h3(i,5,1)*W),z=Math.floor(h3(i,6,2)*D),y=topAt(x,z);if(y<SEA+12||!GRASS.includes(pal[get(x,y,z)]))continue;for(const[a,b]of[[1,0],[-1,0],[0,1]])if(!get(x+a,y,z+b)&&!get(x+a,y-1,z+b)){const n=2+Math.floor(h3(i,7,3)*9);for(let k=0;k<n&&get(x,y-k,z);k++)if(!get(x+a,y-k,z+b))set(x+a,y-k,z+b,k%3?'#4f8f3c':'#64a548')}}
  // ---------------- the landing: a jetty out to the front with steps up the rock
  for(let z=96;z<=134;z++)for(let x=80;x<=87;x++){if(z>104||topAt(x,z)<SEA+3)set(x,SEA+2,z,(z%3)?pick(['#9a7449','#8f6a42','#a57e52'],h3(x>>2,1,z)):'#7d5c3a');if((x===80||x===87)&&z%8===2&&z>103)for(let y=0;y<=SEA+5;y++)set(x,y,z,'#5e412a')}
  lamp(87,133,SEA+3);box(81,SEA+3,118,83,SEA+5,120,(a,b)=>b===SEA+4?'#4b4e55':'#8a6542');box(81,SEA+3,123,84,SEA+5,126,(a,b,c)=>a===81||a===84||c===123||c===126||b===SEA+5?'#7a5638':'#a57e52');
  // the front ledge somebody's standing on
  const L=128,M=112;return{g,W,H,D,pal,I,fall,get,topAt,SEA,GY,mill:[MX+.5,GY+43.5,MZ+15.6],chim:[x1-4,GY+40,z0+6],stand:[L,topAt(L,M)+1,M],glow:new Set(['#ffd37a','#ffdb8a'].map(C))}}
// every face that shows, tinted by how boxed-in its corners are
function msMesh(V,S){const{g,W,H,D,pal,glow}=V,A=W*D,at=(x,y,z)=>x<0||z<0||x>=W||z>=D||y>=H?0:y<0?1:g[x+W*(z+D*y)],rgb=pal.map(h=>h?new THREE.Color(h):null),pos=[],nor=[],col=[],idx=[],gp=[],gi=[],gc=[];
  const F=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]],AO=[.5,.68,.84,1];
  for(let y=V.SEA-3;y<H;y++)for(let z=0;z<D;z++)for(let x=0;x<W;x++){const c=g[x+W*(z+D*y)];if(!c)continue;const gl=glow.has(c),j=gl?1:.955+.09*(((x*73856093^y*19349663^z*83492791)>>>0)%97)/97,q=rgb[c];
    for(const[n,u,v]of F){const X=x+n[0],Y=y+n[1],Z=z+n[2];if(at(X,Y,Z))continue;if(n[1]<0&&y<V.SEA)continue;const P=gl?gp:pos,b=P.length/3,ao=[];
      for(const[s,t]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const a=at(X+u[0]*s,Y+u[1]*s,Z+u[2]*s)?1:0,d=at(X+v[0]*t,Y+v[1]*t,Z+v[2]*t)?1:0,e=at(X+u[0]*s+v[0]*t,Y+u[1]*s+v[1]*t,Z+u[2]*s+v[2]*t)?1:0;const o=a&&d?0:3-a-d-e;ao.push(o);
        P.push((x+.5+n[0]*.5+(u[0]*s+v[0]*t)*.5)*S,(y+.5+n[1]*.5+(u[1]*s+v[1]*t)*.5)*S,(z+.5+n[2]*.5+(u[2]*s+v[2]*t)*.5)*S);if(!gl)nor.push(...n);const k=gl?1:AO[o]*j;(gl?gc:col).push(q.r*k,q.g*k,q.b*k)}
      const I=gl?gi:idx;if(ao[0]+ao[2]<ao[1]+ao[3])I.push(b+1,b+2,b+3,b+1,b+3,b);else I.push(b,b+1,b+2,b,b+2,b+3)}}
  const mk=(p,n,c,i)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(n)G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G.setIndex(i);return G};
  return{solid:mk(pos,nor,col,idx),glow:mk(gp,null,gc,gi),faces:idx.length/6}}
const mkCv=(w,h)=>{if(typeof document==='undefined')return new OffscreenCanvas(w,h);const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function menuScene(canvas,opt){opt=opt||{};const S=.5,R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,16/9,1,900),V=opt.V||msVox(),M=opt.M||msMesh(V,S),FOG=new THREE.Color('#bcd3e0').convertSRGBToLinear();sc.fog=new THREE.Fog(FOG,130,460);
  const lin=G=>{if(G.userData.lin)return G;G.userData.lin=1;const c=G.attributes.color;for(let i=0;i<c.array.length;i++)c.array[i]=Math.pow(c.array[i],2.2);return G};
  const mat=new THREE.MeshLambertMaterial({vertexColors:true}),land=new THREE.Mesh(lin(M.solid),mat);land.castShadow=land.receiveShadow=true;sc.add(land);
  const gm=new THREE.MeshBasicMaterial({vertexColors:true});gm.toneMapped=false;sc.add(new THREE.Mesh(lin(M.glow),gm));
  const sun=new THREE.DirectionalLight('#ffdca8',2.35);sun.position.set(20,74,96);sun.target.position.set(54,16,34);sun.castShadow=true;sun.shadow.mapSize.set(opt.shadow||2048,opt.shadow||2048);Object.assign(sun.shadow.camera,{left:-62,right:62,top:52,bottom:-46,near:5,far:190});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;sc.add(sun,sun.target);sc.add(new THREE.HemisphereLight('#a9cdf2','#6f6a58',.72));
  // sky: a gradient with a warm band at the sea
  const sky=new THREE.Mesh(new THREE.SphereGeometry(700,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 a=vec3(.93,.86,.76),b=vec3(.66,.82,.93),c=vec3(.25,.52,.80);vec3 k=mix(a,b,smoothstep(0.,.09,h));k=mix(k,c,smoothstep(.06,.5,h));gl_FragColor=vec4(k,1.);}'}));sc.add(sky);
  // the sea, in the same half-block squares as everything else
  const wu={t:{value:0},fog:{value:new THREE.Vector3(.74,.83,.88)}},sea=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.ShaderMaterial({uniforms:wu,vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:'varying vec3 w;uniform float t;uniform vec3 fog;float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
    'void main(){float d=distance(w,cameraPosition);vec2 g=floor(w.xz/.5)*.5;float a=n(g*.16+vec2(t*.22,t*.1)),b=n(g*.42-vec2(t*.3,-t*.16)),k=a*.62+b*.38;k=floor(k*7.)/7.;vec3 c=mix(vec3(.09,.33,.47),vec3(.24,.58,.68),k);float s=step(.8,n(g*.9+vec2(t*.5,0.)))*step(.62,a);c+=s*.22*smoothstep(150.,30.,d);float u=pow(1.-clamp(normalize(cameraPosition-w).y,0.,1.),4.);c=mix(c,vec3(.70,.82,.90),u*.62);c=mix(c,fog,smoothstep(90.,420.,d));gl_FragColor=vec4(c,1.);}'}));sea.rotation.x=-Math.PI/2;sea.position.y=(V.SEA+.55)*S;sc.add(sea);
  // foam where the rock meets the water
  {const p=[],y=sea.position.y+.03;for(let z=1;z<V.D-1;z++)for(let x=1;x<V.W-1;x++)if(!V.get(x,V.SEA,z)){let n=9;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(V.get(x+a,V.SEA,z+b))n=Math.min(n,Math.abs(a)+Math.abs(b));if(n<3)p.push([x,z,n])}
    const q=new THREE.InstancedMesh(new THREE.PlaneGeometry(S,S).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#e9f4f5',transparent:true,opacity:.72}),p.length),m=new THREE.Matrix4();p.forEach((o,i)=>{m.makeTranslation((o[0]+.5)*S,y,(o[1]+.5)*S);q.setMatrixAt(i,m)});sc.add(q);var foam=q,foamP=p}
  // far hills and clouds
  const bx=new THREE.BoxGeometry(1,1,1),cubes=(L,c,o)=>{const q=new THREE.InstancedMesh(bx,o?new THREE.MeshBasicMaterial({color:c,fog:false,transparent:true,opacity:o}):new THREE.MeshLambertMaterial({color:c}),L.length),m=new THREE.Matrix4(),z=new THREE.Quaternion();L.forEach((b,i)=>q.setMatrixAt(i,m.compose(new THREE.Vector3(b[0],b[1],b[2]),z,new THREE.Vector3(b[3],b[4],b[5]))));sc.add(q);return q};
  const rr=(()=>{let s=77;return()=>(s=s*16807%2147483647)/2147483647})();
  {const L=[];for(let i=0;i<150;i++){const x=-230+i*3.6,h=Math.max(0,10+Math.sin(i*.09)*12+Math.sin(i*.23+1)*6+rr()*2);L.push([x,h/2,-235,3.7,h,26])}cubes(L,'#7f9db0');const L2=[];for(let i=0;i<110;i++){const x=-60+i*3,h=Math.max(0,4+Math.sin(i*.11+2)*9+Math.sin(i*.31)*3+rr());L2.push([x,h/2,-150,3.1,h,20])}cubes(L2,'#6f9a86')}
  const clouds=[];for(const[x,y,z,w]of[[-46,58,-130,26],[20,70,-170,34],[96,62,-150,28],[150,74,-190,38],[-110,76,-190,36],[62,52,-210,24]]){const L=[];for(let i=0;i<9;i++){const a=(rr()-.5)*w,hh=3+rr()*4*(1-Math.abs(a)/w*1.6);L.push([a,hh/2,(rr()-.5)*7,7+rr()*9,hh,6+rr()*5])}const q=cubes(L,'#ffffff',.9);q.position.set(x,y,z);clouds.push(q)}
  // the sails
  const sails=new THREE.Group();{const P=[];for(let k=0;k<4;k++){const a=k*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a)),put=(u,v,w,uu,vv,ww,col)=>{const m=new THREE.Mesh(bx,new THREE.MeshLambertMaterial({color:new THREE.Color(col).convertSRGBToLinear()}));m.position.set(c*u-s*v,s*u+c*v,w);m.scale.set(c?uu:vv,c?vv:uu,ww);m.castShadow=true;sails.add(m)};
      put(6.9,0,0,13.4,.42,.36,'#5e412a');put(7.9,1.05,-.04,10.4,1.5,.1,'#efe5cf');put(7.9,1.86,0,10.6,.16,.2,'#6b4a30');for(let i=0;i<9;i++)put(3+i*1.24,1.05,.05,.15,1.7,.12,'#6b4a30')}
    const hub=new THREE.Mesh(bx,new THREE.MeshLambertMaterial({color:new THREE.Color('#4b3423').convertSRGBToLinear()}));hub.scale.set(1.3,1.3,1);sails.add(hub);sails.position.set(V.mill[0]*S,V.mill[1]*S,V.mill[2]*S+.5);sails.scale.setScalar(.88);sails.rotation.z=.5;sc.add(sails)}
  // the stream going over the edge, in the same squares as the sea
  {const F=V.fall,p=[],uv=[],ix=[],w=3.5*S,q=(a,b,c,d)=>{const n=p.length/3;for(const v of[a,b,c,d]){p.push(v[0],v[1],v[2]);uv.push(v[3],v[4])}ix.push(n,n+1,n+2,n,n+2,n+3)};const X=(F.x+.5)*S;let pz=(F.z[F.z.length-1]+1.1)*S,d=0;const yt=(F.top+.7)*S;q([X-w,yt,70.5*S,0,-9],[X-w,yt,pz,0,0],[X+w,yt,pz,7,0],[X+w,yt,70.5*S,7,-9]);
    for(let i=F.z.length-1;i>0;i--){const y=(V.SEA+i+.7)*S,y2=y-S,z2=(F.z[i-1]+1.15)*S;q([X-w,y,pz,0,d],[X-w,y2,pz,0,d+1],[X+w,y2,pz,7,d+1],[X+w,y,pz,7,d]);if(z2>pz+.01){q([X-w,y2,pz,0,d+1],[X-w,y2,z2,0,d+1.5],[X+w,y2,z2,7,d+1.5],[X+w,y2,pz,7,d+1])}pz=z2;d++}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));G.setIndex(ix);
    const m=new THREE.Mesh(G,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:wu,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t;float h(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}void main(){vec2 g=vec2(floor(u.x),floor((u.y-t*13.)/3.+h(vec2(floor(u.x),3.))*9.));float a=h(g+40.);vec3 c=mix(vec3(.42,.70,.80),vec3(.93,.97,.98),step(.45,a)*.5+step(.75,a)*.5);gl_FragColor=vec4(c,1.);}'}));sc.add(m);
    var spray=[];for(let i=0;i<14;i++){const b=new THREE.Mesh(bx,new THREE.MeshLambertMaterial({color:'#f4fafa',transparent:true,opacity:.7}));b._t=i/14;b._x=X+(rr()-.5)*w*2.4;b._z=pz+rr()*1.6;sc.add(b);spray.push(b)}}
  // smoke, a rowing boat and a balloon
  const box=(g,x,y,z,w,h,d,c,b)=>{const m=new THREE.Mesh(bx,b?new THREE.MeshBasicMaterial({color:new THREE.Color(c).convertSRGBToLinear()}):new THREE.MeshLambertMaterial({color:new THREE.Color(c).convertSRGBToLinear()}));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=!b;g.add(m);return m};
  const boat=new THREE.Group();{const c='#8a5a3a',d='#a8714a';box(boat,0,-.12,0,1.5,.2,3.6,c);for(const s of[-1,1]){box(boat,s*.86,.22,0,.18,.62,3.6,d);box(boat,s*.5,.22,2,.7,.62,.3,d)}box(boat,0,.22,2.3,.5,.62,.3,d);box(boat,0,.22,-1.85,1.7,.62,.18,d);for(const z of[-.8,.7])box(boat,0,.28,z,1.6,.12,.5,'#c99a66');for(const s of[-1,1]){const o=box(boat,s*.55,.52,.2,.1,.1,3.2,'#d8b98a');o.rotation.y=s*.12}boat.position.set(46.5,sea.position.y+.1,58);boat.rotation.y=.25;sc.add(boat)}
  const bal=new THREE.Group();{const R0=4.6,cs=['#c8553d','#efe3c8'],L={};for(let y=-9;y<=9;y++)for(let z=-10;z<=10;z++)for(let x=-10;x<=10;x++){const yy=y*S,t=yy<0?1+yy/4.5*.62:1,r=Math.sqrt(Math.max(0,R0*R0-(yy>0?yy*yy:yy*yy*.35)))*t,d=Math.hypot(x,z)*S;if(d<r&&d>r-.75){const k=((Math.floor((Math.atan2(z,x)+Math.PI)/(Math.PI/4))%2)+2)%2,c=y===-2||y===-3?'#3f6475':cs[k];(L[c]=L[c]||[]).push([x*S,yy,z*S,S,S,S])}}
    for(const c in L){const q=cubes(L[c],new THREE.Color(c).convertSRGBToLinear());sc.remove(q);bal.add(q)}box(bal,0,-7.3,0,1.7,1.2,1.7,'#8f6a42');box(bal,0,-6.7,0,1.9,.2,1.9,'#6b4a30');for(const a of[-1,1])for(const b of[-1,1])box(bal,a*.8,-5.6,b*.8,.08,2.3,.08,'#5e412a');box(bal,0,-5.1,0,.5,.5,.5,'#ffcf70',1);sc.add(bal)}
  const puffs=[];for(let i=0;i<9;i++){const m=new THREE.Mesh(bx,new THREE.MeshLambertMaterial({color:'#f2efea',transparent:true,opacity:.6}));m._t=i/9;sc.add(m);puffs.push(m)}
  const V2=opt.V2||msVox(true),M2=opt.M2||msMesh(V2,S),near=new THREE.Group();{const m=new THREE.Mesh(lin(M2.solid),mat);near.add(m);near.position.set(39.7,4.0,101)}sc.add(near);
  const who=new THREE.Group();who.position.set((V2.stand[0]+.5)*S,V2.stand[1]*S,(V2.stand[2]+.5)*S);near.add(who);
  {const c=mkCv(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(20,30,15,.6)');g.addColorStop(1,'rgba(20,30,15,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const b=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));b.position.set(who.position.x+.12,who.position.y+.02,who.position.z-.15);near.add(b)}
  let T=0,mx=0,my=0,cx=0,cy=0;const fm=new THREE.Matrix4();
  const A={R,sc,cam,V,who,sun,faces:M.faces,mx:0,my:0,mouse(x,y){mx=A.mx=x;my=A.my=y},size(w,h,pr){R.setPixelRatio(pr||1);R.setSize(w,h,false);cam.aspect=w/h;const a=w/h;cam.fov=a>1.2?30:a>.8?40:52;cam.updateProjectionMatrix()},
    shade(){sun.shadow.needsUpdate=true},
    frame(dt){T+=dt;cx+=(mx-cx)*Math.min(1,dt*2);cy+=(my-cy)*Math.min(1,dt*2);wu.t.value=T;sails.rotation.z=.5-T*.28;
      const a=Math.sin(T*.05)*.035+cx*.03,r=112;cam.position.set(54+Math.sin(a)*r-7,23+cy*-1.2+Math.sin(T*.07)*.5,36+Math.cos(a)*r);cam.lookAt(54.5,25.5,34);sky.position.copy(cam.position);
      boat.position.y=sea.position.y+.1+Math.sin(T*.9)*.07;boat.rotation.z=Math.sin(T*.7)*.03;boat.rotation.x=Math.sin(T*.6+1)*.02;bal.position.set(74+Math.sin(T*.05)*2.5,45+Math.sin(T*.24)*.8,4);bal.rotation.y=T*.04;
      clouds.forEach((c,i)=>{c.position.x+=dt*(.35+i*.05);if(c.position.x>190)c.position.x=-170});foam.material.opacity=.6+Math.sin(T*1.1)*.14;
      for(const b of spray){b._t=(b._t+dt*.55)%1;const s=.3+b._t*.7;b.position.set(b._x,sea.position.y+b._t*1.5,b._z+b._t*.5);b.scale.setScalar(s);b.material.opacity=.75*(1-b._t)}for(const p of puffs){p._t=(p._t+dt*.07)%1;const t=p._t,s=.5+t*1.5;p.position.set(V.chim[0]*S+t*4.5+Math.sin(t*9)*.3,V.chim[1]*S+t*8,V.chim[2]*S);p.scale.set(s,s,s);p.rotation.y=t*2;p.material.opacity=.62*Math.sin(Math.min(1,t*6)*Math.PI/2)*(1-t)}
      if(opt.tick)opt.tick(T,dt,A);R.render(sc,cam)},
    still(raw){const q=[T,cx,cy,mx,my,A.mx,A.my,clouds.map(c=>c.position.x)];T=cx=cy=mx=my=A.mx=A.my=0;A.frame(0);const c=R.domElement,k=Math.min(1,1920/c.width),o=mkCv(Math.round(c.width*k),Math.round(c.height*k));o.getContext('2d').drawImage(c,0,0,o.width,o.height);const d=raw?o:o.toDataURL('image/webp',.9);T=q[0];cx=q[1];cy=q[2];mx=q[3];my=q[4];A.mx=q[5];A.my=q[6];A.frame(0);return d},
    end(){sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose()});R.dispose();try{R.forceContextLoss()}catch(e){}}};
  R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;A.shade=()=>{R.shadowMap.needsUpdate=true};return A}

// ================= on a thread of its own, so nothing the game is doing can hold the picture up =================
// The page starts this from the first lines of the HTML, long before the game's own script has been read. The build and whoever was standing in it last time are kept in the browser, so there's nothing to work out on a refresh
if(typeof importScripts==='function'&&typeof document==='undefined')(()=>{
  let A=null,av=null,run=true,wave=0,hx=0,last=0,n=0,slow=0,live=false,t0=0,px=0,py=0,F=null,box=null,size=null,mouse=null,wait=null;
  const post=m=>self.postMessage(m),db=new Promise(ok=>{try{const r=indexedDB.open('vv-menu',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=()=>ok(null)}catch(e){ok(null)}}),
    get=async k=>{const d=await db;if(!d)return null;return new Promise(ok=>{try{const q=d.transaction('k').objectStore('k').get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)}catch(e){ok(null)}})},
    put=async(k,v)=>{const d=await db;if(d)try{d.transaction('k','readwrite').objectStore('k').put(v,k)}catch(e){}};
  const sum=t=>{let h=7;for(let i=0;i<t.length;i++)h=Math.imul(h,31)+t.charCodeAt(i)|0;return h};
  const geo=q=>{const G=new THREE.BufferGeometry();for(const k of['position','normal','color'])if(q[k])G.setAttribute(k,new THREE.BufferAttribute(q[k],3));G.setIndex(new THREE.BufferAttribute(q.index,1));if(q.lin)G.userData.lin=1;return G},flat=G=>{const o={index:G.index.array,lin:G.userData.lin};for(const k of['position','normal','color'])if(G.attributes[k])o[k]=G.attributes[k].array;return o};
  async function scene(){const key=sum(msVox+''+msMesh),c=await get('mesh');const un=q=>{const v=Object.assign({},q.v,{glow:new Set(q.v.glow)});v.get=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<v.W&&y<v.H&&z<v.D?v.g[x+v.W*(z+v.D*y)]:0;return[v,{solid:geo(q.solid),glow:geo(q.glow),faces:q.faces}]};
    if(c&&c.key===key)try{const a=un(c.a),b=un(c.b);return{V:a[0],M:a[1],V2:b[0],M2:b[1]}}catch(e){}
    const V=msVox(),M=msMesh(V,.5),V2=msVox(true),M2=msMesh(V2,.5);return{V,M,V2,M2,keep(){const k=(v,m)=>{const{g,W,H,D,pal,fall,SEA,GY,mill,chim,stand,glow}=v;return{v:{g,W,H,D,pal,fall,SEA,GY,mill,chim,stand,glow:[...glow]},solid:flat(m.solid),glow:flat(m.glow),faces:m.faces}};put('mesh',{key,a:k(V,M),b:k(V2,M2)})}}}
  // whoever you are: seven lumps of blocks, the head and arms each on their own joint
  const skin=()=>skin.m||(skin.m=new THREE.MeshLambertMaterial({vertexColors:true}));
  function build(q){const g=new THREE.Group(),r={};for(const p of q.parts){const o=new THREE.Group();if(p.at)o.position.set(p.at[0],p.at[1],p.at[2]);o.add(new THREE.Mesh(geo(p),skin()));g.add(o);if(p.n)r[p.n]=o}g.r=r;if(r.head){const h=r.head.position;r.head.rotation.order='YXZ';g.pv={cx:-h.x,cz:-h.z,px:h.x,py:h.y,pz:h.z}}return g}
  const hv=()=>hv.v||(hv.v=new THREE.Vector3()),nod=(g,x,y)=>{const h=g.r.head,k=g.pv;if(!h)return;h.rotation.set(x,y,0);const v=hv().set(k.cx,0,k.cz).applyQuaternion(h.quaternion);h.position.set(k.px+k.cx-v.x,k.py-v.y+Math.max(0,.29*Math.abs(Math.sin(x))-.045),k.pz+k.cz-v.z)};
  function dress(q,first){if(!A)return;for(const o of A.who.children.slice())A.who.remove(o);av=build(q);av.key=q.key;av.rotation.y=-.28;av.scale.setScalar(1.22);A.who.add(av);if(!first)wave=1.7;if(F){if(F.g)F.sc.remove(F.g);F.g=build(q);F.sc.add(F.g);F.shot=performance.now()+200}}
  function pose(T,dt){const r=av&&av.r;if(!r)return;const b=Math.sin(T*1.5);av.position.y=b*.006;if(r.armL)r.armL.rotation.set(b*.03,0,-.05-b*.015);if(r.armR)r.armR.rotation.set(-b*.03,0,.05+b*.015);
    if(wave>0){wave-=dt;const k=Math.min(1,wave*4,(1.7-wave)*5);if(r.armR)r.armR.rotation.set(0,0,.05+k*(2.45+Math.sin(T*11)*.28))}
    hx+=((A.mx||0)*.5-hx)*Math.min(1,dt*3);nod(av,(A.my||0)*.14,hx+Math.sin(T*.35)*.12)}
  // the picture on your name card: head and shoulders, drawn small in a corner of the same canvas just before the big picture and copied across
  function card(c){const sc=new THREE.Scene(),q=mkCv(8,128),x=q.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#5f9bd0');g.addColorStop(.7,'#b7d6e6');g.addColorStop(1,'#d9e6df');x.fillStyle=g;x.fillRect(0,0,8,128);const t=new THREE.CanvasTexture(q);t.encoding=THREE.sRGBEncoding;sc.background=t;const d=new THREE.DirectionalLight('#ffe9c8',1.9);d.position.set(-2,3,4);sc.add(d,new THREE.HemisphereLight('#cfe2f6','#8a7f6a',.95));
    F={sc,c,x:c.getContext('2d'),cam:new THREE.PerspectiveCamera(26,1,.1,20),yaw:0,pit:0,shot:performance.now()+900};F.cam.position.set(0,1.68,3.1);F.cam.lookAt(0,1.64,0);if(wait){F.g=build(wait);F.sc.add(F.g)}}
  const url=(c,t,q)=>c.convertToBlob({type:t,quality:q}).then(b=>new FileReaderSync().readAsDataURL(b));
  function face(dt){const b=box;if(!F||!F.g||!b||!b[2])return;const R=A.R,ty=px?Math.atan2(px-(b[0]+b[2]/2),420):-.5,tp=px?Math.atan2(py-(b[1]+b[3]/2),620):.1,k=Math.min(1,dt*7);F.yaw+=(ty*.52-F.yaw)*k;F.pit+=(tp*.3-F.pit)*k;nod(F.g,F.pit,F.yaw);F.g.rotation.y=F.yaw*.22;
    const s=160,z=s/R.getPixelRatio();R.setViewport(0,0,z,z);R.setScissor(0,0,z,z);R.setScissorTest(true);R.render(F.sc,F.cam);F.x.drawImage(R.domElement,0,R.domElement.height-s,s,s,0,0,s,s);R.setScissorTest(false);R.setViewport(0,0,size[0],size[1]);if(F.shot&&performance.now()>F.shot){F.shot=0;url(F.c,'image/png').then(d=>post({t:'face',d,k:av&&av.key}),()=>{})}}
  const raf=self.requestAnimationFrame?f=>self.requestAnimationFrame(f):f=>setTimeout(f,32);
  function loop(){raf(loop);const t=performance.now(),d=t-last;if(d<15||!run||!A){if(!run)last=t;return}last=t;const dt=Math.min(.1,d/1000);try{face(dt)}catch(e){F=null}A.frame(dt);if(!live&&++n>=2&&(av||t-t0>2500)){live=true;post({t:'live'})}
    if(++n>60&&d<400){slow=d>75?slow+1:0;if(slow>20){post({t:'slow'});run=false}}}
  importScripts('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js');const ready=Promise.all([scene(),get('av')]); // off the mark before the page has even got as far as the canvas
  async function init(m){size=m.size;const[o,q]=await ready;A=menuScene(m.c,Object.assign({tick:pose},o));A.size(...size);if(mouse)A.mouse(...mouse);if(!wait&&q&&q.v===2)wait=q;if(wait)dress(wait,true);if(wait)post({t:'key',k:wait.key});t0=last=performance.now();A.frame(0);loop();if(o.keep)setTimeout(o.keep,1500)}
  self.onmessage=e=>{const m=e.data;if(m.t==='init')init(m).catch(er=>post({t:'err',m:String(er&&er.stack||er)}));else if(m.t==='size'){size=m.size;if(A)A.size(...size)}else if(m.t==='mouse'){px=m.x;py=m.y;mouse=[px/m.w*2-1,py/m.h*2-1];if(A)A.mouse(...mouse)}
    else if(m.t==='av'){const first=!av;wait=m.av;dress(m.av,first);put('av',m.av)}else if(m.t==='card'){try{card(m.c)}catch(er){}}else if(m.t==='box')box=m.b;else if(m.t==='run')run=m.on;
    else if(m.t==='still'&&A&&av)url(A.still(true),'image/webp',.9).then(d=>post({t:'still',k:m.k,a:m.a,d}),()=>{})}})();
