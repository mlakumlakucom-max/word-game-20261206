// Wordloom's game state: score, timer, streak, the words found, and the twist —
// the loom thread. A word that touches the thread scores double and "weaves":
// the whole thread line clears, fresh letters drop in, and the thread moves.
import { GRID_SIZE, MIN_WORD, ROUND_SECONDS, STREAK_STEP, THREAD_BONUS, WEAVE_BONUS } from './config.js';
import { letterPoints } from './letters.js';
import { isWord } from './words.js';
import { clearThreadLine, createGrid, isOnThread, pickThread, spendTiles } from './grid.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1;
export const EVENT_WEAVE = 2;
export const EVENT_OVER = 4;

/** A fresh game: new grid, full timer, empty score sheet. */
export function createGame(random) {
  return {
    random,
    grid: createGrid(random),
    phase: PHASE_TITLE,
    score: 0,
    best: 0,
    timeLeft: ROUND_SECONDS,
    streak: 0,
    words: [],
    bestWord: null,
    weaves: 0,
    message: '',
    messageKind: '',
    lastWord: null,
  };
}

export function startGame(game) {
  game.grid = createGrid(game.random);
  game.phase = PHASE_PLAY;
  game.score = 0;
  game.timeLeft = ROUND_SECONDS;
  game.streak = 0;
  game.words = [];
  game.bestWord = null;
  game.weaves = 0;
  game.lastWord = null;
  game.message = 'Drag across letters to spell a word!';
  game.messageKind = '';
}

function scoreWord(game, path, touchesThread) {
  let points = 0;
  for (const tile of path) {
    points += letterPoints(tile.letter) * (tile.golden ? 2 : 1);
  }
  points += path.length * 2;
  if (touchesThread) points *= 2;
  if (game.streak > 0 && game.streak % STREAK_STEP === 0) points += 10;
  return points;
}

/**
 * Submit a traced path of tiles. Returns an event flag. A word must be 3+ letters,
 * in the dictionary, and new (no repeats): a good word scores, spends its tiles,
 * and weaves when it touches the thread; anything else is refused with a message.
 */
export function submitPath(game, path) {
  if (game.phase !== PHASE_PLAY || path.length === 0) return EVENT_NONE;
  const word = path.map((t) => t.letter).join('');
  if (path.length < MIN_WORD) {
    game.message = `"${word}" is too short — words need ${MIN_WORD}+ letters.`;
    game.messageKind = 'bad';
    return EVENT_NONE;
  }
  if (!isWord(word)) {
    game.streak = 0;
    game.message = `"${word}" is not in the wordbook. Try another!`;
    game.messageKind = 'bad';
    return EVENT_NONE;
  }
  if (game.words.some((w) => w.word === word)) {
    game.message = `"${word}" already woven — find a new word!`;
    game.messageKind = 'bad';
    return EVENT_NONE;
  }
  const touchesThread = path.some((t) => isOnThread(game.grid, t));
  game.streak += 1;
  const points = scoreWord(game, path, touchesThread);
  game.score += points;
  const entry = { word, points, weave: touchesThread };
  game.words.push(entry);
  game.lastWord = entry;
  if (!game.bestWord || points > game.bestWord.points) game.bestWord = entry;
  spendTiles(game.grid, path, game.random);
  let event = EVENT_WORD;
  if (touchesThread) {
    clearThreadLine(game.grid, game.random);
    game.grid.thread = pickThread(game.random);
    game.weaves += 1;
    game.score += WEAVE_BONUS;
    game.message = `WEAVE! "${word}" touched the thread: +${points} and +${WEAVE_BONUS} bonus, the line cleared!`;
    game.messageKind = 'weave';
    event = EVENT_WEAVE;
  } else {
    game.message = `"${word}" +${points} points!${game.streak >= STREAK_STEP ? ` ${game.streak}-word streak!` : ''}`;
    game.messageKind = 'good';
  }
  return event;
}

/** Advance the clock by `dt` seconds; the round ends at zero. Returns an event flag. */
export function tick(game, dt) {
  if (game.phase !== PHASE_PLAY) return EVENT_NONE;
  game.timeLeft = Math.max(0, game.timeLeft - dt);
  if (game.timeLeft <= 0) {
    game.phase = PHASE_OVER;
    if (game.score > game.best) game.best = game.score;
    return EVENT_OVER;
  }
  return EVENT_NONE;
}

/** A one-line summary of the round, for the game-over screen. */
export function roundSummary(game) {
  const words = game.words.length;
  return {
    score: game.score,
    words,
    bestWord: game.bestWord,
    weaves: game.weaves,
    average: words === 0 ? 0 : Math.round(game.score / words),
  };
}
