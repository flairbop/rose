import { fireworks } from './fireworks.js?v=6';
const { PI, sin, cos, exp, min, max, random } = Math;
const tau = PI * 2;
function sprite(render) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  render(canvas.getContext('2d'));
  return canvas;
}
const glow = sprite((g) => {
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, '#fff0bf');
  grad.addColorStop(0.12, '#ff98a4cf');
  grad.addColorStop(0.36, '#ff306765');
  grad.addColorStop(1, '#ee004b00');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
});
const star = sprite((g) => {
  g.drawImage(glow, 0, 0);
  g.fillStyle = '#ffe3c4';
  g.fill(new Path2D('M48 0Q52 45 87 48Q52 51 48 96Q44 51 9 48Q44 45 48 0'));
});
const petals = ['#f54371', '#ff92a6', '#be124e'].map((color) =>
  sprite((g) => {
    const grad = g.createLinearGradient(0, 12, 65, 80);
    grad.addColorStop(0, '#ffccc4');
    grad.addColorStop(0.27, color);
    grad.addColorStop(0.65, '#920337');
    grad.addColorStop(1, color);
    g.fillStyle = grad;
    g.fill(new Path2D('M87 80C40 89 4 68 6 32Q10 6 38 11C83 2 62 63 87 80'));
    g.fillStyle = '#ffbbc9a8';
    g.fill(new Path2D('M6 32Q10 6 38 11C66 4 67 40 74 57C63 37 67 13 38 16Q13 11 6 32'));
  }),
);

// Precompute trajectories and use the elapsed time for drag and gravity.
// Nothing needs to accumulate between frames or be recreated on resize.
export function bloom(g) {
  const dust = Array.from({ length: 520 }, (_, i) => {
    const a = tau * random();
    return {
      a,
      x: sin(a) ** 3,
      y: (-13 * cos(a) + 5 * cos(2 * a) + 2 * cos(3 * a) + cos(4 * a) - 2) / 16,
      offset: random() - 0.5,
      r: random(),
      phase: i * 2.39996,
    };
  });
  function gleam(x, y, w, h, alpha, sprite = glow) {
    g.globalAlpha = min(1, max(0, alpha));
    g.drawImage(sprite, x - w / 2, y - h / 2, w, h);
  }
  function petal(p, x, y, t, width, alpha, i) {
    const a = p.phase + t * (1.4 + 3 * p.r);
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.scale(0.15 + 0.85 * cos(p.a + t * 4.2), 1);
    gleam(0, 0, width, width, alpha, petals[i % 3]);
    g.restore();
  }
  function burst(s) {
    const { age: t, w, h, back } = s;
    const r = min(w * 0.44, h * 0.48) * (1 + s.combo * 0.055);
    const alpha = (1 - back) * min(1, (3.12 - t) * 1.4);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const wave = 1 - exp(-3.3 * t);
    gleam(0, 0, r * 2, r * 2, exp(-3.1 * t) * 1.4);
    gleam(0, 0, w * 1.35, 40, exp(-7 * t));
    // A delayed expanding heart of embers. Each particle peels
    // away at a slightly different velocity once the wave breaks.
    const u = t - 0.16;
    if (u > 0 && u < 2.35) {
      const radius = (1 - exp(-3.9 * u)) * r;
      for (const [i, p] of dust.entries()) {
        const drift = 0.023 + max(0, u - 0.43) ** 2 * 0.36;
        const x = radius * (p.x + drift * p.offset),
          y = radius * (p.y + drift * (p.r - 0.5)) + u * u * 19;
        const brightness = alpha * min(1, u * 4, (2.35 - u) * 1.4) * (0.61 + 0.39 * sin(9 * t + p.phase));
        const width = (i % 11 === 0 ? 23 : 3 + p.r * 6) * min(1, r / 250 + 0.24);
        gleam(x, y, width, width, brightness, i % 11 === 0 ? star : glow);
      }
    }
    g.restore();
    for (let i = 0; i < 54; i++) {
      const p = dust[i],
        a = p.phase + 0.31 * wave;
      const distance = wave * (0.6 + p.r * 0.88);
      const x = cos(a) * distance * w * 0.5 + sin(p.a + t * 3) * t * 24;
      const y = sin(a) * distance * h * 0.52 + t * t * 35 - wave * 63;
      petal(
        p,
        x,
        y,
        t,
        (13 + 29 * p.r) * min(1, r / 260),
        alpha * min(1, t * 4) * max(0, 1 - t / (2.1 + p.r)),
        i,
      );
    }
  }
  function release(s, k) {
    const { opening: t, w, h } = s;
    const hinge = -152 * k;
    fireworks(g, s, gleam, star);
    if (t > 3.13) return;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const pulse = exp(-(((t - 0.76) / 0.35) ** 2));
    gleam(0, -8 * k, 200 * k, 176 * k, sin(PI * min(1, t / 0.65)));
    gleam(0, hinge, 700 * k, 430 * k, pulse * 0.87);
    gleam(0, hinge, 630 * k, 18 * k, pulse);
    // Two mirrored fountains lift out of the fold and frame the reading area.
    for (const [i, p] of dust.entries()) {
      const u = (t - 0.37 - p.r * 0.72) / 2.02;
      if (u <= 0 || u >= 1) continue;
      const side = i % 2 ? 1 : -1;
      const x =
        side *
        ((1 - u) * p.offset * 243 * k +
          min(w * (0.46 + p.offset * 0.15), 445 + p.offset * 160) * sin(u * 2.2));
      const y = hinge * (1 - u) + h * (u * u * 0.8 - u * (0.67 + 0.25 * cos(p.a)));
      const light = sin(PI * u) ** 0.65;
      if (i < 34) {
        g.globalCompositeOperation = 'source-over';
        petal(p, x, y, t, (15 + 16 * p.r) * k, light, i);
        g.globalCompositeOperation = 'lighter';
      } else {
        const r = i % 14 ? 3 + p.r * 7 : 19;
        gleam(x, y, r, r, light * (0.62 + 0.38 * sin(p.phase + t * 9)), i % 14 ? glow : star);
      }
    }
    g.restore();
  }
  return { burst, release };
}
