// audio-synth.js — WebAudio synthesis only: no audio files, no network.
(function () {
  'use strict';
  const TB = window.TB;
  let ctx = null;
  let unlocked = false; // never create a context before a user gesture

  function ensureCtx() {
    if (!unlocked) return null;
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensureCtx();
    if (!ac || TB.S && TB.S.muted) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, freq) {
    const ac = ensureCtx();
    if (!ac || TB.S && TB.S.muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq || 900;
    const g = ac.createGain(); g.gain.value = gain || 0.15;
    src.connect(filter); filter.connect(g); g.connect(ac.destination);
    src.start();
  }

  const SFX = {
    card: function () { tone(520, 0.09, 'triangle', 0.08, 760); },
    hit: function () { noise(0.12, 0.2, 1400); tone(160, 0.12, 'square', 0.07, 70); },
    bigHit: function () { noise(0.25, 0.3, 700); tone(90, 0.3, 'sawtooth', 0.12, 40); },
    block: function () { tone(300, 0.12, 'triangle', 0.1, 220); },
    hurt: function () { tone(220, 0.18, 'sawtooth', 0.1, 110); },
    draw: function () { tone(700, 0.06, 'sine', 0.05, 900); },
    gold: function () { tone(1180, 0.1, 'sine', 0.08); setTimeout(() => tone(1560, 0.14, 'sine', 0.08), 70); },
    relic: function () { [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 90)); },
    tide: function () { noise(0.4, 0.06, 500); },
    win: function () { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 120)); },
    lose: function () { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 150)); },
    click: function () { tone(840, 0.05, 'sine', 0.05); },
  };

  TB.sfx = function (name) { if (SFX[name]) SFX[name](); };
  TB.unlockAudio = function () { unlocked = true; return ensureCtx(); };
})();
