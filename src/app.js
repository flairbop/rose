import { buildHeart } from './heart.js';
import { effects, smooth } from './effects.js';
import { soundtrack } from './audio.js';
import { makeLetter } from './letter.js';

const $ = (id) => document.getElementById(id);
let canvas = $('heart');
const stage = $('stage'),
  mail = $('envelope'),
  letter = $('letter'),
  cursor = $('cursor');
const sound = soundtrack($('sound'));
const fx = effects($('sky'), $('light'));
const { min, max, abs, cos, sin, exp, hypot } = Math;
const m = { x: 0, y: 0, cx: 0, cy: 0, vx: 0, vy: 0, scale: 1 };
const s = {
  time: 0,
  phase: 0,
  yaw: -0.12,
  pitch: 0.045,
  beat: 0,
  atrial: 0,
  eject: 0,
  age: Infinity,
  combo: 0,
  solid: 1,
  back: 0,
  open: false,
  opening: 0,
  pointer: m,
};
let heart,
  last = performance.now(),
  turn = 0,
  tilt = 0,
  spin = 0,
  roll = 0;
let waiting = false,
  returning = false,
  elapsed = 0,
  dragged = false,
  travel = 0;
const fingers = new Map();
function resize() {
  s.w = innerWidth;
  s.h = innerHeight;
  s.k = min(s.w / 519, s.h / 807);
  s.dpr = devicePixelRatio || 1;
  for (const c of [$('sky'), $('light')]) {
    c.width = Math.round(s.w * s.dpr);
    c.height = Math.round(s.h * s.dpr);
  }
  const w = s.k * 540,
    h = s.k * 720;
  canvas.width = Math.round(w * s.dpr);
  canvas.height = Math.round(h * s.dpr);
  canvas.style.width = Math.round(w) + 'px';
  canvas.style.height = Math.round(h) + 'px';
}
resize();
window.addEventListener('resize', resize);
const active = () => isFinite(s.age);
const hit = (x, y) =>
  ((x - s.w / 2) / (s.k * 216)) ** 2 + ((y - s.h / 2) / (s.k * 337)) ** 2 < 1 ||
  (abs(x - s.w / 2) < s.k * 160 && abs(y - s.h / 2 + 142 * s.k) < 110 * s.k);
function reveal() {
  if (s.open) return;
  sound.unlock();
  if (!heart) {
    waiting = true;
    return;
  }
  sound.chime([392, 587.33, 739.99, 880, 1174.66], 0.058);
  s.combo = active() ? min(6, s.combo + 1) : 0;
  s.age = 0;
  s.back = 0;
  returning = false;
  fx.burst(s, heart.anchors);
  if (mail.hidden) {
    mail.hidden = false;
    mail.classList.remove('open');
    if (document.activeElement === canvas) mail.focus({ preventScroll: true });
  }
}
function close() {
  if (!active() || returning) return;
  letter.hidden = true;
  mail.hidden = true;
  s.open = false;
  s.opening = 0;
  returning = true;
  elapsed = 0;
  canvas.focus({ preventScroll: true });
}
mail.onclick = () => {
  if (s.open) return;
  sound.unlock();
  sound.chime([329.63, 493.88, 659.25, 783.99, 987.77, 1318.51], 0.066);
  s.open = true;
  s.opening = 0.001;
  mail.classList.add('open');
};
$('return').onclick = close;
$('save').onclick = () => sound.chime([659.25, 987.77, 1318.51], 0.045);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close();
  if (e.target.closest('a,button')) return;
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (!e.repeat) {
      if (active() && !mail.hidden) mail.click();
      else reveal();
    }
  }
  if (e.key === 'ArrowLeft') turn -= 0.28;
  if (e.key === 'ArrowRight') turn += 0.28;
  if (e.key === 'ArrowUp') tilt += 0.18;
  if (e.key === 'ArrowDown') tilt -= 0.18;
});
const clampTilt = (x) => max(-1.17, min(1.17, x));
function steer(dx, dy, dt) {
  const k = max(95, 164 * s.k);
  turn += dx / k;
  tilt -= dy / k;
  spin = max(-3, min(3, dx / k / dt));
  roll = max(-1.8, min(1.8, -dy / k / dt));
}
stage.addEventListener(
  'wheel',
  (e) => {
    if (e.ctrlKey || active()) return;
    e.preventDefault();
    const f = e.deltaMode === 1 ? 12 : 1;
    turn += e.deltaX * 0.004 * f;
    tilt -= e.deltaY * 0.0035 * f;
  },
  { passive: false },
);
stage.onpointerdown = (e) => {
  if (e.target.closest('button,a,#letter') || e.button !== 0) return;
  sound.unlock();
  if (!fingers.size) {
    dragged = false;
    travel = 0;
    spin = roll = 0;
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp });
  if (fingers.size > 1) dragged = true;
  stage.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') {
    m.x = e.clientX;
    m.y = e.clientY;
    m.vx = m.vy = 0;
  }
};
stage.onpointermove = (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = (e.clientX - f.x) / fingers.size,
    dy = (e.clientY - f.y) / fingers.size;
  const dt = max(0.008, (e.timeStamp - f.t) / 1000);
  f.x = e.clientX;
  f.y = e.clientY;
  f.t = e.timeStamp;
  travel += hypot(dx, dy);
  if (travel > 6) dragged = true;
  if (dragged && !active()) steer(dx, dy, dt);
};
stage.onpointerup = (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  if (e.pointerType === 'touch') sound.unlock();
  fingers.delete(e.pointerId);
  if (!fingers.size && !dragged && (hit(e.clientX, e.clientY) || active())) reveal();
};
stage.onpointercancel = stage.onlostpointercapture = (e) => {
  fingers.delete(e.pointerId);
};
function hideCursor() {
  cursor.hidden = true;
  document.body.classList.remove('mouse');
}
window.addEventListener('blur', () => {
  hideCursor();
  fingers.clear();
});
document.documentElement.addEventListener('pointerleave', hideCursor);
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') hideCursor();
});
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && cursor.hidden) {
    m.cx = m.x = e.clientX;
    m.cy = m.y = e.clientY;
    cursor.hidden = false;
    document.body.classList.add('mouse');
  }
  m.vx = min(1600, max(-1600, m.vx + (e.clientX - m.x) * 8));
  m.vy = min(1600, max(-1600, m.vy + (e.clientY - m.y) * 8));
  m.x = e.clientX;
  m.y = e.clientY;
  m.hot = !!e.target.closest('button,a');
});
function follow(dt) {
  m.vx *= exp(-dt * 8);
  m.vy *= exp(-dt * 8);
  if (cursor.hidden) return;
  const catchup = 1 - exp(-dt * (25 + min(40, hypot(m.cx - m.x, m.cy - m.y) * 0.13)));
  m.cx += (m.x - m.cx) * catchup;
  m.cy += (m.y - m.cy) * catchup;
  const hot = m.hot || (!active() && hit(m.x, m.y));
  m.scale += ((hot ? 1.18 + s.beat * 0.19 : 0.84) - m.scale) * (1 - exp(-dt * 15));
  cursor.style.opacity = s.open && !m.hot ? 0.17 : 1;
  cursor.style.transform =
    'translate3d(' + (m.cx - 10.5) + 'px,' + (m.cy - 10.5) + 'px,0) scale(' + m.scale + ')';
}
function frame(now) {
  const dt = min(0.18, max(0.001, (now - last) / 1000));
  last = now;
  if (s.dpr !== devicePixelRatio) resize();
  s.time += dt;
  if (active()) {
    s.age += dt;
    if (s.open) {
      s.opening += dt;
      if (s.opening > 0.52 && letter.hidden) {
        letter.hidden = false;
        $('return').focus({ preventScroll: true });
      }
      if (s.opening > 1) mail.hidden = true;
    }
    if (returning) {
      elapsed += dt;
      s.back = smooth(elapsed / 1.85);
      if (s.back >= 1) {
        s.age = Infinity;
        s.combo = 0;
        returning = false;
      }
    }
  }
  s.solid = active() ? max(1 - smooth(s.age / 0.34), smooth((s.back - 0.53) / 0.47)) : 1;
  const bpm = 69 + s.combo * 11;
  s.phase = sound.update(bpm, (s.phase + (dt * bpm) / 60) % 1);
  const pulse = (center, width) => exp(-(((s.phase - center) / width) ** 2));
  s.atrial = pulse(0.105, 0.064);
  s.beat = pulse(0.315, 0.09) + 0.18 * pulse(0.49, 0.082);
  s.eject = pulse(0.409, 0.112);

  $('sound').style.setProperty('--beat', 0.78 + 0.52 * s.beat);
  if (!fingers.size) {
    turn += (spin + 0.057) * dt;
    tilt += roll * dt;
    spin *= exp(-dt * 5.8);
    roll *= exp(-dt * 6.4);
    s.pitch *= exp(-dt * 0.17);
  }
  const followRate = 1 - exp(-dt * 18);
  s.yaw += turn * followRate;
  s.pitch = clampTilt(s.pitch + tilt * followRate);
  turn *= 1 - followRate;
  tilt *= 1 - followRate;
  const kick = s.combo * 2 * exp(-s.age * 6);
  stage.style.transform =
    kick > 0.08 ? 'translate(' + kick * sin(now * 0.12) + 'px,' + kick * cos(now * 0.097) + 'px)' : 'none';
  fx.backdrop(s);
  if (heart && s.solid > 0.001) heart.draw(s);
  canvas.style.opacity = s.solid;
  canvas.style.transform = 'scale(' + (1 + (1 - s.solid) * 0.17) + ')';
  fx.effectsLayer(s, dt, heart?.anchors);
  follow(dt);
  requestAnimationFrame(frame);
}
canvas.addEventListener('webglcontextrestored', () => {
  heart = buildHeart(canvas, texture);
});
const texture = new Image();
texture.src = 'assets/myocardium.png';
requestAnimationFrame(frame);
texture
  .decode()
  .then(() => {
    heart = buildHeart(canvas, texture);
  })
  .catch((error) => {
    console.warn('Using software rendering', error);
    // A canvas with a WebGL context cannot also create a 2D context.
    const replacement = canvas.cloneNode();
    canvas.replaceWith(replacement);
    canvas = replacement;
    heart = buildHeart(canvas, null);
  })
  .then(() => {
    if (waiting) reveal();
  });
makeLetter();
