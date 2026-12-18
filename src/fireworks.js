// Times are relative to breaking the seal. Keep the bright points at
// the edges so the poem stays legible during the finale.
const { sin, cos, exp, min, max, PI } = Math;
const colors = ['#ff598a', '#ffd58d', '#ff98ef', '#ffab94'];
const score = [
  // time, horizontal position, height, radius, color, heart
  [1.06, -0.3, -0.24, 0.23, 0],
  [1.28, 0.32, -0.29, 0.2, 1],
  [1.81, -0.41, 0.12, 0.16, 1],
  [2.12, 0.39, 0.05, 0.19, 2],
  [2.54, -0.27, -0.35, 0.12, 3],
  [2.83, 0.31, 0.26, 0.17, 0],
  [3.13, -0.36, 0.25, 0.22, 2],
  [3.59, 0.42, -0.19, 0.16, 1],
  [4.04, -0.34, -0.15, 0.22, 0, true],
  [4.22, 0.34, -0.16, 0.22, 0, true],
  [4.48, -0.4, 0.19, 0.13, 1],
  [4.6, 0.4, 0.21, 0.15, 1],
];
const rays = Array.from({ length: 108 }, (_, i) => {
  const a = (i * PI * 2) / 108;
  const r = i % 3 === 0 ? 0.29 + 0.37 * (1 + cos(i * 43.1)) : 0.86 + 0.14 * cos(i * 1.73);
  return {
    x: cos(a) * r,
    y: sin(a) * r,
    hx: sin(a) ** 3,
    hy: (-13 * cos(a) + 5 * cos(a * 2) + 2 * cos(a * 3) + cos(a * 4) - 2) / 16,
    phase: i * 2.39,
  };
});
export function fireworks(g, s, gleam, star) {
  const { opening: t, w, h } = s;
  const span = min(w, h);
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.lineCap = 'round';
  for (const [time, dx, dy, size, color, heart] of score) {
    const age = t - time;
    if (age < -0.49 || age > 1.67) continue;
    const portrait = w < h * 0.8;
    const x = w * dx,
      // On narrow screens the stationery fills the center. Frame it above and below.
      y = h * (portrait ? (dy < 0 ? -0.367 + dy * 0.04 : 0.334 + dy * 0.24) : dy);
    const radius = span * size * (portrait && heart ? 0.67 : 1);
    const tone = colors[color];
    g.strokeStyle = tone;
    if (age < 0) {
      const lift = -age / 0.49;
      const sx = x * (1 - lift * 0.64),
        sy = y + lift ** 1.4 * h * 0.42;
      g.globalAlpha = 1 - lift;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx - x * 0.06, sy + h * 0.065 * lift);
      g.stroke();
      gleam(sx, sy, 24, 24, 1 - lift, star);
      continue;
    }
    const spread = 1 - exp(-age * 3.55);
    const reach = radius * spread;
    const tail = radius * (1 - exp(-max(0, age - 0.135) * 3.55));
    const fall = radius * age * age * 0.31;
    const alpha = min(1, (1.67 - age) * 1.14);
    gleam(x, y, radius * 2.7, radius * 2.7, exp(-age * 4.3));
    gleam(x, y, radius * 2, radius * 0.1, exp(-age * 9));
    // Batch the streaks into one path per shell. The tips separate
    // from their tails as gravity takes over.
    g.globalAlpha = 0.82 * alpha * max(0, 1 - age * 1.21);
    g.lineWidth = min(1.4, radius / 95 + 0.25);
    g.beginPath();
    for (const p of rays) {
      const rx = heart ? p.hx : p.x,
        ry = heart ? p.hy : p.y;
      g.moveTo(x + rx * tail, y + ry * tail + fall * 0.65);
      g.lineTo(x + rx * reach, y + ry * reach + fall);
    }
    g.stroke();
    g.fillStyle = tone;
    for (let i = 0; i < rays.length; i++) {
      const p = rays[i];
      const px = x + (heart ? p.hx : p.x) * reach,
        py = y + (heart ? p.hy : p.y) * reach + fall;
      const sparkle = 0.68 + 0.32 * sin(p.phase + age * 17);
      g.globalAlpha = sparkle * alpha;
      const r = (1.4 + sparkle * 1.95) * (portrait ? 0.68 : 1);
      g.fillRect(px - r / 2, py - r / 2, r, r);
      if (i % 4 === 0) {
        const diameter = ((i % 8 === 0 ? 18 : 9) * sparkle + 3) * (portrait ? 0.64 : 1);
        gleam(px, py, diameter, diameter, alpha * sparkle, star);
      }
    }
  }
  g.restore();
}
