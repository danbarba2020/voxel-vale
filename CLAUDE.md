# Commits
- Author and commit as `danbarba2020 <254944527+danbarba2020@users.noreply.github.com>`. Set it with `git config user.name` / `user.email` before committing. Never invent an email address.
- No `Co-Authored-By`, `Claude-Session` or "Generated with" lines in commit messages or pull requests.
- Push to `main`.

# Building
- Railings connect cleanly to themselves: one unbroken run, corners turned, no posts or gaps interrupting it. `railPath` lays them.
- No blocky interiors. Rooms are fitted out with fine-detail furniture and trim (1/16 block models), never with boxes of plain blocks standing in for things. Seats face something worth looking at, never a wall.
- Stair rails meet the landing's railing (`railMeet` does this). Lights are fixed to a ceiling or a wall.
- Wardrobes, cabinets, shelves, fridges, cash machines, vending machines and the like stand with their backs to a wall, never out in the middle of a room (`wallSense` moves any that aren't).
- Nothing floats: every block, sign, lamp, beam and piece of furniture touches what holds it up.

# World generation
- Get it right at the source. When something comes out wrong in a world, fix the code that builds it, so it's right the moment it is generated. Never add a pass over the finished world that every player has to sit through to put mistakes right.
- Checks that sweep the whole world belong in `tools/`, run before a push, never in the game.
