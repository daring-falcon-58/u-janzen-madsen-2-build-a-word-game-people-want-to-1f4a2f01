// Word Cascade — render: draws the board and the HUD from game state.
// The board is plain DOM tiles (readable, clickable, keyboard-focusable),
// not a canvas, so the letters stay crisp in a screenshot.
import { LETTER_POINTS, RARE_LETTERS } from "./letters.js";
import { SIZE } from "./board.js";

export function buildBoard(boardEl, onTile) {
  boardEl.innerHTML = "";
  const tiles = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const tile = document.createElement("button");
      tile.className = "tile";
      tile.type = "button";
      tile.dataset.r = String(r);
      tile.dataset.c = String(c);
      tile.setAttribute("role", "gridcell");
      tile.addEventListener("click", () => onTile(r, c));
      boardEl.appendChild(tile);
      tiles.push(tile);
    }
  }
  return tiles;
}

export function drawBoard(tiles, grid, marks = {}) {
  const { selected = null, cursor = null, wordCells = [], shakeCells = [], falling = [] } = marks;
  const wordSet = new Set(wordCells.map((c) => `${c.r},${c.c}`));
  const shakeSet = new Set(shakeCells.map((c) => `${c.r},${c.c}`));
  const fallSet = new Set(falling.map((c) => `${c.r},${c.c}`));
  tiles.forEach((tile, i) => {
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    const letter = grid[r][c];
    tile.textContent = letter;
    const sub = document.createElement("span");
    sub.className = "sub";
    sub.textContent = String(LETTER_POINTS[letter] ?? 1);
    tile.appendChild(sub);
    tile.classList.toggle("rare", RARE_LETTERS.has(letter));
    tile.classList.toggle("selected", !!selected && selected.r === r && selected.c === c);
    tile.classList.toggle("cursor", !!cursor && cursor.r === r && cursor.c === c);
    tile.classList.toggle("word", wordSet.has(`${r},${c}`));
    tile.classList.toggle("shake", shakeSet.has(`${r},${c}`));
    tile.classList.toggle("falling", fallSet.has(`${r},${c}`));
    tile.setAttribute("aria-label", `Row ${r + 1} column ${c + 1}: ${letter}`);
  });
}

export function drawHud(state) {
  const $ = (id) => document.getElementById(id);
  $("hud-score").textContent = String(state.score);
  $("hud-target").textContent = String(state.target);
  const left = Math.max(0, state.timeLeft);
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  const timeEl = $("hud-time");
  timeEl.textContent = `${mm}:${ss}`;
  timeEl.classList.toggle("low", left <= 15);
  $("hud-level").textContent = String(state.level);
  $("btn-shuffle").textContent = `🔀 Shuffle (${state.shufflesLeft} left)`;
  $("btn-shuffle").disabled = state.shufflesLeft <= 0;
  const fill = $("combo-fill");
  const pct = 20 + Math.min(state.combo - 1, 4) * 20;
  fill.style.width = `${pct}%`;
  $("combo-text").textContent = `×${state.combo.toFixed(1).replace(/\.0$/, "")}`;
}

export function drawWordsFound(state) {
  const list = document.getElementById("words-found");
  const empty = document.getElementById("words-empty");
  list.innerHTML = "";
  const recent = state.wordsFound.slice(-10);
  for (const w of recent) {
    const li = document.createElement("li");
    li.innerHTML = "";
    const b = document.createElement("b");
    b.textContent = w.word;
    li.appendChild(b);
    li.appendChild(document.createTextNode(` +${w.points}`));
    if (w.chain > 1) li.appendChild(document.createTextNode(` (chain ×${w.chain})`));
    list.appendChild(li);
  }
  empty.style.display = state.wordsFound.length === 0 ? "" : "none";
}

export function showFeedback(html) {
  document.getElementById("feedback").innerHTML = html;
}

export function showScreen(name) {
  for (const id of ["screen-start", "screen-play", "screen-end"]) {
    document.getElementById(id).hidden = id !== `screen-${name}`;
  }
  document.getElementById("hud").hidden = name !== "play";
}
