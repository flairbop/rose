import { anatomy } from './anatomy.js?v=5';
import { translations } from './words.js?v=5';
const { min, max, cos, sin, abs } = Math;
const palette = [
  '#940b4e',
  '#c91962',
  '#ef226e',
  '#ff3584',
  '#ff559d',
  '#ff76af',
  '#ff9cc6',
  '#ffbed9',
  '#ffe2f0',
];
export function project([x, y, z], { yaw, pitch }) {
  const a = x * cos(yaw) + z * sin(yaw),
    b = z * cos(yaw) - x * sin(yaw);
  return [a, y * cos(pitch) - b * sin(pitch), y * sin(pitch) + b * cos(pitch)];
}
// Cache shaped runs once, keeping joined scripts and diacritics intact.
function typeset() {
  const source = document.createElement('canvas');
  source.width = 2048;
  source.height = 1536;
  const ink = source.getContext('2d');
  ink.font = 'bold 22px Georgia, serif';
  ink.textBaseline = 'middle';
  ink.fillStyle = '#fff';
  let x = 0,
    y = 0;
  const words = translations.map(([, text], id) => {
    const m = ink.measureText(text),
      w = Math.ceil(m.width) + 6;
    if (x + w > source.width) {
      x = 0;
      y += 44;
    }
    ink.fillText(text, x + 3, y + 22 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const word = { id, x, y, w };
    x += w;
    return word;
  });
  const sheets = palette.map((color) => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = y + 44;
    const g = c.getContext('2d');
    g.drawImage(source, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    return c;
  });
  return { words, sheets };
}
export function buildHeart(canvas) {
  const g = canvas.getContext('2d');
  const { words, sheets } = typeset();
  // Prefilter the projected small type once to avoid re-sampling full
  // resolution sheets on every beat. Keep full size for close surfaces.
  const small = sheets.map((sheet) => {
    const c = document.createElement('canvas');
    c.width = sheet.width / 2;
    c.height = sheet.height / 2;
    c.getContext('2d').drawImage(sheet, 0, 0, c.width, c.height);
    return c;
  });
  const { labels, anchors } = anatomy(words);
  const depth = new Float32Array(96 * 112);
  const visible = [];
  function draw(s) {
    const { yaw, pitch, beat, atrial, eject, time } = s;
    const cy = cos(yaw),
      sy = sin(yaw),
      cp = cos(pitch),
      sp = sin(pitch);
    const sun = 0.48 * sin(0.75 * time) - 0.29;
    const scale = canvas.width / 540;
    g.resetTransform();
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.imageSmoothingQuality = 'low';
    depth.fill(-500);
    visible.length = 0;
    for (const l of labels) {
      const { normal: n, across: u, part, t } = l;
      const nx = n[0] * cy + n[2] * sy,
        nz = n[2] * cy - n[0] * sy;
      const face = n[1] * sp + nz * cp;
      if (face < -0.06) continue;
      const ny = n[1] * cp - nz * sp;
      let [x, y, z] = l.pos;
      if (!part) {
        const q = beat * (0.04 + 0.05 * t);
        const twist = q * t * 1.65;
        x = (x + z * twist) * (1 - q);
        z = (z - x * twist) * (1 - q);
        y -= 17 * beat * t;
      } else if (part === 1) {
        x *= 1 - 0.044 * atrial;
        z *= 1 - 0.05 * atrial;
        y += atrial * 5;
      } else {
        const p = part === 3 ? eject : beat * 0.55;
        x += n[0] * p * 2;
        y += p * (2 * n[1] - 3);
        z += n[2] * p * 2;
      }
      const a = x * cy + z * sy,
        b = z * cy - x * sy;
      l.z = y * sp + b * cp;
      const k = 1 / (1 - l.z / 1950);
      l.x = a * k;
      l.y = (y * cp - b * sp) * k;
      l.dx = u[0] * cy + u[2] * sy;
      l.dy = u[1] * cp - (u[2] * cy - u[0] * sy) * sp;
      l.facing = face;
      const incidence = max(0, sun * nx - ny * 0.32 + face * 0.8);
      l.light =
        0.16 +
        face * 0.32 -
        0.28 * nx -
        0.13 * ny +
        0.34 * incidence ** 5 +
        l.shade +
        (part >= 2 ? 0.19 : 0) +
        beat * 0.115;
      visible.push(l);
      // Nearest baseline depths hide text on intersecting chambers. No fill
      // or outline is drawn between the letters.
      const i = (l.index = 48 + Math.round(l.x / 7) + 96 * (56 + Math.round(l.y / 7)));
      const steps = Math.ceil(l.span / 12);
      for (let j = -steps; j <= steps; j++) {
        const d = (j * l.span) / (2 * steps);
        const cell = i + Math.round((l.dx * d) / 7) + 96 * Math.round((l.dy * d) / 7);
        const z = l.z + d * (u[1] * sp + (u[2] * cy - u[0] * sy) * cp);
        depth[cell] = max(depth[cell], z);
      }
    }
    for (const l of visible) {
      const { index: i, dx, dy, word } = l;
      let { x, y } = l;
      const occlusion = max(depth[i], depth[i - 1], depth[i + 1], depth[i - 96], depth[i + 96]) - l.z;
      if (occlusion > 28) continue;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len < 0.075) continue;
      const k = scale / (1 - l.z / 1950);
      const sign = dx < 0 ? -1 : 1;
      const sx = (sign * k * l.span) / word.w,
        sy = (sign * k * l.size) / 22 / len;
      const h = min(1, (0.14 + 1.02 * l.facing) / len);
      const tone = min(8, max(0, Math.round(l.light * 8)));
      g.globalAlpha = min(1, (28 - occlusion) / 18, 0.33 + l.facing * 2.1);
      // Gather the same visible phrases into place as the key turns.
      if (s.unlock < 0.46) {
        const u = min(1, (s.unlock * (1.35 + 0.34 * sin(word.x * 2.4))) / 0.46);
        const theta = (1 - u) ** 2 * 2.2;
        const radius = 0.08 + 0.92 * u;
        const a = x * cos(theta) - y * sin(theta);
        y = (y * cos(theta) + x * sin(theta)) * radius;
        x = a * radius;
        g.globalAlpha *= u;
      }
      g.setTransform(
        dx * sx,
        dy * sx,
        -dy * sy * h,
        dx * sy * h,
        x * scale + canvas.width / 2,
        y * scale + canvas.height / 2,
      );
      if (k * l.size < 13) {
        g.drawImage(small[tone], word.x / 2, word.y / 2, word.w / 2, 22, -word.w / 2, -22, word.w, 44);
      } else g.drawImage(sheets[tone], word.x, word.y, word.w, 44, -word.w / 2, -22, word.w, 44);
    }
    g.globalAlpha = 1;
  }
  return { draw, anchors, words, sheets };
}
