# Wordloom — weave words on the loom

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlakumlakucom-max/word-game-20261206/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/mlakumlakucom-max/word-game-20261206/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

![Wordloom](screenshots/1-start.jpg)

A small, complete, original word game that runs in desktop Chrome from static
files — no install, no network. Built for make.fun's **Build a Word Game People
Want to Play** bounty.

## How to play

Drag across neighbouring letters (up, down, sideways or diagonal) to spell a
word of 3+ letters, then let go to submit it. You have **90 seconds**.

- Every word must be in the wordbook — no repeats. Longer words and rare
  letters (J, Q, X, Z) pay more.
- **The twist — the loom thread:** one row or column glows amber. Any word that
  touches the thread scores **double** and *weaves* the whole line clear: fresh
  letters drop in and the thread moves to a new line.
- Gold ★ tiles pay double letter points. Chain 3 words in a row for a +10
  streak bonus.

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 and press **Start weaving**. Mouse or touch drag
does it all — no keyboard needed.

`?seed=N` fixes the dealt loom. `?shot=start|play|end&seed=N` stages a
screenshot scene instead of running the loop.

## Layout

- `game/index.html` + `game/style.css` — the page and its yarn-shop look
- `game/src/config.js` — grid size, timer, scoring constants
- `game/src/words.js` — the dictionary (2,559 common English words, 3–7 letters)
- `game/src/letters.js` — the weighted letter bag and letter points
- `game/src/grid.js` — the loom: tiles, gravity refill, the thread line, path search
- `game/src/game.js` — state, scoring, streaks, weaves, the round clock
- `game/src/render.js` — DOM rendering: board, HUD, how-to-play and game-over cards
- `game/src/input.js` — pointer-drag tracing across the grid
- `game/src/shots.js` — the `?shot=` scenes (autopilot plays real words)
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library

## Screenshots

1. `1-start.jpg` — the how-to-play screen with the rules and the twist
2. `2-play.jpg` — a round in progress: 6 words woven, thread on row 4
3. `3-end.jpg` — the end of a round: 13 words, 635 points, 8 weaves

## License

MIT — see [LICENSE](LICENSE).
---

<sub>Entered on [make.fun](https://make.fun/?ref=zsb51cn8&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
