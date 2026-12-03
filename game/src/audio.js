// Word Cascade — sounds: tiny synthesized blips from the Web Audio API.
// No audio files, no network: each effect is one oscillator and a gain
// envelope. Silent until the first user gesture (browser autoplay rule).
let ctx = null;
function audio() {
  if (ctx === null) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(freq, dur, type = "sine", gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sounds = {
  select() { blip(660, 0.06, "triangle", 0.05); },
  swap() { blip(440, 0.07, "triangle", 0.06); },
  miss() { blip(180, 0.15, "sawtooth", 0.04); },
  word(chain) { blip(523 + 90 * Math.min(chain, 4), 0.12, "sine", 0.09); setTimeout(() => blip(784, 0.14, "sine", 0.08), 70); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.18, "sine", 0.09), i * 110)); },
  lose() { [392, 330, 262].forEach((f, i) => setTimeout(() => blip(f, 0.2, "sine", 0.07), i * 130)); },
};
