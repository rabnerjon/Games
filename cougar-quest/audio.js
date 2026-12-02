// audio.js — little sound effects made from pure tones with the Web Audio API.
// No sound files needed. If the browser can't play audio, the game just stays quiet.
window.CQ = window.CQ || {};

(function (CQ) {
  let ctx = null;
  let muted = false;

  // Each sound is a list of notes: [frequency in Hz, start time, length, wave shape, volume].
  const SOUNDS = {
    step:    [[220, 0, 0.04, 'triangle', 0.04]],
    correct: [[660, 0, 0.09, 'square', 0.08], [990, 0.09, 0.14, 'square', 0.08]],
    wrong:   [[180, 0, 0.18, 'sawtooth', 0.08], [140, 0.12, 0.2, 'sawtooth', 0.08]],
    door:    [[392, 0, 0.08, 'triangle', 0.1], [523, 0.08, 0.12, 'triangle', 0.1]],
    chime:   [[784, 0, 0.5, 'sine', 0.12], [1175, 0.1, 0.6, 'sine', 0.07]],
    fanfare: [[523, 0, 0.12, 'square', 0.08], [659, 0.12, 0.12, 'square', 0.08],
              [784, 0.24, 0.12, 'square', 0.08], [1047, 0.36, 0.35, 'square', 0.09]]
  };

  CQ.audio = {
    play: function (name) {
      if (muted || !SOUNDS[name]) return;
      try {
        if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        const now = ctx.currentTime;
        SOUNDS[name].forEach(function (n) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = n[3];
          osc.frequency.value = n[0];
          // Fade in and out quickly so notes don't click.
          gain.gain.setValueAtTime(0.0001, now + n[1]);
          gain.gain.exponentialRampToValueAtTime(n[4], now + n[1] + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + n[1] + n[2]);
          osc.connect(gain).connect(ctx.destination);
          osc.start(now + n[1]);
          osc.stop(now + n[1] + n[2] + 0.02);
        });
      } catch (err) { /* no audio available — that's fine */ }
    },
    // Turn sound on/off. Returns true when now muted.
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; }
  };
})(window.CQ);
