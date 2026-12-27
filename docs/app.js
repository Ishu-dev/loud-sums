import { Engine, compile, wav } from './engine.js'; import { PIECES, EFFECTS } from './pieces.js'; import { math } from './typeset.js';
const $ = q => document.querySelector(q), clone = x => JSON.parse(JSON.stringify(x)), INK = '#1d36a3', PEN = '#636d7a', RED = '#d01f2e';
let piece = clone(PIECES[0]), ac, node, an, booting, playing = false, step = -1, on = [], hits = [], rows = [];
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls || ''; e.innerHTML = html; return e; };
const say = (m = '') => { $('#note').textContent = m; };

// A shared link holds the piece as text. Only known fields are read, and formulas go through the parser.
function read(h) { try {
  const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), base = PIECES.find(p => p.name === d.n); if (!base || !Array.isArray(d.v) || d.v.length !== base.voices.length) return null;
  const p = clone(base); p.bpm = Math.min(220, Math.max(40, +d.b || base.bpm)); p.auto = !!d.a;
  d.v.forEach((x, j) => { const v = p.voices[j]; [v.y, v.when, v.note] = ['y', 'when', 'note'].map((k, q) => { const s = String(x[q]); try { compile(s); return s; } catch { return v[k]; } }); v.vol = Math.min(1, Math.max(0, Number.isFinite(+x[3]) ? +x[3] : v.vol)); v.on = !!x[4]; }); return p;
} catch { return null; } }
function keep() { const b = new TextEncoder().encode(JSON.stringify({ n: piece.name, b: piece.bpm, a: +piece.auto, v: piece.voices.map(v => [v.y, v.when, v.note, v.vol, +v.on]) })); history.replaceState(null, '', '#' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')); }

const send = m => node?.port.postMessage(m), push = () => send({ set: clone(piece) });
const boot = () => booting ||= (async () => { ac = new AudioContext(); await ac.audioWorklet.addModule('worklet.js'); node = new AudioWorkletNode(ac, 'sums', { numberOfInputs: 0, outputChannelCount: [2] }); an = ac.createAnalyser(); an.fftSize = 4096; node.connect(an).connect(ac.destination); push();
  node.port.onmessage = ({ data: d }) => { if (!playing) return; const bar = step >> 4; step = d.i; on = d.on; piece.voices.forEach((v, j) => { if (rows[j].c.when(0, 55, step, 0, 0, step >> 4)) hits[j] = d.at; }); lamps(); if (bar !== step >> 4) rows.forEach(r => r.steps()); marks(); }; })().catch(e => { booting = null; say('Sound could not start in this browser: ' + e.message); throw e; });
async function play(want = !playing) { await boot(); await ac.resume(); playing = want; step = -1; hits = []; send({ play: want }); $('#play').textContent = want ? 'Stop' : 'Play'; $('#play').classList.toggle('on', want); if (!want) { rows.forEach(r => { r.steps(); r.plot(); }); lamps(); } }

function plot(c, y, d, f, bpm, o = {}) {
  const w = c.clientWidth, h = c.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (!w) return; if (c.width !== w * D) { c.width = w * D; c.height = h * D; }
  const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h);
  const N = Math.min(24000, Math.round(d * 32000)), per = N / w; let max = .05;
  if (!o.pts) { o.pts = []; for (let x = 0; x < w; x++) { let a = 9, b = -9; for (let q = Math.floor(x * per); q <= (x + 1) * per; q++) { const t = q / N * d, v = Math.max(-4, Math.min(4, y(t, f, o.i || 0, t * bpm / 60 % 1, -1, 0))); a = Math.min(a, v); b = Math.max(b, v); } o.pts.push([a, b]); } }
  for (const [a, b] of o.pts) max = Math.max(max, -a, b); const k = (h / 2 - 3) / max;
  g.strokeStyle = PEN; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.strokeStyle = o.off ? '#8a94a1' : INK; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath(); o.pts.forEach(([a, b], x) => { g.lineTo(x, h / 2 - b * k); g.lineTo(x, h / 2 - a * k); }); g.stroke();
  if (o.at >= 0 && o.at < d) { const x = o.at / d * w, p = o.pts[Math.min(w - 1, x | 0)]; g.strokeStyle = g.fillStyle = RED; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.arc(x, h / 2 - p[1] * k, 4.5, 0, 7); g.fill(); }
}
const fit = b => { b.style.fontSize = ''; const full = parseFloat(getComputedStyle(b).fontSize), w = Math.max(...[...b.children].map(m => m.getBoundingClientRect().width)); if (w > b.clientWidth && b.clientWidth) b.style.fontSize = Math.max(14, full * b.clientWidth / w * .985) + 'px'; };

// One formula: typeset until clicked, then plain text that is applied while it is typed.
function field(host, get, set, left, label) {
  const show = () => { const b = el('button', 'f' + (left ? ' y' : ''), math(compile(get()).ast, left)); b.setAttribute('aria-label', `${label}: ${get()}. Edit`); b.onclick = edit; host.replaceChildren(b); fit(b); return b; };
  const edit = () => { const a = el('textarea'), er = el('div', 'err'), was = get(); a.value = was; a.spellcheck = false; a.rows = left ? 3 : 1; a.setAttribute('aria-label', label); er.setAttribute('role', 'alert'); host.replaceChildren(a, er); a.focus();
    a.oninput = () => { try { compile(a.value); er.textContent = ''; set(a.value); } catch (e) { er.textContent = e.message + '. The last good version keeps playing.'; } };
    let gone = false; const close = back => { if (gone) return; gone = true; if (back) set(was); const b = show(); if (back !== undefined) b.focus(); };
    a.onblur = () => close(); a.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') close(true); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); close(false); } }; };
  show(); return show;
}
const save = (name, L, R, rate) => { const a = el('a'); a.href = URL.createObjectURL(new Blob([wav(L, R, rate)], { type: 'audio/wav' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); };
const lamps = () => rows.forEach((r, j) => { const y = playing && on.length ? on[j] : piece.auto ? 1 : +piece.voices[j].on; if (r.lit !== y) { r.lit = y; r.box.classList.toggle('off', !y); r.dig.textContent = y; r.dig.setAttribute('aria-pressed', !!y); r.plot(); } });
const marks = () => rows.forEach(r => { r.st.querySelector('.now')?.classList.remove('now'); if (playing && step >= 0) r.st.children[step & 15].classList.add('now'); });
function toggle(j) { const v = piece.voices[j]; if (!v) return; if (piece.auto) { piece.voices.forEach((x, q) => { x.on = playing && on.length ? !!on[q] : true; }); piece.auto = false; $('#auto').checked = false; } v.on = !v.on; on = piece.voices.map(x => +x.on); push(); keep(); lamps(); }

function build() {
  $('#bpm').value = piece.bpm; $('#auto').checked = piece.auto; for (const b of $('#pieces').children) b.setAttribute('aria-pressed', b.textContent === piece.name);
  $('#voices').replaceChildren(); rows = piece.voices.map((v, j) => {
    const box = el('article', 'v', `<div><button class="dig">1</button><h3>${v.name}</h3><span class="why">${v.why}</span><div class="fy"></div><div class="small"><div><span>plays when</span><div class="fw"></div></div><div><span>note</span><div class="fn"></div></div><label class="vol">volume <input type="range" min="0" max="1" step=".01" value="${v.vol}"></label></div></div><div><div class="st" aria-hidden="true"></div><canvas aria-hidden="true"></canvas></div>`);
    $('#voices').append(box); const r = { box, dig: box.querySelector('.dig'), st: box.querySelector('.st'), cv: box.querySelector('canvas'), c: {}, lit: 1 };
    const comp = () => { for (const k of ['y', 'when', 'note']) r.c[k] = compile(v[k]); r.o = {}; };
    r.steps = () => { const B = Math.max(0, step >> 4), hit = []; r.st.innerHTML = Array.from({ length: 16 }, (_, q) => { const i = B * 16 + q, h = r.c.when(0, 55, i, 0, 0, B), n = Math.round(r.c.note(0, 55, i, 0, 0, B)); if (h) hit.push([i, n]); return `<i class="${h ? 'h' : ''}">${h && r.c.note.ast.k !== 'n' ? n : ''}</i>`; }).join('');
      if (hit.length && (r.hit?.[0] & 15) !== (hit[0][0] & 15) | r.hit?.[1] !== hit[0][1]) { r.hit = hit[0]; r.o = {}; } r.plot(); };
    r.plot = () => { const d = 60 / piece.bpm; r.o.off = !r.lit; r.o.i = r.hit?.[0] || 0; r.o.at = playing && r.lit && hits[j] !== undefined ? ac.currentTime - hits[j] : -1; plot(r.cv, r.c.y, d, 55 * 2 ** ((r.hit?.[1] || 0) / 12), piece.bpm, r.o); };
    const ch = k => s => { v[k] = s; comp(); r.steps(); marks(); push(); keep(); };
    comp(); r.show = [field(box.querySelector('.fy'), () => v.y, ch('y'), 'y', v.name + ' sound'), field(box.querySelector('.fw'), () => v.when, ch('when'), '', v.name + ' plays when'), field(box.querySelector('.fn'), () => v.note, ch('note'), '', v.name + ' note')];
    r.dig.setAttribute('aria-label', `${v.name} on or off, key ${j + 1}`); r.dig.onclick = () => toggle(j); box.querySelector('.vol input').oninput = e => { v.vol = +e.target.value; push(); keep(); }; r.steps(); return r; });
  lamps(); push();
}
for (const p of PIECES) { const b = el('button', '', p.name); b.onclick = () => { piece = clone(p); on = []; step = -1; hits = []; history.replaceState(null, '', location.pathname); build(); if (playing) send({ play: true }); say(); }; $('#pieces').append(b); }

const fxs = EFFECTS.map(x0 => { const x = { ...x0 }, box = el('article', 'e', `<h3>${x.name}<button>Save WAV</button></h3><button class="pic" aria-label="Play ${x.name}"><canvas></canvas></button><div class="fy"></div><p class="why">${x.why}</p>`); $('#fx').append(box);
  const r = { at: null, o: {}, draw() { r.o.at = r.at === null ? -1 : ac.currentTime - r.at; if (r.o.at > x.d) { r.at = null; r.o.at = -1; } plot(box.querySelector('canvas'), r.y, x.d, 220, 120, r.o); }, y: compile(x.y) };
  const go = async () => { await boot(); await ac.resume(); send({ shoot: x.y, d: x.d }); r.at = ac.currentTime; };
  r.show = field(box.querySelector('.fy'), () => x.y, s => { x.y = s; r.y = compile(s); r.o = {}; r.draw(); }, 'y', x.name); box.querySelector('.pic').onclick = go; r.draw();
  box.querySelector('h3 button').onclick = () => { const e = new Engine(48000), L = new Float32Array(x.d * 48000), R = new Float32Array(L.length); e.shoot(x.y, x.d); e.render(L, R); save(x.name.toLowerCase().replace(/ /g, '-') + '.wav', L, R, 48000); }; return r; });

const buf = new Float32Array(4096);
function scope() { const c = $('#scope'), w = c.clientWidth, h = c.clientHeight, D = Math.min(2, devicePixelRatio || 1); if (c.width !== w * D || c.height !== h * D) { c.width = w * D; c.height = h * D; } const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, h);
  g.strokeStyle = PEN; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); if (an) an.getFloatTimeDomainData(buf); const live = an && buf.some(x => Math.abs(x) > .002);
  g.strokeStyle = live ? RED : INK; g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath(); const N = 2400; for (let x = 0; x <= w; x += 1.5) { const v = live ? buf[4095 - N + Math.floor(x / w * N)] : rest[Math.min(rest.length - 1, Math.floor(x / w * rest.length))]; g.lineTo(x, h / 2 - v * (h / 2 - 6)); } g.stroke(); }
// Before anything plays, the big graph shows the first 90 ms of the piece.
let rest = new Float32Array(1); const still = () => { const e = new Engine(48000); e.set({ ...piece, auto: false }); e.start(); rest = new Float32Array(4300); e.render(rest, new Float32Array(4300)); };
let calm = false; function loop() { requestAnimationFrame(loop); const busy = playing || fxs.some(r => r.at !== null); if (!busy && calm) return; calm = !busy && !(an && (an.getFloatTimeDomainData(buf), buf.some(x => Math.abs(x) > .002))); scope(); if (playing) rows.forEach(r => { if (r.lit) r.plot(); }); fxs.forEach(r => { if (r.at !== null) r.draw(); }); }

$('#play').onclick = () => { calm = false; play().catch(() => {}); };
$('#bpm').onchange = e => { piece.bpm = Math.min(220, Math.max(40, Math.round(+e.target.value) || 130)); e.target.value = piece.bpm; rows.forEach(r => { r.o = {}; r.plot(); }); push(); keep(); };
$('#auto').onchange = e => { piece.auto = e.target.checked; if (!piece.auto && playing) piece.voices.forEach((v, j) => { v.on = !!on[j]; }); push(); keep(); lamps(); };
$('#link').onclick = async () => { keep(); try { await navigator.clipboard.writeText(location.href); say('Link copied. It holds this piece with your changes.'); } catch { say('The link is in the address bar. Copy it from there.'); } };
$('#save').onclick = async e => { const b = e.currentTarget; b.disabled = true; const n = Math.round(32 * 16 * 15 / piece.bpm * 48000), L = new Float32Array(n), R = new Float32Array(n), en = new Engine(48000); en.set(clone(piece)); en.start();
  for (let q = 0; q < n; q += 96000) { en.render(L.subarray(q, q + 96000), R.subarray(q, q + 96000)); say(`Working it out: ${Math.round(q / n * 100)}%`); await new Promise(r => setTimeout(r)); } save(`loud-sums-${piece.name.toLowerCase()}.wav`, L, R, 48000); say(`Saved ${Math.round(n / 48000)} seconds.`); b.disabled = false; };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#play').click(); } else if (/^[1-9]$/.test(e.key)) toggle(e.key - 1); });
const refit = () => { document.querySelectorAll('.f').forEach(fit); rows.forEach(r => { r.o = {}; r.plot(); }); fxs.forEach(r => { r.o = {}; r.draw(); }); calm = false; };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(refit, 150); });
const got = location.hash.length > 1 && read(location.hash.slice(1)); if (got) piece = got; else if (location.hash.length > 1) say('That link could not be read, so this is the original piece.');
else say('The 1s and 0s in the margin count in Gray code, so one voice joins or leaves every two bars. Click one to take over.');
build(); still(); loop(); document.fonts.ready.then(refit);
