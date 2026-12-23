// Pixel characters (left half only, mirrored) and the city. Used by build.mjs and by the page.
const SPRITES = {
  you: [{ '#': '#7a5bd0', o: '#1a1029', '*': '#2fe3ff', '%': '#ff3d8b' }, '....###', '...####', '..#####', '..##ooo', '..#oooo', '..#****', '..#oooo', '...#ooo', '..#####', '.######', '.##%%##', '.##%###', '.##.###', '....##.'],
  vera: [{ '#': '#f0bf9b', o: '#2a1745', '*': '#160a24', '%': '#5a24d6' }, '...%%%%', '..%%%%%', '.%%%%##', '.%%####', '.%%***#', '.%%####', '.%%####', '.%%.###', '.%...##', '...oooo', '..ooooo', '.oo.ooo', '.oo.ooo', '....oo.'],
  'exam-1': [{ '#': '#ff3d8b', o: '#5a1240', '*': '#ffe14a', '!': '#fff' }, '#######', '.#ooooo', '.#o!oo*', '..#o***', '...#o**', '....#o*', '...#oo*', '..#ooo*', '.#oo***', '.#o****', '#######', '.#...#.', '##...##'],
  'exam-2': [{ '#': '#2fe3ff', o: '#0d4a66', '*': '#ff3d8b' }, '.##..##', '#*##.#*', '####.##', '.##..##', '.##..##', '..##.##', '...####', '..#####', '.##oo##', '.#ooooo', '.##oo##', '..#####', '.##..##'],
  'exam-3': [{ '#': '#ffe14a', o: '#6b5200', '*': '#120a1f' }, '....###', '..#####', '.######', '.##**##', '.##**##', '.######', '.####oo', '.######', '.######', '.######', '.##.##.', '.#...#.'],
  final: [{ '#': '#ff8a3d', o: '#6b2f08', '*': '#fff' }, '...####', '.######', '#######', '#oo####', '#o*o###', '#ooo##o', '######o', '.######', '..#####', '..#o#o#', '..#o#o#', '...####']
};
function sprite(name, size, attrs = '') {
  const [pal, ...rows] = SPRITES[name], w = 13;
  let r = '';
  rows.forEach((half, y) => { const row = half + [...half.slice(0, 6)].reverse().join(''); [...row].forEach((c, x) => { if (c !== '.') r += `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${pal[c]}"/>`; }); });
  return `<svg class="px" ${attrs} viewBox="0 0 ${w} ${rows.length}" width="${size}" height="${Math.round(size * rows.length / w)}" aria-hidden="true">${r}</svg>`;
}
function city() {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, between = (a, b) => a + rnd() * (b - a);
  const row = (base, lo, hi, wMin, wMax, fill, lit) => {
    let s = '', win = '';
    for (let x = -20; x < 1620;) {
      const w = between(wMin, wMax), h = between(lo, hi), y = base - h;
      s += `M${x | 0} ${base}V${y | 0}h${w | 0}V${base}z`;
      if (rnd() > .6) s += `M${(x + w / 2) | 0} ${y | 0}v-${between(14, 46) | 0}h3V${y | 0}z`;
      if (lit) for (let wy = y + 14; wy < base - 14; wy += 17) for (let wx = x + 9; wx < x + w - 12; wx += 15) if (rnd() > .74) win += `<rect x="${wx | 0}" y="${wy | 0}" width="7" height="8" fill="${lit[rnd() * lit.length | 0]}" opacity="${between(.45, 1).toFixed(2)}"/>`;
      x += w + between(0, 8);
    }
    return `<path d="${s}" fill="${fill}"/>${win}`;
  };
  const sign = (x, y, t, c) => `<g transform="translate(${x} ${y})"><rect width="42" height="${t.length * 33 + 16}" fill="#120a1f" stroke="${c}" stroke-width="3"/>${[...t].map((l, i) => `<text x="21" y="${36 + i * 33}" text-anchor="middle" fill="${c}" font-size="29" font-weight="700">${l}</text>`).join('')}</g>`;
  return `<svg class="city" viewBox="0 0 1600 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true" font-family="Tektur,sans-serif">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170b2b"/><stop offset=".55" stop-color="#4a1658"/><stop offset=".85" stop-color="#c22a78"/><stop offset="1" stop-color="#ff8a3d"/></linearGradient><clipPath id="moon"><circle cx="1180" cy="215" r="122"/></clipPath></defs>
<rect width="1600" height="640" fill="url(#sky)"/>
<circle cx="1180" cy="215" r="122" fill="#ffd9a0"/><circle cx="1268" cy="262" r="128" fill="#ff9d6b" clip-path="url(#moon)" opacity=".6"/><path d="M1010 262q170 66 360-52l8 12q-190 124-374 52z" fill="#ff3d8b"/>
${row(560, 120, 330, 50, 110, '#54206a')}${row(580, 90, 270, 60, 130, '#321448', ['#ff8a3d', '#ff3d8b'])}
<path d="M0 470H1600v9H0z" fill="#120a1f"/><path d="${Array.from({ length: 11 }, (_, i) => `M${60 + i * 150} 479h12v110h-12z`).join('')}" fill="#120a1f"/>
<g class="train"><path d="M0 436h236q26 0 38 34H0z" fill="#e9e2f5"/><path d="M12 445h32v13H12zm44 0h32v13H56zm44 0h32v13h-32zm44 0h32v13h-32zm44 0h32v13h-32z" fill="#2fe3ff"/><path d="M0 462h270v5H0z" fill="#ff3d8b"/></g>
${row(640, 60, 170, 70, 150, '#1b0d2c', ['#2fe3ff', '#ffe14a', '#ff3d8b', '#ffe14a'])}
${sign(905, 372, 'API', '#ff3d8b')}${sign(1052, 350, 'SQL', '#2fe3ff')}${sign(1330, 330, 'SHIP', '#ffe14a')}${sign(1490, 392, 'DOM', '#ff8a3d')}
<path d="M1105 640V566h420v74z" fill="#120a1f"/><path d="M1105 560h420v9h-420z" fill="#ff3d8b"/><path d="M1452 560v-66h5v66zm-26-58h57v4h-57zm9-16h39v4h-39z" fill="#120a1f"/></svg>`;
}
