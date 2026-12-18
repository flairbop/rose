// A single high-resolution painting. All strands share the same two
// moving edges of the fabric, crossing wherever the ribbon twists.
export function paintSilk(canvas) {
  const g = canvas.getContext('2d');
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const d = Math.min(devicePixelRatio, 2);
  canvas.width = w * d;
  canvas.height = h * d;
  g.scale(d, d);
  g.translate(w / 2, h / 2);
  const { sin, cos, PI } = Math;
  let seed = 321;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const span = Math.min(w, h * 2.6);
  const lift = Math.min(w * 0.23, h * 0.21);
  function fold(x, v) {
    const a = (x / span) * 2 * PI;
    return (
      lift *
        (0.56 * sin(1.14 * a + 0.64) -
          0.3 * a +
          v * (0.76 * cos(a + 0.45) + 0.16 * sin(2.4 * a)) +
          0.18 * sin(1.5 * a + v * 2)) +
      h * 0.043
    );
  }
  const colors = ['#ff5f97', '#f53175', '#ffb0b9', '#ffd0ba', '#fe6a9e'];
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 230; i++) {
    const f = i / 229,
      v = 2 * f - 1;
    g.beginPath();
    for (let x = -w / 2; x < w / 2 + 5; x += 4) g.lineTo(x, fold(x, v));
    g.strokeStyle = colors[i % 5];
    g.lineWidth = 0.35 + random() * 0.65;
    g.globalAlpha = 0.019 + 0.054 * random() ** 4 + 0.32 * Math.abs(v) ** 28;
    g.stroke();
  }
  function star(x, y, r, b, flare) {
    g.globalAlpha = b;
    g.fillStyle = random() > 0.5 ? '#ffc3c1' : '#ff789f';
    g.beginPath();
    g.arc(x, y, r, 0, 2 * PI);
    g.fill();
    if (!flare) return;
    const grad = g.createRadialGradient(x, y, 0, x, y, r * 10);
    grad.addColorStop(0, '#ffb496');
    grad.addColorStop(0.27, '#ff43743d');
    grad.addColorStop(1, '#ff437400');
    g.fillStyle = grad;
    g.fillRect(x - 10 * r, y - 10 * r, r * 20, r * 20);
    g.fillStyle = '#ffeddb';
    g.beginPath();
    for (let j = 0; j < 8; j++) {
      const len = j % 2 ? 0.5 : j % 4 ? 6 : 4;
      g.lineTo(x + r * len * cos((j * PI) / 4), y + r * len * sin((j * PI) / 4));
    }
    g.fill();
  }
  for (let i = 0; i < w * 3; i++) {
    const x = (random() - 0.5) * w;
    const v = (random() > 0.5 ? -1 : 1) * (1 - random() ** 4 * 2);
    const y = fold(x, v) + (random() - 0.5) * lift * 0.85 * random() ** 3;
    star(x, y, 0.28 + random() ** 5 * 1.25, 0.14 + random() * 0.68, i % 85 === 0);
  }
  for (let i = 0; i < (w * h) / 550; i++) {
    const x = (random() - 0.5) * w,
      y = (random() - 0.5) * h;
    star(x, y, 0.35 + random() ** 5 * 1.1, (0.12 + 0.74 * random()) * (1 - ((2 * y) / h) ** 4), i % 39 === 0);
  }
}
