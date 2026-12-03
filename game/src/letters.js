// Word Cascade — the letter economy: which letters the board deals, how
// much each is worth, and which count as rare (shown purple on the tile).
// Frequencies follow ordinary English; rare letters pay more per tile.
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};
export const RARE_LETTERS = new Set(["J", "Q", "X", "Z", "K", "V"]);

// A bag of 100 tiles weighted by English frequency. Drawing from a shuffled
// bag (rather than rolling a die per tile) keeps every board vowel-rich.
const BAG_SPEC = [
  ["E", 12], ["A", 9], ["I", 9], ["O", 8], ["N", 6], ["R", 6], ["T", 6],
  ["L", 4], ["S", 4], ["U", 4], ["D", 4], ["G", 3], ["B", 2], ["C", 2],
  ["M", 2], ["P", 2], ["F", 2], ["H", 2], ["W", 2], ["Y", 2], ["K", 1],
  ["V", 2], ["J", 1], ["X", 1], ["Q", 1], ["Z", 1],
];
export const BAG = [];
for (const [letter, count] of BAG_SPEC) {
  for (let i = 0; i < count; i++) BAG.push(letter);
}

// Deal one letter. Higher levels let a few more rare letters into the bag.
export function dealLetter(rand, level) {
  const roll = rand();
  if (level >= 2 && roll < 0.06) {
    const rares = ["J", "K", "Q", "V", "X", "Z"];
    return rares[Math.floor(rand() * rares.length)];
  }
  return BAG[Math.floor(rand() * BAG.length)];
}

// Points for a word: length base plus the tiles' own values, before combo.
export function wordPoints(word) {
  const base = { 3: 30, 4: 60, 5: 100, 6: 150 }[word.length] ?? 220;
  let tiles = 0;
  for (const ch of word) tiles += LETTER_POINTS[ch] ?? 1;
  return base + tiles;
}
