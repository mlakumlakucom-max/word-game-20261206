// Wordloom's input: pointer drag across the grid. A trace starts on a tile, grows
// only to an adjacent (8-way) tile that is not already in the trace, and submits
// when the pointer lifts. Mouse and touch both speak pointer events.
import { GRID_SIZE } from './config.js';
import { tileAt } from './grid.js';

function adjacent(a, b) {
  return Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1 && !(a.row === b.row && a.col === b.col);
}

/**
 * Wire the grid element to tracing. `getGame` returns the live game, `onSubmit`
 * receives the finished tile path. Returns the live trace and a reset for it.
 */
export function createInput(gridElement, getGame, onSubmit) {
  let tracing = false;
  let path = [];

  function tileFromEvent(event) {
    const target = event.target.closest('.tile');
    if (!target) return null;
    const row = Number.parseInt(target.dataset.row, 10);
    const col = Number.parseInt(target.dataset.col, 10);
    return tileAt(getGame().grid, row, col);
  }

  function addTile(tile) {
    if (!tile || path.some((t) => t.id === tile.id)) return;
    if (path.length > 0 && !adjacent(path[path.length - 1], tile)) return;
    path.push(tile);
  }

  function finish() {
    if (!tracing) return;
    tracing = false;
    if (path.length > 0) onSubmit(path);
    path = [];
  }

  gridElement.addEventListener('pointerdown', (event) => {
    if (getGame().phase !== 'play') return;
    event.preventDefault();
    const tile = tileFromEvent(event);
    if (!tile) return;
    tracing = true;
    path = [tile];
  });
  gridElement.addEventListener('pointerover', (event) => {
    if (!tracing) return;
    addTile(tileFromEvent(event));
  });
  gridElement.addEventListener('pointerup', finish);
  gridElement.addEventListener('pointercancel', () => {
    tracing = false;
    path = [];
  });
  gridElement.addEventListener('pointerleave', finish);

  return {
    /** The tiles traced so far, for the renderer to highlight. */
    trace: () => path,
    /** Drop the live trace (after a submit). */
    clearTrace: () => { path = []; },
  };
}
