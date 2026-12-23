// The game: progress, decisions, bosses, the PoC run, and which page is visible.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pages = $$('[data-page]'), STOPS = pages.filter(p => p.dataset.week).map(p => p.dataset.page);
const DAY = 864e5, WAIT = [1, 3, 7, 14];

// ---------- progress ----------
// Kept in this browser and, when the page can, in its own database (so phone and computer agree, and Claude can read it).
const KEY = 'sector-zero', fresh = () => ({ e: 0, read: {}, sim: {}, call: {}, boss: {}, run: {}, picks: {}, q: {}, cur: null });
const parse = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
let G = { ...fresh(), ...parse(KEY) }, db = null, timer = 0;
const old = parse('swe-foundations-read'); if (old) for (const k in old) if (old[k]) G.read[k] = 1;

function merge(a, b) {                                   // progress only goes up, so two devices can always be joined
  if ((a.e || 0) !== (b.e || 0)) return a.e > b.e ? a : { ...fresh(), ...b };
  const r = { ...fresh(), ...a }, max = k => { r[k] = { ...a[k] }; for (const i in b[k]) r[k][i] = Math.max(r[k][i] || 0, b[k][i]); };
  ['read', 'sim', 'boss'].forEach(max);
  r.call = { ...a.call }; for (const i in b.call) r.call[i] = [0, 1].map(n => Math.max(r.call[i]?.[n] ?? 0, b.call[i][n] ?? 0));
  r.run = { ...a.run }; r.picks = { ...a.picks }; for (const i in b.run) if (!(r.run[i] >= b.run[i])) { r.run[i] = b.run[i]; r.picks[i] = b.picks?.[i]; }
  r.q = { ...a.q }; for (const i in b.q) if (!r.q[i] || b.q[i].t > r.q[i].t) r.q[i] = b.q[i];
  r.cur = (b.cur?.t || 0) > (a.cur?.t || 0) ? b.cur : a.cur;
  return r;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { }
  paint();
  if (db) { clearTimeout(timer); timer = setTimeout(push, 900); }
}
let busy = false;
async function push() {
  if (busy) { timer = setTimeout(push, 900); return; }
  busy = true;
  try { const ref = db.doc('progress/main'), s = await ref.get(); if (!s.metadata?.fromCache) { const m = s.exists ? merge(G, s.data()) : G; if (!s.exists || !same(m, s.data())) await ref.set(JSON.parse(JSON.stringify(m))); } } catch { }
  busy = false;
}
(async () => {
  try {
    db = await window.claude?.use?.('db') || null; if (!db) return;
    db.doc('progress/main').onSnapshot(s => { if (s.exists) { const m = merge(G, JSON.parse(JSON.stringify(s.data()))); if (!same(m, G)) { G = m; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { } paint(); } } }, () => { });
    if (xp()) push();
  } catch { db = null; }
})();

const xp = () => Object.values(G.read).filter(Boolean).length * 20 + Object.keys(G.sim).length * 10 + Object.values(G.call).flat().reduce((a, b) => a + b * 20, 0) + Object.keys(G.boss).length * 150 +
  Object.values(G.run).reduce((a, b) => a + Math.round(b / 24 * 200), 0) + Object.values(G.q).reduce((a, q) => a + q.m * 5, 0);
const RANKS = [[0, 'Rookie'], [300, 'Operator'], [900, 'Engineer'], [1800, 'Senior'], [2800, 'Architect'], [3700]];
const done = id => MISSIONS[id.slice(4)] ? !!(G.read[id] && G.call[id]) : BOSSES[id] ? !!G.boss[id] : id === 'final' ? Object.keys(G.run).length > 0 : !!G.read[id];
const label = id => $(`[data-st="${id}"] .n, .strips [data-st="${id}"]`)?.firstChild.textContent;

function paint() {
  const x = xp(), i = RANKS.findLastIndex(r => r[0] <= x && r[1]), [lo, name] = RANKS[i], hi = RANKS[i + 1][0];
  $('#hud').innerHTML = `<span>${name}</span><i><b style="width:${Math.min(100, (x - lo) / (hi - lo) * 100)}%"></b></i><span>${x} XP</span>`;
  const now = STOPS.find(s => !done(s));
  $$('[data-st]').forEach(a => { const s = a.dataset.st; a.classList.toggle('done', done(s)); a.classList.toggle('half', !done(s) && !!(G.read[s] || G.call[s])); a.classList.toggle('now', s === now); });
  $('#go').href = '#' + (now || 'final'); $('#go').textContent = now ? (x ? 'Continue: ' : 'Start: ') + label(now) : 'Play another client';
  $$('[data-read]').forEach(b => { b.textContent = G.read[b.dataset.read] ? 'Marked as read' : 'Mark as read'; });
  $$('[data-card]').forEach(c => c.classList.toggle('off', !G.call['day-' + c.dataset.card]));
  const due = Object.entries(G.q).filter(([, q]) => q.n < 4 && Date.now() > q.t + WAIT[q.n] * DAY - DAY / 4), el = $('#due');
  el.hidden = !due.length;
  if (due.length) $('ul', el).innerHTML = due.slice(0, 8).map(([k]) => { const d = $(`[data-q="${k}"] summary`); return d ? `<li><a href="#${k}">${d.innerHTML}</a></li>` : ''; }).join('');
}

// ---------- sound, off until asked for ----------
let audio = null;
$('#snd').onclick = e => { audio = audio ? (audio.close(), null) : new (window.AudioContext || window.webkitAudioContext)(); e.target.textContent = audio ? 'Sound on' : 'Sound off'; tone(2); };
function tone(k) {                                        // 0 bad, 1 fair, 2 good, 3 win
  if (!audio) return;
  [[170, 120], [330, 330], [440, 660], [440, 554, 660, 880]][k].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .09; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .17); });
}

// ---------- shared pieces ----------
const VERDICT = [['bad', 'Costly here'], ['ask', 'Workable'], ['good', 'Best here']];
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const answers = (list, mine) => `<div class="opts">${list.map(o => { const [c, t] = VERDICT[o.score]; return `<div class="opt ${o === mine ? 'mine' : ''}"><strong><span class="chip ${c}">${t}</span>${o.text}</strong><p>${o.why}</p></div>`; }).join('')}</div>`;
const cardHtml = (c, day) => `<h3>${c[0]}</h3><dl><div><dt>What it gives you</dt><dd>${c[1]}</dd></div><div><dt>What it costs</dt><dd>${c[2]}</dd></div><div><dt>When it's wrong</dt><dd>${c[3]}</dd></div></dl>${day ? `<a href="#day-${day}">Go to day ${day}</a>` : ''}`;
const reveal = el => { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };

// ---------- a decision with a twist ----------
function decision(el, id) {
  const M = MISSIONS[id.slice(4)], got = [];
  el.innerHTML = `<div class="wrap"><h2>Your call</h2><p>There is no perfect option, only a best one <em>for this situation</em>. Then the situation changes.</p><div class="r"></div></div>`;
  const box = $('.r', el);
  const round = n => {
    const c = M.calls[n], list = mix(c.o.map(([text, score, why]) => ({ text, score, why }))), d = document.createElement('div');
    d.innerHTML = `<p class="sit">${n ? '<strong>Something changed.</strong> ' : ''}${c.s}</p><h3>${c.q}</h3><div class="a"><div class="opts">${list.map((o, i) => `<button data-i="${i}">${o.text}</button>`).join('')}</div></div>`;
    box.append(d); if (n) reveal(d);
    $('.opts', d).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const o = list[b.dataset.i]; got.push(o.score); tone(o.score);
      $('.a', d).innerHTML = answers(list, o) + (n ? '' : `<p><button class="go">What if something changes?</button></p>`);
      if (!n) { $('.go', d).onclick = ev => { ev.target.parentNode.remove(); round(1); }; reveal($('.a', d)); return; }
      const was = xp(), first = !G.call[id], best = G.call[id] || [0, 0];
      G.call[id] = best.map((v, i) => Math.max(v, got[i])); G.read[id] = 1; save();
      const end = document.createElement('div');
      end.innerHTML = `<p class="gain">${got[0] + got[1]} of 4 points${xp() > was ? `, +${xp() - was} XP` : ''}. ${first ? 'New card for your deck:' : ''}</p><div class="card3">${cardHtml(M.card)}</div><p><button class="again">Play it again</button></p>`;
      box.append(end); $('.again', end).onclick = () => decision(el, id); reveal($('.a', d));
    };
  };
  round(0);
}

// ---------- a boss ----------
function boss(el, id) {
  const B = BOSSES[id], Q = mix(B.q); let hp = 5, life = 2, n = 0;
  const bar = (v, max, c = '') => `<div class="hp ${c}" role="img" aria-label="${v} of ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < v ? '' : 'x'}"></i>`).join('')}</div>`;
  const frame = (inner, hit) => { el.innerHTML = `<div class="wrap"><div class="arena"><div class="${hit ? 'hit' : ''}">${sprite(id, 130)}</div><div><strong>${B.name}</strong>${bar(hp, 5)}<strong>You</strong>${bar(life, 2, 'me')}</div></div><div class="a">${inner}</div></div>`; };
  const ask = () => {
    const [q, right, w1, w2, why] = Q[n++], list = mix([{ text: right, score: 2 }, { text: w1, score: 0 }, { text: w2, score: 0 }]);
    frame(`<p class="sit">${q}</p><div class="opts">${list.map((o, i) => `<button data-i="${i}">${o.text}</button>`).join('')}</div>`);
    $('.opts', el).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const o = list[b.dataset.i], ok = o.score === 2; ok ? hp-- : life--; tone(ok ? 2 : 0);
      const over = !hp || !life;
      frame(`<p class="sit">${q}</p><div class="opts">${list.map(x => `<div class="opt ${x === o ? 'mine' : ''}"><strong>${x === o || x.score ? `<span class="chip ${x.score ? 'good' : 'bad'}">${x.score ? 'Right' : 'Wrong'}</span>` : ''}${x.text}</strong></div>`).join('')}</div><p>${why}</p><p><button class="go">${over ? 'See the result' : 'Next question'}</button></p>`, ok);
      $('.go', el).onclick = over ? end : ask; $('.go', el).focus({ preventScroll: true });
    };
  };
  const end = () => {
    const won = !hp, first = won && !G.boss[id];
    if (won) { G.boss[id] = 1; save(); tone(3); }
    frame(won ? `<p class="sit">${B.win}</p><p class="gain">${B.name} is down${first ? ', +150 XP' : ''}.</p><p>The written exam below goes deeper. Do it with Claude, who can judge how you reason.</p><p><button class="again">Fight again</button></p>` : `<p class="sit">${B.name} is still standing. Two mistakes end the fight.</p><p>Go back to the lessons behind the questions you missed, then return. The order will be different.</p><p><button class="go again">Try again</button></p>`);
    $('.again', el).onclick = () => boss(el, id);
  };
  el.innerHTML = `<div class="wrap"><h2>Boss: ${B.name}</h2><div class="arena"><div>${sprite(id, 170)}</div><div><p class="sit">"${B.line}"</p><p>Five right answers win. Two wrong ones end it. All questions come from this week.</p><button class="go">Fight</button></div></div></div>`;
  $('.go', el).onclick = ask;
}

// ---------- the PoC run ----------
const METER = { evidence: ['Evidence', '--cyan'], time: ['Time', '--yellow'], trust: ['Trust', '--pink'], debt: ['Clean design', '--green'] };
function pocRun(el) {
  const cell = (step, oi, c) => step.o[oi][c], ask = (s, c) => typeof s.q === 'string' ? s.q : s.q[c];
  const meters = (c, picks) => { const m = { evidence: 50, time: 50, trust: 50, debt: 50 }; picks.forEach((oi, i) => { const s = STEPS[i], o = s.o[oi]; m[s.m] += [-16, -3, 9][o[c][0]] * (s.m === 'debt' ? 1.6 : 1); for (const k in o.d || {}) m[k] += o.d[k]; }); for (const k in m) m[k] = Math.max(3, Math.min(100, Math.round(m[k]))); return m; };
  const bars = m => `<div class="meters">${Object.entries(METER).map(([k, [n, c]]) => `<span>${n}<i><b style="width:${m[k]}%;background:var(${m[k] < 35 ? '--red' : c})"></b></i></span>`).join('')}</div>`;
  const page = h => { el.innerHTML = `<div class="wrap">${h}</div>`; };
  const table = () => {
    const cs = Object.keys(CLIENTS).filter(c => G.run[c] != null); if (cs.length < 2) return cs.length ? '<p>Play a second client to unlock the comparison: the same questions, with different right answers.</p>' : '';
    return `<h3>Same questions, different right answers</h3><div class="scroll"><table><thead><tr><th>Decision</th>${cs.map(c => `<th>${CLIENTS[c].name}</th>`).join('')}</tr></thead><tbody>${STEPS.map(s => `<tr><td><strong>${s.k}</strong></td>${cs.map(c => `<td>${s.o.filter(o => o[c][0] === 2).map(o => o.l).join('<br>or: ')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  };
  const home = () => {
    page(`<h2>The PoC run</h2><p>You lead a proof of concept, from the first meeting to the final recommendation. Twelve decisions, no perfect answers. Play all three clients: what's right for one can sink another.</p>
      <div class="clients">${Object.entries(CLIENTS).map(([c, v]) => `<div><h3>${v.name}</h3><p>${v.job}.</p><ul>${v.facts.map(f => `<li>${f}</li>`).join('')}</ul><button class="go" data-c="${c}">${G.cur?.c === c ? `Continue, decision ${G.cur.p.length + 1} of 12` : G.run[c] != null ? `Play again (best: ${G.run[c]} of 24)` : 'Take the contract'}</button></div>`).join('')}</div>${table()}`);
    $$('[data-c]', el).forEach(b => { b.onclick = () => { const c = b.dataset.c; if (G.cur?.c !== c) { G.cur = { c, p: [], t: Date.now() }; save(); } step(); }; });
  };
  const step = () => {
    const { c, p } = G.cur, i = p.length; if (i >= STEPS.length) return end();
    const s = STEPS[i], C = CLIENTS[c], list = mix(s.o.map((o, oi) => ({ oi, text: o.l, score: cell(s, oi, c)[0], why: cell(s, oi, c)[1] + ` <em>The price: ${o.price.toLowerCase().replace(/\bi\b/g, 'I')}.</em>` })));
    page(`<h2>${C.name}: decision ${i + 1} of 12</h2><p>${C.job}. ${C.facts.join('. ')}.</p>${bars(meters(c, p))}<p class="sit"><strong>${s.k}</strong></p><h3 style="margin-top:4px">${ask(s, c)}</h3><div class="a"><div class="opts">${list.map((o, n) => `<button data-i="${n}">${o.text}</button>`).join('')}</div></div>`);
    $('.opts', el).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const o = list[b.dataset.i]; tone(o.score); G.cur = { c, p: [...p, o.oi], t: Date.now() }; save();
      $('.meters', el).outerHTML = bars(meters(c, G.cur.p));
      $('.a', el).innerHTML = answers(list, o) + `<p><strong>${s.rule}</strong></p><p><button class="go">${i === 11 ? 'Hear the verdict' : 'Next decision'}</button></p>`;
      $('.go', el).onclick = () => { step(); el.scrollIntoView(); }; $('.go', el).focus({ preventScroll: true });
    };
  };
  const end = () => {
    const { c, p } = G.cur, C = CLIENTS[c], m = meters(c, p), pts = p.reduce((a, oi, i) => a + cell(STEPS[i], oi, c)[0], 0), low = Object.keys(m).sort((a, b) => m[a] - m[b])[0], was = xp();
    const good = pts >= 20 && m[low] >= 40;
    const [title, text] = good ? ['Approved for a pilot', 'You proved something real, in time, and the client believes you. You also know exactly what\'s missing before real users come in.'] : {
      evidence: ['A nice demo, and no decision', 'Everyone clapped, and nobody can say if it works. In six months somebody will start the same PoC again.'],
      time: ['Out of time', 'You built good things that weren\'t the question. The date arrived before the answer did.'],
      trust: ['Right or wrong, nobody believes it', 'Something went wrong in front of the client, or you surprised them too late. Trust was the thing you ran out of.'],
      debt: ['It works, and nobody can change it', 'They\'ll put it online anyway, because it works. The next team will ask who built this.']
    }[low];
    const rec = `DESIGN RECORD: ${C.name}\n${C.job}\nContext: ${C.facts.join('; ')}\n\n` + p.map((oi, i) => { const s = STEPS[i], o = s.o[oi]; return `${i + 1}. ${s.k}\n   Decision:   ${o.l}\n   Because:    ${o[c][1]}\n   Price:      ${o.price}\n   Change if:  ${o.flip}`; }).join('\n\n');
    if (!(G.run[c] >= pts)) { G.run[c] = pts; G.picks[c] = p; } G.cur = null; save(); tone(good ? 3 : 1);
    page(`<h2>${title}</h2><p class="sit">${text}</p>${bars(m)}<p class="gain">${pts} of 24 points${xp() > was ? `, +${xp() - was} XP` : ''}</p>
      <h3>Your design record</h3><p>This is the document a real PoC should leave behind. Each decision has its reason, its price, and what would change your mind.</p><div class="rec" tabindex="0"></div><p><button class="cp">Copy the record</button> <button class="go bk">Back to the clients</button></p>${table()}`);
    $('.rec', el).textContent = rec; $('.bk', el).onclick = () => { home(); el.scrollIntoView(); };
    $('.cp', el).onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(rec); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('.rec', el)); b.textContent = 'Selected: copy it now'; } };
    el.scrollIntoView();
  };
  home();
}

// ---------- pages ----------
let stop = null;
function show() {
  let id = location.hash.slice(1) || 'map';
  const target = document.getElementById(id) || $(`[data-q="${CSS.escape(id)}"]`), page = pages.find(p => p.dataset.page === id) || target?.closest('[data-page]') || pages[0], name = page.dataset.page, changed = page.hidden;
  if (changed || !stop) {
    stop?.(); pages.forEach(p => { p.hidden = p !== page; });
    const sim = $('.sim', page); stop = sim ? mount(sim, SIMS[sim.dataset.sim]) : () => { };
    const play = $('.play', page); if (play) (MISSIONS[name.slice(4)] ? decision : BOSSES[name] ? boss : pocRun)(play, name);
  }
  if (target?.matches('.q')) target.open = true;
  if (target && target !== page) target.scrollIntoView(); else if (changed) scrollTo(0, 0);
}
$$('.q[data-q]').forEach(d => { d.insertAdjacentHTML('beforeend', `<div class="mark">Did you have it? ${['No', 'Partly', 'Yes'].map((t, i) => `<button class="btn" data-m="${i}">${t}</button>`).join('')}</div>`); });
const paintMarks = d => $$('[data-m]', d).forEach(b => b.setAttribute('aria-pressed', G.q[d.dataset.q]?.m === +b.dataset.m));
document.addEventListener('toggle', e => { if (e.target.matches?.('.q')) paintMarks(e.target); }, true);
document.addEventListener('click', e => {
  const r = e.target.closest('[data-read]'), t = e.target.closest('[role=tab]'), k = e.target.closest('[data-m]');
  if (r) { const id = r.dataset.read; G.read[id] = 1; save(); }
  if (k) { const d = k.closest('.q'), id = d.dataset.q, o = G.q[id], m = +k.dataset.m, again = o && Date.now() - o.t < DAY / 2; G.q[id] = { m, t: Date.now(), n: m < 2 ? 0 : again ? Math.max(1, o.n) : (o?.n || 0) + 1 }; save(); paintMarks(d); tone(m); }
  if (t) { const box = t.closest('.code'), tabs = $$('[role=tab]', box); tabs.forEach((b, i) => { b.setAttribute('aria-selected', b === t); $$('pre', box)[i].hidden = b !== t; }); }
  const s = e.target.closest('.sim button, .sim g'); if (s) { const d = s.closest('.sim').dataset.sim; if (!G.sim[d]) { G.sim[d] = 1; save(); } }
});
document.addEventListener('change', e => { const s = e.target.closest('.sim'); if (s && !G.sim[s.dataset.sim]) { G.sim[s.dataset.sim] = 1; save(); } });
addEventListener('hashchange', show);
paint(); show();
