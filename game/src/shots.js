// The screenshot scenes behind ?shot=start|play|end. Each one plays the real game
// forward from a fresh loom for a fixed plan, steered by a simple autopilot (pick a
// dictionary word, find a path for it on the loom, submit it), so every frame is what
// a short game really looks like and the same seed always gives the same frame.
import { PHASE_OVER, PHASE_PLAY, startGame, submitPath, tick } from './game.js';
import { findWordPath } from './grid.js';
import { WORD_SET } from './words.js';

const WORDS = [...WORD_SET];

/** Try dictionary words in a seeded shuffled order until one fits the loom, then submit it. */
function autopilotMove(game) {
  const order = WORDS.slice();
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(game.random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  for (let attempt = 0; attempt < 300; attempt += 1) {
    const path = findWordPath(game.grid, order[attempt]);
    if (path) {
      submitPath(game, path);
      return true;
    }
  }
  return false;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and
 * return the best score to show. The play scene weaves a handful of words with
 * about half the clock left; the end scene plays until the clock runs out.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    return { best: 0 };
  }
  startGame(game);
  const targetMoves = name === 'play' ? 7 : 14;
  for (let move = 0; move < targetMoves; move += 1) {
    if (game.phase !== PHASE_PLAY) break;
    autopilotMove(game);
    tick(game, name === 'play' ? 5 : 6);
  }
  if (name === 'play') {
    game.timeLeft = 47;
  } else {
    game.timeLeft = 0.5;
    tick(game, 1);
  }
  return { best: game.phase === PHASE_OVER ? game.score : game.best };
}
