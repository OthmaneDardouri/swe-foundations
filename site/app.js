// Which page is visible, saved progress, exercises, checkpoints, case studies, and the light.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pages = $$('[data-page]'), STOPS = pages.filter(p => p.dataset.week).map(p => p.dataset.page);
const DAY = 864e5, WAIT = [1, 3, 7, 14], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- progress ----------
// Kept in this browser and, when the page can, in its own database (so phone and computer agree, and Claude can read it).
const KEY = 'swe-foundations', fresh = () => ({ e: 0, read: {}, call: {}, check: {}, run: {}, picks: {}, q: {}, cur: null });
const parse = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let G = { ...fresh(), ...parse(KEY) }, db = null, timer = 0, busy = false;
{ const o = parse('sector-zero'); if (o && !parse(KEY)) G = { ...fresh(), read: o.read || {}, call: o.call || {}, check: Object.fromEntries(Object.keys(o.boss || {}).map(k => [k, 5])), run: o.run || {}, picks: o.picks || {}, q: o.q || {} }; }

function merge(a, b) {                                   // progress only goes up, so two devices can always be joined
  if ((a.e || 0) !== (b.e || 0)) return a.e > b.e ? a : { ...fresh(), ...b };
  const r = { ...fresh(), ...a };
  for (const k of ['read', 'check']) { r[k] = { ...a[k] }; for (const i in b[k]) r[k][i] = Math.max(r[k][i] || 0, b[k][i]); }
  r.call = { ...a.call }; for (const i in b.call) r.call[i] = [0, 1].map(n => Math.max(r.call[i]?.[n] ?? 0, b.call[i][n] ?? 0));
  r.run = { ...a.run }; r.picks = { ...a.picks }; for (const i in b.run) if (!(r.run[i] >= b.run[i])) { r.run[i] = b.run[i]; r.picks[i] = b.picks?.[i]; }
  r.q = { ...a.q }; for (const i in b.q) if (!r.q[i] || b.q[i].t > r.q[i].t) r.q[i] = b.q[i];
  r.cur = (b.cur?.t || 0) > (a.cur?.t || 0) ? b.cur : a.cur;
  return r;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), keep = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { } };
const used = () => ['read', 'call', 'check', 'run', 'q'].some(k => Object.keys(G[k]).length);
function save() { keep(); paint(); if (db) { clearTimeout(timer); timer = setTimeout(push, 900); } }
async function push() {
  if (busy) { timer = setTimeout(push, 900); return; }
  busy = true;
  try { const ref = db.doc('progress/main'), s = await ref.get(); if (!s.metadata?.fromCache) { const m = s.exists ? merge(G, s.data()) : G; if (!s.exists || !same(m, s.data())) await ref.set(JSON.parse(JSON.stringify(m))); } } catch { }
  busy = false;
}
(async () => {
  try {
    db = await window.claude?.use?.('db') || null; if (!db) return;
    db.doc('progress/main').onSnapshot(s => { if (s.exists) { const m = merge(G, JSON.parse(JSON.stringify(s.data()))); if (!same(m, G)) { G = m; keep(); paint(); } } }, () => { });
    if (used()) push();
  } catch { db = null; }
})();

const done = id => EXERCISES[id.slice(4)] ? !!G.call[id] : CHECKS[id] ? G.check[id] >= 5 : id === 'final' ? Object.keys(G.run).length > 0 : !!G.read[id];
function paint() {
  const n = STOPS.filter(done).length, now = STOPS.find(s => !done(s));
  $('#count').innerHTML = `<i><b style="width:${n / STOPS.length * 100}%"></b></i><span>${n} of ${STOPS.length}</span>`;
  $$('[data-st]').forEach(a => a.classList.toggle('done', done(a.dataset.st)));
  $('#go').href = '#' + (now || 'final'); $('#go').textContent = now ? (n ? 'Continue: ' : 'Begin: ') + $(`[data-st="${now}"] b`).textContent : 'Open the case studies';
  $$('[data-read]').forEach(b => { b.textContent = G.read[b.dataset.read] ? 'Marked as read' : 'Mark as read'; });
  const due = Object.entries(G.q).filter(([, q]) => q.n < 4 && Date.now() > q.t + WAIT[q.n] * DAY - DAY / 4), el = $('#due');
  el.hidden = !due.length;
  if (due.length) $('ul', el).innerHTML = due.slice(0, 8).map(([k]) => { const d = $(`[data-q="${k}"] summary`); return d ? `<li><a href="#${k}">${d.innerHTML}</a></li>` : ''; }).join('');
}

// ---------- shared pieces ----------
const VERDICT = [['bad', 'Costly here'], ['ask', 'Workable'], ['good', 'Best here']];
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const answers = (list, mine) => `<div class="opts">${list.map(o => { const [c, t] = VERDICT[o.score]; return `<div class="opt ${o === mine ? 'mine' : ''}"><strong><span class="chip ${c}">${t}</span>${o.text}</strong><p>${o.why}</p></div>`; }).join('')}</div>`;
const buttons = list => `<div class="opts">${list.map((o, i) => `<button data-i="${i}">${o.text}</button>`).join('')}</div>`;
const chosen = (box, list, f) => { $('.opts', box).onclick = e => { const b = e.target.closest('button'); if (b) f(list[b.dataset.i]); }; };
const cardHtml = c => `<h3>${c[0]}</h3><dl><div><dt>What it gives you</dt><dd>${c[1]}</dd></div><div><dt>What it costs</dt><dd>${c[2]}</dd></div><div><dt>When it's wrong</dt><dd>${c[3]}</dd></div></dl>`;
const near = el => el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });

// ---------- design exercise: a decision, then one condition changes ----------
function exercise(el, id) {
  const M = EXERCISES[id.slice(4)], got = [], n = +id.slice(4);
  el.innerHTML = `<div class="wrap"><h2>Design exercise</h2><p>Choose the best option <em>for this situation</em>. Each one has a price. Then one condition changes, and you choose again.</p><div class="r"></div></div>`;
  const box = $('.r', el);
  const round = k => {
    const c = M.calls[k], list = mix(c.o.map(([text, score, why]) => ({ text, score, why }))), d = document.createElement('div');
    d.innerHTML = `<h4>${k ? 'Part B: a condition changes' : 'Part A'}</h4><p class="sit" style="margin-top:8px">${c.s}</p><h3>${c.q}</h3><div class="a">${buttons(list)}</div>`;
    box.append(d); if (k) near(d);
    chosen(d, list, o => {
      got.push(o.score);
      $('.a', d).innerHTML = answers(list, o) + (k ? '' : `<p><button class="go">Change one condition</button></p>`);
      if (!k) { $('.go', d).onclick = ev => { ev.target.parentNode.remove(); round(1); }; near($('.a', d)); return; }
      const best = G.call[id] || [0, 0]; G.call[id] = best.map((v, i) => Math.max(v, got[i])); G.read[id] = 1; save();
      const end = document.createElement('div');
      end.innerHTML = `<p class="result">${got[0] + got[1]} of 4 points. The trade-off to remember:</p><div class="card3 lamp">${cardHtml(M.card)}</div><p><button class="again">Repeat the exercise</button></p>`;
      box.append(end); $('.again', end).onclick = () => exercise(el, id); near($('.a', d));
    });
  };
  round(0);
}

// ---------- checkpoint ----------
function checkpoint(el, id) {
  const Q = mix(CHECKS[id]), miss = new Set(); let n = 0, ok = 0;
  const frame = h => { el.innerHTML = `<div class="wrap">${h}</div>`; };
  const ask = () => {
    const [q, right, w1, w2, why, day] = Q[n++], list = mix([{ text: right, score: 2 }, { text: w1, score: 0 }, { text: w2, score: 0 }]);
    frame(`<h2>Question ${n} of ${Q.length}</h2><p class="sit">${q}</p>${buttons(list)}`);
    chosen(el, list, o => {
      o.score ? ok++ : miss.add(day);
      frame(`<h2>Question ${n} of ${Q.length}</h2><p class="sit">${q}</p><div class="opts">${list.map(x => `<div class="opt ${x === o ? 'mine' : ''}"><strong>${x === o || x.score ? `<span class="chip ${x.score ? 'good' : 'bad'}">${x.score ? 'Correct' : 'Incorrect'}</span>` : ''}${x.text}</strong></div>`).join('')}</div><p>${why}</p><p><button class="go">${n < Q.length ? 'Next question' : 'See the result'}</button></p>`);
      $('.go', el).onclick = n < Q.length ? ask : end; $('.go', el).focus({ preventScroll: true });
    });
  };
  const end = () => {
    G.check[id] = Math.max(G.check[id] || 0, ok); save();
    frame(`<h2>${ok >= 5 ? 'Passed' : 'Not yet'}: ${ok} of ${Q.length}</h2><p class="sit">${ok >= 5 ? 'You can use the ideas of this week. The written exam below asks for the reasoning behind them.' : 'You need 5. Go back to the lessons below, then try again.'}</p>${miss.size ? `<p>To review: ${[...miss].sort((a, b) => a - b).map(d => `<a href="#day-${d}">lesson ${d}</a>`).join(', ')}.</p>` : ''}<p><button class="${ok >= 5 ? '' : 'go'} again">Repeat the checkpoint</button></p>`);
    $('.again', el).onclick = () => { checkpoint(el, id); };
  };
  frame(`<h2>Checkpoint</h2><p>Six questions about this week, in random order. Five correct answers pass.${G.check[id] != null ? ` Your best so far: ${G.check[id]} of 6.` : ''}</p><p><button class="go">Start</button></p>`);
  $('.go', el).onclick = ask;
}

// ---------- PoC case studies ----------
const METER = { evidence: ['Evidence', '#b77cff'], time: ['Time left', '#7f97ff'], trust: ['Trust', '#ff5cc8'], debt: ['Clean design', '#8fb4ff'] };
function cases(el) {
  const ask = (s, c) => typeof s.q === 'string' ? s.q : s.q[c];
  const meters = (c, picks) => { const m = { evidence: 50, time: 50, trust: 50, debt: 50 }; picks.forEach((oi, i) => { const s = STEPS[i], o = s.o[oi]; m[s.m] += [-16, -3, 9][o[c][0]] * (s.m === 'debt' ? 1.6 : 1); for (const k in o.d || {}) m[k] += o.d[k]; }); for (const k in m) m[k] = Math.max(3, Math.min(100, Math.round(m[k]))); return m; };
  const bars = m => `<div class="meters">${Object.entries(METER).map(([k, [n, c]]) => `<span>${n}<i><b style="width:${m[k]}%;--c:${m[k] < 35 ? 'var(--red)' : c}"></b></i></span>`).join('')}</div>`;
  const page = h => { el.innerHTML = `<div class="wrap">${h}</div>`; };
  const table = () => {
    const cs = Object.keys(CLIENTS).filter(c => G.run[c] != null); if (cs.length < 2) return cs.length ? '<p>Complete a second case to compare them: the same questions, with different best answers.</p>' : '';
    return `<h3>The same questions, with different best answers</h3><div class="scroll"><table><thead><tr><th>Decision</th>${cs.map(c => `<th>${CLIENTS[c].name}</th>`).join('')}</tr></thead><tbody>${STEPS.map(s => `<tr><td><strong>${s.k}</strong></td>${cs.map(c => `<td>${s.o.filter(o => o[c][0] === 2).map(o => o.l).join('<br>or: ')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  };
  const home = () => {
    page(`<h2>Three clients, twelve decisions</h2><p>You lead a proof of concept, from the first meeting to the final recommendation. What's right for one client can sink another, so work through all three.</p>
      <div class="clients">${Object.entries(CLIENTS).map(([c, v]) => `<div class="lamp"><h3>${v.name}</h3><p>${v.job}.</p><ul>${v.facts.map(f => `<li>${f}</li>`).join('')}</ul><button class="go" data-c="${c}">${G.cur?.c === c ? `Continue, decision ${G.cur.p.length + 1} of 12` : G.run[c] != null ? `Repeat (best: ${G.run[c]} of 24)` : 'Open the case'}</button></div>`).join('')}</div>${table()}`);
    $$('[data-c]', el).forEach(b => { b.onclick = () => { const c = b.dataset.c; if (G.cur?.c !== c) { G.cur = { c, p: [], t: Date.now() }; save(); } step(); }; });
  };
  const step = () => {
    const { c, p } = G.cur, i = p.length; if (i >= STEPS.length) return end();
    const s = STEPS[i], C = CLIENTS[c], list = mix(s.o.map((o, oi) => ({ oi, text: o.l, score: o[c][0], why: `${o[c][1]} <em>The price: ${o.price[0].toLowerCase() + o.price.slice(1)}.</em>` })));
    page(`<h2>${C.name}</h2><p>${C.job}. ${C.facts.join('. ')}.</p>${bars(meters(c, p))}<h4>Decision ${i + 1} of 12: ${s.k.toLowerCase()}</h4><h3 style="margin-top:8px">${ask(s, c)}</h3><div class="a">${buttons(list)}</div>`);
    chosen(el, list, o => {
      G.cur = { c, p: [...p, o.oi], t: Date.now() }; save();
      const m = meters(c, G.cur.p); $$('.meters b', el).forEach((b, k) => { const v = Object.values(m)[k]; b.style.width = v + '%'; });
      $('.a', el).innerHTML = answers(list, o) + `<p><strong>${s.rule}</strong></p><p><button class="go">${i === 11 ? 'See the outcome' : 'Next decision'}</button></p>`;
      $('.go', el).onclick = () => { step(); el.scrollIntoView(); }; $('.go', el).focus({ preventScroll: true });
    });
  };
  const end = () => {
    const { c, p } = G.cur, C = CLIENTS[c], m = meters(c, p), pts = p.reduce((a, oi, i) => a + STEPS[i].o[oi][c][0], 0), low = Object.keys(m).sort((a, b) => m[a] - m[b])[0], good = pts >= 20 && m[low] >= 40;
    const [title, text] = good ? ['Approved for a pilot', 'You proved something real, in time, and the client believes you. You also know exactly what\'s missing before real users come in.'] : {
      evidence: ['A nice demo, and no decision', 'Everyone clapped, and nobody can say if it works. In six months somebody will start the same PoC again.'],
      time: ['Out of time', 'You built good things that weren\'t the question. The date arrived before the answer did.'],
      trust: ['Nobody believes the result', 'Something went wrong in front of the client, or you surprised them too late. Trust was the thing you ran out of.'],
      debt: ['It works, and nobody can change it', 'They\'ll put it online anyway, because it works. The next team will ask who built this.']
    }[low];
    const rec = `DESIGN RECORD: ${C.name}\n${C.job}\nContext: ${C.facts.join('; ')}\n\n` + p.map((oi, i) => { const s = STEPS[i], o = s.o[oi]; return `${i + 1}. ${s.k}\n   Decision:   ${o.l}\n   Because:    ${o[c][1]}\n   Price:      ${o.price}\n   Change if:  ${o.flip}`; }).join('\n\n');
    if (!(G.run[c] >= pts)) { G.run[c] = pts; G.picks[c] = p; } G.cur = null; save();
    page(`<h2>${title}</h2><p class="sit">${text}</p>${bars(m)}<p class="result">${pts} of 24 points</p>
      <h3>Your design record</h3><p>This is the document a real PoC should leave behind. Each decision has its reason, its price, and what would change your mind.</p><div class="rec" tabindex="0"></div><p><button class="cp">Copy the record</button> &nbsp;<button class="go bk">Back to the cases</button></p>${table()}`);
    $('.rec', el).textContent = rec; $('.bk', el).onclick = () => { home(); el.scrollIntoView(); };
    $('.cp', el).onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(rec); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('.rec', el)); b.textContent = 'Selected: copy it now'; } };
    el.scrollIntoView();
  };
  home();
}

// ---------- pages, with a transition ----------
let stop = null;
const find = () => { const id = location.hash.slice(1) || 'home', t = document.getElementById(id) || $(`[data-q="${CSS.escape(id)}"]`); return { id, t, page: pages.find(p => p.dataset.page === id) || t?.closest('[data-page]') || pages[0] }; };
function show() {
  const { t, page } = find(), name = page.dataset.page, changed = page.hidden;
  if (changed || !stop) {
    stop?.(); pages.forEach(p => { p.hidden = p !== page; });
    const sim = $('.sim', page); stop = sim ? mount(sim, SIMS[sim.dataset.sim]) : () => { };
    const play = $('.play', page); if (play) (EXERCISES[name.slice(4)] ? exercise : CHECKS[name] ? checkpoint : cases)(play, name);
    document.body.dataset.week = page.dataset.week || '';
    $$('.top a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + name));
    rain(name === 'home');
  }
  if (t?.matches('.q')) t.open = true;
  if (t && t !== page) t.scrollIntoView(); else if (changed) scrollTo(0, 0);
  spy();
}
let from = null;                                          // the picture that was clicked grows into the page header
document.addEventListener('click', e => { const a = e.target.closest('.part a'); from = a ? $('.shot img', a.closest('.part')) : null; }, true);
function go() {
  if (!find().page.hidden || !document.startViewTransition || calm) { show(); from = null; return; }
  const pic = from; from = null; if (pic) pic.style.viewTransitionName = 'scene';
  document.startViewTransition(() => { if (pic) pic.style.viewTransitionName = ''; show(); }).finished.catch(() => { });
}
addEventListener('hashchange', go);

// ---------- reading position, and current in the figures ----------
let ticking = false;
function spy() {
  const page = pages.find(p => !p.hidden), links = $$('.rail a', page); if (!links.length) return;
  let on = links[0]; for (const a of links) { const h = document.getElementById(a.hash.slice(1)); if (h && h.getBoundingClientRect().top < innerHeight * .35) on = a; }
  if (on.classList.contains('on')) return;
  links.forEach(a => a.classList.toggle('on', a === on));
  const r = on.parentNode; if (r.scrollWidth > r.clientWidth) r.scrollTo({ left: on.offsetLeft - 20, behavior: 'smooth' });
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; spy(); }); } }, { passive: true });
const seen = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('live', e.isIntersecting)), { rootMargin: '-12% 0px' });
$$('.dia').forEach(d => seen.observe(d));

// ---------- light follows the pointer; rain ----------
document.addEventListener('pointermove', e => {
  const c = e.target.closest?.('.lamp'); if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--x', e.clientX - r.left + 'px'); c.style.setProperty('--y', e.clientY - r.top + 'px'); }
}, { passive: true });
let wet = false;
function rain(on) {
  const c = $('#rain'); if (!on || calm) { wet = false; return; } if (wet) return; wet = true;
  const g = c.getContext('2d'), n = innerWidth < 700 ? 70 : 170, D = Array.from({ length: n }, () => ({ x: Math.random() * 1.1, y: Math.random(), z: .3 + Math.random() * .7 }));
  let w = 0, h = 0, last = 0;
  const f = t => {
    if (!wet) return; requestAnimationFrame(f); if (scrollY > innerHeight || t - last < 30) return; const dt = Math.min(60, t - last) / 1000; last = t;
    if (w !== c.clientWidth || h !== c.clientHeight) { w = c.width = c.clientWidth; h = c.height = c.clientHeight; }
    g.clearRect(0, 0, w, h);
    for (const d of D) { d.y += dt * (1.1 + d.z * 1.5); d.x -= dt * .05; if (d.y > 1.05) { d.y = -.08; d.x = Math.random() * 1.1; } const x = d.x * w, y = d.y * h, l = 14 + d.z * 34; g.strokeStyle = `rgba(205,220,255,${(d.z * .2).toFixed(2)})`; g.lineWidth = d.z * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .05, y - l); g.stroke(); }
  };
  requestAnimationFrame(f);
}

// ---------- small things ----------
$$('.q[data-q]').forEach(d => { d.insertAdjacentHTML('beforeend', `<div class="mark">Did you have it? ${['No', 'Partly', 'Yes'].map((t, i) => `<button class="btn" data-m="${i}">${t}</button>`).join('')}</div>`); });
const paintMarks = d => $$('[data-m]', d).forEach(b => b.setAttribute('aria-pressed', G.q[d.dataset.q]?.m === +b.dataset.m));
document.addEventListener('toggle', e => { if (e.target.matches?.('.q')) paintMarks(e.target); }, true);
document.addEventListener('click', e => {
  const r = e.target.closest('[data-read]'), t = e.target.closest('[role=tab]'), k = e.target.closest('[data-m]');
  if (r) { G.read[r.dataset.read] = 1; save(); }
  if (k) { const d = k.closest('.q'), id = d.dataset.q, o = G.q[id], m = +k.dataset.m, again = o && Date.now() - o.t < DAY / 2; G.q[id] = { m, t: Date.now(), n: m < 2 ? 0 : again ? Math.max(1, o.n) : (o?.n || 0) + 1 }; save(); paintMarks(d); }
  if (t) { const box = t.closest('.code'), tabs = $$('[role=tab]', box); tabs.forEach((b, i) => { b.setAttribute('aria-selected', b === t); $$('pre', box)[i].hidden = b !== t; }); }
});
paint(); show();
