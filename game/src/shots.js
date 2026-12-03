// Word Cascade — staged shots: the screenshots the maker ships are real
// renders of this game's own code. ?shot=start shows the title screen,
// ?shot=play starts a seeded round and plays real swaps through the real
// engine until words have scored, ?shot=end shows a finished round.
// A human player reaching the same states sees the same screens.
import { makeRandom } from "./random.js";
import { freshBoard, findHint, resolveSwap } from "./board.js";

export function shotParams() {
  const q = new URLSearchParams(location.search);
  return { shot: q.get("shot"), seed: Number(q.get("seed") || "1") };
}

// Play the seeded game forward with real swaps until at least `minWords`
// have scored (or the attempts run out). Returns the resulting state.
export function stagePlay(state, minWords = 4) {
  const rand = makeRandom(state.seed);
  state.grid = freshBoard(rand, state.level);
  state.score = 0;
  state.wordsFound = [];
  let attempts = 0;
  while (state.wordsFound.length < minWords && attempts < 40) {
    attempts++;
    const hint = findHint(state.grid);
    if (!hint) break;
    const result = resolveSwap(state.grid, hint.a, hint.b, rand, state.level);
    if (result.words.length === 0) break;
    state.score += result.gained;
    state.combo = Math.max(state.combo, result.chain);
    for (const w of result.words) state.wordsFound.push(w);
    state.lastWords = result.words;
    state.lastFell = result.fell;
  }
  // A mid-round clock: plenty of time left, the target in sight.
  state.timeLeft = 47;
  return state;
}

// A finished round: keep playing real swaps until the target is beaten,
// then stop the clock. The score shown is the real sum of the words found.
export function stageEnd(state) {
  stagePlay(state, 6);
  const rand = makeRandom(state.seed + 99);
  let guard = 0;
  while (state.score < state.target && guard++ < 40) {
    const hint = findHint(state.grid);
    if (!hint) break;
    const result = resolveSwap(state.grid, hint.a, hint.b, rand, state.level);
    if (result.words.length === 0) break;
    state.score += result.gained;
    state.combo = Math.max(state.combo, result.chain);
    for (const w of result.words) state.wordsFound.push(w);
    state.lastWords = result.words;
    state.lastFell = result.fell;
  }
  state.timeLeft = 0;
  state.level = 1;
  const best = state.wordsFound.reduce((m, w) => (w.points > (m?.points ?? 0) ? w : m), null);
  state.bestWord = best;
  state.won = state.score >= state.target;
  return state;
}
