// Word Cascade — the game: one small, complete word game. Start screen,
// 120-second rounds, target score per level, words-found list, combo meter,
// hints and shuffles, round-end screen, play again. Keyboard and mouse.
// State machine: "start" -> "play" -> "end" -> "play" ...
import { makeRandom } from "./random.js";
import { freshBoard, findHint, resolveSwap, SIZE } from "./board.js";
import { buildBoard, drawBoard, drawHud, drawWordsFound, showFeedback, showScreen } from "./render.js";
import { bindInput } from "./input.js";
import { sounds } from "./audio.js";
import { shotParams, stagePlay, stageEnd } from "./shots.js";

const ROUND_SECONDS = 120;
const HINT_COST = 15;

const state = {
  screen: "start",
  seed: (Date.now() % 100000) | 0,
  grid: [],
  score: 0,
  target: 800,
  timeLeft: ROUND_SECONDS,
  level: 1,
  combo: 1,
  shufflesLeft: 2,
  wordsFound: [],
  selected: null,
  cursor: { r: 2, c: 2 },
  bestWord: null,
  won: false,
  timer: null,
  rand: null,
  lastWords: [],
  lastFell: [],
};

let tiles = [];

function escapeHtml(text) {
  return text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function redraw(marks = {}) {
  drawBoard(tiles, state.grid, {
    selected: state.selected,
    cursor: state.screen === "play" ? state.cursor : null,
    wordCells: (marks.wordCells ?? state.lastWords.flatMap((w) => w.cells)),
    shakeCells: marks.shakeCells ?? [],
    falling: marks.falling ?? [],
  });
  drawHud(state);
  drawWordsFound(state);
}

function startRound(seed) {
  state.seed = seed ?? (Date.now() % 100000) | 0;
  state.rand = makeRandom(state.seed);
  state.grid = freshBoard(state.rand, state.level);
  state.score = 0;
  state.timeLeft = ROUND_SECONDS;
  state.combo = 1;
  state.shufflesLeft = 2;
  state.wordsFound = [];
  state.selected = null;
  state.bestWord = null;
  state.won = false;
  state.lastWords = [];
  state.lastFell = [];
  state.screen = "play";
  showScreen("play");
  showFeedback("Swap two letters to spell a word — 3 letters or more.");
  redraw();
  clearInterval(state.timer);
  state.timer = setInterval(tick, 1000);
}

function tick() {
  if (state.screen !== "play") return;
  state.timeLeft -= 1;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound(false);
    return;
  }
  drawHud(state);
}

function endRound(won) {
  clearInterval(state.timer);
  state.won = won;
  state.screen = "end";
  const best = state.wordsFound.reduce((m, w) => (w.points > (m?.points ?? 0) ? w : m), null);
  state.bestWord = best;
  document.getElementById("end-title").textContent = won ? "TARGET BEATEN!" : "TIME UP!";
  document.getElementById("end-sub").textContent = won
    ? `Level ${state.level} cleared — the letters bow to you.`
    : "The letters settle. Here is how the round went.";
  document.getElementById("end-score").textContent = String(state.score);
  document.getElementById("end-target").textContent = String(state.target);
  document.getElementById("end-count").textContent = String(state.wordsFound.length);
  document.getElementById("end-best").textContent = best ? `${best.word} (+${best.points})` : "—";
  document.getElementById("end-list").textContent =
    state.wordsFound.length === 0
      ? "No words this round — the board was crueller than usual. Try again."
      : state.wordsFound.map((w) => `${w.word} (+${w.points})`).join(" · ");
  showScreen("end");
  if (won) sounds.win(); else sounds.lose();
}

function levelUp() {
  state.level += 1;
  state.target = Math.round(state.target * 1.6);
  state.timeLeft = ROUND_SECONDS;
  state.shufflesLeft = 2;
  state.rand = makeRandom(state.seed + state.level * 7919);
  state.grid = freshBoard(state.rand, state.level);
  state.lastWords = [];
  showFeedback(`Level ${state.level}! Target ${state.target} — rarer letters join the board.`);
  redraw();
}

function playTile(r, c) {
  if (state.screen !== "play") return;
  state.cursor = { r, c };
  if (!state.selected) {
    state.selected = { r, c };
    sounds.select();
    redraw();
    return;
  }
  const a = state.selected;
  const b = { r, c };
  state.selected = null;
  if (a.r === b.r && a.c === b.c) { redraw(); return; }
  const adjacent = (a.r === b.r && Math.abs(a.c - b.c) === 1) || (a.c === b.c && Math.abs(a.r - b.r) === 1);
  if (!adjacent) {
    state.selected = { r, c };
    sounds.select();
    redraw();
    return;
  }
  sounds.swap();
  const result = resolveSwap(state.grid, a, b, state.rand, state.level);
  if (result.words.length === 0) {
    sounds.miss();
    showFeedback(`<span class="miss">No word there — the letters swap back.</span>`);
    redraw({ shakeCells: [a, b] });
    setTimeout(() => redraw(), 320);
    return;
  }
  state.score += result.gained;
  state.combo = Math.max(1, result.chain);
  for (const w of result.words) state.wordsFound.push(w);
  state.lastWords = result.words;
  state.lastFell = result.fell;
  const names = result.words.map((w) => escapeHtml(w.word)).join(", ");
  const chainNote = result.chain > 1 ? ` — chain ×${result.chain}!` : "";
  showFeedback(`<span class="pts">${names} &nbsp;+${result.gained}${chainNote}</span>`);
  sounds.word(result.chain);
  redraw({ falling: result.fell });
  setTimeout(() => redraw(), 300);
  if (state.score >= state.target) {
    setTimeout(() => {
      if (state.screen === "play") {
        showFeedback(`<span class="pts">Target beaten! On to level ${state.level + 1}.</span>`);
        sounds.win();
        setTimeout(levelUp, 900);
      }
    }, 650);
  }
}

function useHint() {
  if (state.screen !== "play") return;
  if (state.score < HINT_COST) {
    showFeedback(`<span class="miss">A hint costs ${HINT_COST} points — spell a word first.</span>`);
    return;
  }
  const hint = findHint(state.grid);
  if (!hint) {
    showFeedback(`<span class="miss">No word on this board — shuffle it.</span>`);
    return;
  }
  state.score -= HINT_COST;
  state.selected = hint.a;
  showFeedback(`Try swapping these two — it spells <b>${escapeHtml(hint.word)}</b>.`);
  redraw();
}

function useShuffle() {
  if (state.screen !== "play" || state.shufflesLeft <= 0) return;
  state.shufflesLeft -= 1;
  state.selected = null;
  const letters = state.grid.flat();
  const rand = makeRandom(state.seed + Date.now() % 1000);
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) state.grid[r][c] = letters[r * SIZE + c];
  if (findHint(state.grid) === null) {
    // A shuffle that leaves no word at all is a dead board; deal fresh.
    state.grid = freshBoard(state.rand, state.level);
  }
  showFeedback("Board shuffled — fresh letters, same target.");
  sounds.swap();
  redraw();
}

function onMove(dr, dc) {
  if (state.screen !== "play") return;
  const cur = state.cursor;
  const nr = Math.min(SIZE - 1, Math.max(0, cur.r + dr));
  const nc = Math.min(SIZE - 1, Math.max(0, cur.c + dc));
  if (state.selected) {
    playTile(nr, nc);
  } else {
    state.cursor = { r: nr, c: nc };
    redraw();
  }
}

function onSelect() {
  if (state.screen !== "play") return;
  playTile(state.cursor.r, state.cursor.c);
}

// ---- boot ----
tiles = buildBoard(document.getElementById("board"), playTile);
bindInput({
  onTile: playTile,
  onHint: useHint,
  onShuffle: useShuffle,
  onRestart: () => startRound(),
  onStart: () => startRound(),
  onAgain: () => { state.level = 1; state.target = 800; startRound(); },
  onMove,
  onSelect,
});

const { shot, seed } = shotParams();
if (shot === "play") {
  state.seed = seed;
  stagePlay(state, 4);
  state.screen = "play";
  showScreen("play");
  showFeedback(`<span class="pts">${state.wordsFound.map((w) => escapeHtml(w.word)).join(", ")} &nbsp;+${state.score}</span>`);
  redraw();
} else if (shot === "end") {
  state.seed = seed;
  stageEnd(state);
  state.screen = "end";
  document.getElementById("end-title").textContent = state.won ? "TARGET BEATEN!" : "TIME UP!";
  document.getElementById("end-sub").textContent = state.won
    ? "Level 1 cleared — the letters bow to you."
    : "The letters settle. Here is how the round went.";
  document.getElementById("end-score").textContent = String(state.score);
  document.getElementById("end-target").textContent = String(state.target);
  document.getElementById("end-count").textContent = String(state.wordsFound.length);
  document.getElementById("end-best").textContent = state.bestWord ? `${state.bestWord.word} (+${state.bestWord.points})` : "—";
  document.getElementById("end-list").textContent = state.wordsFound.map((w) => `${w.word} (+${w.points})`).join(" · ");
  showScreen("end");
} else {
  showScreen("start");
  drawHud(state);
}
