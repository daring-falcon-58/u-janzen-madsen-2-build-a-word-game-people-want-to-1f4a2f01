[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/daring-falcon-58/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/daring-falcon-58/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Word Cascade — swap letters, spell words, clear the board

A small, complete, original word game that runs in a desktop browser from its own files — no install, no network, no account.

**The twist: words are the match.** A 6×6 board of letter tiles. Swap two neighbouring letters to spell a word of 3 or more letters, across or down. The word lights up, vanishes, and the letters above tumble down. New words that form as letters land score double, then triple. There is no colour to match — the board only clears when you spell something real.

## How to play

1. **Swap** two neighbouring letters — click one tile, then a tile next to it (or arrow keys + Enter).
2. **Spell a word** of 3+ letters. It clears; letters fall; fresh letters drop in.
3. **Chain the falls.** Cascades multiply the score: ×1.5 per extra chain step.
4. **Beat the target before the clock runs out.** 120 seconds a round, target 800 points in level 1, ×1.6 per level. Rarer letters (J, Q, X, Z…) join the board from level 2.
5. **Stuck?** Hint finds a word (−15 points). Shuffle re-deals the board (2 per round).

Scoring: 3 letters 30, 4 letters 60, 5 letters 100, 6 letters 150, 7+ letters 220 — plus each tile's letter value (rare letters pay more), times the chain multiplier.

## Play it

```sh
# serve game/ with any static server, then open http://localhost:8080
node serve.ts            # or: python3 -m http.server 8080 --directory game
```

`main.ts` (Node 22, standard library only) hands the entry in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the house dossier library.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How the screenshots were made

The three screenshots in `screenshots/` are real renders of this game's own code in headless Chromium (1280×720 JPEG): the start screen with the rules, a seeded round mid-play (`?shot=play&seed=1`, real swaps played through the real engine until words scored), and a seeded finished round (`?shot=end&seed=1`). Re-running the same seed reproduces the same board and the same screenshots byte for byte.

## Verification (this build)

- Interactive play test in headless Chromium (11 checks): start → play → a swap spells a word and scores → words list fills → hint costs 15 → restart resets score and clock → zero console errors. All pass.
- `main.ts` run twice writes byte-identical `/output` (deterministic).
- Dictionary: 3,424 unique common English words, 3–7 letters, curated for this board.

## Files

- `game/index.html` — page shell, HUD, start / play / end screens
- `game/styles.css` — the look: warm paper, ink tiles
- `game/src/main.js` — game state machine (start → play → end)
- `game/src/board.js` — grid, swaps, word scans, clears, gravity, scoring
- `game/src/words.js` — the dictionary
- `game/src/letters.js` — letter economy (frequencies, tile values)
- `game/src/random.js` — seeded random (reproducible boards)
- `game/src/render.js` — DOM rendering of board, HUD, words list
- `game/src/input.js` — mouse + keyboard controls
- `game/src/audio.js` — synthesized WebAudio blips (no audio files)
- `game/src/shots.js` — staged screenshot states through the real engine
- `vendor/makefun-game.ts` — the house dossier library, unchanged
- `main.ts` — the entry program

## License

MIT — see [LICENSE](LICENSE).
