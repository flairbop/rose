// Range geometry keeps the pen, ink and browser-shaped text in the same
// coordinate system, even for a custom greeting or a rewrapped line.
export function handwriting(paper, reduced) {
  const verses = Array.from(paper.querySelectorAll('p'));
  const pen = document.createElement('span');
  pen.id = 'pen';
  pen.setAttribute('aria-hidden', 'true');
  paper.appendChild(pen);
  const { sin, cos, PI, min, max } = Math;
  let frame,
    active = false,
    run = 0;

  function finish() {
    run++;
    active = false;
    cancelAnimationFrame(frame);
    paper.classList.remove('writing', 'waiting');
    paper.removeAttribute('aria-description');
    for (const p of verses) p.style.removeProperty('clip-path');
  }
  function measure() {
    const range = document.createRange();
    const steps = [];
    const base = paper.getBoundingClientRect();
    let time = 0;
    for (const p of verses) {
      const box = p.getBoundingClientRect(),
        node = p.firstChild;
      const style = getComputedStyle(p);
      const size = parseFloat(style.fontSize),
        lineHeight = parseFloat(style.lineHeight);
      const rtl = style.direction === 'rtl';
      let offset = 0;
      const parts =
        typeof Intl.Segmenter === 'function'
          ? new Intl.Segmenter().segment(node.data)
          : Array.from(node.data).map((segment) => ({ segment }));
      for (const { segment: letter } of parts) {
        range.setStart(node, offset);
        offset += letter.length;
        range.setEnd(node, offset);
        const rect = range.getBoundingClientRect();
        if (!rect.width || letter === '\n') continue;
        const previous = steps[steps.length - 1];
        const row = Math.round((rect.top + rect.height / 2 - box.top) / lineHeight - 0.5);
        const newLine = previous && (p !== previous.p || row !== previous.row);
        const duration = (size > 25 ? 83 : 43) * (0.62 + rect.width / size);
        const pause = newLine ? (p === previous.p ? 218 : 345) : 0;
        const rise = /[A-Zbdfhklt]/.test(letter) ? 0.61 : /[.,’ ]/.test(letter) ? 0.1 : 0.37;
        const baseline = box.top - base.top + lineHeight * (row + 0.5) + size * 0.28;
        const x = rect.left - base.left;
        steps.push({
          p,
          row,
          box,
          base,
          rtl,
          size,
          baseline,
          rise,
          lineHeight,
          left: rtl ? x + rect.width : x,
          right: rtl ? x : x + rect.width,
          start: time,
          write: time + pause,
          end: time + pause + duration,
          space: /\s/.test(letter),
        });
        time += pause + duration + (/[.,!?”]/.test(letter) ? 94 : 0);
      }
    }
    return steps;
  }
  function animate() {
    const steps = measure();
    if (!steps.length) return finish();
    let current = 0;
    const start = performance.now();
    paper.classList.add('writing');
    function update(now) {
      const t = now - start;
      while (current < steps.length && t >= steps[current].end) {
        if (steps[current].p !== steps[current + 1]?.p) steps[current].p.style.clipPath = 'none';
        current++;
      }
      if (current >= steps.length) {
        finish();
        return;
      }
      const item = steps[current],
        prev = steps[current - 1];
      const { left, right, baseline, size, rise, box, base, p, rtl, row, lineHeight } = item;
      let x, y, lean;
      if (t < item.write && prev) {
        const v = min(1, max(0, (t - item.start) / (item.write - item.start || 1)));
        const u = v * v * (3 - 2 * v);
        x = prev.right + (left - prev.right) * u;
        y = prev.baseline + (baseline - prev.baseline) * u - 22 * sin(PI * u);
        lean = 7 * sin(PI * u);
      } else {
        const u = max(0, (t - item.write) / (item.end - item.write));
        // The downstroke moves a little faster than the rising stroke.
        const stroke = (1 - cos(u * 2 * PI)) * 0.5;
        x = left + (right - left) * (u + 0.056 * sin(2 * PI * u));
        y = baseline - size * (item.space ? 0.24 : rise * (0.25 + 0.69 * stroke));
        lean = 2 * sin(t * 0.009) + 1.25 * stroke;
        const edge = x + base.left - box.left,
          high = row * lineHeight,
          low = high + lineHeight;
        const startX = rtl ? '114%' : '-14%',
          endX = rtl ? '-14%' : '114%';
        const top = row ? high : -40;
        p.style.clipPath = `polygon(${startX} -25%, ${endX} -25%, ${endX} ${top}px,
          ${edge}px ${top}px, ${edge}px ${low}px, ${startX} ${low}px)`;
      }
      pen.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${36 + lean}deg)`;
      frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
  }
  async function play() {
    finish();
    if (reduced.matches) return;
    active = true;
    paper.classList.add('waiting');
    paper.setAttribute('aria-description', 'Press Enter or tap the paper to see the whole letter.');
    const id = run;
    // Measuring a tilted page would put the nib above the ink for the whole letter.
    const unfold = paper.getAnimations().find((animation) => animation.animationName === 'unfold');
    if (unfold) await unfold.finished.catch(() => {});
    await document.fonts.ready;
    if (id === run) animate();
  }
  paper.addEventListener('click', finish);
  document.addEventListener('keydown', (event) => {
    if (active && (event.key === 'Enter' || event.key === ' ') && event.target === paper) {
      event.preventDefault();
      finish();
    }
  });
  window.addEventListener('resize', () => {
    if (active) finish();
  });
  reduced.addEventListener('change', finish);
  return { play, finish };
}

// Flecks drift from the dark margins without covering the writing.
export function embers(paper) {
  const border = document.createElement('span');
  border.className = 'embers';
  border.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 42; i++) {
    const f = document.createElement('i');
    const side = i % 4,
      n = 4 + ((i * 61.8) % 92);
    f.style.left = (side === 0 ? 1.45 : side === 2 ? 98.55 : n) + '%';
    f.style.top = (side === 1 ? 1.35 : side === 3 ? 98.65 : n) + '%';
    f.style.setProperty(
      '--dx',
      (side === 0 ? -1 : side === 2 ? 1 : Math.sin(i * 3.17)) * (16 + 47 * Math.abs(Math.cos(i * 4.1))) +
        'px',
    );
    f.style.setProperty('--up', -(38 + 85 * Math.abs(Math.sin(i * 7.2))) + 'px');
    f.style.setProperty('--delay', -i * 0.853 + 's');
    f.style.setProperty('--life', 3.7 + 0.9 * Math.cos(i * 1.4) + 's');
    border.appendChild(f);
  }
  paper.appendChild(border);
}
