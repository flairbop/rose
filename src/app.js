import { handwriting, embers } from './ink.js?v=6';
import { constellation } from './constellation.js?v=6';
import { roseLock } from './lock.js?v=6';
import { revealKey } from './reveal.js?v=6';
import { paintSilk } from './silk.js?v=6';
import { buildHeart } from './heart.js?v=6';
import { effects, smooth, mailScale } from './effects.js?v=6';
import { soundtrack } from './audio.js?v=6';
import { prepareLetter } from './letter.js?v=6';

const $ = (id) => document.getElementById(id);
const stage = $('stage'),
  canvas = $('heart'),
  mail = $('envelope'),
  letter = $('letter'),
  floor = $('floor');
const sky = $('sky'),
  light = $('light');
const intro = $('intro'),
  home = $('home'),
  aura = $('aura');
const paintScene = constellation($('constellation'));
function decorate(show) {
  for (const name of ['constellation', 'stationery', 'seal']) $(name).classList.toggle('show', show);
}
const sound = soundtrack($('sound'));
const heart = buildHeart(canvas);
const fx = effects(sky, light, heart);
prepareLetter();
const { min, max, abs, cos, sin, exp, hypot } = Math;
const m = { x: 0, y: 0, vx: 0, vy: 0 };
const s = {
  time: 0,
  phase: 0,
  yaw: -0.15,
  pitch: 0.035,
  beat: 0,
  atrial: 0,
  eject: 0,
  age: Infinity,
  combo: 0,
  back: 0,
  opening: 0,
  unlock: 0,
  pointer: m,
};
let last = performance.now(),
  turn = 0,
  tilt = 0,
  spin = 0,
  roll = 0;
let mode = 'game',
  elapsed = 0,
  dragged = false,
  travel = 0,
  request = 0;
const fingers = new Map();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ink = handwriting($('poem'), reduced);
embers($('poem'));
const key = $('jewel'),
  game = $('game');
const path = revealKey(key, $('trail'), heart);
const resetGame = roseLock(reduced, (keyboard) => {
  mode = 'intro';
  game.hidden = true;
  key.hidden = false;
  if (keyboard) key.focus({ preventScroll: true });
});
function resize() {
  s.w = innerWidth;
  s.h = innerHeight;
  s.k = min(s.w / 519, s.h / 807);
  s.dpr = min(devicePixelRatio || 1, 1.7);
  for (const c of [sky, light]) {
    c.width = Math.round(s.w * s.dpr);
    c.height = Math.round(s.h * s.dpr);
  }
  const w = s.k * 540,
    h = s.k * 720;
  canvas.width = Math.round(w * s.dpr);
  canvas.height = Math.round(h * s.dpr);
  canvas.style.width = Math.round(w) + 'px';
  canvas.style.height = Math.round(h) + 'px';
  stage.style.setProperty('--mail', mailScale(s.w, s.h));
  stage.style.setProperty('--k', s.k);
  fx.backdrop(s);
  if (mode === 'ready' || mode === 'scatter') paintScene(s);
  if (!intro.hidden) paintSilk($('silk'));
  if (mode === 'ready') fx.draw(s, 0);
}
resize();
window.addEventListener('resize', resize);
function unlock() {
  if (mode !== 'intro') return;
  mode = 'unlocking';
  elapsed = 0;
  // Start from the current pose even if she touches the key as it appears.
  path.begin();
  intro.classList.add('depart');
  intro.inert = true;
  canvas.hidden = floor.hidden = false;
  canvas.style.opacity = floor.style.opacity = 0;
  wake();
}
function restart(play = false) {
  ink.finish();
  decorate(false);
  path.end();
  aura.classList.remove('alive');
  cancelAnimationFrame(request);
  request = 0;
  fingers.clear();
  mode = play ? 'game' : 'intro';
  turn = tilt = spin = roll = s.unlock = s.back = s.opening = s.combo = 0;
  s.age = Infinity;
  s.yaw = -0.15;
  s.pitch = 0.035;
  canvas.hidden = floor.hidden = mail.hidden = letter.hidden = light.hidden = true;
  canvas.tabIndex = -1;
  intro.hidden = intro.inert = false;
  intro.classList.remove('depart');
  home.disabled = true;
  paintSilk($('silk'));
  if (play) {
    resetGame();
    key.hidden = true;
    game.hidden = false;
  } else key.focus({ preventScroll: true });
}
key.onclick = unlock;
home.onclick = () => restart(true);
function reveal() {
  if (mode !== 'heart' && mode !== 'scatter') return;
  aura.classList.remove('alive');
  s.combo = mode === 'scatter' ? min(5, s.combo + 1) : 0;
  s.returningFromLetter = false;
  s.age = reduced.matches ? 4 : 0;
  s.back = 0;
  if (mode !== 'scatter') paintScene(s);
  decorate(false);
  mode = 'scatter';
  fx.burst(s);
  canvas.tabIndex = -1;
}
function open() {
  if (mode !== 'ready') return;
  decorate(false);
  mode = 'opening';
  s.opening = reduced.matches ? 7 : 0.001;

  mail.hidden = true;
  letter.hidden = false;
  ink.play();
  wake();
  letter.scrollTop = 0;
  $('poem').focus({ preventScroll: true });
}
function close() {
  ink.finish();
  if (mode === 'game' || mode === 'intro' || mode === 'return') return;
  if (mode === 'heart' || mode === 'unlocking') return restart();
  decorate(false);
  letter.hidden = mail.hidden = true;

  const read = mode === 'letter' || mode === 'opening';
  s.opening = 0;
  mode = 'return';
  elapsed = 0;
  // When leaving the poem the words start at its edges instead of flashing the envelope again.
  s.returningFromLetter = read;
  if (read) {
    s.age = 0;
    fx.fromLetter(s);
  }
  canvas.removeAttribute('aria-hidden');
  canvas.tabIndex = 0;
  canvas.focus({ preventScroll: true });
  wake();
}
// A synthesized activation from assistive technology has no pointer event.
canvas.onclick = (event) => {
  if (!event.detail && mode === 'heart') reveal();
};
mail.onclick = open;
$('return').onclick = close;
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    close();
    return;
  }
  if (e.target.closest('button,a') || mode === 'letter' || mode === 'opening') return;
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (!e.repeat) {
      if (mode === 'intro') unlock();
      else if (mode === 'ready') open();
      else reveal();
    }
  }
  if (mode !== 'heart') return;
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
    if (e.ctrlKey || mode === 'letter') return;
    if (mode === 'ready' && e.deltaY > 12) {
      open();
      return;
    }
    if (mode !== 'heart') return;
    e.preventDefault();
    const f = e.deltaMode === 1 ? 12 : 1;
    turn += e.deltaX * 0.004 * f;
    tilt -= e.deltaY * 0.0035 * f;
  },
  { passive: false },
);
stage.onpointerdown = (e) => {
  if (
    mode === 'game' ||
    mode === 'intro' ||
    mode === 'unlocking' ||
    e.target.closest('#letter') ||
    e.button !== 0 ||
    mode === 'opening'
  )
    return;
  if (!fingers.size) {
    dragged = false;
    travel = 0;
    spin = roll = 0;
  }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, startY: e.clientY, t: e.timeStamp, mode });
  if (fingers.size > 1) dragged = true;
  if (!e.target.closest('button')) stage.setPointerCapture(e.pointerId);
  if (e.pointerType === 'touch') {
    m.x = e.clientX;
    m.y = e.clientY;
    m.vx = m.vy = 0;
  }
};
stage.onpointermove = (e) => {
  if (mode === 'heart' && e.pointerType !== 'touch') {
    const r = hypot((e.clientX - s.w / 2) / (220 * s.k), (e.clientY - s.h / 2) / (330 * s.k));
    aura.style.setProperty('--warm', smooth(1.64 - r));
  }
  if (mode === 'scatter') {
    m.vx = min(1500, max(-1500, m.vx + (e.clientX - m.x) * 8));
    m.vy = min(1500, max(-1500, m.vy + (e.clientY - m.y) * 8));
  }
  m.x = e.clientX;
  m.y = e.clientY;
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
  if (dragged && mode === 'heart') steer(dx, dy, dt);
};
stage.onpointerleave = (e) => {
  if (e.pointerType !== 'touch') aura.style.setProperty('--warm', 0);
};
stage.onpointerup = (e) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  if (fingers.size || mode !== f.mode) return;
  if (mode === 'ready' && f.startY - e.clientY > 32) {
    open();
    return;
  }
  if (dragged || e.target.closest('button')) return;
  const x = (e.clientX - s.w / 2) / s.k,
    y = (e.clientY - s.h / 2) / s.k;
  const hit = (x / 218) ** 2 + (y / 340) ** 2 < 1 || (abs(x) < 164 && abs(y + 142) < 110);
  if (mode === 'scatter' || (mode === 'heart' && hit)) reveal();
};
stage.onpointercancel = stage.onlostpointercapture = (e) => fingers.delete(e.pointerId);
window.addEventListener('blur', () => fingers.clear());
function wake() {
  if (!request && !document.hidden) {
    last = performance.now();
    request = requestAnimationFrame(frame);
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(request);
    request = 0;
  } else if (!['letter', 'intro', 'game'].includes(mode)) wake();
});
function frame(now) {
  request = 0;
  // Keep the reveal aligned with the CSS verses through missed frames.
  // Limit physics separately so a late frame cannot fling the words.
  const delta = max(0.001, (now - last) / 1000);
  const dt = min(0.1, delta);
  last = now;
  s.time += dt;
  if (mode === 'unlocking') {
    elapsed += delta;

    if (elapsed > 3.62) intro.hidden = true;
    s.unlock = reduced.matches ? 1 : smooth((elapsed - 4.95) / 1.87);
    if (s.unlock === 1) {
      intro.hidden = true;
      path.end();
      mode = 'heart';
      home.disabled = false;
      aura.style.removeProperty('--warm');
      aura.classList.add('alive');
      canvas.removeAttribute('aria-hidden');
      canvas.tabIndex = 0;
      canvas.focus({ preventScroll: true });
    }
  } else if (mode !== 'heart') {
    s.age += dt;
    if (mode === 'scatter' && s.age > 1.46 && !$('constellation').classList.contains('show')) decorate(true);
    if (mode === 'scatter' && s.age > 2.45) {
      mode = 'ready';
      mail.hidden = false;
      if (document.activeElement === canvas) mail.focus({ preventScroll: true });
      canvas.setAttribute('aria-hidden', 'true');
    }
    if (mode === 'opening') {
      s.opening += delta;
      if (s.opening >= 6.34) {
        mode = 'letter';
        light.hidden = true;
        return;
      }
    }
    if (mode === 'return') {
      elapsed += dt;
      s.back = reduced.matches ? 1 : smooth(elapsed / 1.38);
      if (s.back >= 1) {
        s.age = Infinity;
        s.combo = 0;
        aura.style.removeProperty('--warm');
        aura.classList.add('alive');
        mode = 'heart';
      }
    }
  }
  const solid =
    mode === 'unlocking'
      ? smooth(s.unlock * 4)
      : mode === 'heart'
        ? 1
        : max(s.returningFromLetter ? 0 : 1 - smooth(s.age / 0.3), smooth((s.back - 0.56) / 0.44));
  const bpm = 64 + s.combo * 8;
  s.phase = sound.phase((s.phase + (dt * bpm) / 60) % 1);
  const pulse = (center, width) => exp(-(((s.phase - center) / width) ** 2));
  const motion = reduced.matches ? 0.25 : 1;
  s.atrial = pulse(0.105, 0.064) * motion;
  s.beat = (pulse(0.315, 0.09) + 0.14 * pulse(0.49, 0.082)) * motion;
  s.eject = pulse(0.409, 0.112) * motion;
  if (!fingers.size) {
    turn += (spin + (reduced.matches ? 0 : 0.039)) * dt;
    tilt += roll * dt;
    spin *= exp(-dt * 5.8);
    roll *= exp(-dt * 6.4);
    s.pitch *= exp(-dt * 0.17);
  }
  const followRate = 1 - exp(-dt * 32);
  s.yaw += turn * followRate;
  s.pitch = clampTilt(s.pitch + tilt * followRate);
  turn *= 1 - followRate;
  tilt *= 1 - followRate;
  if (mode === 'unlocking') path.draw(elapsed, s);
  if (solid > 0) {
    heart.draw(s);
    const x = (-69 * cos(s.yaw) + 18 * sin(s.yaw)) * s.k;
    floor.style.transform = 'translateX(' + x + 'px) scale(' + (1 + s.beat * 0.17) + ')';
  }
  floor.style.opacity = solid * smooth((s.unlock - 0.8) * 5) * (0.55 + s.beat * 0.27);
  canvas.style.opacity = solid;
  light.hidden = mode === 'heart' || mode === 'unlocking';
  if (!light.hidden) fx.draw(s, dt);
  m.vx *= exp(-dt * 8);
  m.vy *= exp(-dt * 8);
  if (mode !== 'ready' || s.age < 3.16) request = requestAnimationFrame(frame);
}
