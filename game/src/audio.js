// Every sound is made in code with WebAudio: footsteps, the pickup chime, the cart's rumble,
// the lighthouse horn, a soft bump and a quiet pentatonic ambience. No audio files.

export function createAudio() {
  let ac = null;
  let master = null;
  let noise = null;
  let rumbleGain = null;
  let ambientTimer = 0;

  function ensure() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.55;
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    // Cart rumble: looping low-passed noise whose gain follows the cart's speed.
    const src = ac.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    rumbleGain = ac.createGain();
    rumbleGain.gain.value = 0;
    src.connect(lp).connect(rumbleGain).connect(master);
    src.start();
    return true;
  }

  function tone(freq, start, dur, type = 'sine', vol = 0.2) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    o.connect(g).connect(master);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  return {
    unlock: ensure,
    step(onRoad) {
      if (!ac) return;
      const t = ac.currentTime;
      const src = ac.createBufferSource();
      src.buffer = noise;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = onRoad ? 900 : 500;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      src.connect(bp).connect(g).connect(master);
      src.start(t, Math.random() * 0.5, 0.1);
    },
    chime() {
      if (!ac) return;
      const t = ac.currentTime;
      [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.5, 'triangle', 0.18));
    },
    letter() {
      if (!ac) return;
      const t = ac.currentTime;
      tone(880, t, 0.2, 'sine', 0.15);
      tone(1175, t + 0.08, 0.3, 'sine', 0.15);
    },
    horn() {
      if (!ac) return;
      const t = ac.currentTime;
      for (const f of [98, 147, 196]) {
        const o = ac.createOscillator();
        const lp = ac.createBiquadFilter();
        const g = ac.createGain();
        o.type = 'sawtooth';
        o.frequency.value = f;
        lp.type = 'lowpass';
        lp.frequency.value = 600;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.3);
        g.gain.setValueAtTime(0.16, t + 1.8);
        g.gain.exponentialRampToValueAtTime(0.001, t + 2.8);
        o.connect(lp).connect(g).connect(master);
        o.start(t);
        o.stop(t + 3);
      }
      [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 1 + i * 0.15, 0.9, 'triangle', 0.12));
    },
    bump() {
      if (!ac) return;
      tone(70, ac.currentTime, 0.25, 'square', 0.2);
    },
    rumble(speed) {
      if (!ac || !rumbleGain) return;
      rumbleGain.gain.setTargetAtTime(Math.min(0.5, speed / 600), ac.currentTime, 0.1);
    },
    /** A soft note now and then, from a pentatonic scale. */
    ambience(dt) {
      if (!ac) return;
      ambientTimer -= dt;
      if (ambientTimer > 0) return;
      ambientTimer = 2.2 + Math.random() * 2.5;
      const scale = [262, 294, 330, 392, 440, 523, 587];
      tone(scale[Math.floor(Math.random() * scale.length)], ac.currentTime, 1.6, 'sine', 0.05);
    },
  };
}
