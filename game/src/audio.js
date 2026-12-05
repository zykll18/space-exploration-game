// Starlight Survey — sound from nothing but the Web Audio API: a soft thrust hum,
// a scan ping, a discovery chime and a click. No audio files, nothing to download.
// Sound starts on the first key or click, as browsers require, and M mutes it.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }
  function tone(freq, seconds, type, gainValue, when = 0) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }
  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopHum();
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      tone(660, 0.08, 'sine', 0.08);
    },
    scanTick() {
      tone(880, 0.1, 'sine', 0.05);
    },
    // A finished scan lands: two rising notes.
    discovery() {
      tone(523.25, 0.22, 'sine', 0.12);
      tone(783.99, 0.34, 'sine', 0.12, 0.12);
    },
    // Docking home: a low, settled chord.
    docked() {
      tone(392, 0.3, 'triangle', 0.1);
      tone(493.88, 0.4, 'triangle', 0.1, 0.1);
    },
    // A low hum while the engine burns; called every frame while thrusting.
    startHum() {
      if (muted || !ensure() || hum) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52, ctx.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 0.08);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      hum = { osc, gain };
    },
    stopHum() {
      if (!hum) return;
      try {
        hum.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
        hum.osc.stop(ctx.currentTime + 0.12);
      } catch {
        // The context went away mid-note: nothing to stop.
      }
      hum = null;
    },
  };
}
