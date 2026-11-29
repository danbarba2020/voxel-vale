// Cloudflare Pages Function for Voxel Vale: POST /api/spawn {prompt} -> {spec}
// Setup: Cloudflare dashboard > your Pages project > Settings > Bindings > Add > Workers AI, variable name: AI
// Model: quality vs. free daily allowance (Workers AI gives 10,000 free Neurons per day, then $0.011 per 1,000).
const MODEL='@cf/meta/llama-3.3-70b-instruct-fp8-fast'; // best shapes; roughly 25-30 free spawns/day
// const MODEL='@cf/meta/llama-3.1-8b-instruct';          // cheaper and faster, simpler shapes, many more free spawns/day

const SYS=`You design voxel models for a bright, cheerful voxel game in the style of Trove. The player types a request; reply with one JSON object only.

Decide "kind":
- "item": something a person carries: tools, weapons, food, potions, bombs, or a block of a material. It goes to the inventory. Keep it within 12x14x12, standing upright with any handle at the bottom (y=0).
- "structure": buildings, trees, statues, rock formations, furniture, vehicles, monuments. Placed into the world. Up to 40 wide and 40 tall.
- "object": loose physical props that should tumble and roll: balls, barrels, crates, boulders, logs. Up to 8 wide.
Every item must WORK in the game, so describe its behaviour with "use":
- "shoot": guns, blasters, wands, staffs, cannons, launchers. Also fill "projectile": color (hex), size (0.1-1 blocks), speed (10-80), gravity (0 for beams/orbs/lasers, 5-20 for arcing balls), rate (shots per second, 0.5-15), automatic (true for machine guns / hold-to-fire), spread (0-0.3 radians), count (pellets per shot, 1-8, e.g. shotgun 6), explode (0 = none, 1-6 = blast radius for rockets/fireballs), breaks (true if it chips blocks), knockback (0-20).
- "melee": swords, axes, clubs, fists (power = reach bonus 0-2). "throw": grenades/bombs. "dig": pickaxes/shovels/drills. "place": blocks. "eat": food/potions. "grapple": hooks/web shooters. "fly": jetpacks/wings/brooms.
For items set "item_type": block (a cube of a material; one 1x1x1 part), tool (digs; power 1-3 is the dig radius), sword, dagger, bow, grapple (a grappling hook), weapon (other weapons, power 0-2), bomb (thrown, explodes; power 2-6 is blast radius), food, or placeable (decoration). "count": how many (blocks 64, bombs 8, otherwise 1, unless the player says).

Build the model from "parts", applied in order. 1 unit = 1 voxel; the player is 2 voxels tall, a door is 1 wide and 2 tall. y is up, the model stands on y=0, x and z are centred on 0.
- box: pos=[x,y,z] is the min corner, size=[w,h,d]
- sphere: pos=centre, size=[rx,ry,rz]
- cylinder: pos=bottom centre, size=[radius,height]
- cone: pos=bottom centre, size=[radius,height]
- pyramid: pos=bottom centre, size=[halfwidth,height] (square, stepped)
- "carve": true removes voxels instead of adding them: use it for doorways, windows and hollow interiors.
"color" is a hex string. Use saturated, cheerful colours, 3-7 distinct colours, with darker/lighter shades for trim and detail. Buildings must be hollow with a carved doorway at least 2 tall so the player can walk in. Use 6-60 parts; add details (windows, trim, chimneys, eyes, wheels, leaves) so it is recognisable.

Example for "a small cottage":
{"name":"Cosy Cottage","kind":"structure","parts":[{"shape":"box","pos":[-4,0,-4],"size":[9,1,9],"color":"#9e9a92"},{"shape":"box","pos":[-4,1,-4],"size":[9,4,9],"color":"#d9a066"},{"shape":"box","pos":[-3,1,-3],"size":[7,4,7],"color":"#000000","carve":true},{"shape":"box","pos":[0,1,-4],"size":[1,2,1],"color":"#000000","carve":true},{"shape":"box","pos":[-3,2,-4],"size":[1,1,1],"color":"#9fe0ff"},{"shape":"pyramid","pos":[0,5,0],"size":[5.5,5],"color":"#d8452f"},{"shape":"box","pos":[3,7,2],"size":[1,4,1],"color":"#b3553f"}]}
Example for "an iron sword":
{"name":"Iron Sword","kind":"item","item_type":"weapon","power":0,"count":1,"parts":[{"shape":"box","pos":[0,0,0],"size":[1,3,1],"color":"#6b4423"},{"shape":"box","pos":[-1,3,0],"size":[3,1,1],"color":"#f2c12e"},{"shape":"box","pos":[0,4,0],"size":[1,8,1],"color":"#c9d1d9"}]}`;
const SCHEMA={type:'object',properties:{name:{type:'string'},kind:{type:'string',enum:['item','structure','object']},item_type:{type:'string',enum:['block','tool','weapon','sword','dagger','bow','grapple','bomb','food','placeable']},use:{type:'string',enum:['shoot','melee','throw','dig','place','eat','grapple','fly','none']},projectile:{type:'object',properties:{color:{type:'string'},size:{type:'number'},speed:{type:'number'},gravity:{type:'number'},rate:{type:'number'},automatic:{type:'boolean'},spread:{type:'number'},count:{type:'integer'},explode:{type:'number'},breaks:{type:'boolean'},knockback:{type:'number'}}},power:{type:'number'},count:{type:'integer'},parts:{type:'array',items:{type:'object',properties:{shape:{type:'string',enum:['box','sphere','cylinder','cone','pyramid']},pos:{type:'array',items:{type:'number'}},size:{type:'array',items:{type:'number'}},color:{type:'string'},carve:{type:'boolean'}},required:['shape','pos','size','color']}}},required:['name','kind','parts']};

const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json'}});
export async function onRequestGet(){return json({ok:true})}
export async function onRequestPost({request,env}){
  let body;try{body=await request.json()}catch(e){return json({error:'bad request'},400)}
  const prompt=String(body&&body.prompt||'').slice(0,200).trim();
  if(!prompt)return json({error:'empty prompt'},400);
  if(!env.AI)return json({error:'Workers AI binding "AI" is missing'},500);
  try{
    const out=await env.AI.run(MODEL,{messages:[{role:'system',content:SYS},{role:'user',content:prompt}],max_tokens:3000,temperature:.5,response_format:{type:'json_schema',json_schema:SCHEMA}});
    let spec=out&&out.response;
    if(typeof spec==='string'){const a=spec.indexOf('{'),b=spec.lastIndexOf('}');spec=JSON.parse(spec.slice(a,b+1))}
    if(!spec||!Array.isArray(spec.parts))return json({error:'model returned no shape'},502);
    return json({spec});
  }catch(e){return json({error:String(e&&e.message||e).slice(0,200)},502)}
}
