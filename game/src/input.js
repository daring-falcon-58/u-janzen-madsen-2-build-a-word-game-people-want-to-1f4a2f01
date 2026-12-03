// Word Cascade — input: mouse clicks and keyboard play on the same board.
// Click a tile to select it, click a neighbour to swap. Keyboard: arrows
// move the cursor, Enter selects, arrows again swap from the selection,
// H hints, S shuffles, R restarts. Every key is also a button on screen.
export function bindInput(handlers) {
  const { onTile, onHint, onShuffle, onRestart, onStart, onAgain } = handlers;
  document.getElementById("btn-start").addEventListener("click", onStart);
  document.getElementById("btn-again").addEventListener("click", onAgain);
  document.getElementById("btn-hint").addEventListener("click", onHint);
  document.getElementById("btn-shuffle").addEventListener("click", onShuffle);
  document.getElementById("btn-restart").addEventListener("click", onRestart);

  document.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key === "Enter" && !document.getElementById("screen-start").hidden) { onStart(); return; }
    if (key === "Enter" && !document.getElementById("screen-end").hidden) { onAgain(); return; }
    if (document.getElementById("screen-play").hidden) return;
    if (key === "h" || key === "H") { onHint(); return; }
    if (key === "s" || key === "S") { onShuffle(); return; }
    if (key === "r" || key === "R") { onRestart(); return; }
    if (key === "Enter" || key === " ") { handlers.onSelect(); event.preventDefault(); return; }
    const dir = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[key];
    if (dir) { handlers.onMove(dir[0], dir[1]); event.preventDefault(); }
  });
  return { onTile };
}
