// Word Cascade — the board: a 6x6 grid of letters, swaps, word scans,
// clears, gravity, and scoring. Pure logic, no DOM: render.js draws it.
import { WORD_SET } from "./words.js";
import { dealLetter, wordPoints } from "./letters.js";

export const SIZE = 6;

// A found word: its text, its tile positions, and the points it is worth.
export function findWords(grid) {
  const found = [];
  const seen = new Set();
  const scan = (cells) => {
    // cells: letters of one row or column, in order, with their positions.
    for (let len = 7; len >= 3; len--) {
      for (let start = 0; start + len <= cells.length; start++) {
        const word = cells.slice(start, start + len).map((c) => c.letter).join("");
        if (WORD_SET.has(word)) {
          const key = cells.slice(start, start + len).map((c) => `${c.r},${c.c}`).join("|");
          if (seen.has(key)) continue;
          seen.add(key);
          found.push({ word, cells: cells.slice(start, start + len), points: wordPoints(word) });
        }
      }
    }
  };
  for (let r = 0; r < SIZE; r++) {
    const row = [];
    for (let c = 0; c < SIZE; c++) row.push({ r, c, letter: grid[r][c] });
    scan(row);
  }
  for (let c = 0; c < SIZE; c++) {
    const col = [];
    for (let r = 0; r < SIZE; r++) col.push({ r, c, letter: grid[r][c] });
    scan(col);
  }
  // Longest first, so a 5-letter word is not eaten by the 3 inside it.
  found.sort((a, b) => b.word.length - a.word.length);
  const used = new Set();
  const picked = [];
  for (const w of found) {
    const key = w.cells.map((c) => `${c.r},${c.c}`).join("|");
    const cells = w.cells.map((c) => `${c.r},${c.c}`);
    if (cells.some((k) => used.has(k))) continue;
    cells.forEach((k) => used.add(k));
    picked.push(w);
    void key;
  }
  return picked;
}

// Swap two adjacent tiles. Returns true when the tiles touch orthogonally.
export function trySwap(grid, a, b) {
  const adjacent =
    (a.r === b.r && Math.abs(a.c - b.c) === 1) ||
    (a.c === b.c && Math.abs(a.r - b.r) === 1);
  if (!adjacent) return false;
  const tmp = grid[a.r][a.c];
  grid[a.r][a.c] = grid[b.r][b.c];
  grid[b.r][b.c] = tmp;
  return true;
}

// Remove the found words' tiles, drop the letters above down, and deal fresh
// letters into the empty cells at the top. Returns the cells that fell.
export function clearAndRefill(grid, words, rand, level) {
  const cleared = new Set();
  for (const w of words) for (const cell of w.cells) cleared.add(`${cell.r},${cell.c}`);
  const fell = [];
  for (let c = 0; c < SIZE; c++) {
    let write = SIZE - 1;
    for (let r = SIZE - 1; r >= 0; r--) {
      if (!cleared.has(`${r},${c}`)) {
        if (write !== r) {
          grid[write][c] = grid[r][c];
          fell.push({ r: write, c });
        }
        write--;
      }
    }
    for (let r = write; r >= 0; r--) {
      grid[r][c] = dealLetter(rand, level);
      fell.push({ r, c });
    }
  }
  return fell;
}

// Deal a fresh board with no words already on it (a board that starts
// half-solved would hand the player free points).
export function freshBoard(rand, level) {
  for (;;) {
    const grid = [];
    for (let r = 0; r < SIZE; r++) {
      const row = [];
      for (let c = 0; c < SIZE; c++) row.push(dealLetter(rand, level));
      grid.push(row);
    }
    if (findWords(grid).length === 0) return grid;
  }
}

// Hint: the first single swap that spells a word, or null when the board
// has none (then the player should shuffle). Tries every adjacent pair.
export function findHint(grid) {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0]]) {
        const r2 = r + dr, c2 = c + dc;
        if (r2 >= SIZE || c2 >= SIZE) continue;
        const a = { r, c }, b = { r: r2, c: c2 };
        trySwap(grid, a, b);
        const words = findWords(grid);
        trySwap(grid, a, b);
        if (words.length > 0) return { a, b, word: words[0].word };
      }
    }
  }
  return null;
}

// Resolve one player swap end to end: swap, score every word it spells,
// clear, refill, and follow the cascade while new words keep forming.
// Returns { words, gained, chain, fell } or { words: [] } when no word forms
// (the caller then swaps the tiles back).
export function resolveSwap(grid, a, b, rand, level) {
  trySwap(grid, a, b);
  let words = findWords(grid);
  if (words.length === 0) {
    trySwap(grid, a, b);
    return { words: [], gained: 0, chain: 0, fell: [] };
  }
  const allWords = [];
  let gained = 0;
  let chain = 0;
  let fell = [];
  while (words.length > 0) {
    chain++;
    const multiplier = 1 + 0.5 * (chain - 1);
    for (const w of words) {
      gained += Math.round(w.points * multiplier);
      allWords.push({ ...w, chain, points: Math.round(w.points * multiplier) });
    }
    fell = clearAndRefill(grid, words, rand, level);
    words = findWords(grid);
  }
  return { words: allWords, gained, chain, fell };
}
