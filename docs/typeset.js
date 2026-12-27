// Turns a parsed formula into MathML.
const row = s => `<mrow>${s}</mrow>`, mo = s => `<mo>${s}</mo>`, mi = s => `<mi>${s}</mi>`, bare = n => n.k === 'p' ? n.a : n;
const first = n => n.k === 'b' && n.o !== '/' && n.o !== '^' ? first(n.a) : n.k === 'b' && n.o === '^' ? first(n.a) : n;
export function tex(n) { switch (n.k) {
  case 'n': return `<mn>${n.v}</mn>`; case 'v': return mi(n.v); case 'neg': return row(mo('−') + tex(n.a));
  case 'p': return row(mo('(') + tex(n.a) + mo(')'));
  case 's': { const b = n.a.k === 'b' && '+-'.includes(n.a.o) ? tex({ k: 'p', a: n.a }) : tex(n.a); return row(`<munderover>${mo('∑')}${row(mi(n.v) + mo('=') + `<mn>${n.lo}</mn>`)}<mn>${n.hi}</mn></munderover>${b}`); }
  case 'c': { const a = n.args.map(tex).join(mo(','));
    if (n.f === 'sqrt') return `<msqrt>${a}</msqrt>`; if (n.f === 'abs') return row(mo('|') + a + mo('|')); if (n.f === 'floor') return row(mo('⌊') + a + mo('⌋'));
    return row(`<mi>${n.f}</mi>` + mo('(') + a + mo(')')); }
  case 'b': { const { o, a, b } = n;
    if (o === '/') return `<mfrac>${tex(bare(a))}${tex(bare(b))}</mfrac>`;
    if (o === '^') return `<msup>${a.k === 'n' || a.k === 'v' || a.k === 'p' ? tex(a) : tex({ k: 'p', a })}${tex(bare(b))}</msup>`;
    if (o === '*') return row(tex(a) + (first(b).k === 'n' ? mo('·') : '<mspace width=".14em"/>') + tex(b));
    return row(tex(a) + (o === 'mod' ? '<mspace width=".3em"/><mi>mod</mi><mspace width=".3em"/>' : mo({ '-': '−', '<': '&lt;', '>': '&gt;', '<=': '≤', '>=': '≥' }[o] || o)) + tex(b)); } } }
// Long formulas may wrap between terms and factors, so each piece is its own <math>.
const parts = n => n.k === 'b' && n.o === '+' ? [...parts(n.a), ...parts(n.b).map((x, i) => i ? x : mo('+') + x)]
  : n.k === 'b' && n.o === '*' && first(n.b).k !== 'n' && n.a.k !== 'n' && !(n.a.k === 'b' && '+-'.includes(n.a.o)) ? [...parts(n.a), tex(n.b)] : [tex(n)];
export const math = (ast, left) => { const p = left ? parts(ast) : [tex(ast)]; if (left) p[0] = mi(left) + mo('=') + p[0]; return p.map(x => `<math displaystyle="true">${row(x)}</math>`).join(''); };
