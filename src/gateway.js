import { smooth } from './effects.js?v=4';

// Frames share an orthographic camera. (150,570) is the pivot where
// the stem enters the lock, including during the final quarter-turn.
export function gateway() {
  const gate = document.getElementById('gateway');
  const [left, right] = gate.querySelectorAll('.door');
  const shaft = gate.querySelector('.shaft');
  const dawn = document.getElementById('daybreak');
  const canvas = document.getElementById('turning');
  const g = canvas.getContext('2d');
  const frames = new Image();
  frames.src = 'assets/turn.webp';
  frames.decode?.().catch(() => {});
  const key = document.querySelector('.key img');
  const heart = document.getElementById('heart');
  const intro = document.getElementById('intro');
  let start;
  function begin() {
    const box = key.getBoundingClientRect();
    start = { x: box.left + box.width / 2, y: box.top + box.height / 2, h: key.offsetHeight };
    gate.hidden = dawn.hidden = false;
  }
  function end() {
    gate.hidden = dawn.hidden = true;
    heart.style.transform = '';
  }
  function draw(t, s) {
    const { w, h, dpr } = s;
    const enter = smooth(t / 0.64);
    const tip = smooth((t - 0.4) / 0.91);
    const insert = smooth((t - 1.27) / 0.41);
    const twist = smooth((t - 1.68) / 0.54);
    const split = smooth((t - 2.23) / 2.32);
    const zoom = smooth((t - 2.78) / 2.16);
    const flash = smooth((t - 1.9) / 0.53) * (1 - smooth((t - 2.43) / 0.7));
    intro.hidden = t > 0.69;
    dawn.style.opacity = enter * (1 - zoom);
    shaft.style.opacity = flash;
    for (const [side, door] of [
      [1, left],
      [-1, right],
    ]) {
      door.style.opacity = enter;
      door.style.transform = 'translateX(' + -side * split * 36 + '%) rotateY(' + side * split * 104 + 'deg)';
    }
    heart.style.transform = 'scale(' + (0.117 + 0.883 * zoom) + ')';
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    canvas.hidden = t > 4.81;
    if (canvas.hidden) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (t > 2.36) {
      g.globalAlpha = 1;
      const wind = smooth((t - 2.37) / 2.44);
      const radius = Math.hypot(w, h) * 0.7;
      for (let i = 1; i < 260; i++) {
        const a = i * 2.39996;
        const d = ((i * 0.618) % 1) ** 2;
        const r = radius * (0.055 + d * (wind * 1.7 + 0.12));
        if (r > (w * split * 0.51) / Math.max(0.05, Math.abs(Math.cos(a)))) continue;
        g.globalAlpha = Math.sin(wind * Math.PI) * (0.5 + 0.49 * Math.sin(i * 5 + t * 7));
        g.lineWidth = 1 + (i % 3) * 0.6;
        g.strokeStyle = i % 2 ? '#ffcd9b' : '#fffbe9';
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
        const trail = r * (1 - d * 0.07);
        g.lineTo(w / 2 + Math.cos(a) * trail, h / 2 + Math.sin(a) * trail);
        g.stroke();
      }
      return;
    }
    const rise = smooth(t / 1.32);
    const angle = 0.59 * (1 - smooth(t / 0.77));
    const height = start.h + (Math.min(h * 0.43, w * 0.93) - start.h) * rise;
    const offset = (1 - rise) * height * 0.47;
    g.translate(
      (start.x - w / 2) * (1 - rise) + w / 2 - offset * Math.sin(angle),
      (start.y - h / 2) * (1 - rise) + h / 2 + offset * Math.cos(angle) + Math.sin(Math.PI * rise) * h * 0.11,
    );
    g.rotate(angle);
    g.globalAlpha = 1 - smooth((t - 2.07) / 0.29);
    if (frames.complete && frames.naturalWidth) {
      const index = Math.round(tip * 19 + insert * 8 + twist * 14);
      const scale = height / (7.3 * 75);
      g.drawImage(
        frames,
        (index % 7) * 300,
        Math.floor(index / 7) * 720,
        300,
        720,
        -150 * scale,
        -570 * scale,
        300 * scale,
        720 * scale,
      );
    } else if (key.naturalWidth) {
      g.scale(Math.cos(twist * 1.5), 1 - tip * 0.57 - insert * 0.17);
      g.drawImage(key, -height * 0.229, -height * 0.97, height * 0.458, height);
    }
  }
  return { begin, end, draw };
}
