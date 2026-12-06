// The loom: a 5x5 grid of letter tiles with one highlighted "thread" line.
// Tiles you spend fall away; the tiles above drop down and fresh letters fill the top.
import { GRID_SIZE } from './config.js';
import { drawLetter } from './letters.js';

function makeTile(letter, row, col, random) {
  return {
    id: `${row}-${col}-${Math.floor(random() * 1e9)}`,
    letter,
    row,
    col,
    // One tile in twelve glows gold and pays double letter points.
    golden: random() < 1 / 12,
    fresh: true,
  };
}

/** A fresh grid: every cell filled, and a random thread line (a row or a column). */
export function createGrid(random) {
  const tiles = [];
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      tiles.push(makeTile(drawLetter(random), row, col, random));
    }
  }
  return { tiles, thread: pickThread(random) };
}

/** A new random thread line: { kind: 'row' | 'col', index: 0..4 }. */
export function pickThread(random) {
  return {
    kind: random() < 0.5 ? 'row' : 'col',
    index: Math.floor(random() * GRID_SIZE),
  };
}

/** True when the tile sits on the grid's current thread line. */
export function isOnThread(grid, tile) {
  return grid.thread.kind === 'row' ? tile.row === grid.thread.index : tile.col === grid.thread.index;
}

/** The tile at (row, col), or null. */
export function tileAt(grid, row, col) {
  return grid.tiles.find((t) => t.row === row && t.col === col) ?? null;
}

/**
 * Spend the tiles in `path` (an array of tiles): remove them, drop the tiles above
 * down into the gaps, and deal fresh letters into the empty cells at the top.
 * Returns the fresh tiles dealt, so the renderer can animate them.
 */
export function spendTiles(grid, path, random) {
  const spent = new Set(path.map((t) => t.id));
  grid.tiles = grid.tiles.filter((t) => !spent.has(t.id));
  const fresh = [];
  for (let col = 0; col < GRID_SIZE; col += 1) {
    const column = grid.tiles.filter((t) => t.col === col).sort((a, b) => a.row - b.row);
    let row = GRID_SIZE - 1;
    for (let index = column.length - 1; index >= 0; index -= 1) {
      column[index].row = row;
      row -= 1;
    }
    while (row >= 0) {
      const tile = makeTile(drawLetter(random), row, col, random);
      grid.tiles.push(tile);
      fresh.push(tile);
      row -= 1;
    }
  }
  for (const tile of grid.tiles) tile.fresh = fresh.includes(tile);
  return fresh;
}

/**
 * Clear a whole thread line (the weave): every tile on the line is spent and the
 * grid refills, exactly like spendTiles but for the line's five tiles.
 */
export function clearThreadLine(grid, random) {
  const line = grid.tiles.filter((t) => isOnThread(grid, t));
  return spendTiles(grid, line, random);
}

/**
 * Find a path of adjacent (8-way) tiles spelling `word`, for the autopilot and for
 * hint checks. Returns the tile path or null. Depth-first, never reusing a tile.
 */
export function findWordPath(grid, word) {
  const letters = word.toUpperCase().split('');
  const used = new Set();
  const path = [];
  function walk(row, col, depth) {
    const tile = tileAt(grid, row, col);
    if (!tile || used.has(tile.id) || tile.letter !== letters[depth]) return null;
    used.add(tile.id);
    path.push(tile);
    if (depth === letters.length - 1) return path.slice();
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const found = walk(row + dr, col + dc, depth + 1);
        if (found) return found;
      }
    }
    used.delete(tile.id);
    path.pop();
    return null;
  }
  for (const tile of grid.tiles) {
    const found = walk(tile.row, tile.col, 0);
    if (found) return found;
  }
  return null;
}
