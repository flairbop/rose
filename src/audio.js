// Decode short, synthesized stethoscope samples locally. The upper partials
// carry the rhythm on speakers that cannot reproduce the fundamental.
const files = ['lub', 'dub'].map((name) =>
  fetch(new URL('../assets/' + name + '.wav', import.meta.url))
    .then((r) => r.arrayBuffer())
    .catch(() => null),
);
export function soundtrack(button) {
  let ctx,
    out,
    muted = false,
    buffers = [],
    next = 0,
    started = false,
    lastBeat = 0;
  function play(index, t) {
    if (!buffers[index]) return;
    const source = ctx.createBufferSource();
    source.buffer = buffers[index];
    source.connect(out);
    source.start(t);
  }
  function chime(notes, volume) {
    if (!ctx || muted) return;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + i * 0.075;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.7);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 2.8);
    });
  }
  function sync() {
    const on = started && !muted;
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? 'Mute heartbeat' : 'Hear the heartbeat';
    button.setAttribute('aria-label', button.title);
    if (out) out.gain.setTargetAtTime(on ? 0.78 : 0, ctx.currentTime, 0.015);
  }
  function unlock() {
    if (muted) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) {
        button.hidden = true;
        return;
      }
      ctx = new Context();
      out = ctx.createGain();
      out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      Promise.all(
        files.map(async (file) => {
          const bytes = await file;
          return bytes && ctx.decodeAudioData(bytes);
        }),
      )
        .then((data) => {
          buffers = data;
          next = 0;
        })
        .catch(() => {
          button.title = 'Audio unavailable';
        });
    }
    started = true;
    if (ctx.state !== 'running')
      ctx.resume().catch(() => {
        started = false;
        sync();
      });
    sync();
  }
  button.onclick = () => {
    muted = started && !muted;
    if (!muted) {
      unlock();
      next = 0;
    } else sync();
  };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (!muted) ctx.resume();
  });
  sync();
  return {
    unlock,
    chime,
    update(bpm, phase) {
      if (!ctx || !buffers[0] || muted || document.hidden || ctx.state !== 'running') return phase;
      const now = ctx.currentTime,
        period = 60 / bpm;
      if (now < next - 0.05) return (0.26 + (now - lastBeat) / period) % 1;
      // The first beat gives immediate feedback. Resync to the visual clock
      // after a suspended tab or a dropped frame.
      if (!next || next < now - 0.15) next = now + 0.01;
      lastBeat = next;
      play(0, next);
      play(1, next + period * 0.275);
      next += period;
      return (0.26 + (now - lastBeat) / period) % 1;
    },
  };
}
