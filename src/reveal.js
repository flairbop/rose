import { smooth } from './effects.js?v=5';
const { PI, min, max, sin, cos, hypot } = Math;

export function revealKey(key, canvas) {
  const g = canvas.getContext('2d');
  // Reuse one painted sprite for the embers and both leading lights.
  const flare = document.createElement('canvas');
  flare.width = flare.height = 96;
  const ink = flare.getContext('2d');
  const glow = ink.createRadialGradient(48, 48, 0, 48, 48, 48);
  glow.addColorStop(0, '#fffde3');
  glow.addColorStop(0.09, '#ffdfa5');
  glow.addColorStop(0.21, '#ff8e78a0');
  glow.addColorStop(0.46, '#fa346749');
  glow.addColorStop(1, '#fe497100');
  ink.fillStyle = glow;
  ink.fillRect(0, 0, 96, 96);
  const halo = key.querySelector('.radiance');
  for (let i = 0; i < 38; i++) {
    const a = i * 2.39996;
    const dot = document.createElement('i');
    const extent = 18 + 9 * (0.5 + 0.5 * sin(i * 11.2));
    for (const [axis, value] of [
      ['sx', cos(a) * 3],
      ['sy', sin(a) * 16],
      ['dx', cos(a) * extent],
      ['dy', sin(a) * extent * 1.3],
    ]) {
      dot.style.setProperty('--' + axis, value + 'vmin');
    }
    dot.style.setProperty('--delay', -i * 0.29 + 's');
    halo.appendChild(dot);
  }
  window.addEventListener('pointermove', (e) => {
    if (key.hidden || key.parentElement.inert || e.pointerType === 'touch') return;
    const x = e.clientX - innerWidth / 2,
      y = e.clientY - innerHeight / 2;
    const side = x * 0.848 + y * 0.53,
      along = -x * 0.53 + y * 0.848;
    const d = hypot(side, max(0, Math.abs(along) - key.offsetHeight * 0.37));
    key.style.setProperty('--near', smooth(1 - d / (key.offsetHeight * 0.59)));
  });
  const dust = Array.from({ length: 350 }, (_, i) => {
    const life = (i % 175) / 175;
    const [x, y] = point(i % 2 ? 1 : -1, life, 1);
    return { life, x, y, dx: cos(i * 2.39996), dy: sin(i * 2.39996), radius: i % 9 ? 5 + 3 * sin(i) : 16 };
  });
  function gleam(x, y, r, opacity) {
    g.globalAlpha = min(1, max(0, opacity));
    g.drawImage(flare, x - r / 2, y - r / 2, r, r);
  }
  function point(side, u, r) {
    const a = u * PI;
    return [
      side * r * sin(a) ** 3,
      (r * (-13 * cos(a) + 5 * cos(a * 2) + 2 * cos(a * 3) + cos(a * 4) - 2)) / 16,
    ];
  }
  function draw(t, s) {
    if (t < 0.29 || t > 2.88) {
      canvas.hidden = true;
      return;
    }
    canvas.hidden = false;
    const d = min(1.25, s.dpr),
      width = Math.round(min(s.w, s.h * 1.08) * d),
      height = Math.round(s.h * d);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = width / d + 'px';
    }
    g.setTransform(d, 0, 0, d, width / 2, height / 2);
    g.clearRect(-s.w / 2 - 1, -s.h / 2 - 1, s.w + 2, s.h + 2);
    g.globalCompositeOperation = 'lighter';
    const r = min(s.w * 0.42, s.h * 0.395);
    const u = smooth((t - 0.66) / 1.47);
    const flash = sin(PI * smooth((t - 0.29) / 0.95));
    gleam(0, 0, r * 1.65, flash);
    gleam(0, 0, r * 0.36, flash);
    if (t < 0.64) return;
    const fade = 1 - smooth((t - 1.96) / 0.91);
    for (const side of [-1, 1]) {
      const [x, y] = point(side, u, r);
      const rise = smooth((t - 0.64) / 0.22);
      g.beginPath();
      for (let j = 0; j <= 100; j++) {
        const [px, py] = point(side, (u * j) / 100, r);
        g.lineTo(px, rise * py);
      }
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = ['#fa3568', '#ff986d', '#fff2c3'][i];
        g.globalAlpha = [0.18, 0.32, 0.87][i] * fade * rise;
        g.lineWidth = [5, 2, 0.85][i];
        g.stroke();
      }
      gleam(x, y * rise, 55, fade * rise);
      gleam(x, y * rise, 18, fade * rise);
    }
    for (const p of dust) {
      if (p.life > u) continue;
      const age = u - p.life + max(0, t - 2.05);

      const spread = r * (0.008 + 0.16 * age ** 1.5);
      gleam(
        p.x * r + spread * p.dx,
        p.y * r + spread * p.dy + age * age * 23,
        p.radius,
        fade * (0.7 + 0.3 * sin(p.life * 75 + t * 7)),
      );
    }
  }
  return {
    draw,
    end() {
      canvas.hidden = true;
      key.style.removeProperty('--near');
    },
  };
}
