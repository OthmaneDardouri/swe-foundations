// One small simulation per lesson. Each entry describes its state, its controls and how to draw it.
// Controls: seg (choose one), range (slider), btn (do something). mount() below turns them into a page section.
const n0 = x => Math.round(x).toLocaleString('en');
const bar = (label, pct, value, color = 'var(--ink)') => `<span>${label}</span><i style="width:${Math.min(100, pct)}%;background:${color};color:${color}"></i><b>${value}</b>`;
const bars = rows => `<div class="bars">${rows.join('')}</div>`;
const hop = (name, note, cls = '') => `<div class="hop ${cls}">${name}<small>${note}</small></div>`;
const say = t => `<p class="say">${t}</p>`;
const mins = m => m >= 1440 ? `${(m / 1440).toFixed(1)} days` : m >= 60 ? `${(m / 60).toFixed(1)} hours` : m >= 1 ? `${m.toFixed(m < 10 ? 1 : 0)} minutes` : `${n0(m * 60)} seconds`;

const SIMS = {
  1: {
    title: 'Send a click through the system', intro: 'Break one part, send the click, and look at what the technician sees. Then reverse it: from a symptom, guess the part.',
    s: { broken: 'none', at: -1 },
    c: [{ k: 'broken', t: 'seg', l: 'Break this part', o: [['none', 'Nothing'], ['1', 'DNS'], ['2', 'Load balancer'], ['3', 'App server'], ['4', 'Database']] },
      { t: 'btn', l: 'Click "Show machine 42"', f: (s, x) => { s.at = 0; const go = () => { if (s.at < 5 && String(s.at) !== s.broken) { s.at++; x.draw(); x.later(go, 480); } }; x.later(go, 300); } }],
    on: { broken: s => { s.at = -1; } },
    v: s => {
      const N = [['Browser', 'the click'], ['DNS', 'finds the address'], ['Load balancer', 'picks a server'], ['App server', 'checks and decides'], ['Database', 'remembers']];
      const dead = String(s.at) === s.broken;
      const what = { 1: '"This site can\'t be reached." There was no connection, so there is no status code.', 2: 'A long wait, then "connection timed out". Again no status code: nobody answered.', 3: '"502 Bad Gateway". The load balancer is alive and tells you the server behind it isn\'t.', 4: 'A spinner, then "500" or "504". The page loads, only the data is missing.' };
      return `<div class="hops">${N.map(([a, b], i) => hop(a, b, i === s.at && dead ? 'bad' : i < s.at || s.at === 5 ? 'good' : i === s.at ? 'ask' : '')).join('')}</div>` +
        say(s.at < 0 ? 'Nothing sent yet.' : dead ? what[s.broken] : s.at === 5 ? 'Chart on screen. All five parts had to work.' : 'On its way.');
    }
  },
  2: {
    title: 'Lose the answer, count the charges', intro: 'The shop charges €100 and keeps retrying until it hears back. Every charge works. Only the answers get lost.',
    s: { lost: 2, key: 'no' },
    c: [{ k: 'lost', t: 'range', l: 'Answers lost', min: 0, max: 5, f: v => v }, { k: 'key', t: 'seg', l: 'Idempotency key', o: [['no', 'Not sent'], ['yes', 'Sent']] }],
    v: s => {
      const charged = s.key === 'yes' ? 1 : +s.lost + 1;
      return `<div class="hops">${Array.from({ length: +s.lost + 1 }, (_, i) => hop(`Attempt ${i + 1}`, `${i && s.key === 'yes' ? 'Key seen: old answer sent back' : 'Card charged €100'}. ${i < s.lost ? 'Answer lost.' : 'Answer arrives.'}`, i && s.key === 'yes' ? 'good' : i ? 'bad' : 'who')).join('')}</div>
      <div class="pair" style="margin-top:22px"><div><div class="big" style="color:var(--${charged > 1 ? 'red' : 'green'})">€${charged * 100}</div><p>taken from the customer, who bought one thing for €100</p></div></div>`;
    }
  },
  3: {
    title: 'Find one row, with and without an index', intro: 'Grow the table and compare how many places the database must look. Then add indexes and see who pays.',
    s: { rows: 6, idx: 1 },
    c: [{ k: 'rows', t: 'range', l: 'Rows in the table', min: 2, max: 10, f: v => n0(10 ** v) }, { k: 'idx', t: 'range', l: 'Indexes on the table', min: 0, max: 10, f: v => v }],
    v: s => {
      const n = 10 ** s.rows, steps = Math.max(1, Math.ceil(Math.log(n) / Math.log(200)));
      return bars([bar('Read, no index', 100, `${n0(n)} rows`, 'var(--red)'), +s.idx ? bar('Read, index', steps / n * 100, `about ${steps} steps`, 'var(--green)') : bar('Read, index', 0, 'no index yet'), bar('One new row', (1 + +s.idx) / 11 * 100, `${1 + +s.idx} writes`, +s.idx > 4 ? 'var(--red)' : 'var(--blue)')]) +
        say(+s.idx === 0 ? 'Every search reads the whole table.' : +s.idx > 4 ? 'Reads are fast, but each new reading is now written in many places. Sensors write all day.' : `The table grew to ${n0(n)} rows, and the index still needs only about ${steps} steps.`);
    }
  },
  4: {
    title: 'Choose the partition key', intro: 'Eight database nodes, 64 sensors writing at the same rate. You decide how data is grouped. Watch where today\'s writes go.',
    s: { key: 'day' },
    c: [{ k: 'key', t: 'seg', l: 'Group readings by', o: [['day', 'Day'], ['sensor', 'Sensor'], ['both', 'Sensor and day']] }],
    v: s => {
      const spread = [12, 13, 11, 14, 12, 13, 12, 13], load = s.key === 'day' ? [0, 0, 0, 100, 0, 0, 0, 0] : spread;
      const t = { day: 'All of today lands on node 4, and seven nodes sleep. You paid for eight and use one: a hot partition.', sensor: 'Writes are spread evenly. But each sensor\'s group grows forever, and after some years a single group is too big to handle.', both: 'Writes are spread, each group stops growing at midnight, and "sensor 7, today" is still in one place. This is the one.' };
      return bars(load.map((l, i) => bar(`Node ${i + 1}`, l, `${l}%`, l > 50 ? 'var(--red)' : 'var(--green)'))) + say(t[s.key]);
    }
  },
  6: {
    title: 'Change one part, see what shakes', intro: 'Click a part to change it. Red parts may break, so somebody has to check them.',
    s: { d: 'tangled', hit: 'Alerts' },
    c: [{ k: 'd', t: 'seg', l: 'Design', o: [['tangled', 'Everyone knows everyone'], ['modular', 'Small interfaces']] }],
    on: { hit: () => {} },
    v: s => {
      const P = { Alerts: [90, 60], Rules: [90, 230], Reports: [250, 60], PDF: [250, 230], Billing: [410, 60], Invoices: [410, 230], Users: [560, 60], Login: [560, 230] };
      const E = s.d === 'tangled' ? ['Alerts-Rules', 'Alerts-Reports', 'Alerts-PDF', 'Reports-PDF', 'Reports-Billing', 'Rules-Reports', 'Billing-Invoices', 'PDF-Billing', 'Invoices-Users', 'Users-Login', 'Billing-Login', 'Reports-Invoices'] : ['Alerts-Rules', 'Reports-PDF', 'Billing-Invoices', 'Users-Login'];
      const T = ['Alerts-Reports', 'Reports-Billing', 'Billing-Users'], hit = new Set([s.hit]);
      for (let g = 1; g;) { g = 0; for (const e of E) { const [a, b] = e.split('-'); if (hit.has(a) !== hit.has(b)) { hit.add(a).add(b); g = 1; } } }
      const L = (e, dash) => { const [a, b] = e.split('-').map(k => P[k]); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--wire)" stroke-width="3" ${dash ? 'stroke-dasharray="2 9" stroke-linecap="round"' : ''}/>`; };
      return `<svg class="graph" viewBox="0 0 650 290">${s.d === 'modular' ? T.map(e => L(e, 1)).join('') : ''}${E.map(e => L(e)).join('')}${Object.entries(P).map(([k, [x, y]]) => `<g data-k="hit" data-v="${k}" tabindex="0" role="button" aria-label="Change ${k}"><rect x="${x - 56}" y="${y - 27}" width="112" height="54" rx="10" fill="var(--${hit.has(k) ? 'bad' : 'card'})" stroke="var(--${hit.has(k) ? 'red' : 'wire'})" stroke-width="${k === s.hit ? 5 : 2}"/><text x="${x}" y="${y + 5}" fill="var(--${hit.has(k) ? 'bad-t' : 'ink'})">${k}</text></g>`).join('')}</svg>` +
        say(`You changed ${s.hit}. ${hit.size} of 8 parts need checking.${s.d === 'modular' ? ' The dotted lines are interfaces: as long as the promise holds, the change stops there.' : ''}`);
    }
  },
  7: {
    title: 'Swap the plugs', intro: 'Start from PostgreSQL and email. Change them and see which files you must open.',
    s: { p: 'yes', db: 'PostgreSQL', msg: 'Email' },
    c: [{ k: 'p', t: 'seg', l: 'Ports between rules and details', o: [['no', 'No'], ['yes', 'Yes']] }, { k: 'db', t: 'seg', l: 'Store', o: ['PostgreSQL', 'MongoDB', 'Fake'].map(x => [x, x]) }, { k: 'msg', t: 'seg', l: 'Messages', o: ['Email', 'SMS', 'Fake'].map(x => [x, x]) }],
    v: s => {
      const a = s.db !== 'PostgreSQL', b = s.msg !== 'Email', y = s.p === 'yes', any = a || b;
      return `<div class="hops">${hop('Alert rules', any && !y ? 'Must be edited and tested again' : 'Untouched', any && !y ? 'bad' : 'good')}${hop(`${s.db} ${y ? 'adapter' : 'code, inside the rules'}`, a ? 'New' : 'As before', a ? (y ? 'who' : 'bad') : '')}${hop(`${s.msg} ${y ? 'adapter' : 'code, inside the rules'}`, b ? 'New' : 'As before', b ? (y ? 'who' : 'bad') : '')}${hop('Startup file', any ? (y ? `${a + b} line${a + b > 1 ? 's' : ''} changed` : 'Changed too') : 'As before', any ? 'ask' : '')}</div>` +
        say(!any ? 'Now change the store or the messages.' : y ? s.db === 'Fake' && s.msg === 'Fake' ? 'Two fakes: this is your unit test. The rules run in milliseconds and can\'t tell the difference.' : 'The business rules don\'t know anything happened.' : 'A technical change forces you to reopen the code that decides when a machine is in danger.');
    }
  },
  8: {
    title: 'Chain services together', intro: 'A request passes through every service in the chain. All of them must be up.',
    s: { n: 10, a: '99.9' },
    c: [{ k: 'n', t: 'range', l: 'Services in the chain', min: 1, max: 40, f: v => v }, { k: 'a', t: 'seg', l: 'Each one is up', o: ['99', '99.5', '99.9', '99.99'].map(x => [x, x + '%']) }],
    v: s => {
      const t = (s.a / 100) ** s.n, down = (1 - t) * 43200, one = (1 - s.a / 100) * 43200;
      return `<div class="pair"><div><div class="big">${(t * 100).toFixed(t > .999 ? 3 : 2)}%</div><p>of the time the whole chain works</p></div><div><div class="big" style="color:var(--red)">${mins(down)}</div><p>down per month, against ${mins(one)} for one service alone</p></div></div>`;
    }
  },
  9: {
    title: 'Catch the bugs with the right values', intro: 'The rule is "alert above 80". Six developers wrote it wrong. Pick test values and catch all six with as few as you can.',
    s: { pick: { 75: 1 } },
    c: [],
    on: { pick: (s, v) => { s.pick = { ...s.pick, [v]: s.pick[v] ? 0 : 1 }; } },
    v: s => {
      const ok = v => v === 'missing' ? 'bad data' : +v > 80, num = v => v === 'missing' ? 0 : +v;
      const B = [['Used "80 or more"', v => v === 'missing' ? ok(v) : v >= 80], ['Typed 79.5 as the limit', v => v === 'missing' ? ok(v) : v > 79.5], ['Typed 81 as the limit', v => v === 'missing' ? ok(v) : v > 81], ['Rounds to a whole number first', v => v === 'missing' ? ok(v) : Math.round(v) > 80], ['Treats a dead sensor as 0 degrees', v => num(v) > 80], ['Added an upper limit of 100', v => v === 'missing' ? ok(v) : v > 80 && v < 100]];
      const V = ['75', '79.9', '80', '80.1', '85', '120', 'missing'], on = V.filter(v => s.pick[v]);
      const c = B.filter(([, f]) => on.some(v => f(v) !== ok(v))).length;
      return `<div class="seg" style="margin-bottom:20px">${V.map(v => `<button data-k="pick" data-v="${v}" aria-pressed="${!!s.pick[v]}">${v}</button>`).join('')}</div><div class="hops">${B.map(([t, f]) => { const by = on.find(v => f(v) !== ok(v)); return hop(t, by ? `Caught by ${by}` : 'Not caught', by ? 'good' : 'bad'); }).join('')}</div>` +
        say(c === 6 ? on.length <= 4 ? `All six with ${on.length} values. The useful ones sit right at the edges.` : `All six, but with ${on.length} values. Which ones could you remove?` : `${c} of 6 caught with ${on.length} test${on.length === 1 ? '' : 's'}.`);
    }
  },
  11: {
    title: 'Freeze this page', intro: 'The ball is drawn by this page\'s main thread. Waiting and computing both take 2 seconds. Watch the ball, and try to scroll while it runs.',
    s: {}, c: [{ t: 'btn', l: 'Wait 2 s for the network', id: 'w' }, { t: 'btn', l: 'Compute 2 s on the main thread', id: 'm' }, { t: 'btn', l: 'Compute 2 s in a worker', id: 'k' }],
    v: () => `<div class="track"><i></i></div><p class="say">The main thread is free.</p>`,
    live: (el, x) => {
      const ball = el.querySelector('.track i'), out = el.querySelector('.say'), B = [...el.querySelectorAll('.ctl button')], burn = 'const t=Date.now();while(Date.now()-t<2000);';
      const f = t => { if (!x.alive()) return; const w = ball.parentNode.clientWidth - 40, p = t / 9 % (2 * w); ball.style.left = (p > w ? 2 * w - p : p) + 'px'; requestAnimationFrame(f); }; requestAnimationFrame(f);
      B[0].onclick = () => { out.textContent = 'Waiting. The ball keeps moving: somebody else does the waiting.'; x.later(() => { out.textContent = 'The answer arrived. Nothing was blocked.'; }, 2000); };
      B[1].onclick = () => { out.textContent = 'Computing. Nothing can move or be clicked.'; x.later(() => { new Function(burn)(); out.textContent = 'Done. For 2 seconds this page was frozen, because one thread does everything.'; }, 60); };
      B[2].onclick = () => { try { const w = new Worker(URL.createObjectURL(new Blob([burn + 'postMessage(1)']))); out.textContent = 'The same computation on another thread. The ball doesn\'t care.'; w.onmessage = () => { out.textContent = 'The worker sent its result. The page never stopped.'; w.terminate(); }; w.onerror = () => { out.textContent = 'This browser blocks workers here.'; }; } catch { out.textContent = 'This browser blocks workers here.'; } };
    }
  },
  12: {
    title: 'Create a ghost message', intro: 'The left counter is a stored number that each screen must remember to update. The right one counts the list. Close alerts in different ways.',
    s: { open: [1, 2, 3, 4, 5], n: 5 },
    c: [{ t: 'btn', l: 'Start again', f: s => { s.open = [1, 2, 3, 4, 5]; s.n = 5; } }],
    on: { list: (s, v) => { s.open = s.open.filter(i => i !== +v); s.n--; }, pop: (s, v) => { s.open = s.open.filter(i => i !== +v); } },
    v: s => `<div class="pair" style="margin-bottom:20px"><div><div class="big" style="color:var(--${s.n === s.open.length ? 'ink' : 'red'})">${s.n}</div><p>stored counter</p></div><div><div class="big" style="color:var(--green)">${s.open.length}</div><p>counted from the list</p></div></div>
      <ul class="rows box">${s.open.map(i => `<li><span>Machine ${40 + i} is too hot</span><span class="seg"><button data-k="list" data-v="${i}">Close here</button><button data-k="pop" data-v="${i}">Close in the pop-up</button></span></li>`).join('') || '<li>No open alerts.</li>'}</ul>` +
      say(s.n === s.open.length ? 'Both agree, so far.' : `The stored counter says ${s.n}, the truth is ${s.open.length}. The pop-up was written later, by someone who didn't know about the counter.`)
  },
  13: {
    title: 'One panel, six realities', intro: 'The same temperature panel, built carelessly and carefully. Change what really happens and compare.',
    s: { st: 'stale' },
    c: [{ k: 'st', t: 'seg', l: 'What really happens', o: [['load', 'Loading'], ['data', 'All good'], ['empty', 'No data'], ['err', 'Server error'], ['part', 'One part failed'], ['stale', 'Connection lost']] }],
    v: s => {
      const T = {
        load: ['', 'Loading temperature for machine 42', 'A blank panel looks broken. People click again, and you get double requests.'],
        data: ['<b class="big">61°</b>', '<b class="big">61°</b><br>2 seconds ago', 'On a good day both look fine. That\'s why nobody notices the difference in a demo.'],
        empty: ['No data', 'No readings today. The last one came yesterday at 18:04. <u>Check the sensor</u>', '"No data" leaves a question. The other version says what is known and what to do.'],
        err: ['Error 500', 'We can\'t load the temperature right now. The machine isn\'t affected. <u>Try again</u>', 'The technician\'s real question is "is my machine OK?"'],
        part: ['Error 500', '<b class="big">61°</b><br>2 seconds ago<br>Vibration unavailable since 10:42', 'One broken service shouldn\'t take the working parts with it.'],
        stale: ['<b class="big">61°</b>', '<b class="big" style="opacity:.45">61°</b><br><b>Not live.</b> Connection lost 20 minutes ago', 'The careless panel looks perfect, and it\'s the dangerous one: the machine may be at 95° by now.']
      }[s.st];
      return `<div class="pair" style="gap:18px"><div class="box ${s.st === 'stale' ? 'bad' : ''}" style="flex:1 1 260px;min-height:170px"><strong>Careless</strong><p>${T[0] || '&nbsp;'}</p></div><div class="box" style="flex:1 1 260px;min-height:170px"><strong>Careful</strong><p>${T[1]}</p></div></div>` + say(T[2]);
    }
  },
  14: {
    title: 'Break the attack chain', intro: 'This is the shape of the Capital One breach. The attacker needs every step. Switch on a defence and see how far they get.',
    s: { on: {} }, c: [],
    on: { on: (s, v) => { s.on = { ...s.on, [v]: !s.on[v] }; } },
    v: s => {
      const S = [['Trick the firewall into making requests', 'Limit where it can connect'], ['Ask the internal address for keys', 'Require a special token first'], ['Use the keys to read storage', 'Least privilege: no access to files'], ['Copy 106 million records', 'Alarm on unusual reads']];
      const stop = S.findIndex((_, i) => s.on[i]), c = Object.values(s.on).filter(Boolean).length;
      return `<div class="hops">${S.map(([a, d], i) => `<div class="hop ${stop < 0 || i < stop ? 'bad' : i === stop ? 'good' : ''}">${a}<small>${stop < 0 || i < stop ? 'Attacker gets through' : i === stop ? 'Stopped here' : 'Never reached'}</small><button data-k="on" data-v="${i}" aria-pressed="${!!s.on[i]}" style="margin-top:12px;font-size:14px;border-radius:9px;${s.on[i] ? 'background:var(--ink);color:var(--bg)' : 'color:inherit;border-color:currentColor'}">${d}</button></div>`).join('')}</div>` +
        say(c === 0 ? 'No defences: the data is gone.' : c === 1 ? stop === 3 ? 'Noticed late. They\'re inside, but the damage is limited.' : 'One defence was enough. But what if that one fails too?' : `${c} defences. If one fails, the next still holds. That's defence in depth.`);
    }
  },
  16: {
    title: 'Release a bug on purpose', intro: 'The new version has a serious bug. Each dot is 1% of your users. Choose how you release and how long it takes you to notice.',
    s: { st: 'all', t: 12 },
    c: [{ k: 'st', t: 'seg', l: 'Release', o: [['all', 'Everyone at once'], ['roll', 'Rolling, 10% every 5 min'], ['blue', 'Blue-green'], ['can', 'Canary']] }, { k: 't', t: 'range', l: 'You notice after', min: 1, max: 60, f: v => `${v} min` }],
    v: s => {
      const t = +s.t, h = { all: 100, blue: 100, roll: Math.min(100, 10 * Math.ceil(t / 5)), can: t <= 15 ? 1 : t <= 30 ? 10 : 100 }[s.st], back = { all: 20, roll: 10, blue: 1, can: 1 }[s.st];
      return `<div class="dots" role="img" aria-label="${h} of 100 users hit">${Array.from({ length: 100 }, (_, i) => `<i class="${(i * 37 % 100) < h ? 'x' : ''}"></i>`).join('')}</div><div class="pair" style="margin-top:22px"><div><div class="big">${h}%</div><p>of users meet the bug</p></div><div><div class="big">${t + back} min</div><p>until everyone is safe: ${t} to notice, about ${back} to go back</p></div></div>` +
        say({ all: 'Everybody is your tester.', roll: 'Better, but it keeps spreading while nobody looks.', blue: 'Everyone is hit, but the way back is one switch.', can: t > 30 ? 'A canary nobody watches is just a slow release. You need good monitoring.' : 'A bad morning for a few, instead of for everyone.' }[s.st]) + '<p style="color:var(--dim);margin:10px 0 0;font-size:15px">Times are examples. The canary goes to 10% after 15 minutes and to everyone after 30.</p>';
    }
  },
  17: {
    title: 'Spend the error budget', intro: 'Choose a target, then have a bad month.',
    s: { slo: '99.9', n: 2, d: 15 },
    c: [{ k: 'slo', t: 'seg', l: 'Target over 30 days', o: ['99', '99.5', '99.9', '99.99'].map(x => [x, x + '%']) }, { k: 'n', t: 'range', l: 'Incidents this month', min: 0, max: 8, f: v => v }, { k: 'd', t: 'range', l: 'Each one lasts', min: 1, max: 120, f: v => `${v} min` }],
    v: s => {
      const b = (1 - s.slo / 100) * 43200, u = s.n * s.d, p = u / b * 100;
      return bars([bar('Budget', 100, mins(b), 'var(--green)'), bar('Spent', p, u ? mins(u) : 'nothing', p > 100 ? 'var(--red)' : 'var(--amber)')]) +
        say(p > 100 ? `You spent ${p > 1000 ? 'more than ten times' : Math.round(p) + '% of'} your budget. Stop releasing features and work on reliability.` : p > 70 ? 'Almost gone. Slow down and take no risks this month.' : 'Plenty left. You can afford to release faster.') + (s.slo === '99.99' ? '<p>With 99.99%, a person can\'t even wake up and open a laptop in time. Recovery must be automatic.</p>' : '');
    }
  },
  18: {
    title: 'Survive nine o\'clock', intro: 'Normal load is 30 jobs per second. From second 10 to second 30 everyone logs in. Each worker does 10 jobs per second.',
    s: { peak: 90, w: 5, a: 3, l: 3 },
    c: [{ k: 'peak', t: 'range', l: 'Peak load', min: 30, max: 200, step: 10, f: v => `${v} per second` }, { k: 'w', t: 'range', l: 'Workers', min: 2, max: 20, f: v => v }],
    v: s => {
      let q = 0, max = 0, end = 0; const Q = [];
      for (let t = 0; t <= 120; t++) { q = Math.max(0, q + (t >= 10 && t < 30 ? +s.peak : 30) - s.w * 10); Q.push(q); if (q > max) max = q; if (q > 0) end = t; }
      const top = Math.max(max, 100), pts = Q.map((v, i) => `${i * 5},${150 - v / top * 140}`).join(' '), wait = max / (s.w * 10), grow = s.w * 10 < 30;
      return `<svg class="graph" style="max-width:900px" viewBox="0 0 600 178" role="img" aria-label="Jobs waiting over two minutes, maximum ${n0(max)}"><rect x="50" y="6" width="100" height="144" fill="var(--ask)"/><text x="100" y="24" fill="var(--ask-t)">peak</text><polygon points="0,150 ${pts} 600,150" fill="var(--${grow || wait > 30 ? 'red' : 'blue'})"/><line x1="0" y1="150" x2="600" y2="150" stroke="var(--ink)" stroke-width="2"/><text x="4" y="171" style="text-anchor:start" fill="var(--ink)">0 s</text><text x="596" y="171" style="text-anchor:end" fill="var(--ink)">2 min</text></svg>
      <div class="pair" style="margin-top:14px"><div><div class="big">${n0(max)}</div><p>jobs waiting at the worst moment</p></div><div><div class="big">${n0(wait)} s</div><p>longest wait for one job</p></div></div>` +
        say(grow ? 'Too few workers even for a normal day. The queue never empties: it only hides the failure.' : max === 0 ? 'No queue at all, and most of these workers sleep all day. You pay for that.' : end >= 120 ? 'Two minutes later the queue still isn\'t empty. The peak was short, the pain isn\'t.' : `The queue absorbs the peak and is empty again at second ${end + 1}. Is a ${n0(wait)} second wait acceptable? That's a business question.`);
    }
  },
  19: {
    title: 'Interrupt an AI job', intro: 'Start a job, then refresh the page, crash the worker or send back a broken answer. Compare the demo with the product.',
    s: { m: 'demo', st: 0, tries: 1, ev: '' },
    c: [{ k: 'm', t: 'seg', l: 'Where the state lives', o: [['demo', 'In memory'], ['prod', 'In the database']] },
      { t: 'btn', l: 'Start the job', f: (s, x) => { x.clear(); s.st = 1; s.tries = 1; s.ev = ''; const go = () => { if (s.st > 0 && s.st < 4) { s.st++; x.draw(); x.later(go, 1700); } }; x.go = go; x.later(go, 1700); } },
      { t: 'btn', l: 'Refresh the page', f: (s, x) => { if (s.st < 1) return; if (s.m === 'demo') { x.clear(); s.st = 0; s.ev = 'The page forgot everything. The work is lost, and you already paid for the model call.'; } else s.ev = 'The page asks for job 17 by its ID and carries on where it was.'; } },
      { t: 'btn', l: 'Crash the worker', f: (s, x) => { if (s.st < 1 || s.st > 3) return; x.clear(); if (s.m === 'demo') { s.st = 0; s.ev = 'The job disappeared. No error, no trace. The user is still waiting.'; } else { s.st = 1; s.ev = 'The job is still in the table. Another worker picks it up and starts it again.'; x.later(x.go, 1700); } } },
      { t: 'btn', l: 'Return a broken answer', f: (s, x) => { if (s.st !== 2 && s.st !== 3) return; x.clear(); if (s.m === 'demo') { s.st = 4; s.ev = 'Shown to the user as it is, wrong number included.'; } else if (s.tries >= 3) { s.st = -1; s.ev = 'Three tries are over. The job is marked as failed, clearly, with a button to try again.'; } else { s.tries++; s.st = 2; s.ev = `The check refused it. Try ${s.tries} of 3, with the reason included.`; x.later(x.go, 1700); } } }],
    on: { m: (s, v, x) => { x.clear(); s.st = 0; s.ev = ''; } },
    v: s => `<div class="hops">${[['Queued', s.m === 'demo' ? 'only in memory' : 'saved, with an ID'], ['Running', `the model writes, try ${s.tries}`], ['Checking', s.m === 'demo' ? 'nobody checks' : 'structure, rules, numbers'], s.m === 'demo' ? ['Shown', 'straight to the user'] : ['Needs review', 'a person decides']].map(([a, b], i) => hop(a, b, s.st < 0 ? 'bad' : i + 1 === s.st ? (i === 3 ? (s.ev.startsWith('Shown') ? 'bad' : 'good') : 'ask') : i + 1 < s.st ? 'good' : '')).join('')}</div>` + say(s.ev || (s.st === 0 ? 'No job yet. Start one, then interrupt it.' : s.st === 4 ? 'Finished. Now do it again and interrupt it.' : 'Working. Interrupt it now.'))
  }
};

// Turns one entry of SIMS into a working section. Returns a function that stops it.
function mount(el, sim) {
  const s = structuredClone(sim.s), T = new Set(); let live = true;
  const x = {
    alive: () => live, clear: () => { T.forEach(clearTimeout); T.clear(); }, draw,
    later: (f, ms) => { const t = setTimeout(() => { T.delete(t); if (live) f(); }, ms); T.add(t); }
  };
  el.innerHTML = `<div class="wrap"><h2>Experiment: ${sim.title[0].toLowerCase() + sim.title.slice(1)}</h2><p>${sim.intro}</p>${sim.c.length ? `<div class="ctl">${sim.c.map((c, i) =>
    c.t === 'seg' ? `<fieldset><legend>${c.l}</legend><div class="seg">${c.o.map(([v, l]) => `<button data-k="${c.k}" data-v="${v}">${l}</button>`).join('')}</div></fieldset>`
      : c.t === 'range' ? `<div><label for="r-${c.k}">${c.l}: <output></output></label><input type="range" id="r-${c.k}" data-r="${i}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${s[c.k]}"></div>`
        : `<button class="go" data-b="${i}">${c.l}</button>`).join('')}</div>` : ''}<div class="stage"></div></div>`;
  const stage = el.querySelector('.stage');
  function draw() {
    const f = document.activeElement, id = stage.contains(f) ? `[data-k="${f.dataset.k}"][data-v="${f.dataset.v}"]` : '';
    stage.innerHTML = sim.v(s);
    if (id) stage.querySelector(id)?.focus();
    el.querySelectorAll('.ctl [data-k]').forEach(b => b.setAttribute('aria-pressed', String(s[b.dataset.k]) === b.dataset.v));
    el.querySelectorAll('[data-r]').forEach(r => { const c = sim.c[r.dataset.r]; r.previousElementSibling.querySelector('output').textContent = c.f(+s[c.k]); });
  }
  const press = b => {
    if (b.dataset.k) { const { k, v } = b.dataset, h = sim.on?.[k]; if (k in s && typeof s[k] !== 'object') s[k] = v; h?.(s, v, x); }
    else sim.c[b.dataset.b].f?.(s, x);
    if (!sim.live) draw();
  };
  el.onclick = e => { const b = e.target.closest('[data-k],[data-b]'); if (b) press(b); };
  el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-k]')) { e.preventDefault(); press(e.target); } };
  el.oninput = e => { const r = e.target.dataset.r; if (r) { s[sim.c[r].k] = +e.target.value; draw(); } };
  draw(); sim.live?.(el, x);
  return () => { live = false; x.clear(); };
}
