const poem = [
  'When we are old, I want to sit beside you\nin the last light of the day.',
  'You’ll turn a page. I’ll turn to you.\nAnd in that light, for just a moment,\nI’ll be every age I ever loved you.',
  'And when you catch me looking\nand ask me what it is,',
  'I’ll take your hand and whisper,\n“It’s happening again.\nI’m falling in love with you.”',
];
const params = new URLSearchParams(location.search);
const name = Array.from(params.get('to')?.trim() || '')
  .slice(0, 32)
  .join('');
const custom = Array.from(params.get('msg')?.trim() || '')
  .slice(0, 300)
  .join('');
const greeting = name ? 'My dearest ' + name + ',' : 'My love,';
const verses = custom ? [custom] : poem;
const signoff = 'Yours, in every lifetime';
export function prepareLetter() {
  const body = document.querySelector('#poem');
  for (const line of [greeting, ...verses, signoff]) {
    const node = document.createElement('p');
    node.textContent = line;
    node.dir = 'auto';
    body.append(node);
  }
  document.querySelector('#save').onclick = saveLetter;
}
// Generate a print-sized keepsake only when requested.
async function saveLetter() {
  const button = document.querySelector('#save');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const paper = new Image();
    paper.src = 'assets/paper.webp';
    const rose = new Image();
    rose.src = 'assets/letterpress.svg';
    await Promise.allSettled([
      rose.decode(),
      paper.decode(),
      document.fonts.load('80px Allura'),
      document.fonts.load('30px Cormorant'),
    ]);
    const c = document.createElement('canvas');
    c.width = 1440;
    c.height = 2016;
    const g = c.getContext('2d');
    g.scale(2, 2);
    if (paper.naturalWidth) g.drawImage(paper, 0, 0, 720, 1008);
    else {
      g.fillStyle = '#fff1df';
      g.fillRect(0, 0, 720, 1008);
    }
    g.textAlign = 'left';
    g.fillStyle = '#8b283d';
    g.font = '78px Allura,serif';
    g.fillText(greeting, 68, 162, 445);
    function wrap(size) {
      g.font = size + 'px Cormorant,Georgia,serif';
      const rows = [];
      for (const v of verses) {
        for (const line of v.split('\n')) {
          let text = '';
          for (const ch of line) {
            if (g.measureText(text + ch).width > 580) {
              const cut = text.lastIndexOf(' ');
              rows.push(cut > 0 ? text.slice(0, cut) : text);
              text = cut > 0 ? text.slice(cut + 1) : '';
            }
            text += ch;
          }
          if (text.trim()) rows.push(text);
        }
        rows.push('');
      }
      return rows;
    }
    let size = 32,
      rows = wrap(size);
    while (size > 16 && rows.length * size * 1.42 > 590) rows = wrap(--size);
    g.fillStyle = '#421a24';
    const step = Math.min(size * 1.45, 590 / rows.length);
    rows.forEach((row, i) => g.fillText(row, 68, 531 + (i - rows.length / 2) * step, 580));
    g.fillStyle = '#8b283d';
    g.font = '54px Allura,serif';
    g.textAlign = 'right';
    g.fillText(signoff, 651, 907, 580);
    if (rose.naturalWidth) g.drawImage(rose, 525, 61, 130, 156);
    const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'A-letter-for-you.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  } finally {
    button.disabled = false;
  }
}
