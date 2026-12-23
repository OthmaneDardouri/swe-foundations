// Builds site/index.html from the Markdown lessons, so each lesson is written in one place only.
//   cd site && npm install && npm run build
// Needs Chrome to draw the diagrams. If it isn't found, set CHROME=/path/to/chrome
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import hljs from 'highlight.js';
import puppeteer from 'puppeteer-core';

const here = import.meta.dirname, root = path.join(here, '..');
const text = f => fs.readFileSync(path.join(root, f), 'utf8');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const { MISSIONS, BOSSES, sprite, city } = new Function(text('site/art.js') + text('site/missions.js') + ';return { MISSIONS, BOSSES, sprite, city }')();
const WEEKS = [
  ['How a system works', [[1, 'Journey of a click', 'Facebook disappears'], [2, 'APIs are contracts', 'Stripe, no double charge'], [3, 'Data and SQL', 'Basecamp runs out of numbers'], [4, 'State and databases', 'Discord moves twice'], ['exam-1', 'Exam 1', '70% to pass']]],
  ['How to design it well', [[6, 'Coupling', 'Ariane 5'], [7, 'SOLID and ports', 'Netflix swaps a source'], [8, 'Monolith or micro', 'Segment goes back'], [9, 'Testing', 'CrowdStrike'], ['exam-2', 'Exam 2', '70% to pass']]],
  ['What users touch', [[11, 'The browser', 'GOV.UK drops jQuery'], [12, 'Components and state', 'Facebook\'s ghosts'], [13, 'Speed and UX', 'The BBC\'s lost users'], [14, 'Security', 'Capital One'], ['exam-3', 'Exam 3', '70% to pass']]],
  ['How it survives production', [[16, 'Shipping', 'Knight Capital'], [17, 'Incidents', 'GitLab\'s backups'], [18, 'Scaling', 'GitHub\'s 43 seconds'], [19, 'AI in production', 'Air Canada\'s chatbot'], ['playbook', 'PoC playbook', 'Read before the finale'], ['final', 'The PoC run', 'You lead it']]],
];
const idOf = d => typeof d === 'number' ? `day-${d}` : d;
const order = WEEKS.flatMap(([, s], w) => s.map(([d, name, note], i) => ({ id: idOf(d), d, name, note, week: w + 1, i, of: s.length, day: typeof d === 'number' ? d : d === 'final' ? 20 : w * 5 + 5 })));
const files = fs.readdirSync(path.join(root, 'lessons'));
const fileOf = p => typeof p.d === 'number' ? `lessons/${files.find(f => f.startsWith(`day-${String(p.d).padStart(2, '0')}-`))}` : p.d === 'playbook' ? 'PLAYBOOK.md' : `exams/${p.d}.md`;

// ---------- diagrams: drawn once here, with colours that follow the page's light or dark theme ----------
const VAR = {
  '#dce8ff': 'who', '#0a5cff': 'blue', '#0b2255': 'who-t', '#d8f3e5': 'good', '#00915a': 'green', '#06402a': 'good-t', '#ffe0dd': 'bad', '#e6261f': 'red', '#5e110d': 'bad-t',
  '#fff0c7': 'ask', '#d99a00': 'amber', '#4d3700': 'ask-t', '#1b2130': 'data', '#fefefe': 'data-t', '#fdfdfe': 'card', '#69718a': 'wire', '#13161e': 'ink', '#f3f4f6': 'soft', '#8a93a6': 'wire',
};
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME=/path/to/chrome');
const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const tab = await browser.newPage();
const font = w => `@font-face{font-family:Barlow;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(here, `node_modules/@fontsource/barlow/files/barlow-latin-${w}-normal.woff2`)).toString('base64')})}`;
await tab.setContent(`<style>${font(400)}${font(700)}body{font-family:Barlow}</style><p>Aa <b>Aa</b></p>`);
await tab.addScriptTag({ path: path.join(here, 'node_modules/mermaid/dist/mermaid.min.js') });
await tab.evaluate(async () => {
  await document.fonts.ready;
  const card = '#fdfdfe', wire = '#69718a', ink = '#13161e', soft = '#f3f4f6';
  mermaid.initialize({
    startOnLoad: false, theme: 'base', fontFamily: 'Barlow, sans-serif', flowchart: { padding: 16, nodeSpacing: 34, rankSpacing: 44 },
    themeVariables: {
      fontFamily: 'Barlow, sans-serif', fontSize: '17px', primaryColor: card, primaryBorderColor: wire, primaryTextColor: ink, lineColor: wire, textColor: ink, titleColor: ink, edgeLabelBackground: soft, mainBkg: card, nodeBorder: wire, clusterBkg: 'transparent', clusterBorder: wire,
      actorBkg: '#dce8ff', actorBorder: '#0a5cff', actorTextColor: '#0b2255', actorLineColor: wire, signalColor: wire, signalTextColor: ink, noteBkgColor: '#fff0c7', noteBorderColor: '#d99a00', noteTextColor: '#4d3700', labelBoxBkgColor: soft, labelBoxBorderColor: wire, labelTextColor: ink, loopTextColor: ink,
      attributeBackgroundColorOdd: card, attributeBackgroundColorEven: soft, rowOdd: card, rowEven: soft, transitionColor: wire, transitionLabelColor: ink, stateLabelColor: ink, stateBkg: card, labelColor: ink, altBackground: soft, specialStateColor: wire, innerEndBackground: wire,
      taskBkgColor: '#0a5cff', taskBorderColor: '#0a5cff', taskTextColor: '#fefefe', taskTextOutsideColor: ink, taskTextDarkColor: ink, sectionBkgColor: soft, sectionBkgColor2: soft, altSectionBkgColor: card, gridColor: wire,
    },
  });
});
const styles = {}; let count = 0;
async function diagram(code) {
  const id = `mm${++count}`;
  let svg = await tab.evaluate(async (i, c) => (await mermaid.render(i, c)).svg, id, code);
  const kind = code.trim().match(/^\w+/)[0];
  const swap = s => s.replace(/#[0-9a-f]{6}\b/gi, h => VAR[h.toLowerCase()] ? `var(--${VAR[h.toLowerCase()]})` : h);
  svg = svg.replace(/<style>([\s\S]*?)<\/style>/, (_, css) => {          // the same rules repeat in every drawing: keep one copy
    for (const rule of swap(css).replaceAll(`#${id}`, `.mm-${kind}`).match(/[^{}]+\{[^{}]*\}(?!\s*\})/g) || []) if (!/^\s*(@|from|to|\d)/.test(rule)) (styles[kind] ??= new Set()).add(rule.trim());
    return '';
  });
  const w = Math.ceil(+svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/)[1]);
  svg = swap(svg).replace(/ style="max-width:[^"]*"/, ` style="width:${w}px"`).replace(/^<svg/, `<svg class="mm-${kind}"`).replace(/(class="mm-[^"]*")([^>]*?) class="([^"]*)"/, (_, a, b, c) => `${a.slice(0, -1)} ${c}"${b}`);
  return `<div class="dia" style="--w:${Math.min(w, 560)}px;--m:${Math.min(w, Math.max(330, Math.round(w * .74)))}px">${svg}</div>`;
}

// ---------- Markdown to page ----------
const LANG = { tsx: 'typescript', html: 'xml', csharp: 'csharp', dockerfile: 'dockerfile', yaml: 'yaml', sql: 'sql', json: 'json', python: 'python' };
const links = h => h.replace(/href="(?!https?:|#)([^"]+)"/g, (_, u) => {
  const f = path.basename(u, '.md'), d = f.match(/^day-(\d+)/);
  return `href="#${d ? `day-${+d[1]}` : /^(exam-\d|final)$/.test(f) && !u.includes('rubrics') ? f : { CHOICES: 'choices', CASES: 'cases', PLAYBOOK: 'playbook' }[f] || 'map'}"`;
});
async function toHtml(md, id) {
  const slots = [];
  md = md.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => `\n\nSLOT${slots.push([lang, code]) - 1}SLOT\n\n`);
  let h = links(marked.parse(md));
  const done = await Promise.all(slots.map(async ([lang, code]) => lang === 'mermaid' ? null : `<pre><code>${LANG[lang] ? hljs.highlight(code.trimEnd(), { language: LANG[lang] }).value : esc(code.trimEnd())}</code></pre>`));
  for (let i = 0; i < slots.length; i++) if (slots[i][0] === 'mermaid') done[i] = await diagram(slots[i][1]);
  // "**Python**" right above a code block becomes its tab; neighbours share one box
  h = h.replace(/(?:<p><strong>[^<]+<\/strong><\/p>\s*<p>SLOT\d+SLOT<\/p>\s*)+/g, run => {
    const parts = [...run.matchAll(/<strong>([^<]+)<\/strong><\/p>\s*<p>SLOT(\d+)SLOT/g)];
    if (parts.some(p => slots[p[2]][0] === 'mermaid')) return run;
    return `<div class="code"><div role="tablist">${parts.map((p, i) => `<button role="tab" aria-selected="${!i}">${p[1]}</button>`).join('')}</div>${parts.map((p, i) => done[p[2]].replace('<pre>', i ? '<pre hidden>' : '<pre>')).join('')}</div>`;
  });
  h = h.replace(/<p>SLOT(\d+)SLOT<\/p>/g, (_, i) => slots[i][0] === 'mermaid' ? done[i] : `<div class="code">${done[i]}</div>`);
  h = h.replace(/<table>[\s\S]*?<\/table>/g, t => `<div class="scroll">${t}</div>`);
  let qn = 0;
  h = h.replace(/<details>(?=<summary>\d+\. )/g, () => `<details class="q" data-q="${id}-q${++qn}">`).replace(/<details>(?=<summary>Check)/g, '<details class="q">').replace(/<summary>\d+\. /g, '<summary>');
  h = h.replace(/<blockquote>\s*<p>([\s\S]*?)<\/p>\s*(?:<p><em>([\s\S]*?)<\/em><\/p>\s*)?<\/blockquote>/g, (_, q, a) => `<div class="predict"><p>${q}</p>${a ? `<details><summary>Show the answer</summary><p>${a}</p></details>` : ''}</div>`);
  const toc = [];
  h = h.replace(/<h2>(?:\d+\. )?([\s\S]*?)<\/h2>/g, (_, t) => { const a = `${id}-${toc.length + 1}`; toc.push([a, t]); return `<h2 id="${a}">${t}</h2>`; });
  return { h, toc };
}
const tocHtml = t => t.length > 2 ? `<nav class="toc" aria-label="Sections"><div class="wrap">${t.map(([a, n]) => `<a href="#${a}">${n.replace(/^Real case: /, 'Case: ')}</a>`).join('')}</div></nav>` : '';

const sims = [...text('site/sims.js').matchAll(/^  (\d+): \{$/gm)].map(m => +m[1]);
const roofs = `<svg class="roofs" viewBox="0 0 1200 34" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--bg)" d="M0 34V20h60V8h50v12h40v-6h70v14h50V4h34v10h46v12h80V12h60v10h50V2h8v12h52v12h70V10h90v14h40V6h60v12h60v-8h50v14h70V8h40v12h60V14h60v10h90v10z"/></svg>`;
const cap = s => s[0].toUpperCase() + s.slice(1), out = [];
for (const [i, p] of order.entries()) {
  let md = text(fileOf(p)).replace(/^\*\*Next:\*\*.*$/m, '');
  const lesson = typeof p.d === 'number', B = BOSSES[p.id], M = MISSIONS[p.d];
  const title = md.match(/^# (?:Day \d+: )?(.*)$/m)[1], big = md.match(/^\*\*Big question:\*\* (.*)$/m)?.[1];
  md = md.replace(/^# .*$/m, '').replace(/^\*\*Big question:\*\*.*$/m, '');
  if (!lesson && p.d !== 'playbook') md = `## The written exam\n\nHarder than the ${B ? 'boss' : 'game'}, because nobody shows you options. Do it with Claude: open the repo and say **run the exam**.\n\n` + md.replace(/^## /gm, '### ');
  let { h, toc } = await toHtml(md, p.id); const next = order[i + 1];
  if (M) toc.push([`${p.id}-call`, 'Your call']);
  const play = p.d === 'playbook' ? '' : `<section class="play" id="${p.id}-call"></section>`;
  const head = B ? [B.name, 'Everything from this week, in one fight.'] : p.d === 'final' ? ['The PoC run', 'Three clients, twelve decisions each. This is what the whole course was for.'] : [cap(title), cap(big)];
  const quote = M?.brief || (p.d === 'playbook' ? 'Before you lead one, read this. Every PoC I\'ve seen die, died of something on this page.' : p.d === 'final' ? 'You know enough now. Pick a client. I\'ll be watching.' : '');
  out.push(`<main data-page="${p.id}" data-week="${p.week}" hidden><header class="head"><div class="wrap"><span>${p.d === 'playbook' ? 'Before day 20' : `Day ${p.day}`}, ${WEEKS[p.week - 1][0].toLowerCase()}</span><h1>${head[0]}</h1><p>${head[1]}</p>${quote ? `<div class="brief">${sprite('vera', 74)}<q><strong>Vera:</strong> ${quote}</q></div>` : '<br>'}</div>${roofs}</header>${tocHtml(toc)}${sims.includes(p.d) ? `<section class="sim" data-sim="${p.d}"></section>` : ''}${M ? '' : play}<div class="wrap body">${h}</div>${M ? play : ''}<div class="wrap next">${p.d === 'playbook' ? `<button class="btn" data-read="${p.id}">Mark as read</button>` : ''}${next ? `<a class="btn main" href="#${next.id}">Next: ${next.name}</a>` : '<a class="btn main" href="#map">Back to the city</a>'}</div></main>`);
}
const card = (c, d) => `<div class="card3 off" data-card="${d}"><h3>${c[0]}</h3><dl><div><dt>What it gives you</dt><dd>${c[1]}</dd></div><div><dt>What it costs</dt><dd>${c[2]}</dd></div><div><dt>When it's wrong</dt><dd>${c[3]}</dd></div></dl><a href="#day-${d}">Day ${d}</a></div>`;
out.push(`<main data-page="deck" hidden><header class="head"><div class="wrap"><h1>Your deck</h1><p>One card per mission. You win it by making the call. Use the deck in real design discussions: what does it give, what does it cost, when is it wrong?</p><br></div>${roofs}</header><div class="wrap body"><div class="deck" style="margin-top:34px">${Object.entries(MISSIONS).map(([d, m]) => `<div data-week="${Math.ceil(d / 5)}">${card(m.card, d)}</div>`).join('')}</div></div></main>`);
for (const [id, f] of [['choices', 'CHOICES.md'], ['cases', 'CASES.md']]) {
  const md = text(f), { h, toc } = await toHtml(md.replace(/^# .*$/m, ''), id);
  out.push(`<main data-page="${id}" hidden><header class="head"><div class="wrap"><h1>${md.match(/^# (.*)$/m)[1]}</h1><br></div>${roofs}</header>${tocHtml(toc)}<div class="wrap body">${h}</div></main>`);
}
await browser.close();

// ---------- the map ----------
const Y = [126, 341, 556, 771], cls = ['pink', 'cyan', 'yellow', 'orange'], A = 120, Z = 1060;
const pos = p => { const x = A + (Z - A) * p.i / (p.of - 1); return [(p.week - 1) % 2 ? A + Z - x : x, Y[p.week - 1]]; };
const lines = WEEKS.map((_, w) => { const a = w % 2 ? Z : A, b = w % 2 ? A : Z, o = w % 2 ? 60 : -60;
  const d = `M${w ? `${a} ${Y[w - 1]}L${a + o} ${Y[w - 1] + 60}V${Y[w] - 60}L${a} ${Y[w]}` : `${a} ${Y[w]}`}H${b}`; return `<path class="glow" stroke="var(--${cls[w]})" d="${d}"/><path stroke="var(--${cls[w]})" d="${d}"/>`; }).reverse().join('');
const stops = order.map(p => { const [x, y] = pos(p), B = BOSSES[p.id], end = p.d === 'final', s = B || end ? 19 : 12, top = !!B;
  return `<a href="#${p.id}" data-st="${p.id}">${B || end ? sprite(p.id, 52, `x="${x - 26}" y="${y - (top ? 124 : 82)}"`) : ''}<path class="dot" d="M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}z"/><text class="n" x="${x}" y="${top ? y - 48 : y + 42}" text-anchor="middle">${p.name}</text><text class="c" x="${x}" y="${top ? y - 29 : y + 62}" text-anchor="middle">${top ? B.name : p.note}</text></a>`; }).join('');
const names = WEEKS.map(([n], w) => `<text class="w" x="${w % 2 ? Z - 70 : A + (w ? 70 : -34)}" y="${Y[w] - 32}" text-anchor="${w % 2 ? 'end' : 'start'}">Week ${w + 1}: ${n}</text>`).join('');
const map = `<svg class="map" viewBox="0 0 1180 855" role="group" aria-label="City map">${lines}${stops}${names}</svg>`;
const strips = `<div class="strips">${WEEKS.map(([n], w) => `<section data-week="${w + 1}"><h3>Week ${w + 1}: ${n}</h3><ol>${order.filter(p => p.week === w + 1).map(p => `<li><a href="#${p.id}" data-st="${p.id}">${p.name}<small>${BOSSES[p.id] ? `Boss: ${BOSSES[p.id].name}` : p.note}</small></a></li>`).join('')}</ol></section>`).join('')}</div>`;

const css = text('site/style.css') + Object.values(styles).map(s => [...s].join('\n')).join('\n');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>SWE Foundations</title>
<meta name="claude:search" content="A cyberpunk video game that teaches software engineering. The player crosses a neon city in 20 days: each mission has a simulation, coloured diagrams, a real incident, short code and an engineering decision with a twist. Three boss fights, a deck of trade-off cards, and a finale where the player leads a proof of concept for three clients. Role-playing course, pixel art, dark neon look.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=JetBrains+Mono&family=Tektur:wght@400..900&display=swap">
<style>${css}</style></head><body>
<nav class="top" aria-label="Main"><div class="wrap"><a href="#map">Sector Zero</a><a href="#final">PoC run</a><a href="#deck">Deck</a><a href="#playbook">Playbook</a><a href="#choices">Choices</a><a href="#cases">Cases</a><button id="snd">Sound off</button><div id="hud"></div></div></nav>
<main data-page="map"><section class="hero">${city()}<div class="wrap"><h1>Sector Zero</h1><p>Every machine in this city runs on software that nobody understands any more. You take the contracts to fix it. For the last one, you lead a project from an idea to a decision.</p><a class="btn main" id="go" href="#day-1">Start: Journey of a click</a></div>${sprite('you', 92, 'style="position:absolute;z-index:1"')}</section>
<section class="due wrap" id="due" hidden><h2>Back to haunt you</h2><p>Questions you missed, or that are due for a check today.</p><ul></ul></section>
<div class="wrap home"><h2>The city</h2><p>Follow the line, one stop a day. Yellow stops are done. You can enter any of them, in any order.</p>${map}${strips}</div>
<section class="how"><div class="wrap"><div><h2>How a mission works</h2><p>Play with the simulation. Read the lesson and the real case. Then make the call: an engineering decision, followed by a change that may turn the right answer into the wrong one.</p><p>Points go to good reasons for the situation, not to fashionable technology. You win a trade-off card for each mission.</p><p>Three bosses close the first three weeks. In the finale you lead a PoC for three different clients.</p></div>
<div><h2>What the colours mean</h2><ul><li><span class="chip who">Blue</span>people and callers</li><li><span class="chip good">Green</span>works, or the good choice</li><li><span class="chip bad">Red</span>fails, or hurts</li><li><span class="chip ask">Yellow</span>a decision, or a risk</li><li><span class="chip data">Pale violet</span>stored data</li></ul></div></div></section></main>
${out.join('\n')}
<script>
${['art', 'sims', 'missions', 'pocrun', 'app'].map(f => text(`site/${f}.js`)).join('\n')}
</script></body></html>`;
fs.writeFileSync(path.join(here, 'index.html'), html);
console.log(`site/index.html: ${order.length} stops, ${count} diagrams, ${sims.length} simulations, ${(html.length / 1024).toFixed(0)} KB`);
