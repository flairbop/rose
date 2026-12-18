// Each catch lights one curved segment of the constellation.
// Touch drags, individual taps and keyboard activation all share the same targets.
const stars = [
  [180, 86, 'Q141 29 91 48'],
  [91, 48, 'Q32 67 32 133'],
  [32, 133, 'Q32 181 83 234'],
  [83, 234, 'Q120 272 180 322'],
  [180, 322, 'Q240 272 277 234'],
  [277, 234, 'Q328 181 328 133'],
  [328, 133, 'Q328 67 269 48'],
  [269, 48, 'Q219 29 180 86'],
];

export function constellation(reduced, onWin) {
  const board = document.getElementById('stars');
  const sky = board.querySelector('svg');
  const progress = document.getElementById('progress');
  const meter = progress.querySelector('span');
  const message = progress.querySelector('output');
  let count = 0;
  const buttons = stars.map(([x, y, curve], i) => {
    const line = document.createElementNS(sky.namespaceURI, 'path');
    line.setAttribute('d', 'M' + x + ' ' + y + curve);
    line.setAttribute('pathLength', 1);
    sky.appendChild(line);
    const pip = document.createElement('i');
    meter.appendChild(pip);
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Catch star ' + (i + 1));
    button.style.left = x / 3.6 + '%';
    button.style.top = y / 3.6 + '%';
    button.style.setProperty('--delay', -i * 0.78 + 's');
    button.innerHTML = '<span></span>';
    board.appendChild(button);
    button.onclick = () => {
      if (button.disabled) return;
      const keyboard = button.matches(':focus-visible');
      button.disabled = true;
      meter.children[count].classList.add('lit');
      line.classList.add('lit');
      count++;
      message.textContent = count + ' of 8 stars';
      if (count === stars.length) {
        board.classList.add('won');
        message.textContent = 'You found the key';
        setTimeout(
          () => {
            board.hidden = progress.hidden = true;
            onWin(keyboard);
          },
          reduced.matches ? 0 : 1050,
        );
      } else if (keyboard) buttons.find((el) => !el.disabled).focus({ preventScroll: true });
    };
    return button;
  });
  function sweep(e) {
    if (e.buttons !== 1 || board.hidden) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('#stars button');
    if (hit && !hit.disabled) hit.click();
  }
  board.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') sweep(e);
  });
  board.addEventListener('pointermove', sweep);
  return function reset() {
    count = 0;
    board.hidden = progress.hidden = false;
    board.classList.remove('won');
    for (const b of buttons) b.disabled = false;
    for (const node of [sky, meter]) for (const child of node.children) child.classList.remove('lit');
    message.textContent = '0 of 8 stars';
  };
}
