# Voxel Vale

public/index.html          the game
functions/api/spawn.js     AI spawner (Cloudflare Pages Function, needs a Workers AI binding named AI)

Cloudflare Pages build settings: Framework preset None, build command empty, build output directory `public`.
Every push to the main branch redeploys automatically.

**Every commit that changes the game must bump the version number on the loading screen** (`<div class="lver">` in `public/index.html`) and use the same number in the commit message, e.g. `v1.198: ...`.

**Before every push** run `node tools/check.js` and fix anything it reports. Add `--boot` after changing start-up, saving, loading or items: it starts the game and does a save and restore. To have git run the quick check by itself, once per clone: `git config core.hooksPath .githooks`
