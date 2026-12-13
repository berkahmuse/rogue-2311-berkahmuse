# ❀ Clockwork Garden — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/berkahmuse/rogue-2311-berkahmuse/rank.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)
[![make.fun reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/berkahmuse/rogue-2311-berkahmuse/reward.svg)](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)

**Bounty:** [Best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) on make.fun

A complete roguelike deckbuilder in a mechanical greenhouse. You are the gardener:
prune gear-weeds, brass beetles and clock snails with seed, gear and sunlight cards,
climb branching greenhouse terraces room by room, and fell **The Great Clock Tree**
on the top terrace before it winds you down.

![Combat: hand, energy, enemy intents and terrace mini-map](screenshots/1-cover.jpg)

## How to play

- **Start a run** from the title screen (pick a seed for a repeatable climb).
- **Choose your path** on the terrace map: ⚔ weeds, ♞ elites (relic!), ☕ tea rests,
  ⚖ seed shops and ? mysteries — ending at the 🌳 boss.
- **Combat is turn-based.** You draw 5 cards, spend ⚡ Energy, and every enemy
  telegraphs its intent above its head (⚔ attack N, 🛡 defend, ✦ grow thorns,
  ⬆ strength, ✚ heal). Click a card, then click its target; skills play instantly.
- **Build your deck:** after each win draft 1 of 3 cards (or skip). 20 cards with real
  synergies — Poison ticks while you Block, Thorns punish attackers, Draw + Energy
  chains into heavy gear attacks, Strength scales multi-hits. 8 passive relics too.
- Keys: `1–5` select a card, `Enter`/`Space` end turn, `Esc` cancel, `M` mute, `R` new run.
- Procedural WebAudio snips, thuds and a music-box loop; damage numbers, card fan
  hover, screen shake. Win or lose, restart instantly with a new or same seed.

## Run it

Static files, no build step, no network:

```sh
node serve.ts --port 8613   # then open http://localhost:8613
```

Hand-in (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell, loads the stylesheet and `src/main.js` |
| `game/src/cards.js` | 20-card library, starter deck, 8 relics, reward drafting |
| `game/src/enemies.js` | 9 clockwork enemies, intent patterns, encounters |
| `game/src/map.js` | Branching greenhouse-terrace node map ending in the boss |
| `game/src/combat.js` | Run state, energy/draw/discard, Block/Poison/Thorns rules |
| `game/src/render.js` | All screens as DOM + inline SVG art (gardener, enemies) |
| `game/src/audio.js` | Procedural WebAudio SFX and music box, mute |
| `game/src/main.js` | Boot, mouse/keyboard input, deterministic `?shot=` setups |
| `game/src/style.css` | Moss, brass and cream art-deco botanical theme |
| `main.ts` | Hand-in program using vendored `vendor/makefun-game.ts` |

Original idea, art, names and sounds. MIT licensed (see `LICENSE`).
