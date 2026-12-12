# DEAD FREQUENCY — The Last Broadcast

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/claymoreth/dead-frequency-entry/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/claymoreth/dead-frequency-entry/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

Entry for the make.fun bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600

*Every signal has a cost. Every frequency has a consequence.*

The world fell silent. Every human transmission vanished in a single night — The Silence — and
things from the other side of the static began crawling through the radio waves. You are a Signal
Operator, climbing the last transmission tower floor by floor to find the source and shut it down.
Your weapons are transmission cards tuned to three frequency bands: LOW for defense, MID for
manipulation, HIGH for destruction. Play in tune with the active frequency to build Resonance,
spend it on band-specific surges, and chain combos while intent-driven entities try to jam your
signal.

## The game

- Complete roguelike deckbuilder: branching map, 4 sectors (The Abandoned Station, The Distortion
  Zone, The Forgotten Broadcast, The Dead Signal), 8 room types — combat, elite, boss, event,
  shop, rest, upgrade station, treasure.
- 54 original cards in 6 categories (Attack, Defense, Manipulation, Echo, Corruption, Legendary)
  and 4 rarities, with upgrades, removal, and build-defining synergies.
- Signature Frequency System: active band, attuned plays, frequency switching, Resonance meter
  and surges, enemies that disrupt your frequency.
- 22 original relics enabling Resonance, Echo Combo, High Frequency Burst, Defensive Control and
  Corruption Risk builds.
- Distinct enemies with visible intents (attack, heavy, defend, debuff, charge, summon, disrupt)
  and four multi-phase bosses, ending with THE SILENCE itself.
- Original procedural SVG art, holographic card frames, particles, damage numbers, screen shake.
- Fully synthesized original soundtrack and SFX via Web Audio API — menu, exploration, combat,
  boss, victory and defeat music; master/music/SFX volume and mute.
- Permanent unlocks and Static difficulty levels between runs.

## Run it

Static files, no build step, no network. Serve `game/` with any static server and open
`game/index.html` in a desktop browser, or from this repository root:

```
node serve.ts
```

then open http://localhost:8080. Keyboard and mouse: click cards (or press 1-9), click a target,
E ends the turn, M mutes.

## Layout

- `game/` — the game: `index.html`, `css/` (theme, cards, screens), `src/` (card/enemy/relic/event
  data, combat engine, map generation, run state, procedural art, effects, audio synth, UI).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library in `vendor/`.
- `screenshots/` — genuine screenshots of the running game.

MIT licensed. All names, art, music and code are original.
