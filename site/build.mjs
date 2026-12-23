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

const WEEKS = [
  ['How a system works', [[1, 'Journey of a click', 'Facebook disappears'], [2, 'APIs are contracts', 'Stripe, no double charge'], [3, 'Data and SQL', 'Basecamp runs out of numbers'], [4, 'State and databases', 'Discord moves twice'], ['exam-1', 'Exam 1', '70% to pass']]],
  ['How to design it well', [[6, 'Coupling', 'Ariane 5'], [7, 'SOLID and ports', 'Netflix swaps a source'], [8, 'Monolith or micro', 'Segment goes back'], [9, 'Testing', 'CrowdStrike'], ['exam-2', 'Exam 2', '70% to pass']]],
  ['What users touch', [[11, 'The browser', 'GOV.UK drops jQuery'], [12, 'Components and state', 'Facebook\'s ghosts'], [13, 'Speed and UX', 'The BBC\'s lost users'], [14, 'Security', 'Capital One'], ['exam-3', 'Exam 3', '70% to pass']]],
  ['How it survives production', [[16, 'Shipping', 'Knight Capital'], [17, 'Incidents', 'GitLab\'s backups'], [18, 'Scaling', 'GitHub\'s 43 seconds'], [19, 'AI in production', 'Air Canada\'s chatbot'], ['final', 'Final', 'Design and defend']]],
];
const idOf = d => typeof d === 'number' ? `day-${d}` : d;
const order = WEEKS.flatMap(([, s], w) => s.map(([d, name, note], i) => ({ id: idOf(d), d, name, note, week: w + 1, day: w * 5 + i + 1 })));
const files = fs.readdirSync(path.join(root, 'lessons'));
const fileOf = p => typeof p.d === 'number' ? `lessons/${files.find(f => f.startsWith(`day-${String(p.d).padStart(2, '0')}-`))}` : `exams/${p.d}.md`;

// ---------- diagrams: drawn once here, with colours that follow the page's light or dark theme ----------
const VAR = {
  '#dce8ff': 'who', '#0a5cff': 'blue', '#0b2255': 'who-t', '#d8f3e5': 'good', '#00915a': 'green', '#06402a': 'good-t', '#ffe0dd': 'bad', '#e6261f': 'red', '#5e110d': 'bad-t',
  '#fff0c7': 'ask', '#d99a00': 'amber', '#4d3700': 'ask-t', '#1b2130': 'data', '#fefefe': 'data-t', '#fdfdfe': 'card', '#69718a': 'wire', '#13161e': 'ink', '#f3f4f6': 'soft', '#8a93a6': 'wire',
};
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
if (!chrome) throw new Error('Chrome not found. Set CHROME=/path/to/chrome');
const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const tab = await browser.newPage();
const font = fs.readFileSync(path.join(here, 'node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2')).toString('base64');
await tab.setContent(`<style>@font-face{font-family:Figtree;font-weight:300 900;src:url(data:font/woff2;base64,${font})}body{font-family:Figtree}</style><p>Aa <b>Aa</b></p>`);
await tab.addScriptTag({ path: path.join(here, 'node_modules/mermaid/dist/mermaid.min.js') });
await tab.evaluate(async () => {
  await document.fonts.ready;
  const card = '#fdfdfe', wire = '#69718a', ink = '#13161e', soft = '#f3f4f6';
  mermaid.initialize({
    startOnLoad: false, theme: 'base', fontFamily: 'Figtree, sans-serif', flowchart: { padding: 16, nodeSpacing: 34, rankSpacing: 44 },
    themeVariables: {
      fontFamily: 'Figtree, sans-serif', fontSize: '16px', primaryColor: card, primaryBorderColor: wire, primaryTextColor: ink, lineColor: wire, textColor: ink, titleColor: ink, edgeLabelBackground: soft, mainBkg: card, nodeBorder: wire, clusterBkg: 'transparent', clusterBorder: wire,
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
  return `href="#${d ? `day-${+d[1]}` : /^(exam-\d|final)$/.test(f) && !u.includes('rubrics') ? f : { CHOICES: 'choices', CASES: 'cases' }[f] || 'map'}"`;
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
  h = h.replace(/<details>/g, '<details class="q">').replace(/<summary>\d+\. /g, '<summary>');
  h = h.replace(/<blockquote>\s*<p>([\s\S]*?)<\/p>\s*(?:<p><em>([\s\S]*?)<\/em><\/p>\s*)?<\/blockquote>/g, (_, q, a) => `<div class="predict"><p>${q}</p>${a ? `<details><summary>Show the answer</summary><p>${a}</p></details>` : ''}</div>`);
  const toc = [];
  h = h.replace(/<h2>(?:\d+\. )?([\s\S]*?)<\/h2>/g, (_, t) => { const a = `${id}-${toc.length + 1}`; toc.push([a, t]); return `<h2 id="${a}">${t}</h2>`; });
  return { h, toc };
}
const tocHtml = t => t.length > 2 ? `<nav class="toc" aria-label="Sections"><div class="wrap">${t.map(([a, n]) => `<a href="#${a}">${n.replace(/^Real case: /, 'Case: ')}</a>`).join('')}</div></nav>` : '';

const sims = [...text('site/sims.js').matchAll(/^  (\d+): \{$/gm)].map(m => +m[1]);
const out = [];
for (const [i, p] of order.entries()) {
  let md = text(fileOf(p)).replace(/^\*\*Next:\*\*.*$/m, '');
  const title = md.match(/^# (?:Day \d+: )?(.*)$/m)[1], big = md.match(/^\*\*Big question:\*\* (.*)$/m)?.[1] || (md.match(/^\*\*([\d.]+ .*?)$/m)?.[1] || '').replaceAll('*', '');
  md = md.replace(/^# .*$/m, '').replace(/^\*\*Big question:\*\*.*$/m, '');
  if (!/lessons/.test(fileOf(p))) md = md.replace(/^\*\*[\d.]+ .*$/m, '');
  const { h, toc } = await toHtml(md, p.id), next = order[i + 1];
  out.push(`<main data-page="${p.id}" data-week="${p.week}" hidden><header class="head"><div class="wrap"><span>Day ${p.day}</span><h1>${title[0].toUpperCase() + title.slice(1)}</h1><p>${big[0].toUpperCase() + big.slice(1)}</p></div></header>${tocHtml(toc)}${sims.includes(p.d) ? `<section class="sim" data-sim="${p.d}"></section>` : ''}<div class="wrap body">${h}<div class="next"><button class="btn" data-read="${p.id}">Mark as read</button>${next ? `<a class="btn main" href="#${next.id}">Next: ${next.name}</a>` : '<a class="btn main" href="#map">Back to the map</a>'}</div></div></main>`);
}
for (const [id, f] of [['choices', 'CHOICES.md'], ['cases', 'CASES.md']]) {
  const md = text(f), { h, toc } = await toHtml(md.replace(/^# .*$/m, ''), id);
  out.push(`<main data-page="${id}" hidden><header class="head"><div class="wrap"><h1>${md.match(/^# (.*)$/m)[1]}</h1></div></header>${tocHtml(toc)}<div class="wrap body">${h}</div></main>`);
}
await browser.close();

// ---------- the map ----------
const X = [120, 355, 590, 825, 1060], Y = [96, 246, 396, 546], cls = ['red', 'blue', 'amber', 'green'];
const pos = p => { const w = p.week - 1, i = (p.day - 1) % 5; return [X[w % 2 ? 4 - i : i], Y[w]]; };
const lines = WEEKS.map((_, w) => { const back = w % 2, a = back ? X[4] : X[0], b = back ? X[0] : X[4], o = back ? -60 : 60;
  return `<path stroke="var(--${cls[w]})" d="M${w ? `${a} ${Y[w - 1]}L${a - o} ${Y[w - 1] + 60}V${Y[w] - 60}L${a} ${Y[w]}` : `${a} ${Y[w]}`}H${b}"/>`; }).reverse().join('');
const stops = order.map(p => { const [x, y] = pos(p), ex = typeof p.d !== 'number'; return `<a href="#${p.id}" data-st="${p.id}"><circle cx="${x}" cy="${y}" r="${ex ? 16 : 11}"/><text class="n" x="${x}" y="${ex && p.week < 4 ? y - 46 : y + 40}" text-anchor="middle">${p.name}</text><text class="c" x="${x}" y="${ex && p.week < 4 ? y - 27 : y + 60}" text-anchor="middle">${p.note}</text></a>`; }).join('');
const names = WEEKS.map(([n], w) => `<text class="w" x="${w % 2 ? X[4] - 40 : X[0] + (w ? 40 : -40)}" y="${Y[w] - 26}" text-anchor="${w % 2 ? 'end' : 'start'}">Week ${w + 1}: ${n}</text>`).join('');
const map = `<svg class="map" viewBox="0 0 1180 625" role="group" aria-label="Course map">${lines}${stops}${names}</svg>`;
const strips = `<div class="strips">${WEEKS.map(([n], w) => `<section data-week="${w + 1}"><h2>Week ${w + 1}: ${n}</h2><ol>${order.filter(p => p.week === w + 1).map(p => `<li><a href="#${p.id}" data-st="${p.id}">${p.name}<small>${p.note}</small></a></li>`).join('')}</ol></section>`).join('')}</div>`;

const css = text('site/style.css') + Object.values(styles).map(s => [...s].join('\n')).join('\n');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>SWE Foundations</title>
<meta name="claude:search" content="A visual 20-day software engineering course drawn as a metro map. Each lesson has a playable simulation, coloured diagrams, a real incident, short code in Python, C#, SQL or React, and hard questions with hidden answers. Covers APIs, databases, design principles, testing, frontend, security, releases, scaling and AI in production.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..900&family=JetBrains+Mono&display=swap">
<style>${css}</style></head><body>
<nav class="top" aria-label="Main"><div class="wrap"><a href="#map">SWE Foundations</a><a href="#choices">Choices</a><a href="#cases">Cases</a></div></nav>
<main data-page="map"><div class="wrap home"><h1>Learn how software is really built</h1><p>Four lines, twenty stops. Each stop has something to play with, a real failure, a little code to read and questions that hurt.</p>${map}${strips}</div>
<section class="how"><div class="wrap"><div><h2>How to travel</h2><p>Go in order, one stop a day. Play with the simulation first, then read.</p><p>For the full session, with quiz, marking and saved scores, open the repo with Claude and say <strong>start today's session</strong>.</p><p>Ticks on this map stay in this browser. Your real scores live in PROGRESS.md in the repo.</p></div>
<div><h2>What the colours mean</h2><ul><li><span class="chip who">Blue</span>people and callers</li><li><span class="chip good">Green</span>works, or the good choice</li><li><span class="chip bad">Red</span>fails, or hurts</li><li><span class="chip ask">Yellow</span>a decision, or a risk</li><li><span class="chip data">Black</span>stored data</li></ul></div></div></section></main>
${out.join('\n')}
<script>
${text('site/sims.js')}
${text('site/app.js')}
</script></body></html>`;
fs.writeFileSync(path.join(here, 'index.html'), html);
console.log(`site/index.html: ${order.length} stops, ${count} diagrams, ${sims.length} simulations, ${(html.length / 1024).toFixed(0)} KB`);
