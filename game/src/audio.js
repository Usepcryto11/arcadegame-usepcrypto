// Every sound is synthesized with WebAudio: no audio files, no network.
// A soft pad drones underneath; shots, pops, chimes and horns are short envelopes.

export function createAudio() {
  let ctx = null;
  let master = null;
  let pad = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      startPad();
      return true;
    } catch {
      return false;
    }
  }

  function startPad() {
    // Two detuned triangle waves through a low-pass filter: the void hums.
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const o1 = ctx.createOscillator();
    o1.type = 'triangle';
    o1.frequency.value = 55;
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = 55.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    o1.connect(filter);
    o2.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    o1.start();
    o2.start();
    lfo.start();
    pad = { gain };
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    shoot() {
      tone(880, 0.09, 'square', 0.08, 320);
    },
    kill() {
      noise(0.14, 0.16, 1800);
      tone(420, 0.12, 'sine', 0.12, 90);
    },
    hurt() {
      tone(160, 0.35, 'sawtooth', 0.22, 55);
      noise(0.25, 0.2, 500);
    },
    shard() {
      tone(1320, 0.1, 'sine', 0.1, 1760);
    },
    powerup() {
      tone(523, 0.1, 'sine', 0.12);
      setTimeout(() => tone(659, 0.1, 'sine', 0.12), 70);
      setTimeout(() => tone(784, 0.16, 'sine', 0.12), 140);
    },
    dash() {
      noise(0.12, 0.1, 3200);
    },
    waveStart() {
      tone(196, 0.5, 'triangle', 0.16, 392);
      setTimeout(() => tone(294, 0.4, 'triangle', 0.12), 120);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.11), i * 80));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.14), i * 200));
    },
  };
}
