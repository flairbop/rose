import { translations } from './words.js';
import { project } from './heart.js';
const { min, max, cos, sin, hypot, exp, random, PI, abs } = Math;
const tau = PI * 2,
  clamp = (x) => min(1, max(0, x)),
  lerp = (x, y, t) => x + (y - x) * t;
export const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const colors = ['#ff258a', '#ff5fa6', '#ffa2ce', '#ffcee1', '#fff2f8'];
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
function sprite(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d'),
    gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([p, color]) => gr.addColorStop(p, color));
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}
const glow = sprite([
  [0, '#fff2f9'],
  [0.05, '#ff9fc9ed'],
  [0.18, '#ff208b9e'],
  [0.55, '#ed006332'],
  [1, '#ec006000'],
]);
const haze = sprite([
  [0, '#96003b'],
  [0.5, '#400322ac'],
  [1, '#2b051800'],
]);
const petalPath = new Path2D('M0 12C-4 6 -17 -5 -7 -11 Q-2 -13 0 -8 Q8 -13 9 -5 Q10 4 0 12');
function bloom(g, x, y, r, h, a, img = glow) {
  if (a <= 0) return;
  g.globalAlpha = clamp(a);
  g.drawImage(img, x - r, y - h, r * 2, h * 2);
}
function glint(g, x, y, r, a) {
  bloom(g, x, y, r * 3, r * 3, a);
  g.globalAlpha = clamp(a);
  g.fillStyle = '#ffdbed';
  g.beginPath();
  g.moveTo(x - r, y);
  g.quadraticCurveTo(x, y, x, y - 1.5 * r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.quadraticCurveTo(x, y, x, y + r * 1.5);
  g.quadraticCurveTo(x, y, x - r, y);
  g.fill();
}
export function effects(sky, light) {
  const bg = sky.getContext('2d', { alpha: false }),
    g = light.getContext('2d');
  const dust = times(775, () => ({
    a: tau * random(),
    r: 145 + random() ** 1.7 * 560,
    p: random() * tau,
    s: 0.42 + random() ** 5 * 1.85,
  }));
  let words = [],
    embers = [],
    petals = [],
    rings = [],
    carry = 0;
  function backdrop(s) {
    const { w, h, k, dpr, time: t, beat, solid, yaw } = s;
    bg.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.globalAlpha = 1;
    bg.fillStyle = '#000';
    bg.fillRect(0, 0, w, h);
    bg.translate(w / 2, h / 2);
    bloom(bg, 0, 0, k * 493, k * 482, 0.56 + beat * 0.09, haze);
    bg.scale(k, k);
    bloom(bg, 0, 32, 321, 387, solid * (0.34 + beat * 0.12), haze);
    const x = -69 * cos(yaw) + 18 * sin(yaw);
    bloom(bg, x, 344, 230 + beat * 32, 36 + beat * 7, solid * 0.48);
    bloom(bg, x, 344, 154 + beat * 16, 7 + beat * 3, solid * 0.63);
    for (const p of dust) {
      const a = p.a + 0.014 * t + sin(t * 0.22 + p.p) * 0.038;
      const x = p.r * cos(a) * 1.12,
        y = p.r * sin(a) + 8 * cos(p.p + t * 0.62);
      const alpha = (0.54 + 0.46 * sin(p.p + t * 1.6)) * (1 - smooth((p.r - 190) / 475));
      bg.globalAlpha = alpha * 0.8;
      bg.fillStyle = '#ff74b2';
      bg.fillRect(x, y, p.s, p.s);
      if (p.s > 1.47) bloom(bg, x, y, p.s * 4, p.s * 4, alpha * 0.54);
      if (p.s > 2.17) glint(bg, x, y, 4.2, alpha * 0.72);
    }
  }
  function burst(s, anchors) {
    const { w, h, k, combo } = s,
      force = 1 + combo * 0.16;
    const r0 = min(w * 0.39, h * 0.31);
    // Golden-angle sampling keeps messages distributed at different depths.
    words = translations.map(([, text], i) => {
      const origin = anchors[(i * 29) % anchors.length];
      const [x, y] = project(origin, s),
        old = words[i];
      const a = i * 2.399963 + random() * 0.19;
      const r = 0.34 + 0.66 * Math.sqrt((i + 0.5) / 150);
      const tx = cos(a) * r * 0.49,
        ty = sin(a) * r * 0.49;
      const depth = 0.28 + 0.72 * random() ** 1.7;
      const speed = (0.75 + random() * 0.62) * force;
      const px = old?.sx ?? x * k,
        py = old?.sy ?? y * k;
      return {
        text,
        origin,
        tx,
        ty,
        p: random() * tau,
        depth,
        x: px,
        y: py,
        sx: px,
        sy: py,
        size: max(10, min(18, r0 * 0.078)) * (0.61 + depth * 0.55),
        vx: (tx * w - px) * speed * 4.4,
        vy: (ty * h - py) * speed * 4.4,
        color: colors[min(4, Math.floor(random() * 5 + combo * 0.32))],
      };
    });
    embers = times(1400, (i) => {
      const a = random() * tau,
        r = (0.12 + random() ** 1.8) * hypot(w, h) * 0.78 * force;
      const [x, y] = project(anchors[i % anchors.length], s);
      return {
        a,
        r,
        x: x * k,
        y: y * k,
        life: 0.62 + random() ** 1.26 * 3.1,
        spin: (random() - 0.5) * 0.96,
        size: 0.45 + random() ** 3 * 2.6,
      };
    });
    petals = times(74, () => ({
      a: random() * tau,
      z: random(),
      p: random() * tau,
      v: random() * 0.8 + 0.26,
    }));
    rings = times(4, (i) => ({
      a: (random() - 0.5) * 2,
      f: i === 0 ? 1 : 0.3 + random() * 0.42,
      delay: i * 0.067,
    }));
  }
  function step(s, dt) {
    const { age, pointer: m, w, h } = s;
    const speed = min(1, hypot(m.vx, m.vy) / 470),
      radius = min(208, w * 0.38);
    const drag = exp(-dt * (age < 1 ? 5.4 : 1.93));
    for (let i = 0; i < words.length; i++) {
      const p = words[i],
        dx = p.x - m.x + w / 2,
        dy = p.y - m.y + h / 2;
      const wake = speed * exp(-(dx * dx + dy * dy) / (radius * radius));
      const wave = p.p + s.time * 0.8,
        spring = age < 1 ? 8 : 1.37;
      const boundaryX = max(0, abs(p.x) - w * 0.43),
        boundaryY = max(0, abs(p.y) - h * 0.46);
      let fx = (p.tx * w - p.x) * spring + 33 * sin(wave + p.y * 0.008) - Math.sign(p.x) * boundaryX * 14;
      let fy =
        (p.ty * h - p.y) * spring + 28 * cos(wave * 0.83 - p.x * 0.01) - Math.sign(p.y) * boundaryY * 14;
      fx += wake * (m.vx * 0.75 - 7 * dy + 3 * dx);
      fy += wake * (m.vy * 0.75 + 7 * dx + 3 * dy);
      // A soft exclusion ellipse clears space for the seal.
      const rx = min(w * 0.4, 211),
        ry = min(h * 0.28, 198);
      const near = 1 - smooth((hypot(p.x / rx, p.y / ry) - 0.86) * 2);
      fx += p.x * near * 9;
      fy += p.y * near * 9;
      for (let j = 0; j < i; j++) {
        const q = words[j],
          dy = p.y - q.y,
          gap = (p.size + q.size) * 0.64;
        if (abs(dy) > gap || abs(p.x - q.x) > (p.size + q.size) * 2.65) continue;
        const impulse = (gap - abs(dy)) * (dy < 0 ? -1 : 1) * dt * 15;
        p.vy += impulse;
        q.vy -= impulse;
      }
      p.vx = (p.vx + fx * dt) * drag;
      p.vy = (p.vy + fy * dt) * drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  function effectsLayer(s, dt, anchors) {
    const { w, h, dpr, age: t, back, k, time } = s;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    if (!isFinite(t)) {
      if (!anchors) return;
      // Flecks of light lift off the surface and fade with the ejection wave.
      g.save();
      g.translate(w / 2, h / 2);
      g.scale(k, k);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 165; i++) {
        const a = (time * 0.46 + i * 0.618) % 1;
        const [x, y, z] = project(anchors[(i * 17) % anchors.length], s);
        if (z < 0) continue;
        const r = 1 + a * a * 0.24;
        const alpha = (0.27 + 0.59 * s.eject) * sin(a * PI) ** 1.5;
        const px = x * r + sin(i * 3 + a * 4) * 4,
          py = y * r - a * 13;
        if (i % 8 === 0) glint(g, px, py, 2.2 + 3 * s.eject, alpha);
        else {
          bloom(g, px, py, 5, 5, alpha);
          g.globalAlpha = alpha;
          g.fillStyle = '#ffe1ee';
          g.fillRect(px, py, 1.4, 1.4);
        }
      }
      g.restore();
      return;
    }
    carry += dt;
    while (carry >= 1 / 90) {
      step(s, 1 / 90);
      carry -= 1 / 90;
    }
    g.save();
    g.translate(w / 2, h / 2);
    g.globalCompositeOperation = 'lighter';
    // A slowly turning ribbon of sparks orbits the envelope after the shock wave.
    const orbit = smooth(t * 1.35) * (1 - back) * (s.open ? 0.2 : 1);
    if (orbit > 0) {
      const r = min(w * 0.43, h * 0.39, 254);
      for (let j = 0; j < 188; j++) {
        const a = j * 2.39996 + t * 0.32;
        const offset = 1 + 0.095 * sin(j * 12.4 + t);
        const x = r * offset * cos(a),
          y = r * offset * (0.69 * sin(a) - 0.29 * cos(a));
        const brightness = orbit * (0.46 + 0.42 * sin(t * 2.15 + j * 1.84));
        if (j % 15 === 0) glint(g, x, y, 3.8, brightness);
        else bloom(g, x, y, 4, 4, brightness);
      }
    }
    const size = hypot(w, h);
    if (t < 1.52) {
      const flash = exp(-t * 4.6);
      bloom(g, 0, 0, w, h, flash);
      const edge = g.createRadialGradient(0, 0, 0, 0, 0, size * 0.5);
      edge.addColorStop(0, '#ff007f00');
      edge.addColorStop(1, '#ff218b');
      g.globalAlpha = flash * 0.72;
      g.fillStyle = edge;
      g.fillRect(-w / 2, -h / 2, w, h);
      for (const ring of rings) {
        const a = clamp((t - ring.delay) / 1.19);
        if (!a || a === 1) continue;
        const r = size * (0.015 + 0.56 * (1 - (1 - a) ** 2));
        g.save();
        g.rotate(ring.a);
        g.scale(1, ring.f);
        for (const width of [26, 9, 1.5]) {
          g.lineWidth = width;
          g.globalAlpha = (1 - a) ** 2 * (width === 1.5 ? 0.92 : 0.13);
          g.strokeStyle = width === 1.5 ? '#ffc1e1' : '#ff2c8f';
          g.beginPath();
          g.arc(0, 0, r, 0, tau);
          g.stroke();
        }
        g.restore();
      }
    }
    for (const p of embers) {
      const a = t / p.life;
      if (a >= 1) continue;
      const r = p.r * (1 - exp(-t * 3.85)),
        angle = p.a + p.spin * t;
      const x = r * cos(angle) + p.x * exp(-4 * t),
        y = r * sin(angle) + p.y * exp(-4 * t) + t * t * 18;
      const alpha = (1 - a) ** 1.35;
      if (p.size > 1.22) {
        const tail = exp(-t * 4.8) * p.r * 0.14;
        g.globalAlpha = alpha * 0.64;
        g.strokeStyle = '#ff65af';
        g.lineWidth = p.size * 0.43;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - cos(angle) * tail, y - sin(angle) * tail);
        g.stroke();
        bloom(g, x, y, p.size * 5, p.size * 5, alpha * 0.78);
      }
      if (p.size > 2.95) glint(g, x, y, 8, alpha);
      g.globalAlpha = alpha;
      g.fillStyle = '#fff1fa';
      g.fillRect(x, y, p.size, p.size);
    }
    g.globalCompositeOperation = 'source-over';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const p of words) {
      const [ox, oy] = project(p.origin, s);
      const a = back * (1 - back) * 4;
      const x = (p.sx = lerp(p.x * cos(a) - p.y * sin(a), ox * k, back));
      const y = (p.sy = lerp(p.y * cos(a) + p.x * sin(a), oy * k, back));
      const mask = smooth((hypot(x / min(w * 0.43, 222), y / min(h * 0.33, 202)) - 0.78) * 1.7);
      g.globalAlpha = clamp(
        (0.075 + p.depth ** 2.2 * 0.96) * (s.open ? 0.065 : 0.85) * (1 - smooth((back - 0.42) * 1.85)) * mask,
      );
      g.font = Math.round(p.size * (1 - 0.36 * back)) + 'px Georgia,serif';
      g.fillStyle = p.color;
      g.save();
      g.translate(x, y);
      g.rotate(0.07 * sin(time * 0.84 + p.p) + 0.76 * sin(p.p) * exp(-t * 3) + back * (1 - back) * sin(p.p));
      g.fillText(p.text, 0, 0, w * 0.27);
      g.restore();
    }
    // Petals roll around their long axes while descending through the word cloud.
    const fade = (1 - back) * smooth(t * 3);
    for (const p of petals) {
      const theta = p.a + t * 0.11 * p.v,
        dist = (1 - exp(-t * 3)) * (0.22 + 0.54 * p.z);
      const x = w * dist * cos(theta) + sin(t + p.p) * 14;
      const y = ((h * dist * sin(theta) + t * 24 * p.v + h * 5.04) % (h * 1.12)) - h * 0.56;
      g.save();
      g.translate(x, y);
      g.rotate(theta + t * p.v);
      const scale = (0.19 + p.z ** 2 * 1.19) * min(1, w / 640 + 0.35);
      g.scale(scale, scale * (0.24 + 0.76 * sin(p.p + t * 2)));
      g.globalAlpha = fade * (0.36 + 0.53 * p.z);
      const gradient = g.createLinearGradient(-8, -10, 3, 11);
      gradient.addColorStop(0, '#ffd6e7');
      gradient.addColorStop(0.45, '#ff69aa');
      gradient.addColorStop(1, '#a30755');
      g.fillStyle = gradient;
      g.fill(petalPath);
      g.restore();
    }
    if (s.opening > 0 && s.opening < 2) {
      const a = s.opening / 2;
      for (let i = 0; i < 74; i++) {
        const b = (i * tau) / 74,
          r = (0.47 + 0.56 * smooth(a * 2)) * min(w * 0.59, h * 0.39);
        glint(
          g,
          r * sin(b) ** 3,
          (-r * (13 * cos(b) - 5 * cos(2 * b) - 2 * cos(3 * b) - cos(4 * b))) / 16,
          2 + 3 * sin(i * 4 + time * 4) ** 2,
          sin(PI * a),
        );
      }
    }
    g.restore();
  }
  return { backdrop, burst, effectsLayer };
}
