// Paint the two streams once per layout. The floating petals and the
// changing points of light use compositor animations while the mail waits.
export function constellation(scene) {
  const canvas = scene.querySelector('canvas');
  const g = canvas.getContext('2d');
  const { PI, sin, cos, min } = Math;
  for (let i = 0; i < 54; i++) {
    const el = document.createElement('i');
    const a = i * 2.39996,
      r = 0.33 + 0.2 * (0.5 + 0.5 * sin(i * 3.34));
    el.className = i % 3 ? 'glint' : 'petal';
    el.style.left = 50 + cos(a) * r * 100 + '%';
    el.style.top = 50 + sin(a) * r * 100 + '%';
    el.style.animationDelay = -i * 0.57 + 's';
    el.style.animationDuration = 3.7 + 1.75 * cos(i * 3.49) + 's';
    scene.appendChild(el);
  }
  return function paint({ w, h, dpr }) {
    const d = min(dpr, 1.6);
    canvas.width = w * d;
    canvas.height = h * d;
    g.setTransform(d, 0, 0, d, (w * d) / 2, (h * d) / 2);
    g.globalCompositeOperation = 'lighter';
    let seed = 57;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const short = min(w, h);
    for (const dir of [-1, 1]) {
      const at = (a, n) => {
        const x = w * 0.426 * cos(a),
          y = h * 0.337 * sin(a);
        return [x + cos(a) * n, y + sin(a) * n + dir * (x * 0.175 + short * 0.045 * cos(3 * a))];
      };
      for (let i = 0; i < 20; i++) {
        const n = short * 0.057 * (random() - 0.5);
        g.beginPath();
        for (let j = 0; j <= 200; j++) g.lineTo(...at((PI * j) / 100, n));
        g.strokeStyle = i ? '#e849700a' : '#ffc69254';
        g.lineWidth = 0.84;
        g.stroke();
      }
      for (let j = 0; j < 1600; j++) {
        const a = 2 * PI * random(),
          n = short * 0.27 * (random() - 0.5) * random() ** 2;
        const [x, y] = at(a, n);
        const r = 0.28 + random() ** 6 * 1.24;
        g.fillStyle = j % 3 ? '#f5799a' : '#ffd799';
        g.globalAlpha = 0.25 + random() * 0.59;
        g.beginPath();
        g.arc(x, y, r, 0, 2 * PI);
        g.fill();
        if (j % 52 === 0) {
          const grad = g.createRadialGradient(x, y, 0, x, y, 14);
          grad.addColorStop(0, '#ffdea9');
          grad.addColorStop(0.19, '#ff8b7766');
          grad.addColorStop(1, '#ef417000');
          g.fillStyle = grad;
          g.fillRect(x - 14, y - 14, 28, 28);
        }
      }
    }
  };
}
