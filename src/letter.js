// The same artwork is displayed and saved. User-supplied copy stays plain text.
const paragraphs = [
  'I wish you could see what happens to my face when your name lights up my phone.',
  'I start smiling before I even know what you said.',
  'I put a hundred and fifty ways to say I love you into this heart. And somehow, the thing I want to say most is much simpler.',
  'I want all the ordinary days with you. The sleepy mornings, the long drives, the tiny errands that take twice as long because we’re laughing.',
  'Especially those.',
];
export async function makeLetter() {
  const params = new URLSearchParams(location.search);
  const name = Array.from(params.get('to')?.trim() || '')
    .slice(0, 32)
    .join('');
  const greeting = name ? 'Dear ' + name + ',' : 'My love,';
  const custom = params.get('msg')?.trim();
  const copy = custom ? [Array.from(custom).slice(0, 300).join('')] : paragraphs;
  const rose = new Image();
  rose.src = 'assets/rose.svg';
  await Promise.allSettled([rose.decode(), document.fonts.load('80px Allura')]);
  const c = document.createElement('canvas');
  c.width = 1440;
  c.height = 2016;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const wash = g.createLinearGradient(0, 0, 720, 1008);
  wash.addColorStop(0, '#fff1f6');
  wash.addColorStop(0.48, '#fff9fb');
  wash.addColorStop(1, '#ffe2ed');
  g.fillStyle = wash;
  g.fillRect(0, 0, 720, 1008);
  g.fillStyle = '#8c2a5413';
  for (let i = 0; i < 132000; i++) g.fillRect(Math.random() * 720, Math.random() * 1008, 0.9, 0.7);
  g.strokeStyle = '#bc7195';
  g.lineWidth = 1.2;
  g.strokeRect(21, 21, 678, 966);
  g.lineWidth = 0.5;
  g.strokeRect(27, 27, 666, 954);
  for (const x of [24, 696])
    for (const y of [24, 984]) {
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      g.fillStyle = '#ad3661';
      g.fillRect(-4, -4, 8, 8);
      g.restore();
    }
  if (rose.naturalWidth) {
    g.save();
    g.translate(554, 41);
    g.rotate(0.23);
    g.drawImage(rose, 0, 0, 123, 149);
    g.restore();
  }
  g.fillStyle = '#a22556';
  g.font = '82px Allura, cursive';
  g.fillText(greeting, 74, 158, 440);
  function wrap(size) {
    g.font = size + 'px Georgia, serif';
    let lines = [];
    for (const p of copy) {
      let line = '';
      for (const ch of p) {
        if (ch === '\n' || g.measureText(line + ch).width > 570) {
          const n = ch === '\n' ? line.length : line.lastIndexOf(' ');
          lines.push(n > 0 ? line.slice(0, n) : line);
          line = n > 0 ? line.slice(n + 1) : '';
        }
        if (ch !== '\n') line += ch;
      }
      lines.push(line, null);
    }
    return lines;
  }
  let size = 30,
    lines = wrap(size);
  while (lines.length * size * 1.36 > 650 && size > 16) lines = wrap(--size);
  g.fillStyle = '#542033';
  let y = 244;
  for (const line of lines) {
    if (line !== null) g.fillText(line, 74, y, 575);
    y += line === null ? size * 0.78 : size * 1.39;
  }
  g.textAlign = 'right';
  g.fillStyle = '#a22556';
  g.font = '64px Allura, cursive';
  g.fillText('All my love,', 634, 897);
  g.fillText('always', 610, 950);
  g.save();
  g.translate(636, 926);
  g.rotate(-0.25);
  g.scale(1.25, 1.25);
  g.fill(new Path2D('M0 11C-26 -6 -7 -17 0 -5C8 -18 24 -6 0 11'));
  g.restore();
  const paper = document.querySelector('#paper');
  paper.alt = [greeting, ...copy, 'All my love, always'].join(' ');
  const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
  const url = blob ? URL.createObjectURL(blob) : c.toDataURL('image/png');
  paper.src = url;
  document.querySelector('#save').href = url;
}
