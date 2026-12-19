import { project } from './heart.js?v=6';
import { smooth } from './effects.js?v=6';
const { PI, min, max, sin, cos, hypot } = Math;

export function revealKey(key, canvas, heart) {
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
  function gleam(x, y, r, alpha) {
    g.globalAlpha = alpha;
    g.drawImage(flare, x - r / 2, y - r / 2, r, r);
  }
  const load = (src) => {
    const image = new Image();
    image.src = 'assets/' + src + '.webp';
    image.decode().catch(() => {});
    return image;
  };
  const plate = load('locket'),
    loop = load('shackle'),
    turn = load('turn7');
  const still = key.querySelector('img');
  let initial;
  function begin() {
    const box = still.getBoundingClientRect();
    const pose = new DOMMatrixReadOnly(getComputedStyle(key).transform);
    initial = {
      x: box.x + box.width / 2 - innerWidth / 2,
      y: box.y + box.height / 2 - innerHeight / 2,
      length: key.offsetHeight * hypot(pose.a, pose.b),
      angle: Math.atan2(pose.b, pose.a),
    };
  }
  function lock(t, w, h) {
    const arrive = smooth((t - 0.09) / 0.75),
      release = smooth((t - 2.48) / 0.63);
    const leave = smooth((t - 3.12) / 0.82);
    const side = min(h * 0.83, w * 1.27);
    const r = side * (0.69 + 0.31 * arrive - 0.38 * leave);
    const hole = -r * 0.019;
    g.save();
    g.globalAlpha = arrive * (1 - leave);
    g.translate(0, r * 0.15 * (1 - arrive) + leave * h * 0.18);
    g.rotate(leave * 0.25);
    if (loop.naturalWidth) {
      // Pivot about the left socket once the right end clears its collar.
      g.save();
      const lift = smooth((t - 2.44) / 0.35);
      g.translate(-0.143 * r, -(0.15 + 0.111 * lift) * r);
      g.rotate(-0.42 * smooth((t - 2.68) / 0.49));
      g.drawImage(loop, -0.357 * r, -0.35 * r, r, r);
      g.restore();
    }
    if (plate.naturalWidth) g.drawImage(plate, -r / 2, -r / 2, r, r);
    g.restore();
    const charge = smooth((t - 1.7) / 0.8) * (1 - leave);
    if (charge) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      gleam(0, hole, side * 0.54, charge * 0.64);
      gleam(0, hole, side * 0.28, charge);
      gleam(0.143 * side, -0.22 * side, side * 0.22, 4 * release * (1 - release));
      g.restore();
    }
    if (t > 2.94) return;
    // Move a single key continuously. The atlas changes the perspective
    // around its tip, with the last 32 views showing the actual twist.
    const travel = smooth(t / 1.42);
    const pitch = smooth((t - 0.34) / 1.08);
    const insert = smooth((t - 1.42) / 0.48);
    const twist = smooth((t - 1.9) / 0.62);
    const frame = pitch * 43 + insert * 20 + twist * 32;
    const angle = initial.angle + (2.49 - initial.angle) * smooth(t / 1.4);
    const length = initial.length + (min(h * 0.41, w * 0.405) - initial.length) * smooth(t / 0.84);
    const swing = sin(PI * travel);
    const x = (initial.x - initial.length * 0.47 * sin(initial.angle)) * (1 - travel) + swing * side * 0.1;
    const y =
      (initial.y + initial.length * 0.47 * cos(initial.angle)) * (1 - travel) +
      hole * travel +
      swing * side * 0.086;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    const visibility = 1 - smooth((t - 2.47) / 0.46);
    const blend = turn.naturalWidth ? smooth((t - 0.12) / 0.22) : 0;
    if (blend < 1 && still.naturalWidth) {
      g.globalAlpha = visibility * (1 - blend);
      g.scale(cos(twist * 1.48), 1 - pitch * 0.5 - insert * 0.17);
      g.drawImage(still, -length * 0.229, -length * 0.97, length * 0.458, length);
    }
    if (blend) {
      const unit = length / (7.3 * 60);
      const paint = (idx, alpha) => {
        g.globalAlpha = visibility * alpha * blend;
        g.drawImage(
          turn,
          (idx % 12) * 216,
          Math.floor(idx / 12) * 468,
          216,
          468,
          -108 * unit,
          -429.33 * unit,
          216 * unit,
          468 * unit,
        );
      };
      const n = Math.floor(frame);
      paint(n, 1);
      if (n < 95 && frame > n) paint(n + 1, frame - n);
    }
    g.restore();
  }
  // A broad moving field of complete, shaped translations. Each phrase
  // settles onto a real surface coordinate of the turning heart.
  const flights = heart.words.map((word, i) => ({
    word,
    anchor: heart.anchors[(i * 43) % heart.anchors.length],
    phase: i * 2.39996,
    delay: 0.5 + 0.5 * sin(i * 91.3),
    depth: ((i * 73) % 150) / 150,
    row: (((i * 53) % 150) + 0.5) / 150,
  }));
  function gather(t, s) {
    const { w, h, k } = s;
    const compact = w < 600;
    for (const p of flights) {
      const { phase, depth, word, row, delay } = p;
      const out = smooth((t - delay * 0.48) / 1.18);
      const back = smooth((t - 1.48 - delay * 0.81) / 1.51);
      if (!out || back === 1) continue;
      const [ax, ay] = project(p.anchor, s);
      const a = phase + t * 0.57;
      const stride = compact ? 6 : 3;
      const foreground = word.id % stride === 0;
      const rowId = Math.floor(word.id / stride);
      const column = rowId % (compact ? 3 : 6);
      const columns = compact ? 3 : 6;
      const u = foreground
        ? ((column + 0.5) / columns - 0.5) * w + sin(a) * w * 0.024
        : (depth - 0.5) * w * 0.98 + sin(a) * w * 0.076;
      const v = foreground
        ? (Math.floor(rowId / columns) - 4) * h * 0.089 + cos(a) * h * 0.022
        : (row - 0.5) * h * 0.83 + cos(a) * h * 0.058;
      const bend = sin(back * PI) * (0.66 + 0.27 * cos(phase));
      const x = (u * cos(bend) - v * sin(bend)) * out * (1 - back) + ax * k * back;
      const y = (v * cos(bend) + u * sin(bend)) * out * (1 - back) + ay * k * back;

      const alpha =
        (foreground ? 0.98 : 0.1 + 0.17 * delay) * smooth(out * 2) * (1 - smooth((back - 0.67) / 0.33));
      const size =
        (foreground ? min(23, max(14, w * 0.016), (((w * 0.84) / columns) * 22) / word.w) : 10 + delay * 5) *
          (1 - back) +
        8 * k * back;
      g.save();
      g.translate(x, y);
      g.rotate(sin(a) * 0.18 + back * sin(phase) * 0.8);
      g.scale(size / 22, size / 22);
      g.globalAlpha = alpha;
      g.drawImage(heart.sheets[foreground ? 8 : 4], word.x, word.y, word.w, 44, -word.w / 2, -22, word.w, 44);
      g.restore();
    }
  }
  function draw(t, s) {
    const { w, h } = s;
    const d = min(1.7, s.dpr);
    canvas.hidden = false;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    g.setTransform(d, 0, 0, d, canvas.width / 2, canvas.height / 2);
    g.clearRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2);
    if (t < 3.95) lock(t, w, h);
    if (t > 2.96) gather(t - 2.96, s);
  }
  return {
    begin,
    draw,
    end() {
      canvas.hidden = true;
      key.style.removeProperty('--near');
    },
  };
}
