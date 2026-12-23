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

const { EXERCISES, CHECKS } = new Function(text('site/exercises.js') + ';return { EXERCISES, CHECKS }')();
const WEEKS = [
  ['How a system works', 'hall', 'Requests, contracts, data and state: what happens between a click and an answer.', [[1, 'The journey of a click', 'Facebook disappears, 2021'], [2, 'APIs are contracts', 'Stripe and the double charge'], [3, 'Data modelling and SQL', 'Basecamp runs out of numbers, 2018'], [4, 'State and databases', 'Discord changes database twice'], ['exam-1', 'Checkpoint 1', 'Lessons 1 to 4']]],
  ['How to design it well', 'under', 'Coupling, dependencies, architecture and tests: why some systems stay easy to change.', [[6, 'Coupling and cohesion', 'Ariane 5, 1996'], [7, 'SOLID, ports and adapters', 'Netflix swaps a data source'], [8, 'Monolith or microservices', 'Segment goes back, 2018'], [9, 'Testing and correctness', 'CrowdStrike, 2024'], ['exam-2', 'Checkpoint 2', 'Lessons 6 to 9']]],
  ['What users touch', 'desk', 'The browser, interface state, speed and security: the part of the system people see and attack.', [[11, 'How the browser works', 'GOV.UK removes jQuery, 2022'], [12, 'Components and state', 'Facebook\'s ghost messages'], [13, 'Rendering, speed and UX', 'The BBC and the price of a second'], [14, 'Security', 'Capital One, 2019'], ['exam-3', 'Checkpoint 3', 'Lessons 11 to 14']]],
  ['How it survives production', 'sky', 'Releases, incidents, scale and AI: keeping a system alive once people depend on it.', [[16, 'Containers and releases', 'Knight Capital, 2012'], [17, 'Observability and incidents', 'GitLab deletes its database, 2017'], [18, 'Scaling and reliability', 'GitHub: 43 seconds, 24 hours'], [19, 'AI products in production', 'Air Canada\'s chatbot, 2024'], ['playbook', 'The PoC playbook', 'How to scope, lead and close one'], ['final', 'PoC case studies', 'Three clients, twelve decisions']]],
];
const idOf = d => typeof d === 'number' ? `day-${d}` : d;
const order = WEEKS.flatMap(([, , , s], w) => s.map(([d, name, note], i) => ({ id: idOf(d), d, name, note, week: w + 1, i, of: s.length, day: typeof d === 'number' ? d : d === 'final' ? 20 : w * 5 + 5 })));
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
const font = fs.readFileSync(path.join(here, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2')).toString('base64');
await tab.setContent(`<style>@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${font})}body{font-family:Archivo}</style><p>Aa <b>Aa</b></p>`);
await tab.addScriptTag({ path: path.join(here, 'node_modules/mermaid/dist/mermaid.min.js') });
await tab.evaluate(async () => {
  await document.fonts.ready;
  const card = '#fdfdfe', wire = '#69718a', ink = '#13161e', soft = '#f3f4f6';
  mermaid.initialize({
    startOnLoad: false, theme: 'base', fontFamily: 'Archivo, sans-serif', flowchart: { padding: 16, nodeSpacing: 34, rankSpacing: 44 },
    themeVariables: {
      fontFamily: 'Archivo, sans-serif', fontSize: '16px', primaryColor: card, primaryBorderColor: wire, primaryTextColor: ink, lineColor: wire, textColor: ink, titleColor: ink, edgeLabelBackground: soft, mainBkg: card, nodeBorder: wire, clusterBkg: 'transparent', clusterBorder: wire,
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
  return `href="#${d ? `day-${+d[1]}` : /^(exam-\d|final)$/.test(f) && !u.includes('rubrics') ? f : { CHOICES: 'choices', CASES: 'sources', PLAYBOOK: 'playbook' }[f] || 'home'}"`;
});
async function toHtml(md, id, num = '') {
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
  h = h.replace(/(<div class="dia"[\s\S]*?<\/svg><\/div>)\s*<p><em>(Figure [\w.]+): ([\s\S]*?)<\/em><\/p>/g, (_, d, n, c) => `<figure class="fig"><div class="lamp">${d}</div><figcaption><b>${n}.</b> ${c}</figcaption></figure>`);
  h = h.replace(/<table>[\s\S]*?<\/table>/g, t => `<div class="scroll">${t}</div>`);
  let qn = 0;
  h = h.replace(/<details>(?=<summary>\d+\. )/g, () => `<details class="q" data-q="${id}-q${++qn}">`).replace(/<details>(?=<summary>Check)/g, '<details class="q">').replace(/<summary>\d+\. /g, '<summary>');
  h = h.replace(/<blockquote>\s*<p>([\s\S]*?)<\/p>\s*(?:<p><em>([\s\S]*?)<\/em><\/p>\s*)?<\/blockquote>/g, (_, q, a) => `<div class="predict lamp"><p>${q}</p>${a ? `<details><summary>Show the answer</summary><p>${a}</p></details>` : ''}</div>`);
  const toc = [];
  h = h.replace(/<h2>(?:\d+\. )?([\s\S]*?)<\/h2>/g, (_, t) => { const a = `${id}-${toc.length + 1}`; toc.push([a, t]); return `<h2 id="${a}">${num ? `<i>${num}.${toc.length}</i>` : ''}${t}</h2>`; });
  return { h, toc };
}
const rail = t => t.length > 2 ? `<nav class="rail" aria-label="Sections">${t.map(([a, n]) => `<a href="#${a}">${n.replace(/^Real case: /, 'Case: ')}</a>`).join('')}</nav>` : '<div></div>';
const cap = s => s[0].toUpperCase() + s.slice(1), pic = (n, attrs = '') => `<img src="img/${n}.webp" alt="" ${attrs}>`;
const outcome = Object.fromEntries([...text('ROADMAP.md').matchAll(/^\| (\d+) \|.*\| ([^|]+) \|$/gm)].map(m => [m[1], m[2].trim()]));
const source = Object.fromEntries([...text('CASES.md').matchAll(/^\| (\d+) \| ([^|]+) \| (.+) \|$/gm)].map(m => [m[1], [m[2].trim(), marked.parseInline(m[3])]]));
const sims = [...text('site/sims.js').matchAll(/^  (\d+): \{$/gm)].map(m => +m[1]), out = [];
for (const [i, p] of order.entries()) {
  let md = text(fileOf(p)).replace(/^\*\*Next:\*\*.*$/m, '');
  const lesson = typeof p.d === 'number', check = CHECKS[p.id], book = p.d === 'playbook', next = order[i + 1];
  const title = md.match(/^# (?:Day \d+: )?(.*)$/m)[1], big = md.match(/^\*\*Big question:\*\* (.*)$/m)?.[1];
  md = md.replace(/^# .*$/m, '').replace(/^\*\*Big question:\*\*.*$/m, '');
  if (!lesson && !book) md = '## The written exam\n\nHere nobody shows you options, so it asks more of you. Do it with Claude, who can judge how you reason: open the repo and say **run the exam**.\n\n' + md.replace(/^## /gm, '### ');
  const { h, toc } = await toHtml(md, p.id, lesson ? p.d : book ? 'P' : '');
  if (lesson) { toc.unshift([`${p.id}-lab`, 'Experiment']); toc.push([`${p.id}-call`, 'Design exercise'], [`${p.id}-src`, 'Sources']); }
  const head = check ? [p.name, `What you should now be able to use from week ${p.week}, in six questions.`] : p.d === 'final' ? ['PoC case studies', 'Lead a proof of concept for three different clients, and see why the same question has different right answers.'] : [cap(title), cap(big)];
  const src = lesson && source[p.d] ? `<h2 id="${p.id}-src">Sources</h2><p>${source[p.d][0]}: ${source[p.d][1]}. Read the original after the lesson. Learning to read a report like this is part of the course.</p>` : '';
  const facts = lesson ? `<dl class="facts"><div><dt>After this lesson you can</dt><dd>${cap(outcome[p.d])}.</dd></div><div><dt>Case</dt><dd>${p.note}</dd></div><div><dt>Time</dt><dd>About 2 hours</dd></div></dl>` : '<br>';
  const play = book ? '' : `<section class="play lamp" id="${p.id}-call"></section>`;
  out.push(`<main data-page="${p.id}" data-week="${p.week}" hidden><header class="head"><div class="scene">${pic(WEEKS[p.week - 1][1])}</div><div class="wrap"><span>Week ${p.week}${lesson ? `, lesson ${p.d}` : ''}</span><h1>${head[0]}</h1><p>${head[1]}</p></div></header><div class="wrap">${facts}<div class="cols">${rail(toc)}<article class="body">${lesson ? '' : play.replace('class="play lamp"', 'class="play lamp" style="margin-top:0;max-width:none"')}${sims.includes(p.d) ? `<section class="sim lamp" id="${p.id}-lab" data-sim="${p.d}" style="margin-top:0;max-width:none"></section>` : ''}${h}${lesson ? play.replace('class="play lamp"', 'class="play lamp" style="max-width:none"') : ''}${src}<div class="next">${book ? `<button class="btn" data-read="${p.id}">Mark as read</button>` : ''}${next ? `<a class="btn main" href="#${next.id}">Next: ${next.name}</a>` : '<a class="btn main" href="#home">Back to the syllabus</a>'}</div></article></div></div></main>`);
}
const card = (c, d) => `<div data-week="${Math.ceil(d / 5)}"><div class="card3 lamp"><h3>${c[0]}</h3><dl><div><dt>What it gives you</dt><dd>${c[1]}</dd></div><div><dt>What it costs</dt><dd>${c[2]}</dd></div><div><dt>When it's wrong</dt><dd>${c[3]}</dd></div></dl><a href="#day-${d}">Lesson ${d}</a></div></div>`;
const plain = (id, img, h1, p, body) => out.push(`<main data-page="${id}" hidden><header class="head"><div class="scene">${pic(img)}</div><div class="wrap"><h1>${h1}</h1><p>${p}</p></div></header><div class="wrap">${body}</div></main>`);
plain('tradeoffs', 'under', 'Trade-offs', 'One card per lesson. In a design discussion, ask three things about any choice: what does it give, what does it cost, and when is it wrong?', `<br><div class="deck">${Object.entries(EXERCISES).map(([d, m]) => card(m.card, d)).join('')}</div>`);
{ const { h, toc } = await toHtml(text('CHOICES.md').replace(/^# .*$/m, ''), 'choices'); plain('choices', 'hall', 'Decision guide', 'A default for each common decision, the reason for it, and the moment to change your mind.', `<div class="cols">${rail(toc)}<article class="body" style="padding-bottom:90px"><style>[data-page=choices] .body>*{max-width:none}</style>${h}</article></div>`); }
{ const { h, toc } = await toHtml(text('CASES.md').replace(/^# .*$/m, ''), 'sources'); plain('sources', 'sky', 'Cases and sources', 'Every real case in the course, with its original report.', `<div class="cols">${rail(toc)}<article class="body" style="padding-bottom:90px">${h}</article></div>`); }
await browser.close();

// ---------- syllabus ----------
const parts = WEEKS.map(([n, img, about, list], w) => `<section class="part" data-week="${w + 1}"><div class="shot">${pic(img, 'loading="lazy"')}</div><div><h2>${n}</h2><p>Week ${w + 1}. ${about}</p><ol class="list">${list.map(([d, name, note]) => `<li><a href="#${idOf(d)}" data-st="${idOf(d)}"><span>${typeof d === 'number' ? d : ''}</span><b>${name}</b><i></i><small>${note}</small></a></li>`).join('')}</ol></div></section>`).join('');

const css = text('site/style.css') + Object.values(styles).map(s => [...s].join('\n')).join('\n');
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>SWE Foundations</title>
<meta name="claude:search" content="A four-week software engineering course set in a rendered neon city at night. Each lesson has an interactive experiment, numbered figures, a real incident with its source, short code and a design exercise where one condition changes. Includes checkpoints, trade-off cards, a decision guide, a PoC playbook and three PoC case studies. The city has depth, moves with the pointer, and has optional ambient sound. Textbook, syllabus, cyberpunk look, dark, cinematic.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preload" as="image" href="img/hero.webp">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=JetBrains+Mono&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&display=swap">
<style>${css}</style></head><body>
<nav class="top" aria-label="Main"><div class="wrap"><a href="#home">SWE Foundations</a><a href="#syllabus">Syllabus</a><a href="#tradeoffs">Trade-offs</a><a href="#choices">Decision guide</a><a href="#playbook">PoC playbook</a><a href="#final">PoC cases</a><a href="#sources">Sources</a><div id="count"></div><button id="snd" aria-pressed="false" title="City ambience and sounds"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5m0-5-5 5"/></svg><i></i><i></i><i></i><i></i><span>Sound off</span></button></div></nav><div id="beam" aria-hidden="true"></div>
<main data-page="home"><section class="hero"><div class="pic">${pic('hero-off')}${pic('hero', 'class="lit"')}</div><canvas id="rain" aria-hidden="true"></canvas><div class="wrap"><h1>Software engineering foundations</h1><p>How systems are designed, built and kept alive, and why engineers choose what they choose. Four weeks, from a single click to leading your own proof of concept.</p><a class="btn main" id="go" href="#day-1">Begin: The journey of a click</a></div></section>
<section class="wrap lead"><div><h2>What you'll be able to do</h2><p>Design or lead a proof of concept. Choose an architecture, a database, a test strategy and a way to release, for reasons you can defend.</p><p>For each choice you'll be able to say what it gives, what it costs, and when you would choose something else. That last part is what separates engineering from following fashion.</p><p>You read code here, and you don't write any. For your first real project, let an experienced engineer review your design.</p></div>
<ol><li>Try the experiment, and predict the result before you touch it.</li><li>Read the lesson and the real case behind it.</li><li>Look at how the idea appears in real code.</li><li>Solve the design exercise, then solve it again after one condition changes.</li><li>Answer the hard questions. The ones you miss come back after 1, 3, 7 and 14 days.</li></ol></section>
<section class="wrap due" id="due" hidden><h2>Due for review</h2><ul></ul></section>
<div class="wrap" id="syllabus">${parts}</div>
<section class="poc" data-week="4">${pic('hero', 'loading="lazy"')}<div class="wrap"><h2>One question, three right answers</h2><p>In the case studies you lead a PoC for a document tool, a factory and a ticket shop. The twelve decisions are the same, the best answers aren't. You finish with a design record you can use as a template at work.</p><a class="btn main" href="#final">Open the case studies</a></div></section>
<section class="wrap key"><h2>Colours in the figures</h2><ul><li><span class="chip who">Blue</span>people and callers</li><li><span class="chip good">Green</span>works, or the good choice</li><li><span class="chip bad">Red</span>fails, or hurts</li><li><span class="chip ask">Amber</span>a decision, or a risk</li><li><span class="chip data">Light</span>stored data</li></ul></section></main>
${out.join('\n')}
<script>
${['sims', 'exercises', 'poc', 'fx', 'app'].map(f => text(`site/${f}.js`)).join('\n')}
</script></body></html>`;
fs.writeFileSync(path.join(here, 'index.html'), html);
console.log(`site/index.html: ${order.length} pages, ${count} diagrams, ${sims.length} simulations, ${(html.length / 1024).toFixed(0)} KB`);
