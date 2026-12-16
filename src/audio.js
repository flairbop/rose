// A single precomputed loop keeps the double pulse independent of frame timing.
// No sound is created or resumed from gestures on the artwork or letter.
const period = 60 / 64;
export function soundtrack(button) {
  let context,
    gain,
    origin,
    pause,
    enabled = false;
  function setup() {
    context = new (window.AudioContext || window.webkitAudioContext)();
    const rate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.round(rate * period), rate);
    const data = buffer.getChannelData(0);
    for (const [start, hz, level, width] of [
      [0.235, 63, 0.21, 0.058],
      [0.524, 76, 0.12, 0.045],
    ]) {
      for (let i = Math.ceil(rate * period * start); i < data.length; i++) {
        const t = i / rate - period * start;
        const a = (1 - Math.exp(-t * 77)) ** 2 * Math.exp(-t / width);
        const phase = 2 * Math.PI * hz * (t + 0.01 * (1 - Math.exp(-t * 32)));
        data[i] += level * a * (Math.sin(phase) + 0.32 * Math.sin(2 * phase) + 0.09 * Math.sin(3 * phase));
      }
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    gain = context.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(context.destination);
    origin = context.currentTime;
    source.start(origin);
  }
  function update() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute heartbeat' : 'Hear the heartbeat';
    button.setAttribute('aria-label', button.title);
    if (gain) gain.gain.setTargetAtTime(enabled ? 1 : 0, context.currentTime, enabled ? 0.045 : 0.013);
  }
  button.onclick = async () => {
    try {
      if (!context) setup();
      enabled = !enabled;
      update();
      clearTimeout(pause);
      if (enabled) await context.resume();
      else
        pause = setTimeout(() => {
          if (!enabled) context.suspend();
        }, 450);
    } catch {
      enabled = false;
      update();
      button.title = 'Audio unavailable';
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) context.suspend();
    else if (enabled) context.resume();
  });
  update();
  return {
    phase: (fallback) =>
      enabled && context?.state === 'running' ? ((context.currentTime - origin) / period) % 1 : fallback,
  };
}
