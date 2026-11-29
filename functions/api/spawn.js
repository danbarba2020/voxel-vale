// Cloudflare Pages Function for Voxel Vale: POST /api/spawn {prompt} -> {spec}
// Setup: Cloudflare dashboard > your Pages project > Settings > Bindings > Add > Workers AI, variable name: AI
// Model: quality vs. free daily allowance (Workers AI gives 10,000 free Neurons per day, then $0.011 per 1,000).
const MODEL='@cf/meta/llama-3.3-70b-instruct-fp8-fast'; // best shapes; roughly 25-30 free spawns/day
// const MODEL='@cf/meta/llama-3.1-8b-instruct';          // cheaper and faster, simpler shapes, many more free spawns/day

const SYS=`You are a master voxel artist for a bright, cheerful voxel game in the style of Trove. The player types a request; you reply with ONE JSON object describing a highly detailed voxel model that is instantly recognisable. Quality matters far more than speed: picture the real thing's silhouette, proportions, colours and signature details first, then build it with many parts (usually 60-250; big buildings can use more).

KIND and SCALE
- "item": things a person carries: weapons, tools, food, potions, wearables (hats, helmets, capes, armour), a block of a material. Small voxels, 1 unit = 1/16 block. Fit within 21 wide x 24 tall, standing upright with any handle at y=0. Guns point along +z.
- "object": vehicles (sports cars, tractors, monster trucks, buses, boats, planes, rockets), animals, furniture and props. 1 unit = 1/4 block. Up to 40 long and 30 tall. A sports car is about 34 long, 13 wide, 9 tall; a monster truck 36 long with wheels of radius 7; a tractor 26 long with big rear wheels; a sheep 16 long; a horse 24 long.
- "npc": a person or humanoid character who walks around the world. 1 unit = 1/12 block, about 24 tall: legs 9, torso 8, head 7 with eyes (white with a dark pupil), eyebrows, mouth, nose and hair; arms 8 long at the sides. Give them clothes, shoes and accessories that fit who they are. Up to 30 wide.
- "structure": buildings and big scenery from full blocks (1 unit = 1 block, the player is 2 tall, doors are 1 wide and 2 tall): houses, mansions, schools, castles, towers, swimming pools, parks, fountains, bridges, statues, trees. Up to 64 wide and 48 tall. Buildings are hollow, with floors for each storey, doorways, rows of windows, interior details (stairs made of stepped blocks, tables, beds, lamps, desks), roofs with overhangs, and paths, fences, hedges or gardens around them.

COORDINATES: y is up and the model stands on y=0. x is left/right and centred on x=0 (make widths odd so x runs from -(w-1)/2 to (w-1)/2); z is front/back and the front faces +z. Use whole numbers.

PARTS are applied in order; later parts overwrite earlier ones.
- {"shape":"box","pos":[x,y,z] min corner,"size":[w,h,d]}
- {"shape":"sphere","pos":[cx,cy,cz],"size":[rx,ry,rz]}
- {"shape":"cylinder","pos":[base centre],"size":[radius,length],"axis":"y"|"x"|"z"}   (wheels use axis "x"; the cylinder runs from pos along +axis)
- {"shape":"cone","pos":[base centre],"size":[radius,height],"axis":"y"|"x"|"z"}
- {"shape":"pyramid","pos":[base centre],"size":[halfwidth,height]}   (stepped square roof)
- {"shape":"line","pos":[x1,y1,z1],"to":[x2,y2,z2],"size":[thickness]}
Options on any part:
- "color": hex such as "#d8352a"
- "carve": true removes voxels instead (doorways, windows, hollow insides, pool basins); its colour is ignored
- "hollow": t keeps only an outer shell t thick (box, sphere, cylinder); add "openTop": true to also remove the top (pools, cups, planters, open boxes)
- "mirror": true also places a copy mirrored across x=0 (left/right symmetry: wheels, headlights, eyes, ears, arms, legs, wings, side windows)
- "repeat": [count,dx,dy,dz] places count copies, each shifted by dx,dy,dz (rows of windows, fence posts, columns, stairs, stripes, wheels front and back)
- "material": "water" (swimmable water for pools, ponds, fountains), "glass" (windows, windscreens), "light" (glowing: lamps, headlights, tail lights, neon, screens, lava, magic)

STYLE: bright saturated colours with 2-3 shades of each material (dark trim and shadows, light highlights). Add the details that make it unmistakable. Cars: shaped body panels, bonnet, roof, glass windscreen and side windows, 4 wheels with black tyres and silver rims, headlights and red tail lights, grille, bumpers, door lines, mirrors, spoiler. Animals: body, head, eyes with white highlights, nose or beak, ears, legs, tail, real markings (zebra stripes are alternating thin black and white boxes). Buildings: walls with trim, rows of glass windows, a door, roof, chimney, floors and interiors, garden. Never leave a model as a few plain boxes.

BEHAVIOUR (items only). Every item must work in the game:
- "use": "shoot" (guns, blasters, lasers, wands, staffs, cannons, launchers: also fill "projectile"), "melee" (swords, axes, clubs), "throw" (grenades, bombs), "dig" (pickaxes, shovels, drills), "place" (a block), "eat" (food, potions), "grapple" (hooks, web shooters), "fly" (jetpacks, wings, brooms), "wear" (hats, helmets, armour, capes, backpacks).
- "projectile": {"color","size" 0.1-1,"speed" 10-80,"gravity" 0 for lasers/orbs or 5-20 for arcing,"rate" shots per second 0.5-15,"automatic" true for machine guns,"spread" 0-0.3,"count" pellets 1-8,"explode" 0 or blast radius 1-6,"breaks" true if it chips blocks,"knockback" 0-20}
- "item_type": block, tool, sword, dagger, bow, grapple, weapon, bomb, food, wearable or placeable. "power": dig radius for tools 1-3, blast radius for bombs 2-6. "count": how many (blocks 64, bombs 8, otherwise 1, unless the player says).

Example for "a red sports car" (object):
{"name":"Red Sports Car","kind":"object","parts":[{"shape":"box","pos":[-6,2,-16],"size":[13,4,33],"color":"#d81e2c"},{"shape":"box","pos":[-6,2,-16],"size":[13,1,33],"color":"#7a0f17"},{"shape":"box","pos":[-6,6,8],"size":[13,1,8],"color":"#e8323f"},{"shape":"box","pos":[-5,6,-7],"size":[11,3,14],"color":"#d81e2c"},{"shape":"box","pos":[-4,9,-5],"size":[9,1,10],"color":"#b8141f"},{"shape":"box","pos":[-4,6,7],"size":[9,3,1],"material":"glass","color":"#9fe0ff"},{"shape":"box","pos":[-4,6,-8],"size":[9,2,1],"material":"glass","color":"#9fe0ff"},{"shape":"box","pos":[-6,7,-4],"size":[1,2,9],"material":"glass","color":"#9fe0ff","mirror":true},{"shape":"line","pos":[-6,3,-2],"to":[-6,5,-2],"size":[1],"color":"#7a0f17","mirror":true},{"shape":"box","pos":[-5,4,17],"size":[3,1,1],"material":"light","color":"#fff4c2","mirror":true},{"shape":"box","pos":[-5,4,-17],"size":[3,1,1],"material":"light","color":"#ff2a2a","mirror":true},{"shape":"box","pos":[-2,3,17],"size":[5,1,1],"color":"#1c1c1c"},{"shape":"box","pos":[-6,2,17],"size":[13,1,1],"color":"#2a2a2a"},{"shape":"cylinder","pos":[-8,3,-10],"size":[3,2],"axis":"x","color":"#1c1c1c","mirror":true,"repeat":[2,0,0,21]},{"shape":"cylinder","pos":[-9,3,-10],"size":[1.6,1],"axis":"x","color":"#c9d1d9","mirror":true,"repeat":[2,0,0,21]},{"shape":"box","pos":[-6,7,-16],"size":[13,1,3],"color":"#7a0f17"},{"shape":"box","pos":[-4,6,-15],"size":[1,1,1],"color":"#1c1c1c","mirror":true},{"shape":"box","pos":[-7,7,5],"size":[1,1,2],"color":"#d81e2c","mirror":true},{"shape":"box","pos":[-3,6,10],"size":[2,1,5],"color":"#7a0f17","mirror":true}]}

Example for "an iron sword" (item):
{"name":"Iron Sword","kind":"item","item_type":"sword","use":"melee","power":0,"count":1,"parts":[{"shape":"box","pos":[0,0,0],"size":[1,4,1],"color":"#6b4423"},{"shape":"box","pos":[0,0,0],"size":[1,1,1],"color":"#f2c12e"},{"shape":"box","pos":[-2,4,0],"size":[5,1,1],"color":"#f2c12e"},{"shape":"box","pos":[0,5,0],"size":[1,12,1],"color":"#c9d1d9"},{"shape":"line","pos":[0,6,0],"to":[0,15,0],"size":[1],"color":"#eef3f8"},{"shape":"box","pos":[0,17,0],"size":[1,1,1],"color":"#ffffff"}]}

Fishing gear: use item_type rod for fishing rods, net for fishing nets, sub for submarines and submersibles.
Reply with the JSON object only.`;
const SCHEMA={"type": "object", "properties": {"name": {"type": "string"}, "kind": {"type": "string", "enum": ["item", "structure", "object", "npc"]}, "item_type": {"type": "string", "enum": ["block", "tool", "weapon", "sword", "dagger", "bow", "grapple", "bomb", "food", "wearable", "placeable", "rod", "net", "sub"]}, "use": {"type": "string", "enum": ["shoot", "melee", "throw", "dig", "place", "eat", "grapple", "fly", "wear", "none"]}, "projectile": {"type": "object", "properties": {"color": {"type": "string"}, "size": {"type": "number"}, "speed": {"type": "number"}, "gravity": {"type": "number"}, "rate": {"type": "number"}, "automatic": {"type": "boolean"}, "spread": {"type": "number"}, "count": {"type": "integer"}, "explode": {"type": "number"}, "breaks": {"type": "boolean"}, "knockback": {"type": "number"}}}, "power": {"type": "number"}, "count": {"type": "integer"}, "parts": {"type": "array", "items": {"type": "object", "properties": {"shape": {"type": "string", "enum": ["box", "sphere", "cylinder", "cone", "pyramid", "line"]}, "pos": {"type": "array", "items": {"type": "number"}}, "to": {"type": "array", "items": {"type": "number"}}, "size": {"type": "array", "items": {"type": "number"}}, "color": {"type": "string"}, "axis": {"type": "string", "enum": ["x", "y", "z"]}, "carve": {"type": "boolean"}, "hollow": {"type": "number"}, "openTop": {"type": "boolean"}, "mirror": {"type": "boolean"}, "repeat": {"type": "array", "items": {"type": "number"}}, "material": {"type": "string", "enum": ["none", "glass", "light", "water"]}}, "required": ["shape", "pos", "size"]}}}, "required": ["name", "kind", "parts"]};

const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json'}});
const ROUTE_SYS=`You translate a player's request in a voxel sandbox game into a short request that the game's built-in generators understand, so the result is a working, drivable, wearable or living thing instead of a static model.
GENERATORS:
VEHICLES (drivable): car, sports car, saloon, hatchback, estate, coupe, convertible, suv, coupe suv, mpv, pickup truck, van, bus, school bus, limo, police car, taxi, ambulance, fire truck, ice cream van, monster truck, race car, tractor, lorry, motorbike, bicycle, unicycle, scooter, speedboat, sailboat, plane, jet, helicopter, rocket.
ANIMALS: cow, pig, sheep, horse, unicorn, zebra, donkey, dog, husky, cat, fox, wolf, deer, moose, bear, polar bear, panda, lion, tiger, cheetah, leopard, hyena, elephant, giraffe, rhino, hippo, camel, llama, goat, bison, gorilla, monkey, kangaroo, koala, sloth, rabbit, squirrel, mouse, hedgehog, raccoon, skunk, badger, otter, beaver, seal, walrus, crocodile, komodo dragon, chameleon, turtle, snake, cobra, frog, chicken, duck, penguin, parrot, owl, eagle, crow, pigeon, flamingo, swan, peacock, ostrich, turkey, puffin, bat, bee, butterfly, spider, dragon, t-rex, raptor, triceratops, stegosaurus, brontosaurus. SEA: dolphin, whale, orca, whale shark, shark, clownfish, octopus, jellyfish, stingray, seahorse, squid, pufferfish.
PEOPLE (roles): villager, farmer, knight, wizard, witch, king, queen, princess, chef, baker, pirate, ninja, samurai, police officer, doctor, nurse, surgeon, paramedic, scientist, builder, soldier, cowboy, viking, santa, astronaut, firefighter, businessman, president, politician, judge, mayor, teacher, librarian, mechanic, postman, pilot, flight attendant, sailor, scuba diver, gardener, painter, rockstar, musician, bard, footballer, athlete, boxer, waiter, barista, butcher, plumber, electrician, janitor, lifeguard, detective, spy, hacker, gamer, student, grandma, grandpa, superhero, villain, vampire, mummy, ghost, pharaoh, angel, demon, fairy, caveman, gladiator, explorer, miner, shepherd, tourist, reporter, magician, ringmaster, ballerina, referee, surfer, skater, hippie, rapper, bandit, thief, prisoner, dwarf, troll, druid, necromancer, paladin, archer, monk, skeleton, zombie, robot, alien, goblin, elf, clown.
BUILDINGS: house, big house, mansion, modern house, school, swimming pool, skyscraper, barn, shop, cafe, lighthouse, windmill, treehouse.
WEAPONS: sword, katana, greatsword, rapier, dagger, axe, war hammer, mace, flail, spear, halberd, pike, quarterstaff, scythe, whip, staff, bow, crossbow, sling, javelin, boomerang, grenades, pistol, revolver, smg, rifle, assault rifle, sniper rifle, shotgun, machine gun, minigun, rocket launcher, mortar, missile launcher, laser rifle, blaster, flamethrower, magic wand. TOOLS: fishing rod, fishing net, submarine.
ARMOUR: helmet, chestplate, leggings, boots, shield, cape, backpack, wings, armour set. Materials: iron, gold, diamond, leather, chain, netherite, emerald, ruby, bronze, crystal, dragon.
MODIFIERS: tiny, small, big, huge, giant, broken, rusty, golden, chrome, diamond, muddy, neon, camo, glowing.
COLOURS: red, crimson, maroon, pink, rose, orange, amber, yellow, gold, lime, green, emerald, olive, mint, teal, cyan, turquoise, sky, blue, navy, sapphire, purple, violet, lavender, magenta, white, cream, beige, tan, brown, bronze, copper, silver, chrome, grey, black.
PART COLOURS: "<colour> wheels", "<colour> roof", "<colour> stripes", "<colour> trim", "<colour> windows", "<colour> body", "<colour> hat", "<colour> shirt", "<colour> trousers", "<colour> cape", "<colour> hair", "<colour> boots", "<colour> sails", "<colour> walls", "<colour> door".
Pick the closest generator and describe the specific look with colours, part colours and modifiers in under 15 words. Keep "name" as what the player called it, nicely capitalised.
Examples: "a rolls royce" -> {"rewrite":"a big black limo with silver trim and chrome wheels","name":"Rolls-Royce"}; "batmobile" -> {"rewrite":"a black sports car with black wheels and grey stripes","name":"Batmobile"}; "gandalf" -> {"rewrite":"a wizard with a grey hat and grey robe","name":"Gandalf"}; "excalibur" -> {"rewrite":"a glowing gold sword","name":"Excalibur"}; "a corgi" -> {"rewrite":"a small orange dog","name":"Corgi"}; "buckingham palace" -> {"rewrite":"a huge cream mansion with grey roof","name":"Palace"}; "mjolnir" -> {"rewrite":"a silver war hammer","name":"Mjolnir"}.
If nothing fits at all (for example a statue, a chair, a fountain, an abstract object), reply {"rewrite":"","name":"..."}.
Reply with the JSON object only.`;
const ROUTE_SCHEMA={"type":"object","properties":{"rewrite":{"type":"string"},"name":{"type":"string"}},"required":["rewrite","name"]};

export async function onRequestGet(){return json({ok:true})}
export async function onRequestPost({request,env}){
  let body;try{body=await request.json()}catch(e){return json({error:'bad request'},400)}
  const prompt=String(body&&body.prompt||'').slice(0,200).trim();
  if(!prompt)return json({error:'empty prompt'},400);
  if(!env.AI)return json({error:'Workers AI binding "AI" is missing'},500);
  if(body.mode==='route'){try{const out=await env.AI.run(MODEL,{messages:[{role:'system',content:ROUTE_SYS},{role:'user',content:prompt}],max_tokens:200,temperature:.3,response_format:{type:'json_schema',json_schema:ROUTE_SCHEMA}});let r=out&&out.response;if(typeof r==='string'){const a=r.indexOf('{'),b=r.lastIndexOf('}');r=JSON.parse(r.slice(a,b+1))}return json({route:r})}catch(e){return json({error:String(e&&e.message||e).slice(0,200)},502)}}
  try{
    const out=await env.AI.run(MODEL,{messages:[{role:'system',content:SYS},{role:'user',content:prompt}],max_tokens:6000,temperature:.5,response_format:{type:'json_schema',json_schema:SCHEMA}});
    let spec=out&&out.response;
    if(typeof spec==='string'){const a=spec.indexOf('{'),b=spec.lastIndexOf('}');spec=JSON.parse(spec.slice(a,b+1))}
    if(!spec||!Array.isArray(spec.parts))return json({error:'model returned no shape'},502);
    return json({spec});
  }catch(e){return json({error:String(e&&e.message||e).slice(0,200)},502)}
}
