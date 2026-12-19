import { bloom } from './bloom.js?v=6';
import { project } from './heart.js?v=6';
const { sin, cos, min, max, abs, exp, hypot, PI } = Math;
const tau = 2 * PI;
const lerp = (a, b, t) => a + (b - a) * t;
export function smooth(t) {
  t = min(1, max(0, t));
  return t * t * (3 - 2 * t);
}

// The envelope has no paper, frame or icon. Assign all 150 phrases to
// baselines around the folds, interior and a tiny heart-shaped stamp.
function letterform() {
  const slots = [];
  function line(x, y, x2, y2, count, size, tone, flap = false) {
    const dx = (x2 - x) / count,
      dy = (y2 - y) / count;
    for (let i = 0; i < count; i++) {
      slots.push({
        x: x + (i + 0.5) * dx,
        y: y + (i + 0.5) * dy,
        angle: Math.atan2(dy, dx),
        width: hypot(dx, dy) * 0.94,
        size,
        tone,
        flap,
      });
    }
  }
  const w = 205,
    h = 126;
  for (const d of [-1, 1]) {
    line(-w, d * h, w, d * h, 9, 11, 7);
    line(d * w, -h, d * w, h, 5, 11, 6);
  }
  line(-w + 5, -h + 6, -41, -5, 6, 11, 8, true);
  line(41, -5, w - 5, -h + 6, 6, 11, 8, true);
  line(-w + 6, h - 6, -47, -1, 5, 10, 6);
  line(47, -1, w - 6, h - 6, 5, 10, 6);
  // Leave air between each fold and its lining.
  for (let j = 0; j < 16; j++) {
    const y = -109 + j * 14.5;
    const gap = 13;
    const crease = y < -7 ? ((27 - y) * w) / 153 : 45 + ((y + 6) * 160) / 132;
    const center = min(185, crease - gap),
      outer = min(190, crease + gap);
    const middle = abs(y - 21) < 48 ? 49 : 0;
    for (const d of [-1, 1]) {
      function strip(a, b, n, tone, flap = false) {
        if (b - a < 22) return;
        line(d === 1 ? a : -b, y, d === 1 ? b : -a, y, n, 11, tone, flap);
      }
      strip(middle, center, Math.ceil((center - middle) / 68), y < 0 ? 4 : 3, y < 0);
      strip(outer, 190, Math.ceil((190 - outer) / 68), 2);
    }
  }
  const seal = [];
  for (const [j, width] of [24, 37, 39, 35, 28, 21, 14, 8].entries()) {
    const y = -9 + j * 9;
    if (j < 2) {
      for (const d of [-1, 1])
        seal.push({ x: (d * (width + 4)) / 2, y, width: width - 4, size: 8, tone: 8, angle: 0 });
    } else seal.push({ x: 0, y, width: width * 2, size: 8.8, tone: 8, angle: 0 });
  }
  return [...seal.map((q) => ({ ...q, seal: true })), ...slots];
}
export const mailScale = (w, h) => min(w / 515, h / 578, 1.18);

export function effects(sky, light, heart) {
  const bg = sky.getContext('2d'),
    g = light.getContext('2d');
  const slots = letterform();
  const petals = bloom(g);
  const { words, sheets, anchors } = heart;
  let field = [],
    sparks = [],
    carry = 0;
  function backdrop(s) {
    const { w, h, k, dpr } = s;
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.clearRect(0, 0, w, h);
    bg.translate(w / 2, h / 2);
    // Static pinpricks are painted once per resize.
    for (let i = 0; i < 460; i++) {
      const a = i * 2.39996,
        r = k * (205 + 355 * (0.5 + 0.5 * sin(i * 31.67)));
      const x = r * cos(a) * 1.24,
        y = r * sin(a);
      const radius = 0.3 + (i % 13 === 0 ? 0.86 : 0.31);
      bg.fillStyle = 'rgba(255,111,172,' + (0.18 + 0.13 * cos(i * 61)) + ')';
      bg.beginPath();
      bg.arc(x, y, radius, 0, tau);
      bg.fill();
    }
  }
  function fromLetter(s) {
    sparks = [];
    for (const p of field) {
      p.x = s.w * 0.49 * cos(p.p);
      p.y = s.h * 0.48 * sin(p.p);
      p.vx = p.vy = 0;
    }
  }
  function burst(s) {
    const power = 1 + s.combo * 0.09;
    // Assign shorter words to shorter runs. The particles retain the same
    // origin through each repeated impulse and the final return.
    const order = [...words].sort((a, b) => a.w - b.w);
    const targets = [...slots].sort((a, b) => a.width - b.width);
    field = order.map((word, i) => {
      const target = targets[i],
        origin = anchors[(i * 31 + 77) % anchors.length];
      const [x, y] = project(origin, s);
      const old = s.combo ? field[i] : null;
      const a = Math.atan2(target.y, target.x) + 0.69 * sin(i * 4.9);
      const d = (0.26 + 0.23 * (0.5 + 0.5 * cos(i * 2.32))) * power;
      const px = old?.sx ?? x * s.k,
        py = old?.sy ?? y * s.k;
      return {
        word,
        origin,
        target,
        x: px,
        y: py,
        sx: px,
        sy: py,
        vx: (cos(a) * s.w * d - px * 0.66) * 3.9,
        vy: (sin(a) * s.h * d - py * 0.66) * 3.9,
        p: i * 2.39996,
        delay: 0.16 * (1 + cos(i * 3.12)),
      };
    });
    sparks = Array.from({ length: 365 }, (_, i) => {
      const a = i * 2.4,
        r = (0.19 + 0.8 * Math.random() ** 1.7) * hypot(s.w, s.h) * 0.69 * power;
      return {
        x: cos(a) * r,
        y: sin(a) * r,
        s: 0.45 + Math.random() ** 3 * 1.9,
        life: 0.6 + Math.random() * 1.9,
      };
    });
  }
  function step(s, dt) {
    const { pointer: m, w, h } = s;
    const damp = exp(-dt * 3.9),
      speed = min(1, hypot(m.vx, m.vy) / 500);
    for (const p of field) {
      const dx = p.x + w / 2 - m.x,
        dy = p.y + h / 2 - m.y;
      const wake = speed * exp(-(dx * dx + dy * dy) / 19000);
      const t = p.p + s.time;
      p.vx = (p.vx + dt * (sin(t) * 56 + wake * (m.vx - 6 * dy))) * damp;
      p.vy = (p.vy + dt * (cos(t) * 61 + wake * (m.vy + 6 * dx))) * damp;
      p.x += dt * p.vx;
      p.y += dt * p.vy;
    }
  }
  function draw(s, dt) {
    const { w, h, dpr, age: t, back, opening } = s;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!isFinite(t)) return;
    g.translate(w / 2, h / 2);
    if (t < 2.4) {
      carry += dt;
      while (carry > 1 / 90) {
        step(s, 1 / 90);
        carry -= 1 / 90;
      }
    }
    const size = mailScale(w, h);
    if (!opening && t < 3.12 && !s.returningFromLetter) petals.burst(s);
    if (opening) petals.release(s, size);
    if (opening > 2.29) return;
    const hinge = PI * 0.96 * smooth((opening - 0.21) / 0.78);
    const seal = smooth(opening / 0.56);
    if (t < 2.55 && !s.returningFromLetter) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const p of sparks) {
        const a = t / p.life;
        if (a >= 1) continue;
        const r = 1 - exp(-t * 3.5),
          tail = 0.17 * exp(-t * 5);
        g.globalAlpha = (1 - a) ** 1.5 * (1 - back);
        g.strokeStyle = p.s > 1.6 ? '#ffcee7' : '#ff388b';
        g.lineWidth = p.s;
        g.beginPath();
        g.moveTo(p.x * r, p.y * r + t * t * 17);
        g.lineTo(p.x * (r - tail), p.y * (r - tail) + t * t * 17 + 1.3);
        g.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const a = min(1, max(0, (t - i * 0.1) / 0.85));
        if (!a || a === 1) continue;
        g.strokeStyle = '#ff7eb5';
        g.lineWidth = 1.5;
        g.globalAlpha = (1 - a) ** 3;
        g.beginPath();
        g.arc(0, 0, hypot(w, h) * (0.05 + 0.49 * (1 - (1 - a) ** 2)), 0, tau);
        g.stroke();
      }
      g.restore();
    }

    const twist = back * (1 - back) * 3.7;
    const vanish = s.returningFromLetter ? smooth(t / 0.38) : 1;
    g.imageSmoothingQuality = 'medium';
    for (const p of field) {
      const { target: q, word } = p;
      const settle = s.returningFromLetter ? 0 : smooth((t - 0.65 - p.delay) / 1.46);
      const turn = sin(p.p) * 0.74 * settle * (1 - settle) * 4;
      const mx = lerp(p.x * cos(turn) - p.y * sin(turn), q.x * size, settle);
      const my = lerp(p.y * cos(turn) + p.x * sin(turn), (q.y - 26) * size, settle);
      const [ox, oy] = project(p.origin, s);
      let x = (p.sx = lerp(mx * cos(twist) - my * sin(twist), ox * s.k, back));
      let y = (p.sy = lerp(my * cos(twist) + mx * sin(twist), oy * s.k, back));
      let a = lerp(0.33 * sin(p.p + t), q.angle, settle);
      const textSize = min(18, max(11, size * 15));
      let sx = lerp(textSize / 22, (q.width * size) / word.w, settle);
      let sy = lerp(textSize / 22, (q.size * size) / 22, settle);
      let fade = 1,
        highlight = 0;
      if (opening) {
        // The seal lifts first. Project the upper fold around its hinge
        // before separating the phrases along two outward arcs.
        if (q.seal) {
          const scale = 1 + seal * 0.85;
          x *= scale;
          y = (y + 6 * size) * scale - (6 + 126 * seal) * size;
          sx *= scale;
          sy *= scale;
          fade = 1 - smooth((opening - 0.28) / 0.28);
        } else {
          if (q.flap) {
            const z = (q.y + 126) * sin(hinge);
            const perspective = 540 / (540 - z);
            x *= perspective;
            y = (-152 + (q.y + 126) * cos(hinge) * perspective) * size;
            a = Math.atan2(sin(q.angle) * cos(hinge), cos(q.angle));
            sx *= perspective;
            sy *= perspective * max(0.08, abs(cos(hinge)));
            highlight = sin(hinge) * 5;
          }
          const u = smooth((opening - 0.69 - p.delay - (q.y + 126) * 0.00068) / 1.08);
          const side = Math.sign(q.x) || Math.sign(sin(p.p));
          x += side * u * min(w * 0.51, 570) * (1 + 0.15 * sin(p.p));
          y += h * (u * u * 0.61 - u * (0.76 + 0.32 * cos(p.p)));
          a += side * u * (1.2 + sin(p.p));
          fade = 1 - smooth(u * 1.22);
          highlight += 6 * u;
        }
      }
      const tone = min(8, Math.round(lerp(5 + 2 * sin(p.p), q.tone, settle) + highlight));
      g.globalAlpha =
        fade *
        vanish *
        (1 - smooth((back - 0.5) * 2)) *
        lerp(0.59 + 0.36 * cos(p.p), q.tone >= 6 ? 1 : 0.63, settle);
      g.setTransform(
        cos(a) * sx * dpr,
        sin(a) * sx * dpr,
        -sin(a) * sy * dpr,
        cos(a) * sy * dpr,
        (w / 2 + x) * dpr,
        (h / 2 + y) * dpr,
      );
      g.drawImage(sheets[tone], word.x, word.y, word.w, 44, -word.w / 2, -22, word.w, 44);
    }
    g.globalAlpha = 1;
  }
  return { backdrop, burst, draw, fromLetter };
}
