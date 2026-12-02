// Sprout Hollow — audio.js
// One file, one job: tiny WebAudio synth effects. No audio files, no network.
// Every sound is a few oscillators built on the fly; muted until first gesture.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    unlocked: false,
  };

  audio.unlock = function unlock() {
    if (audio.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audio.ctx = new AC();
      audio.unlocked = true;
    } catch (err) {
      audio.ctx = null;
    }
  };

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + (when || 0);
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(audio.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, freq) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime;
    const len = Math.floor(audio.ctx.sampleRate * dur);
    const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource();
    src.buffer = buf;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq || 1800;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(audio.ctx.destination);
    src.start(t0);
  }

  // Named effects. Each is one short gesture.
  audio.plant = function plant() { tone(220, 0.12, "triangle", 0.14, 0, 160); noiseBurst(0.06, 0.05, 900); };
  audio.water = function water() { noiseBurst(0.28, 0.10, 2400); tone(520, 0.18, "sine", 0.05, 0.02, 380); };
  audio.harvest = function harvest() { tone(523, 0.10, "triangle", 0.12); tone(659, 0.10, "triangle", 0.12, 0.08); tone(784, 0.16, "triangle", 0.12, 0.16); };
  audio.coin = function coin() { tone(988, 0.09, "square", 0.05); tone(1319, 0.18, "square", 0.05, 0.07); };
  audio.error = function error() { tone(140, 0.16, "sawtooth", 0.06, 0, 90); };
  audio.weed = function weed() { noiseBurst(0.12, 0.08, 700); tone(180, 0.1, "triangle", 0.08, 0, 120); };
  audio.day = function day() { tone(392, 0.12, "sine", 0.09); tone(523, 0.2, "sine", 0.09, 0.12); };
  audio.rain = function rain() { noiseBurst(0.5, 0.05, 1200); };
  audio.click = function click() { tone(660, 0.05, "sine", 0.07); };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  return audio;
}
