# Voxel Vale

public/index.html          the game
functions/api/spawn.js     AI spawner (Cloudflare Pages Function, needs a Workers AI binding named AI)

Cloudflare Pages build settings: Framework preset None, build command empty, build output directory `public`.
Every push to the main branch redeploys automatically.

**Every commit that changes the game must bump the version number on the loading screen** (`<div class="lver">` in `public/index.html`) and use the same number in the commit message, e.g. `v1.198: ...`.
