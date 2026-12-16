import { translations } from './words.js';
const { sin, cos, PI, hypot, exp, min, max, abs } = Math;
const tau = PI * 2,
  clamp = (x) => min(1, max(0, x));
const add = (a, b, f = 1) => a.map((x, i) => x + b[i] * f);
const unit = (a) => {
  let l = hypot(...a) || 1;
  return a.map((x) => x / l);
};
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const latitude = (v) => 0.5 - 0.5 * cos(PI * v);
function wall(t, u, f = 1) {
  const y = 431 * (t - 0.5),
    r = 185 * Math.sqrt(max(0, 4 * t * (1 - t))) * (1.32 - 0.84 * t);
  const groove = exp(-95 * (1 - cos(u - 0.66 + 1.14 * t)));
  const radius = f * r * (1 - 0.075 * groove + 0.038 * sin(3 * u + t * 5) + 0.014 * cos(5 * u - t * 6));
  const x = radius * sin(u),
    z = radius * 0.79 * cos(u);
  const v = y + f * (12 * sin(u * 2 + t * 4) + 5 * sin(3 * u - t * 5)) * sin(PI * t);
  return [x * 0.951 - v * 0.309 - 8, v * 0.951 + x * 0.309 + 94, z + 20 * t];
}
function spline(nodes, t) {
  const v = clamp(t) * (nodes.length - 1),
    i = min(nodes.length - 2, Math.floor(v)),
    s = v - i;
  const a = nodes[max(0, i - 1)],
    b = nodes[i],
    c = nodes[i + 1],
    d = nodes[min(i + 2, nodes.length - 1)];
  return b.map(
    (x, j) =>
      x +
      0.5 * s * (c[j] - a[j] + s * (2 * a[j] - 5 * x + 4 * c[j] - d[j] + s * (3 * (x - c[j]) + d[j] - a[j]))),
  );
}
// Pack the surfaces into one texture. Red carries typeset ink, green the
// coronary vessels and blue the scattered points of light.
export function anatomy(bake = false) {
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = bake ? 4096 : 1;
  const ink = atlas.getContext('2d', { alpha: false, willReadFrequently: true });
  let top = 0,
    left = 0,
    shelf = 0,
    sequence = 0,
    seed = 412;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const vertices = [],
    indices = [],
    anchors = [],
    samples = [];
  function paint(width, height, rows, part) {
    if (left + width + 8 > 4096) {
      top += shelf;
      left = shelf = 0;
    }
    const x = left + 4,
      y = top + 4;
    left += width + 8;
    shelf = max(shelf, height + 8);
    if (y + height > 4096) throw Error('Texture overflow');
    if (!bake) return [x, y];
    ink.save();
    ink.translate(x, y);
    ink.beginPath();
    ink.rect(0, 0, width, height);
    ink.clip();
    const step = height / rows;
    ink.textBaseline = 'middle';
    for (let i = 0; i < rows; i++) {
      const size = Math.round(step * 0.95);
      ink.font = '600 ' + size + 'px Georgia, "Times New Roman", serif';
      let total = 0,
        runs = [];
      while (total < width - size * 1.6) {
        const id = (83 * sequence++ + 28) % 150,
          text = translations[id][1];
        const m = ink.measureText(text),
          len = m.width + size * 0.46;
        runs.push({ text, id, len, offset: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 });
        total += len;
      }
      ink.save();
      ink.scale(width / total, 1);
      let cursor = 0;
      for (const run of runs) {
        ink.fillStyle = 'rgb(' + Math.round(164 + 91 * rand()) + ',0,0)';
        ink.fillText(run.text, cursor + size * 0.23, (i + 0.5) * step + run.offset);
        cursor += run.len;
      }
      ink.restore();
    }
    ink.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (width * height) / 210; i++) {
      ink.fillStyle = 'rgba(0,0,255,' + (0.2 + rand() * 0.8) + ')';
      const s = rand() ** 4 * 3.3 + 0.9;
      ink.fillRect(width * rand(), height * rand(), s, s);
    }
    if (part === 0) {
      // Trace the interventricular groove, then fork tapered branches across the muscle.
      const vein = (from, to, offset, span, bow, weight) => {
        const line = new Path2D();
        for (let j = 0; j <= 100; j++) {
          const q = j / 100,
            t = from + (to - from) * q;
          const angle =
            0.66 -
            1.14 * t +
            offset +
            span * q +
            bow * sin(q * PI) +
            0.026 * sin(t * 36) +
            0.01 * sin(57 * t + q);
          line.lineTo(width * (0.5 + angle / tau), (height * Math.acos(1 - 2 * t)) / PI);
        }
        ink.lineCap = 'round';
        ink.globalCompositeOperation = 'source-over';
        ink.strokeStyle = '#080000';
        ink.lineWidth = weight * 3;
        ink.stroke(line);
        ink.strokeStyle = '#00a800';
        ink.shadowColor = '#00ff00';
        ink.shadowBlur = weight * 2.1;
        ink.lineWidth = weight;
        ink.stroke(line);
        ink.shadowBlur = 0;
        ink.lineWidth = weight * 0.32;
        ink.strokeStyle = '#00ff00';
        ink.stroke(line);
      };
      for (let i = 0; i < 6; i++) {
        const t = 0.205 + 0.109 * i + 0.042 * rand();
        for (let d of [-1, 1]) {
          const end = min(0.965, t + 0.058 + rand() * 0.165);
          const span = d * (1.34 - i * 0.13) * (0.6 + rand() * 0.52);
          const bow = d * (rand() * 0.28 - 0.12);
          vein(t, end, 0, span, bow, 3.9 - i * 0.38);
          vein((t + end) * 0.5, min(0.97, end + 0.065), span * 0.5 + bow, 0.26 * d, 0, 1.7);
        }
      }
      vein(0.134, 0.956, 0, 0, 0, 8);
      vein(0.21, 0.74, 0.04, 0.12, 0.008, 2.3);
    }
    ink.restore();
    return [x, y];
  }
  // Each row provides a closed cross section and a local pulse origin.
  function mesh(part, rows, around, length, circumference, lines) {
    const width = Math.round(circumference * 3),
      height = Math.round(length * 3);
    const [x, y] = paint(width, height, lines, part);
    const base = vertices.length / 13;
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j],
        v = j / (rows.length - 1);
      for (let i = 0; i <= around; i++) {
        const u = i / around,
          angle = (u - 0.5) * tau;
        const pos = row.at(angle);
        const across = add(row.at(angle + 0.005), row.at(angle - 0.005), -1);
        const down = add(rows[min(rows.length - 1, j + 1)].at(angle), rows[max(0, j - 1)].at(angle), -1);
        let normal = unit(cross(across, down));
        const radial = add(pos, row.center, -1);
        if (normal.reduce((a, x, k) => a + x * radial[k], 0) < 0) normal = normal.map((x) => -x);
        const groove = part === 0 ? exp(-66 * (1 - cos(angle - 0.66 + 1.14 * row.t))) : 0;
        const edge = part >= 2 && row.open ? 1 : 0;
        vertices.push(
          ...pos,
          ...normal,
          (x + u * width) / 4096,
          (y + v * height) / 4096,
          part,
          row.t,
          groove,
          edge,
          row.r,
        );
        if (j && i) {
          const k = base + j * (around + 1) + i;
          indices.push(k - around - 2, k - around - 1, k, k - around - 2, k, k - 1);
        }
        if (i < around && j % 2 === 0 && i % 3 === 0) samples.push({ pos, normal, part });
        if (i < around && (i * 67 + j * 43) % 101 < 5) anchors.push(pos);
      }
    }
  }
  const sections = (count, fn) =>
    Array.from({ length: count + 1 }, (_, i) => fn(0.001 + (0.998 * i) / count));
  mesh(
    0,
    sections(62, (v) => {
      const t = latitude(v);
      return { t, at: (a) => wall(t, a), center: wall(t, 0, 0), r: 0 };
    }),
    106,
    528,
    1000,
    57,
  );
  function atrium(x, y, z, w, h, d, tilt) {
    mesh(
      1,
      sections(26, (v) => {
        const t = latitude(v),
          q = sin(PI * v);
        return {
          t,
          r: 0,
          center: [x - h * (2 * t - 1) * sin(tilt), y + h * (2 * t - 1) * cos(tilt), z],
          at: (u) => {
            const a = w * q * sin(u) * (1 + 0.09 * cos(3 * u)),
              b = h * (2 * t - 1) + 9 * sin(2 * u) * q;
            return [x + a * cos(tilt) - b * sin(tilt), y + b * cos(tilt) + a * sin(tilt), z + d * q * cos(u)];
          },
        };
      }),
      44,
      245,
      445,
      31,
    );
  }
  atrium(-109, -55, 18, 85, 89, 87, 0.36);
  atrium(126, -59, 4, 72, 69, 88, -0.36);
  function vessel(nodes, part = 2) {
    let side = [0, 0, 1],
      length = 0,
      last,
      rows = [];
    for (let i = 0; i <= 320; i++) {
      const t = i / 320,
        [x, y, z, r] = spline(nodes, t),
        center = [x, y, z];
      const delta = last ? hypot(...add(center, last, -1)) : 0;
      if (last && delta < 4.2 && i !== 320) continue;
      length += delta;
      const axis = unit(add(spline(nodes, t + 0.004), spline(nodes, t - 0.004), -1).slice(0, 3));
      const across = unit(cross(side, axis));
      side = unit(cross(axis, across));
      const up = side;
      const at = (a) => add(add(center, across, r * sin(a)), up, r * cos(a));
      rows.push({ t, center, r, at, open: i === 320 && (y < -220 || abs(x) > 160) });
      last = center;
    }
    const r = rows.reduce((s, row) => s + row.r, 0) / rows.length;
    mesh(
      part,
      rows.filter((_, i) => !(i % 2) || i === rows.length - 1),
      28,
      length,
      r * tau,
      Math.round(length / (r < 20 ? 5.2 : 6.8)),
    );
  }
  // Aortic arch, its three branches and the superior vena cava.
  vessel(
    [
      [-27, -43, 26, 44],
      [-44, -155, 16, 40],
      [-12, -217, 4, 38],
      [43, -233, -16, 37],
      [94, -206, -43, 36],
      [106, -130, -68, 31],
      [72, -24, -92, 28],
    ],
    3,
  );
  vessel(
    [
      [-16, -210, 0, 19],
      [-29, -260, 4, 17],
      [-49, -299, 27, 16],
    ],
    3,
  );
  vessel(
    [
      [28, -222, -8, 15],
      [25, -275, -7, 13],
      [33, -316, 11, 12],
    ],
    3,
  );
  vessel(
    [
      [68, -215, -35, 16],
      [85, -264, -38, 14],
      [114, -294, -41, 13],
    ],
    3,
  );
  vessel(
    [
      [-126, -66, -17, 37],
      [-122, -144, -24, 32],
      [-121, -193, -8, 30],
      [-135, -244, 13, 30],
    ],
    2,
  );
  // Pulmonary trunk in front of the arch and the two branches behind the auricles.
  vessel(
    [
      [4, -19, 109, 37],
      [31, -100, 92, 36],
      [79, -140, 69, 31],
      [123, -156, 24, 27],
      [152, -170, 23, 24],
      [184, -183, 43, 23],
    ],
    2,
  );
  vessel([
    [54, -140, 58, 28],
    [19, -151, -40, 27],
    [-80, -155, -72, 24],
    [-174, -145, -81, 21],
  ]);
  vessel(
    [
      [120, -61, -64, 21],
      [196, -100, -71, 17],
    ],
    2,
  );
  vessel(
    [
      [115, -33, -62, 19],
      [208, -48, -73, 15],
    ],
    2,
  );
  vessel(
    [
      [-114, -12, -43, 31],
      [-151, 66, -74, 25],
    ],
    2,
  );
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), atlas, anchors, samples };
}
