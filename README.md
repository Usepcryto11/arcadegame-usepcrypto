# arcadegame-usepcrypto

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Usepcryto11/arcadegame-usepcrypto/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Usepcryto11/arcadegame-usepcrypto/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Gloamkeeper** — an original arcade game for the
[best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).
You are the Keeper of the last lantern in a void sea. Shadow wisps drift in from
the dark in waves ("nights") to snuff the light. Burn them with light bolts,
chain kills into a combo multiplier, gather fallen light shards, and catch rare
blessings: spread shot, an aegis shield, swift light. Three lantern flames are
your lives; lose them all and the light goes out.

## How to play

- **WASD / arrows** — move
- **Mouse** — aim, **hold click / Space** — fire light bolts
- **Shift / right-click** — dash (brief invulnerability, 2.4s cooldown)
- **P** — pause, **M** — mute, **R** — instant restart
- Enemies: wisps drift at you, darters telegraph then lunge, brutes take 3 hits
  and split in two, weavers keep their distance and shoot shadow orbs.
- Clear a night for a bonus, then the next night arrives harder.

## Run it

```sh
npx serve game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network:
every file the game loads lives under `game/`, and all art is drawn on canvas
and all sound is synthesized with WebAudio.

## Files

- `game/index.html` — the page, one canvas
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded RNG (repeatable screenshot scenes)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects and the void drone
- `game/src/entities.js` — the Keeper, wisps, bolts, orbs, shards, blessings
- `game/src/waves.js` — the night director: budgets, queues, edge spawns
- `game/src/world.js` — the rules: movement, collisions, scoring, combos
- `game/src/render.js` — the void, the lantern glow, the HUD and the screens
- `game/src/shots.js` — the staged scenes behind `?shot=title|play|wave|over`
- `game/src/main.js` — boot and the game loop
