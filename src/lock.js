// The wheels mesh outward. A turn of the inner or middle wheel also
// drives its next larger neighbor backwards by the same number of teeth.
const names = ['Outer', 'Middle', 'Inner'];
const start = [4, 10, 5];
const hour = (n) => ((n % 12) + 12) % 12;
export function roseLock(reduced, win) {
  const dial = document.querySelector('#dial');
  const wheels = Array.from(dial.querySelectorAll('.wheel'));
  const reset = document.querySelector('#reset');
  const hint = document.querySelector('#help');
  const clue = document.querySelector('#clue');
  const status = document.querySelector('#status');
  const first = clue.textContent;
  let steps, finished, drag, showingHint;
  function draw(values, tracking = false) {
    wheels.forEach((el, i) => {
      el.style.setProperty('--turn', values[i] * 30 + 'deg');
      el.classList.toggle('aligned', hour(Math.round(values[i])) === 0);
      if (!tracking)
        el.setAttribute('aria-label', names[i] + ' ring, gem at ' + (hour(values[i]) || 12) + ' o’clock');
    });
  }
  function move(index, amount) {
    const next = steps.slice();
    next[index] += amount;
    if (index > 0) next[index - 1] -= amount;
    return next;
  }
  function advise() {
    const i = steps.findLastIndex((n) => hour(n) !== 0);
    if (i < 0) return;
    const n = hour(-steps[i]);
    const count = Math.min(n, 12 - n);
    clue.textContent =
      'Turn the ' +
      names[i].toLowerCase() +
      ' ring ' +
      count +
      (count === 1 ? ' step ' : ' steps ') +
      (n <= 6 ? 'clockwise.' : 'counterclockwise.');
    wheels.forEach((wheel, j) => wheel.classList.toggle('suggested', i === j));
  }
  function commit(i, amount, keyboard) {
    if (finished) return;
    steps = move(i, amount);
    draw(steps);
    const total = steps.filter((n) => hour(n) === 0).length;
    status.textContent = total + ' of 3 gems aligned.';
    if (total === 3) {
      finished = true;
      dial.classList.add('solved');
      clue.textContent = 'The key is yours.';
      reset.disabled = hint.disabled = true;
      setTimeout(() => win(keyboard), reduced.matches ? 0 : 1230);
    } else if (showingHint) advise();
    else clue.textContent = first;
  }
  function angle(e) {
    return Math.atan2(e.clientY - drag.y, e.clientX - drag.x);
  }
  wheels.forEach((wheel, i) => {
    wheel.onpointerdown = (e) => {
      if (finished || drag || e.button !== 0) return;
      const rect = dial.getBoundingClientRect();
      drag = { id: e.pointerId, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, amount: 0 };
      drag.last = angle(e);
      wheel.setPointerCapture(e.pointerId);
      wheel.classList.add('held');
    };
    wheel.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const a = angle(e);
      const delta = a - drag.last;
      drag.amount += (Math.atan2(Math.sin(delta), Math.cos(delta)) * 6) / Math.PI;
      drag.last = a;
      if (Math.abs(drag.amount) > 0.17) {
        dial.classList.add('tracking');
        drag.moved = true;
      }
      if (drag.moved) draw(move(i, drag.amount), true);
    };
    function release(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { amount, moved } = drag;
      drag = null;
      dial.classList.remove('tracking');
      wheel.classList.remove('held');
      if (e.type === 'pointerup') commit(i, moved ? Math.round(amount) : 1, false);
      else draw(steps);
    }
    wheel.onpointerup = wheel.onpointercancel = wheel.onlostpointercapture = release;
    wheel.onclick = (e) => {
      if (!e.detail && !drag) commit(i, 1, true);
    };
    wheel.onkeydown = (e) => {
      if (drag || !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      commit(i, ['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1, true);
    };
  });
  hint.onclick = () => {
    showingHint = !showingHint;
    hint.setAttribute('aria-pressed', showingHint);
    if (showingHint) advise();
    else {
      clue.textContent = first;
      wheels.forEach((w) => w.classList.remove('suggested'));
    }
  };
  function restart() {
    if (drag) return;
    steps = start.slice();
    reset.disabled = hint.disabled = finished = showingHint = false;
    hint.setAttribute('aria-pressed', false);
    wheels.forEach((w) => w.classList.remove('suggested'));
    dial.classList.remove('solved');
    clue.textContent = first;
    status.textContent = '0 of 3 gems aligned.';
    draw(steps);
  }
  reset.onclick = restart;
  restart();
  return restart;
}
