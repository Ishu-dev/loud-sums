// Formula language and sound engine. No browser APIs, so the page, the audio thread and Node all use this file.
const hash = n => { const x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453; return 2 * (x - Math.floor(x)) - 1; };
const MINOR = [0, 2, 3, 5, 7, 8, 10];
export const FN = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, tanh: Math.tanh, abs: Math.abs, sqrt: x => Math.sqrt(Math.max(0, x)),
  floor: Math.floor, sign: Math.sign, ln: x => Math.log(Math.max(1e-9, x)), min: Math.min, max: Math.max,
  rand: x => hash(Math.floor(x + 1e-6)),
  noise: x => { const n = Math.floor(x), r = x - n, w = r * r * (3 - 2 * r); return hash(n) * (1 - w) + hash(n + 1) * w; },
  minor: n => { n = Math.floor(n); const o = Math.floor(n / 7); return 12 * o + MINOR[n - 7 * o]; },
  fib: n => { let a = 0, b = 1; for (n = Math.min(70, Math.floor(n)); n > 0; n--) [a, b] = [b, a + b]; return a; },
  prime: n => { n = Math.floor(n); if (n < 2 || n > 1e6) return 0; for (let d = 2; d * d <= n; d++) if (n % d === 0) return 0; return 1; },
  bits: n => { let c = 0; for (n = Math.floor(Math.abs(n)) >>> 0; n; n >>>= 1) c += n & 1; return c; },
  chaos: (r, n) => { let x = .4; r = Math.min(4, Math.max(0, r)); for (n = Math.min(256, Math.floor(n)); n > 0; n--) x = r * x * (1 - x); return x; },
};
const ARGS = { min: 2, max: 2, chaos: 2 };
const VARS = ['t', 'f', 'i', 'u', 's', 'B'];
const NAMES = [...Object.keys(FN), 'sum', 'mod', 'pi'].sort((a, b) => b.length - a.length);
const MAXCOST = 400;

function lex(src) {
  const out = []; let p = 0;
  while (p < src.length) {
    const r = src.slice(p); let m;
    if (m = /^\s+/.exec(r)) { p += m[0].length; continue; }
    if (m = /^(\d+\.?\d*|\.\d+)/.exec(r)) out.push({ k: 'n', v: parseFloat(m[0]) });
    else if (m = /^(<=|>=|[≤≥<>=])/.exec(r)) out.push({ k: 'cmp', v: { '≤': '<=', '≥': '>=' }[m[0]] || m[0] });
    else if (m = /^[-+*/^(),·×−]/.exec(r)) out.push({ k: { '·': '*', '×': '*', '−': '-' }[m[0]] || m[0] });
    else { const w = NAMES.find(n => r.startsWith(n)); m = [w || r[0]];
      if (w === 'mod') out.push({ k: 'mod' }); else if (w === 'pi' || m[0] === 'π') out.push({ k: 'v', v: 'π' });
      else if (w) out.push({ k: 'fn', v: w }); else if (/[a-zA-Z]/.test(r[0])) out.push({ k: 'v', v: r[0] });
      else throw Error(`I do not know the symbol ${r[0]}`); }
    p += m[0].length;
  }
  return out;
}

export function parse(src) {
  if (src.length > 400) throw Error('That formula is too long');
  const T = lex(src); let p = 0, deep = 0; const bound = [];
  const is = k => T[p]?.k === k, need = k => { if (!is(k)) throw Error(T[p] ? `Expected ${k} before “${T[p].v ?? T[p].k}”` : `Something is missing at the end, maybe ${k}`); return T[p++]; };
  const cmp = () => { if (++deep > 40) throw Error('Too many brackets'); let a = add(); if (is('cmp')) { const o = T[p++].v; a = { k: 'b', o, a, b: add() }; } deep--; return a; };
  const add = () => { let a = mul(); while (is('+') || is('-')) { const o = T[p++].k; a = { k: 'b', o, a, b: mul() }; } return a; };
  const mul = () => { let a = un(); for (;;) {
    if (is('*') || is('/') || is('mod')) { const o = T[p++].k; a = { k: 'b', o, a, b: un() }; }
    else if (is('n') || is('v') || is('fn') || is('(')) a = { k: 'b', o: '*', a, b: pow() }; else return a; } };
  const un = () => { if (is('-')) { p++; return { k: 'neg', a: un() }; } if (is('+')) p++; return pow(); };
  const pow = () => { const a = prim(); if (!is('^')) return a; p++; return { k: 'b', o: '^', a, b: is('-') ? un() : pow() }; };
  const prim = () => { const x = T[p++]; if (!x) throw Error('The formula stops too early');
    if (x.k === 'n') return x;
    if (x.k === 'v') { if (x.v !== 'π' && x.v !== 'e' && !VARS.includes(x.v) && !bound.includes(x.v)) throw Error(`I do not know the letter ${x.v}`); return x; }
    if (x.k === '(') { const a = cmp(); need(')'); return { k: 'p', a }; }
    if (x.k !== 'fn') throw Error(`Did not expect “${x.v ?? x.k}” there`);
    need('(');
    if (x.v === 'sum') { const v = need('v').v; if (VARS.includes(v) || v === 'e' || v === 'π' || bound.includes(v)) throw Error(`Use another letter than ${v} to count the sum`);
      need(','); const lo = need('n').v; need(','); const hi = need('n').v; need(',');
      if (lo % 1 || hi % 1 || hi < lo || hi - lo > 63) throw Error('A sum needs whole numbers, 64 terms at most');
      bound.push(v); const a = cmp(); bound.pop(); need(')'); return { k: 's', v, lo, hi, a }; }
    const args = [cmp()]; while (is(',')) { p++; args.push(cmp()); } need(')');
    if (args.length !== (ARGS[x.v] || 1)) throw Error(`${x.v} takes ${ARGS[x.v] || 1} number${ARGS[x.v] ? 's' : ''}`);
    return { k: 'c', f: x.v, args }; };
  if (!T.length) throw Error('Write a formula here');
  const a = cmp(); if (p < T.length) throw Error(`Did not expect “${T[p].v ?? T[p].k}” there`);
  const cost = n => n.k === 's' ? (n.hi - n.lo + 1) * cost(n.a) : n.k === 'c' ? 1 + n.args.reduce((q, x) => q + cost(x), 0) : n.k === 'b' ? (n.o === '^' ? 1 : 0) + cost(n.a) + cost(n.b) : n.a ? cost(n.a) : 0;
  if (cost(a) > MAXCOST) throw Error('Too much work for one sample, use fewer terms');
  return a;
}
export const uses = (n, v) => n.k === 'v' ? n.v === v : n.k === 'c' ? n.args.some(x => uses(x, v)) : !!(n.a && uses(n.a, v)) || !!(n.b && uses(n.b, v));

// Only names the parser has already checked reach new Function, so a shared link cannot carry code.
export function compile(src) {
  const ast = parse(src), sums = [];
  const g = (n, sc) => { switch (n.k) {
    case 'n': return `(${n.v})`; case 'p': return `(${g(n.a, sc)})`; case 'neg': return `(-${g(n.a, sc)})`;
    case 'v': return n.v === 'π' ? 'Math.PI' : n.v === 'e' ? 'Math.E' : sc.includes(n.v) ? '$' + n.v : n.v;
    case 'c': return `F.${n.f}(${n.args.map(x => g(x, sc)).join()})`;
    case 's': { const id = 'S' + sums.length, ps = [...VARS, ...sc.map(x => '$' + x)].join(); sums.push(''); const v = '$' + n.v;
      sums[+id.slice(1)] = `function ${id}(${ps}){let a=0;for(let ${v}=${n.lo};${v}<=${n.hi};${v}++)a+=${g(n.a, [...sc, n.v])};return a}`; return `${id}(${ps})`; }
    case 'b': { const a = g(n.a, sc), b = g(n.b, sc);
      if (n.o === '^') return n.a.k === 'v' && n.a.v === 'e' ? `Math.exp(${b})` : `Math.pow(${a},${b})`;
      if (n.o === 'mod') return `M(${a},${b})`;
      if (n.o === '=') return `(Math.abs(${a}-${b})<1e-9?1:0)`;
      return /[<>]/.test(n.o) ? `(${a}${n.o}${b}?1:0)` : `(${a}${n.o}${b})`; } } };
  const body = g(ast, []);
  const fn = new Function('F', 'M', `${sums.join('\n')}\nreturn (${VARS.join()})=>{const v=${body};return v===v?(v>1e6?1e6:v<-1e6?-1e6:v):0}`)(FN, (a, b) => b ? a - b * Math.floor(a / b) : 0);
  fn.ast = ast; fn.wide = uses(ast, 's'); return fn;
}

export const gray = n => n ^ (n >> 1);
const clip = x => x > 4 ? 4 : x < -4 ? -4 : x;
export const BARS = 2; // bars per count of the arrangement

export class Engine {
  constructor(rate) { this.rate = rate; this.i = -1; this.ph = 1; this.v = []; this.fx = []; this.bpm = 130; this.auto = true; this.level = .8; this.playing = false; this.offset = 0; }
  set(p) {
    this.bpm = Math.min(220, Math.max(40, +p.bpm || 130)); this.auto = !!p.auto;
    this.v = p.voices.map((x, j) => { const o = this.v[j]; let c;
      try { c = { y: compile(x.y), when: compile(x.when), note: compile(x.note) }; } catch { c = o && { y: o.y, when: o.when, note: o.note }; }
      return { n: 0, f: 55, live: false, gate: 0, fixL: 0, fixR: 0, lastL: 0, lastR: 0, hi: 0, ...(o || {}), ...(c || { y: () => 0, when: () => 0, note: () => 0 }), vol: x.vol, on: x.on }; });
  }
  start() { this.i = -1; this.ph = 1; this.playing = true; for (const v of this.v) { v.live = false; v.gate = 0; v.fixL = v.fixR = v.lastL = v.lastR = 0; } }
  stop() { this.playing = false; }
  count() { const N = this.v.length; return (1 << (N - 1)) + Math.floor(Math.max(0, this.i) / (16 * BARS) + this.offset) % (1 << (N - 1)); }
  plays(j) { return this.auto ? (gray(this.count()) >> (this.v.length - 1 - j)) & 1 : +this.v[j].on; }
  shoot(src, d) { this.fx.push({ y: compile(src), n: 0, d: d * this.rate }); if (this.fx.length > 8) this.fx.shift(); }
  render(L, R) {
    const dt = 1 / this.rate, inc = this.bpm * 4 / 60 / this.rate, soft = Math.exp(-1 / (.0025 * this.rate)), gk = 1 - Math.exp(-1 / (.012 * this.rate));
    for (let q = 0; q < L.length; q++) {
      let l = 0, r = 0;
      if (this.playing) {
        if ((this.ph += inc) >= 1) { this.ph = this.ph >= 2 ? 0 : this.ph - 1; this.i++; const B = Math.floor(this.i / 16);
          for (let j = 0; j < this.v.length; j++) { const v = this.v[j]; v.play = this.plays(j);
            if (v.when(0, 55, this.i, 0, 0, B)) { v.f = 55 * 2 ** (Math.max(-36, Math.min(96, v.note(0, 55, this.i, 0, 0, B))) / 12); v.n = 0; v.hi = this.i; v.live = v.fresh = true; } } }
        const u = ((this.i & 3) + this.ph) / 4, B = Math.floor(this.i / 16);
        for (let j = 0; j < this.v.length; j++) { const v = this.v[j]; if (!v.live) continue;
          v.gate += ((this.auto ? v.play : +v.on) - v.gate) * gk; if (v.gate < 1e-4) { v.n++; v.lastL = v.lastR = v.fixL = v.fixR = 0; v.fresh = false; continue; }
          const t = v.n++ * dt; let a = clip(v.y(t, v.f, v.hi, u, -1, B)), b = v.y.wide ? clip(v.y(t, v.f, v.hi, u, 1, B)) : a;
          if (v.fresh) { v.fixL = v.lastL - a; v.fixR = v.lastR - b; v.fresh = false; } // a new hit starts where the old one was, so it does not click
          a += v.fixL; b += v.fixR; v.fixL *= soft; v.fixR *= soft; v.lastL = a; v.lastR = b; l += a * v.gate * v.vol; r += b * v.gate * v.vol; }
      }
      for (const x of this.fx) { const t = x.n++ * dt, e = Math.min(1, (x.d - x.n) / (.01 * this.rate)); if (e <= 0) continue; const a = clip(x.y(t, 220, 0, 0, -1, 0)) * e; l += a; r += x.y.wide ? clip(x.y(t, 220, 0, 0, 1, 0)) * e : a; }
      L[q] = Math.tanh(l * this.level); R[q] = Math.tanh(r * this.level);
    }
    if (this.fx.length) this.fx = this.fx.filter(x => x.n < x.d);
  }
}

export function wav(L, R, rate) {
  const n = L.length, ch = R ? 2 : 1, b = new ArrayBuffer(44 + n * 2 * ch), d = new DataView(b), w = (o, s) => [...s].forEach((c, k) => d.setUint8(o + k, c.charCodeAt(0)));
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 2 * ch, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, ch, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2 * ch, true); d.setUint16(32, 2 * ch, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2 * ch, true);
  for (let i = 0, o = 44; i < n; i++) for (const c of R ? [L, R] : [L]) { d.setInt16(o, Math.max(-1, Math.min(1, c[i])) * 32767, true); o += 2; }
  return b;
}
