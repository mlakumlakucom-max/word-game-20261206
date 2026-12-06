// Wordloom's renderer: plain DOM, no canvas, so every letter, score and message is
// real text a player (and a screenshot) can read at a glance.
import { GRID_SIZE, ROUND_SECONDS } from './config.js';
import { letterPoints } from './letters.js';
import { isOnThread, tileAt } from './grid.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE, roundSummary } from './game.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Build the page's static skeleton once and return the live handles the loop updates.
 * `onPlay` starts a round; `onAgain` starts another after the round ends.
 */
export function createRenderer(onPlay, onAgain) {
  const root = document.getElementById('app');

  const header = el('header', 'header');
  header.append(el('h1', 'title', 'WORDLOOM'));
  header.append(el('p', 'tagline', 'Weave words on the loom — drag across letters, touch the thread, clear the line.'));

  const hud = el('div', 'hud');
  const scoreBox = el('div', 'stat');
  scoreBox.append(el('span', 'stat-label', 'SCORE'));
  const scoreValue = el('span', 'stat-value', '0');
  scoreBox.append(scoreValue);
  const timeBox = el('div', 'stat');
  timeBox.append(el('span', 'stat-label', 'TIME'));
  const timeValue = el('span', 'stat-value', String(ROUND_SECONDS));
  timeBox.append(timeValue);
  const streakBox = el('div', 'stat');
  streakBox.append(el('span', 'stat-label', 'STREAK'));
  const streakValue = el('span', 'stat-value', '0');
  streakBox.append(streakValue);
  const bestBox = el('div', 'stat');
  bestBox.append(el('span', 'stat-label', 'BEST'));
  const bestValue = el('span', 'stat-value', '0');
  bestBox.append(bestValue);
  hud.append(scoreBox, timeBox, streakBox, bestBox);
  const timeBar = el('div', 'timebar');
  const timeFill = el('div', 'timefill');
  timeBar.append(timeFill);

  const threadBanner = el('div', 'thread-banner');

  const main = el('div', 'main');
  const boardWrap = el('div', 'board-wrap');
  const grid = el('div', 'grid');
  grid.id = 'grid';
  const wordBar = el('div', 'wordbar');
  const wordPreview = el('span', 'word-preview', 'Drag across letters…');
  const wordPoints = el('span', 'word-points', '');
  wordBar.append(wordPreview, wordPoints);
  const message = el('p', 'message', 'Drag across letters to spell a word!');
  boardWrap.append(grid, wordBar, message);
  const side = el('div', 'side');
  side.append(el('h2', 'side-title', 'Words woven'));
  const foundList = el('ol', 'found');
  const foundEmpty = el('li', 'found-empty', 'No words yet — your woven words appear here.');
  foundList.append(foundEmpty);
  const bestWordBox = el('div', 'best-word');
  side.append(foundList, bestWordBox);
  main.append(boardWrap, side);

  const overlay = el('div', 'overlay');
  const card = el('div', 'card');
  overlay.append(card);
  const status = el('p', 'sr-only');
  status.id = 'status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  root.append(header, hud, timeBar, threadBanner, main, overlay, status);

  let tiles = new Map();
  let lastCardPhase = null;

  // Rebuild the tile nodes whenever the grid's tile set changed (a submit spends
  // tiles and fresh ones drop in); otherwise the new tiles would have no node.
  function ensureTiles(game) {
    const ids = game.grid.tiles.map((t) => t.id).sort().join('|');
    if (tilesSignature !== ids) {
      tilesSignature = ids;
      buildTiles(game);
    }
  }
  let tilesSignature = '';

  function buildTiles(game) {
    grid.innerHTML = '';
    tiles = new Map();
    tilesSignature = game.grid.tiles.map((t) => t.id).sort().join('|');
    for (let row = 0; row < GRID_SIZE; row += 1) {
      for (let col = 0; col < GRID_SIZE; col += 1) {
        const tile = tileAt(game.grid, row, col);
        const node = el('div', 'tile');
        node.dataset.row = String(row);
        node.dataset.col = String(col);
        const letter = el('span', 'tile-letter', tile.letter);
        const points = el('span', 'tile-points', String(letterPoints(tile.letter)));
        node.append(letter, points);
        if (tile.golden) node.append(el('span', 'tile-star', '★'));
        grid.append(node);
        tiles.set(tile.id, node);
      }
    }
  }

  function paintGrid(game, path) {
    const pathIds = new Set(path.map((t) => t.id));
    for (const tile of game.grid.tiles) {
      const node = tiles.get(tile.id);
      if (!node) continue;
      node.classList.toggle('thread', isOnThread(game.grid, tile));
      node.classList.toggle('golden', tile.golden);
      node.classList.toggle('traced', pathIds.has(tile.id));
      node.querySelector('.tile-letter').textContent = tile.letter;
      node.querySelector('.tile-points').textContent = String(letterPoints(tile.letter));
      node.querySelector('.tile-star')?.remove();
      if (tile.golden) node.append(el('span', 'tile-star', '★'));
    }
  }

  function paintFound(game) {
    foundList.innerHTML = '';
    if (game.words.length === 0) {
      foundList.append(el('li', 'found-empty', 'No words yet — your woven words appear here.'));
    } else {
      for (const entry of [...game.words].reverse()) {
        const item = el('li', 'found-item');
        item.append(el('span', 'found-word', entry.word));
        item.append(el('span', 'found-points', `+${entry.points}${entry.weave ? ' ✦ weave' : ''}`));
        foundList.append(item);
      }
    }
    bestWordBox.textContent = game.bestWord
      ? `Best word: ${game.bestWord.word} (+${game.bestWord.points}) · ${game.weaves} weave${game.weaves === 1 ? '' : 's'}`
      : '';
  }

  function paintCard(game) {
    card.innerHTML = '';
    if (game.phase === PHASE_TITLE) {
      card.append(el('h2', 'card-title', 'How to play Wordloom'));
      const rules = el('ol', 'rules');
      const items = [
        'Drag across neighbouring letters (up, down, sideways or diagonal) to spell a word of 3+ letters, then let go to submit it.',
        'Every word must be in the wordbook — no repeats. Longer words and rare letters (J, Q, X, Z) pay more.',
        'THE TWIST — the glowing thread: any word that touches the amber thread line scores DOUBLE and weaves the whole line clear. Fresh letters drop in and the thread moves.',
        'Gold ★ tiles pay double letter points. Chain 3 words in a row for a +10 streak bonus.',
        'You have 90 seconds. Weave as many words as you can — the best score wins!',
      ];
      for (const text of items) rules.append(el('li', '', text));
      card.append(rules);
      card.append(el('p', 'card-note', 'Keyboard: none needed — mouse or touch drag does it all.'));
      const play = el('button', 'big-button', '▶  Start weaving');
      play.addEventListener('click', onPlay);
      card.append(play);
      card.append(el('p', 'card-note', 'A fresh twist on wordplay: Boggle-style tracing meets a moving thread that clears whole lines.'));
    } else if (game.phase === PHASE_OVER) {
      const summary = roundSummary(game);
      card.append(el('h2', 'card-title', 'Time! Round woven.'));
      const stats = el('div', 'final-stats');
      const stat = (label, value) => {
        const box = el('div', 'final-stat');
        box.append(el('span', 'stat-label', label));
        box.append(el('span', 'final-value', String(value)));
        return box;
      };
      stats.append(
        stat('SCORE', summary.score),
        stat('WORDS', summary.words),
        stat('BEST WORD', summary.bestWord ? `${summary.bestWord.word} +${summary.bestWord.points}` : '—'),
        stat('WEAVES', summary.weaves),
      );
      card.append(stats);
      card.append(el('p', 'card-note', summary.words === 0
        ? 'No words this time — the thread is waiting. Try again!'
        : `You wove ${summary.words} word${summary.words === 1 ? '' : 's'} at about ${summary.average} points each. Weave again to beat it!`));
      const again = el('button', 'big-button', '↻  Weave again');
      again.addEventListener('click', onAgain);
      card.append(again);
    }
  }

  function draw(game, path) {
    scoreValue.textContent = String(game.score);
    timeValue.textContent = String(Math.ceil(game.timeLeft));
    streakValue.textContent = String(game.streak);
    bestValue.textContent = String(Math.max(game.best, game.score));
    timeFill.style.width = `${(game.timeLeft / ROUND_SECONDS) * 100}%`;
    timeFill.classList.toggle('low', game.timeLeft <= 15);
    const thread = game.grid.thread;
    threadBanner.textContent = game.phase === PHASE_PLAY
      ? `🧵 THREAD: ${thread.kind === 'row' ? 'row' : 'column'} ${thread.index + 1} — touch it to score ×2 and weave the line clear!`
      : '🧵 The amber thread is the twist: touch it, score double, clear the line.';
    if (path.length > 0) {
      const word = path.map((t) => t.letter).join('');
      wordPreview.textContent = word;
      wordPoints.textContent = `(${word.length} letters)`;
    } else {
      wordPreview.textContent = game.phase === PHASE_PLAY ? 'Drag across letters…' : '—';
      wordPoints.textContent = '';
    }
    message.textContent = game.message;
    message.className = `message ${game.messageKind}`;
    ensureTiles(game);
    paintGrid(game, path);
    paintFound(game);
    overlay.classList.toggle('hidden', game.phase === PHASE_PLAY);
    if (game.phase !== PHASE_PLAY && lastCardPhase !== game.phase) {
      lastCardPhase = game.phase;
      paintCard(game);
    }
    if (game.phase === PHASE_PLAY) lastCardPhase = null;
  }

  return { draw, buildTiles, grid, status };
}
