// Tiny WebAudio synth: every sound is generated, nothing is loaded.
// Select blips, move steps, hit thuds, miss whooshes, heal chimes,
// the tide bell, victory/defeat stingers. M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, gain = 0.1, delay = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const amp = ctx.createGain(); amp.gain.value = gain;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start(t0);
  }
  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    select() { tone(660, 0.07, 'triangle', 0.08); },
    move() { tone(300, 0.09, 'triangle', 0.06, 420); },
    hit() { noise(0.14, 0.16); tone(140, 0.16, 'square', 0.08, 70); },
    miss() { noise(0.18, 0.05); tone(900, 0.16, 'sine', 0.04, 300); },
    death() { tone(320, 0.4, 'sawtooth', 0.07, 60); },
    heal() { tone(523, 0.14, 'sine', 0.09); tone(784, 0.2, 'sine', 0.09, null, 0.1); },
    ability() { tone(440, 0.12, 'triangle', 0.1, 880); tone(880, 0.18, 'triangle', 0.08, null, 0.1); },
    tide() { tone(196, 0.7, 'sine', 0.14); tone(294, 0.7, 'sine', 0.1, null, 0.05); noise(0.6, 0.05); },
    turn() { tone(523, 0.1, 'triangle', 0.09); tone(659, 0.14, 'triangle', 0.09, null, 0.09); },
    victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, null, i * 0.14)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.17)); },
  };
}
