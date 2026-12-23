// Everything that is only atmosphere: the living pictures, page transitions, figures that switch on, and sound.
// The course works the same without this file's effects: they are off with "reduce motion", and each part fails quietly.

// ---------- sound ----------
// No audio files: every sound is computed here. One key (D) for the whole site, so nothing clashes unless it should.
function Sound(ctx, out = ctx.destination) {
  const N = (k, o = {}) => Object.assign(ctx['create' + k](), o), hz = s => 146.83 * 2 ** (s / 12);          // s = semitones above D3
  const gain = (v, to) => { const g = N('Gain'); g.gain.value = v; g.connect(to); return g; };
  const comp = N('DynamicsCompressor'); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(out);
  const main = gain(.9, comp), amb = gain(1, main), ir = ctx.createBuffer(2, ctx.sampleRate * 3.4, ctx.sampleRate), noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const p = i / d.length; l += (Math.random() * 2 - 1 - l) * (.7 - p * .55); d[i] = l * (1 - p) ** 3.2; } }
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const hall = N('Convolver'); hall.buffer = ir; hall.connect(gain(.55, main));
  const shape = (p, t, a, peak, d) => { p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.setTargetAtTime(0, t + a, d / 4); };
  const slide = (p, t, from, to, d) => { p.setValueAtTime(from, t); if (to !== from) p.exponentialRampToValueAtTime(to, t + d); };
  // one tone: type, frequency (from, to), start, length, loudness, attack, low-pass, reverb, position
  const tone = ({ w = 'sine', f, f2 = f, t = 0, d = .3, v = .1, a = .004, lp, wet = 0, pan = 0, det = 0 }) => {
    t += ctx.currentTime; const o = N('Oscillator', { type: w }), g = N('Gain'), p = N('StereoPanner'); o.detune.value = det; p.pan.value = pan; slide(o.frequency, t, f, f2, d); shape(g.gain, t, a, v, d);
    let n = o; if (lp) { const l = N('BiquadFilter'); l.type = 'lowpass'; l.frequency.setValueAtTime(lp[0], t); l.frequency.linearRampToValueAtTime(lp[1] ?? lp[0], t + (lp[2] ?? d)); n.connect(l); n = l; }
    n.connect(g); g.connect(p); p.connect(main); if (wet) { const s = N('Gain'); s.gain.value = wet; p.connect(s); s.connect(hall); } o.start(t); o.stop(t + a + d * 1.8 + .1);
  };
  const air = ({ k = 'bandpass', f, f2 = f, q = 1, t = 0, d = .3, v = .1, a = .01, wet = 0, pan = [0, 0] }) => {
    t += ctx.currentTime; const s = N('BufferSource', { buffer: noise, loop: true }), b = N('BiquadFilter', { type: k }), g = N('Gain'), p = N('StereoPanner'); b.Q.value = q; slide(b.frequency, t, f, f2, d); shape(g.gain, t, a, v, d); p.pan.setValueAtTime(pan[0], t); p.pan.linearRampToValueAtTime(pan[1], t + d + a);
    s.connect(b); b.connect(g); g.connect(p); p.connect(main); if (wet) { const r = N('Gain'); r.gain.value = wet; p.connect(r); r.connect(hall); } s.start(t, Math.random() * 3); s.stop(t + a + d * 1.8 + .1);
  };
  const bell = (s, t = 0, v = .06, d = 1.1, pan = 0) => { tone({ f: hz(s), t, d, v, wet: .7, pan }); tone({ f: hz(s) * 2.004, t, d: d * .5, v: v * .35, wet: .5, pan }); tone({ f: hz(s) * 5.02, t, d: d * .1, v: v * .16, pan }); };
  const pad = (s, t = 0, v = .03, d = 5, a = 1.6) => [-7, 6].forEach((det, i) => tone({ w: 'sawtooth', f: hz(s), det, t, d, v, a, lp: [260, 1100, a * 1.3], wet: .6, pan: i ? .45 : -.45 }));
  const crackle = (t = 0, n = 5, v = .05) => { for (let i = 0; i < n; i++) air({ k: 'highpass', f: 2600, t: t + Math.random() * .22, d: .012 + Math.random() * .02, v: v * (.4 + Math.random() * .6), a: .001 }); };

  // ambience: city, rain, neon hum (100 Hz: European mains, twice per cycle), a low drone, and slow chords
  const loop = (k, f, q, v) => { const s = N('BufferSource', { buffer: noise, loop: true }), b = N('BiquadFilter', { type: k }); b.frequency.value = f; b.Q.value = q; const g = gain(v, amb); s.connect(b); b.connect(g); s.start(); return g.gain; };
  const city = loop('lowpass', 320, .3, .035), rain = loop('bandpass', 1900, .45, 0), mist = loop('bandpass', 5600, .8, 0), buzz = gain(0, amb), dg = gain(.011, amb), dl = N('BiquadFilter', { type: 'lowpass' }), drones = [];
  dl.frequency.value = 170; dl.connect(dg); { const o = N('Oscillator'), g = N('Gain'); o.frequency.value = .045; g.gain.value = 70; o.connect(g); g.connect(dl.frequency); o.start(); }
  for (const [w, m, det] of [['sawtooth', .5, -5], ['sawtooth', .5, 6], ['sine', .25, 0]]) { const o = N('Oscillator', { type: w }); o.frequency.value = hz(0) * m; o.detune.value = det; o.connect(dl); o.start(); drones.push([o, m]); }
  { const o = N('Oscillator', { type: 'sawtooth' }), h = N('BiquadFilter', { type: 'highpass' }); o.frequency.value = 100; h.frequency.value = 700; o.connect(h); h.connect(buzz); o.start(); }
  const KEYS = [[0, [[0, 7, 15, 22, 26], [-4, 8, 12, 19, 24]]], [0, [[0, 7, 15, 22, 26], [-4, 8, 12, 19, 24]]], [-7, [[-7, 5, 8, 15, 22], [0, 7, 12, 15, 19]]], [3, [[3, 10, 15, 19, 26], [-2, 5, 12, 17, 22]]], [-4, [[-4, 8, 12, 15, 22], [-5, 7, 12, 14, 17]]]];
  let key = KEYS[0], turn = 0, rich = 0;
  const S = {
    ctx, amb,
    place(week, wet, progress) { key = KEYS[week] || KEYS[0]; rich = progress; const t = ctx.currentTime; for (const [o, m] of drones) o.frequency.setTargetAtTime(hz(key[0]) * m, t, .8); rain.setTargetAtTime(wet ? .03 : .009, t, .6); mist.setTargetAtTime(wet ? .008 : .002, t, .6); buzz.gain.setTargetAtTime(wet ? .0045 : .0012, t, .4); },
    level(v) { amb.gain.setTargetAtTime(v, ctx.currentTime, .7); },
    chord() { const c = key[1][turn++ % 2], n = 2 + Math.min(3, Math.floor(rich * 4)); c.slice(0, n).forEach((s, i) => pad(s, i * .25, .02 * S.soft)); if (rich >= .25) for (let i = 0; i < 4; i++) bell(c[2 + i % 3] + 12, 2.4 + i * .42 + Math.random() * .05, .01 * S.soft, 1.6, i % 2 ? .5 : -.5); },
    soft: 1,
    drip() { const f = 900 + Math.random() * 1500; tone({ f, f2: f * 1.7, d: .035, v: .02 * S.soft, a: .001, wet: 1.4, pan: Math.random() * 1.6 - .8 }); },
    tick() { tone({ f: 1500, f2: 620, d: .05, v: .16, a: .001, wet: .12 }); air({ f: 3800, q: 1.5, d: .02, v: .3, a: .001 }); },
    over() { tone({ w: 'sawtooth', f: 100, d: .34, v: .07, a: .02, lp: [2600, 700] }); bell(19, .02, .05, .8); crackle(0, 3, .07); },
    page(dir) { air({ f: dir > 0 ? 340 : 3400, f2: dir > 0 ? 3400 : 340, q: .8, d: .36, v: .13, a: .1, wet: .25, pan: [-.8 * dir, .8 * dir] }); tone({ f: 92, f2: 44, d: .34, v: .16, a: .02 }); },
    week(w) { tone({ w: 'sawtooth', f: 240, f2: 32, d: .22, v: .09, lp: [1500, 120] }); air({ f: 3000, f2: 200, d: .2, v: .06 }); tone({ f: 78, f2: 40, t: .24, d: .5, v: .3, a: .002, wet: .3 }); air({ k: 'lowpass', f: 420, t: .24, d: .06, v: .3, a: .001, wet: .4 }); crackle(.27, 7, .06); (KEYS[w] || KEYS[0])[1][0].slice(0, 4).forEach((s, i) => pad(s, .3 + i * .05, .022, 2.4, .35)); },
    // the three verdicts are one chord in three states: resolved, suspended, clashing
    verdict(v) {
      if (v === 2) { bell(5, 0, .05, .3); bell(0, 0, .05, 1.4); bell(4, .17, .06, 1.6); bell(7, .24, .05, 1.6, .3); bell(12, .32, .05, 1.8, -.3); }
      else if (v === 1) { bell(0, 0, .05, 1.3); bell(5, .1, .055, 1.5, .25); bell(7, .2, .045, 1.5, -.25); }
      else { [0, 1, 6].forEach((s, i) => tone({ w: 'sawtooth', f: hz(s), f2: hz(s - .7), t: i * .03, d: .6, v: .04, lp: [1100, 240], wet: .35 })); tone({ f: 60, f2: 38, d: .35, v: .2 }); crackle(.05, 4, .035); }
    },
    result(ok) { [[-7, 0, 3, 8], [-5, 2, 5, 9], ok ? [0, 4, 7, 12, 16] : null].forEach((c, i) => c?.forEach((s, j) => { pad(s, i * .75, .026, i === 2 ? 3.6 : 1.1, .12); if (i === 2) bell(s + 12, 1.5 + j * .09, .03, 2); })); },
    slider(p) { const st = [0, 3, 5, 7, 10], i = Math.round(p * 14); tone({ w: 'triangle', f: hz(st[i % 5] + 12 * Math.floor(i / 5)), d: .12, v: .13, wet: .2, pan: p - .5 }); },
    lamp(i) { bell([0, 7, 12, 15, 19, 22, 24, 27][i % 8] + 12, 0, .024, .6, (i % 3 - 1) * .4); },
    fold(open) { bell(open ? 7 : 12, 0, .05, .4); bell(open ? 12 : 7, .07, .045, .5); },
    zap() { crackle(0, 6, .12); tone({ w: 'square', f: 100, d: .16, v: .022, lp: [1800] }); },
    thunder() { for (let i = 0; i < 5; i++) air({ k: 'lowpass', f: 210 - i * 24, f2: 60, t: .5 + i * (.22 + Math.random() * .2), d: 1.2 + Math.random(), v: .75 / (1 + i * .35), a: .05 + i * .05, wet: .5, pan: [Math.random() - .5, Math.random() - .5] }); },
    start() { bell(0, 0, .05, 1.4); bell(7, .12, .045, 1.5, .3); bell(15, .24, .04, 1.8, -.3); crackle(0, 6, .04); tone({ f: 60, f2: 74, d: 1.2, v: .12, a: .3 }); }
  };
  return S;
}

const FX = (() => {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.documentElement, one = s => document.querySelector(s), all = (s, e = document) => [...e.querySelectorAll(s)];
  const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

  // ---------- the switch for sound ----------
  let S = null, on = false, want = mem.get('swe-sound') === '1', here = null, quiet = 1;
  const play = (n, ...a) => { if (on && S && !document.hidden) try { S[n](...a); } catch { } };
  const progress = () => { try { return STOPS.filter(done).length / STOPS.length; } catch { return 0; } };
  const settle = () => { if (!S || !here) return; const deep = scrollY > innerHeight * .6; quiet = deep ? .4 : 1; S.soft = deep ? .6 : 1; S.level(quiet); };
  async function sound(v) {
    want = v; mem.set('swe-sound', v ? '1' : '0');
    if (v) { try { if (!S) S = Sound(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); await S.ctx.resume(); } catch { want = false; } on = want && S?.ctx.state === 'running'; if (on) { place(); settle(); S.start(); setTimeout(play, 1500, 'chord'); } }
    else { on = false; S?.ctx.suspend(); }
    const b = one('#snd'); b.setAttribute('aria-pressed', on); one('#snd span').textContent = on ? 'Sound on' : 'Sound off';
  }
  const place = () => { if (S && here) S.place(+here.dataset.week || 0, here.dataset.page === 'home', progress()); };
  setInterval(() => play('chord'), 9000); (function drip() { setTimeout(() => { if (here?.dataset.page === 'home' || Math.random() < .25) play('drip'); drip(); }, 500 + Math.random() * 2200); })();
  document.addEventListener('visibilitychange', () => { if (S && want) document.hidden ? S.ctx.suspend() : S.ctx.resume(); });
  // a browser allows sound only after a click, so a remembered "on" waits for the first one
  const wake = e => { removeEventListener('pointerup', wake); removeEventListener('keyup', wake); if (want && !on && !e.target.closest?.('#snd')) sound(true); };
  addEventListener('pointerup', wake); addEventListener('keyup', wake);

  // ---------- living pictures: each scene has a depth map, so the camera can really move ----------
  const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x,-a.y)*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B,D;uniform vec2 res,img,pos,cam;uniform float t,power,kick,zoom,flash,two,smog;uniform vec4 box;uniform float neon;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec2 back(vec2 u,float h){float z=zoom*(.15+h);return (u-cam*(h-.35)+.5*z)/(1.+z);}
void main(){
  vec2 vis=res/(img*max(res.x/img.x,res.y/img.y)),u=((1.-vis)*pos+v*vis-.5)*.965+.5,q=u;
  float h=1.,ph=1.,pd=1.,d=0.,hit=0.,bg=0.;
  for(int i=0;i<22;i++){q=back(u,h);d=texture2D(D,q).r;if(d>=h&&d-h<.1){hit=1.;break;}if(d<h){ph=h;pd=d;bg=d;}h-=1./22.;}
  if(hit>.5){float a=d-h,b=ph-pd;if(d-pd<.16)h=mix(h,ph,clamp(a/max(a+b,1e-4),0.,1.));else h=d;}else h=bg;
  q=back(u,max(h,0.));d=texture2D(D,q).r;
  vec2 ca=(q-.5)*(.0012+kick*.022);
  vec3 c=vec3(texture2D(A,q+ca).r,texture2D(A,q).g,texture2D(A,q-ca).b);
  vec3 o=two>.5?texture2D(B,q).rgb*.3:c*.1;
  vec2 id=vec2(floor(d*34.),floor(q.x*3.+d*5.));
  float far=1.-d,r=hash(id+3.7),w=clamp((power*1.6-far*.75-r*.5)*6.,0.,1.);
  w*=mix(step(.45,hash(id+floor(t*22.)))*.75+.25,1.,smoothstep(.75,1.,w));
  if(power>=1.)w=1.;
  c=mix(o,c,w);
  vec2 bc=(box.xy+box.zw)*.5,bh=(box.zw-box.xy)*.5,e=max(abs(q-bc)-bh,0.)*vec2(img.x/img.y,1.);
  if(bh.x>0.){float gl=exp(-dot(e,e)*2600.);c*=mix(1.,neon,smoothstep(.3,.75,max(c.r,max(c.g,c.b)))*gl);c+=vec3(.55,.1,.6)*max(neon-1.,0.)*exp(-length(e)*26.)*.3;}
  float n=ns(q*vec2(3.,4.5)+vec2(t*.045,t*.018))*.6+ns(q*vec2(7.,9.)-vec2(t*.07,-t*.03))*.4;
  c+=vec3(.42,.07,.5)*(n*n-.16)*far*far*smog*w*(.35+dot(c,vec3(.4)));
  c+=(vec3(.62,.5,.85)*far*far*.55+c*.7)*flash;
  c+=(hash(v*res+fract(t)*91.)-.5)*.022;
  gl_FragColor=vec4(c,1.);}`;
  // where the neon signs are in the picture (0 to 1), and the lesson behind each door
  const SIGNS = { hero: [['day-18-2', 'Lesson 18: caching', .690, .497, .738, .749], ['day-4', 'Lesson 4: state', .474, .356, .508, .525], ['day-3', 'Lesson 3: SQL', .577, .688, .601, .777], ['day-18-3', 'Lesson 18: queues', .633, .736, .658, .902], ['day-17', 'Lesson 17: when things fail', .499, .238, .637, .296]], under: [['', '', .10, .57, .22, .98], ['', '', .74, .18, .83, .57]] };
  let gl = null, cv, U = {}, tex = {}, now = null, tick = 0, t0 = 0, power = 0, kick = 0, flash = 0, zap = null, hover = null, scale = 1, slow = [], cam = [0, 0], aim = [0, 0], nextZap = 4, nextBolt = 16, raf = 0;
  function boot() {
    cv = document.createElement('canvas'); cv.className = 'live3d'; cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) return false;
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(h)); return false; } gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false; gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['A', 'B', 'D', 'res', 'img', 'pos', 'cam', 't', 'power', 'kick', 'zoom', 'flash', 'two', 'smog', 'box', 'neon']) U[n] = gl.getUniformLocation(p, n);
    gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.D, 2); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); off(); });
    return true;
  }
  const off = () => { cancelAnimationFrame(raf); raf = 0; cv?.remove(); gl = null; now = null; root.classList.remove('gl'); };
  const load = src => tex[src] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => { try { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ok({ x, w: i.naturalWidth, h: i.naturalHeight }); } catch (e) { no(e); } }; i.onerror = no; i.src = src; });
  async function scene(page) {
    now = null; cancelAnimationFrame(raf); raf = 0; if (!gl) return;
    const box = page.querySelector('.hero .pic,.scene'), im = box?.querySelector('img:last-of-type'); if (!im) { cv.remove(); return; }
    const src = im.getAttribute('src'), name = src.match(/([\w-]+)\.webp/)[1], id = {}; now = id;
    try {
      const [A, D, B] = await Promise.all([load(src), load(src.replace('.webp', '-d.webp')), name === 'hero' ? load(src.replace('.webp', '-off.webp')) : null]); if (now !== id) return;
      Object.assign(id, { A, B, D, box, name, im, home: name === 'hero' && page.dataset.page === 'home' }); power = 0; t0 = performance.now(); tick = t0; nextZap = 3.5; nextBolt = 12 + Math.random() * 14; slow = [];
      [A, B || A, D].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.x); });
      fit(); draw(t0); box.append(cv); raf = requestAnimationFrame(frame);
    } catch (e) { off(); }
  }
  const focus = im => getComputedStyle(im).objectPosition.split(' ').map(x => parseFloat(x) / 100);
  function fit() {
    const w = now.box.clientWidth, h = now.box.clientHeight, r = Math.min(devicePixelRatio || 1, 1.5, 1900 / w) * scale; cv.width = Math.round(w * r); cv.height = Math.round(h * r); now.w = w; now.h = h; now.pos = focus(now.im); gl.viewport(0, 0, cv.width, cv.height);
    if (now.home) doors();
  }
  function draw(ms) {
    const t = (ms - t0) / 1000, dt = Math.min(.1, (ms - tick) / 1000); tick = ms; const len = now.home ? 1.9 : .85; power = Math.min(1, t / len); kick *= Math.exp(-dt * 6);
    const s = Math.min(1, scrollY / (now.h || 1)), soft = 1 - Math.exp(-dt * 3.2); cam[0] += (aim[0] * .018 + Math.sin(t * .23) * .0045 - cam[0]) * soft; cam[1] += (aim[1] * .013 + Math.cos(t * .19) * .003 - cam[1]) * soft;
    if (t > nextZap && !zap && power >= 1) { const L = SIGNS[now.name]; if (L) { zap = [L[Math.floor(Math.random() * L.length)], t]; if (scrollY < innerHeight * .5) play('zap'); } nextZap = t + 5 + Math.random() * 9; }
    let box = [0, 0, 0, 0], neon = 1; if (zap) { const p = t - zap[1]; if (p > .55) zap = null; else { box = zap[0].slice(2); neon = [.25, 1, .15, .5, 1.1, .3, 1][Math.floor(p / .08)] ?? 1; } } if (hover) { box = hover.slice(2); neon = 1.55 + Math.sin(t * 40) * .06; }
    if (now.home || now.name === 'sky') { if (t > nextBolt) { nextBolt = t + 18 + Math.random() * 26; now.bolt = t; if (scrollY < innerHeight * .8) play('thunder'); } const p = t - (now.bolt ?? -9); flash = p < 0 || p > .6 ? 0 : (p < .07 ? p / .07 : p < .16 ? .35 : Math.exp(-(p - .16) * 8)) * .8; } else flash = 0;
    const e = 1 - (1 - Math.min(1, t / (len * 1.5))) ** 3; gl.uniform2f(U.res, cv.width, cv.height); gl.uniform2f(U.img, now.A.w, now.A.h); gl.uniform2f(U.pos, ...now.pos); gl.uniform2f(U.cam, ...cam);
    for (const [k, v] of [['t', t % 600], ['power', power], ['kick', kick], ['zoom', (1 - e) * .13 + s * .22 + kick * .03], ['flash', flash], ['two', now.B ? 1 : 0], ['smog', now.name === 'desk' ? 0 : 1.5], ['neon', neon]]) gl.uniform1f(U[k], v); gl.uniform4f(U.box, ...box);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(ms) {
    if (!now?.A) return; raf = requestAnimationFrame(frame); if (scrollY > now.h) { tick = ms; return; }
    const dt = ms - tick; if (dt < 12) return; if (power >= 1 && dt < 900) { slow.push(dt); if (slow.length > 40) { const m = slow.sort((a, b) => a - b)[20]; slow = []; if (m > 27 && !window.__fx) { if (scale < .5) { off(); return; } scale *= .7; fit(); } } }
    if (now.w !== now.box.clientWidth || now.h !== now.box.clientHeight) fit(); draw(ms);
  }
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') aim = [e.clientX / innerWidth * -2 + 1, e.clientY / innerHeight * -2 + 1]; }, { passive: true });

  // the neon signs are doors: each opens the lesson it names
  function doors() {
    let el = one('#doors'); if (!el) { el = document.createElement('nav'); el.id = 'doors'; el.setAttribute('aria-label', 'Lessons behind the neon signs'); el.innerHTML = SIGNS.hero.map((s, i) => `<a href="#${s[0]}" data-i="${i}"><span>${s[1]}</span></a>`).join(''); one('.hero').append(el);
      for (const [a, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) el.addEventListener(a, e => { const d = e.target.closest?.('a'); if (!d) return; const s = v ? SIGNS.hero[d.dataset.i] : null; if (s && s !== hover) play('over'); hover = s; }, true); }
    const { w, h, pos, A } = now, k = Math.max(w / A.w, h / A.h), vx = w / (A.w * k), vy = h / (A.h * k), X = u => (((u - .5) / .965 + .5) - (1 - vx) * pos[0]) / vx * w, Y = u => (((u - .5) / .965 + .5) - (1 - vy) * pos[1]) / vy * h, b = now.box.getBoundingClientRect(), H = one('.hero').getBoundingClientRect(), busy = all('.hero h1,.hero p,.hero .btn').map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); });
    all('a', el).forEach((a, i) => { const s = SIGNS.hero[i], x = X(s[2]) + b.left - H.left, y = Y(s[3]) + b.top - H.top, W = X(s[4]) - X(s[2]), Z = Y(s[5]) - Y(s[3]); a.style.cssText = `left:${x - 6}px;top:${y - 6}px;width:${W + 12}px;height:${Z + 12}px`; a.classList.toggle('flip', x + W / 2 > w * .72);
      a.hidden = x < 4 || x + W > w - 4 || y < 66 || y + Z > h - 10 || busy.some(r => r.right > x + H.left && r.left < x + W + H.left && r.bottom > y + H.top && r.top < y + Z + H.top - 26); });
  }

  // ---------- moving between pages ----------
  // Same week: a light beam wipes the page, forwards or backwards. New week: the power goes out and comes back. From a picture: it grows into the header.
  function move(a, b, pic, run) {
    if (still || !document.startViewTransition) { run(); return; }
    const P = pages.indexOf(b) - pages.indexOf(a), w = b.dataset.week || '', kind = pic ? 'pic' : w !== (a.dataset.week || '') ? 'week' : P > 0 ? 'fwd' : 'back';
    root.dataset.move = kind; one('#beam').dataset.week = w; kind === 'week' ? play('week', +w || 0) : play('page', P > 0 ? 1 : -1);
    if (pic) pic.style.viewTransitionName = 'scene';
    const v = document.startViewTransition(() => { if (pic) pic.style.viewTransitionName = ''; kick = 1; run(); });
    v.finished.catch(() => { }).finally(() => { if (root.dataset.move === kind) delete root.dataset.move; });
  }
  // the title switches on like a sign: each letter strikes at its own moment
  function strike(page) {
    const h = page.querySelector('h1'); if (still || !h) return; h.dataset.text ||= h.textContent; const text = h.dataset.text; h.setAttribute('aria-label', text);
    h.innerHTML = text.split(' ').map(w => `<span class="wd" aria-hidden="true">${[...w].map(c => `<span>${c.replace('&', '&amp;').replace('<', '&lt;')}</span>`).join('')}</span>`).join(' ');
    const L = all('.wd span', h).map(s => s.animate([{ opacity: 0 }, { opacity: 1, textShadow: '0 0 26px var(--neon)', offset: .18 }, { opacity: .15, offset: .3 }, { opacity: 1, textShadow: '0 0 40px var(--neon)', offset: .5 }, { opacity: 1, textShadow: '0 2px 26px #000c' }], { duration: 520, delay: 90 + Math.random() * 330, fill: 'backwards' }).finished);
    Promise.allSettled(L).then(() => { if (h.dataset.text === text) { h.textContent = text; h.removeAttribute('aria-label'); } });
  }

  // ---------- figures switch on: boxes light in order, then the lines draw between them ----------
  const lit = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; lit.unobserve(e.target); power2(e.target); }), { rootMargin: '0px 0px -16% 0px' });
  function power2(d) {
    d.classList.remove('wait'); const nodes = all('.node,.actor,.messageText,.entityBox,.task,.statediagram-state', d).slice(0, 80), lines = all('.edgePaths path,.messageLine0,.messageLine1,.relationshipLine', d), step = Math.min(70, 650 / (nodes.length || 1)), W = d.clientWidth || 1, H = d.clientHeight || 1;
    if (!d.querySelector('.messageText')) { const at = new Map(nodes.map(n => { const r = n.getBoundingClientRect(); return [n, r.left / W + r.top / H]; })); nodes.sort((a, b) => at.get(a) - at.get(b)); }
    nodes.forEach((n, i) => { n.animate([{ opacity: .06 }, { opacity: 1, filter: 'brightness(1.9)', offset: .35 }, { opacity: 1, filter: 'brightness(1)' }], { duration: 420, delay: i * step, fill: 'backwards' }); if (i < 8) setTimeout(play, i * step, 'lamp', i); });
    lines.forEach((l, i) => { let n = 0; try { n = l.getTotalLength(); } catch { } if (n) { l.animate([{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n, opacity: 1 }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0, opacity: 1 }], { duration: 480, delay: 160 + i * step, easing: 'ease-in-out', fill: 'backwards' }); } });
  }

  // ---------- answers ----------
  function verdict(v, box) {
    play('verdict', v); if (still) return; const o = all('.opt', box); if (!o.length) return;
    o.forEach((e, i) => { const mine = e.classList.contains('mine'); e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: mine ? 0 : 150 + i * 60, easing: 'ease-out', fill: 'backwards' }); });
    const m = o.find(e => e.classList.contains('mine')); if (!m) return;
    if (v === 0) m.animate([1, .35, .9, .25, 1].map(b => ({ filter: `brightness(${b})` })), { duration: 380 });
    else { m.classList.add('surge'); setTimeout(() => m.classList.remove('surge'), 900); }
  }

  let first = true;
  return {
    move, verdict, play, result: ok => play('result', ok),
    enter(page) {
      here = page; if (first) { first = false; one('#snd').onclick = () => sound(!on); if (!still && boot()) root.classList.add('gl'); if (!still) all('.fig .dia').forEach(d => { d.classList.add('wait'); lit.observe(d); });
        let q = 0; addEventListener('scroll', () => { if (!q) q = setTimeout(() => { q = 0; settle(); }, 250); }, { passive: true });
        addEventListener('resize', () => { if (now?.A) fit(); }); document.fonts?.ready.then(() => { if (now?.home) doors(); });
        document.addEventListener('click', e => { const b = e.target.closest('button,summary'); if (!b || b.id === 'snd' || b.closest('.opts')) return; b.matches('summary') ? play('fold', !b.parentNode.open) : play('tick'); });
        let last = 0; document.addEventListener('input', e => { const r = e.target; if (r.type !== 'range' || performance.now() - last < 55) return; last = performance.now(); play('slider', (r.value - r.min) / (r.max - r.min || 1)); }); }
      place(); settle(); strike(page); scene(page);
    }
  };
})();
