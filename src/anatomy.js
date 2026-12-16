const { sin, cos, PI, hypot, exp, min, max } = Math;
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
// Each entry is a complete language run on a curved baseline. The surface
// only provides coordinates and never contributes ink of its own.
export function anatomy(words) {
  const labels = [],
    anchors = [];
  let sequence = 0,
    seed = 482;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function rowsOfWords(part, rows, spacing) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i],
        before = rows[max(0, i - 1)],
        after = rows[min(i + 1, rows.length - 1)];
      const circumference =
        part === 0
          ? tau * hypot(...add(row.at(PI / 2), row.center, -1)) * 0.885
          : part === 1
            ? tau * hypot(...add(row.at(0), row.center, -1))
            : row.r * tau;
      if (circumference < 24) continue;
      const count = max(4, Math.round(circumference / (spacing * 5.25)));
      const runs = [];
      let total = 0;
      for (let j = 0; j < count; j++) {
        const id = (sequence++ * 83 + 28) % words.length,
          word = words[id];
        const width = min(8.6, max(2.7, word.w / 22 + 0.42));
        total += width;
        runs.push({ word, width });
      }
      let u = rand() * tau;
      for (const { word, width } of runs) {
        const arc = (width / total) * tau;
        const a = u + arc * 0.5;
        u += arc;
        const pos = row.at(a);
        const tangent = add(row.at(a + 0.005), row.at(a - 0.005), -1);
        const across = unit(tangent),
          along = add(after.at(a), before.at(a), -1);
        let normal = unit(cross(across, along));
        const radial = add(pos, row.center, -1);
        if (normal.reduce((sum, x, k) => sum + x * radial[k], 0) < 0) normal = normal.map((x) => -x);
        const groove = part === 0 ? exp(-110 * (1 - cos(a - 0.66 + 1.14 * row.t))) : 0;
        const span = hypot(...tangent) * 100 * arc * (arc > 1 ? 0.91 : 1);
        const thickness = hypot(...cross(across, along)) / (i === 0 || i === rows.length - 1 ? 1 : 2);
        const size = min(thickness * 1.01, (span * 29) / word.w, spacing * 1.17);
        labels.push({
          pos,
          part,
          word,
          t: row.t,
          across,
          normal,
          span: span * 0.978,
          size,
          shade: 0.15 * rand() - 0.065 - 0.36 * groove,
          x: 0,
          y: 0,
          z: 0,
          dx: 0,
          dy: 0,
          facing: 0,
          index: 0,
          light: 0,
        });
        anchors.push(pos);
      }
    }
  }
  const sections = (count, fn) =>
    Array.from({ length: count + 1 }, (_, i) => fn(0.001 + (0.998 * i) / count));
  rowsOfWords(
    0,
    sections(49, (v) => {
      const t = latitude(v);
      return { t, at: (a) => wall(t, a), center: wall(t, 0, 0), r: 0 };
    }),
    10.9,
  );
  function atrium(x, y, z, w, h, d, tilt) {
    rowsOfWords(
      1,
      sections(23, (v) => {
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
      10,
    );
  }
  atrium(-109, -55, 18, 85, 89, 87, 0.36);
  atrium(126, -59, 4, 72, 69, 88, -0.36);
  function vessel(nodes, part = 2) {
    let side = [0, 0, 1],
      last,
      rows = [];
    for (let i = 0; i <= 320; i++) {
      const t = i / 320,
        [x, y, z, r] = spline(nodes, t),
        center = [x, y, z];
      const delta = last ? hypot(...add(center, last, -1)) : 0;
      if (last && delta < (r < 20 ? 5.6 : 7.2) && i !== 320) continue;

      const axis = unit(add(spline(nodes, t + 0.004), spline(nodes, t - 0.004), -1).slice(0, 3));
      const across = unit(cross(side, axis));
      side = unit(cross(axis, across));
      const up = side;
      const at = (a) => add(add(center, across, r * sin(a)), up, r * cos(a));
      rows.push({ t, center, r, at });
      last = center;
    }
    const r = rows.reduce((s, row) => s + row.r, 0) / rows.length;
    rowsOfWords(part, rows, r < 20 ? 5.8 : 7.5);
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
  return { labels, anchors };
}
