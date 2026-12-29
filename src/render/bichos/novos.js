// 1.8.7g: tigre, panda-gigante, panda-vermelho, capivara e suricato, no mesmo sistema da 1.8.7f (forma.js).
// Peças que só aparecem num gesto ficam num osso próprio, encolhido em repouso (modelo.js, ESCONDE): bambu do panda e passarinho da capivara.
import { Forma, v3, passo, mix, tinge, ruido } from './forma.js';
import { moldura, paleta, cauda } from './felinos.js';
const { add, mul, norm, lerp } = v3;
const P4 = (J, k) => [J[k + '1'], J[k + '2'], J[k + '3']];
// pata com dedos redondos; garras opcionais. s = tamanho (1 = leão)
function patinha(F, o, P, s, k, { dedos = 4, garra = null, larg = 1, comp = 1 } = {}) {
  F.eli(o, add(P, [0, 0.044 * s, -0.012 * s]), [0.06 * s * larg, 0.044 * s, 0.078 * s * comp], { k: 0.03 * s, cor: k });
  for (let i = 0; i < dedos; i++) { const d = (i / (dedos - 1) - 0.5) * 1.25, c = add(P, [d * 0.068 * s * larg, 0.028 * s, (0.062 * comp - Math.abs(d) * 0.026) * s]); F.eli(o, c, [0.021 * s * larg, 0.027 * s, 0.03 * s], { k: 0.008 * s, cor: k }); if (garra && !F.longe) F.tubo(o, [[add(c, [0, 0.004 * s, 0.02 * s]), 0.0075 * s], [add(c, [0, -0.006 * s, 0.043 * s]), 0.005 * s], [add(c, [0, -0.02 * s, 0.054 * s]), 0.001]], { n: 4, cor: garra, brilho: 0.2 }); }
}
// orelha redonda (folha com frente e verso)
const orelha = (F, hp, s, p, d, f, comp, meia, o) => F.folha('cabeca', hp(...p), hp.d(...d), hp.d(...f), comp * hp.s, t => meia * hp.s * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.6) ** 2)), { conca: 0.018 * hp.s, esp: 0.012 * hp.s, corte: s, ...o });
const bigode = (F, hp, C, y, z, x0 = 0.05) => { if (F.longe) return; F.lados(s => { for (let i = 0; i < 6; i++) F.bola('cabeca', hp(s * (x0 + (i % 3) * 0.011), y - ((i / 3) | 0) * 0.016, z - (i % 3) * 0.013), 0.0032 * hp.s, { cor: C, n: 4 }); }); };

// ponto do mundo -> coordenadas da cabeça (lado, para cima, para a frente), para pintar o rosto com borda certa
const naCabeca = (O, hp) => (x, y, z) => { const dy = y - O[1], dz = z - O[2]; return [x / hp.s, (dy * hp.u[1] + dz * hp.u[2]) / hp.s, (dy * hp.f[1] + dz * hp.f[2]) / hp.s]; };
const mancha = (p, c, r, giro = 0, b = 0.22) => { const s = Math.sin(giro), k = Math.cos(giro), dx = Math.abs(p[0]) - c[0], dy = p[1] - c[1]; return passo(1 + b, 1 - b, Math.hypot((dx * k + dy * s) / r[0], (dy * k - dx * s) / r[1], (p[2] - c[2]) / (r[2] || 9))); };

// ---------------- tigre ----------------
export function tigre(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, M = V === 'M', B = V === 'B', C = F.cores = paleta({ base: B ? '#c98444' : '#c67430', dorso: B ? '#b06a30' : '#a9581c', ventre: '#f6ecd8', branco: '#fbf4e6', nariz: '#c0736a', pata: '#d8a066', escuro: '#1d1512', dentro: '#eddac0', boca: '#a2504a', unha: '#e8dcc4', dente: '#f7f0df' }), m = M ? 1.06 : 1;
  F.osso('barriga', 'coluna', [0, 0.92, -0.05]); F.osso('mandibula', 'cabeca', [0, 1.03, 1.09]);
  const O = [0, 1.105, 1.06], hp = moldura(O, 0.2, B ? 1.16 : M ? 1.36 : 1.27), R = hp.rot, dh = naCabeca(O, hp);
  const rosto = (c, x, y, z) => { const p = dh(x, y, z), [a, b, q] = p, A = Math.abs(a), w = Math.max(mancha(p, [0.05, 0.068, 0.07], [0.028, 0.0135, 0.09], -0.3), mancha(p, [0.056, -0.004, 0.09], [0.036, 0.018, 0.09]), passo(-0.022, -0.045, b + (q > 0.1 ? 0.02 : 0) - A * 0.12) * passo(-0.1, -0.06, q), passo(0.135, 0.155, q) * passo(0.01, -0.012, b), mancha(p, [0.112, -0.03, 0.0], [0.03, 0.05, 0.05])); return v3.lerp(v3.lerp(c, C.base, 1), C.branco, w); };
  const pinta = (c, x, y, z, nx, ny) => { if (z > 0.97 && y > 0.86) return rosto(c, x, y, z); const r = v3.lerp(c, C.dorso, passo(0.2, 0.95, ny) * 0.5); return v3.lerp(r, C.ventre, Math.max(passo(-0.05, -0.65, ny) * passo(0.5, 0.64, y), passo(0.13, 0.05, Math.abs(x)) * passo(0.35, 0.6, y) * passo(0.6, 0.7, z) * passo(1.0, 0.86, y)) * 0.95); };
  // listras: em pé no tronco, falhadas; anéis na coxa e na cauda; em volta do focinho na cabeça
  const falha = (x, y, z) => passo(0.3, 0.5, ruido(x * 7 + 9, y * 5, z * 11)), uT = (x, y, z) => (z + (y - 0.9) * 0.14 * Math.max(-1, Math.min(1, z * 4))) / 0.094, mT = (x, y, z, nx, ny) => falha(x, y, z) * passo(-0.95, -0.25, ny) * passo(0.86, 0.7, z), uH = (x, y, z) => -5.2 + ((y - 0.74) - (z + 0.5) * 0.45) / 0.086, uF = (x, y, z) => 4.75 + (y - 0.86) / 0.088, mH = (x, y, z) => falha(x, y, z) * passo(0.3, 0.42, y), mF = (x, y, z) => falha(x, y, z) * 0.75 * passo(0.5, 0.66, y);
  const uC = (x, y, z) => { const [a, b, c] = dh(x, y, z); return Math.hypot(a, b + 0.01, (c - 0.2) * 0.8) / 0.036 + 0.15; }, mC = (x, y, z) => { const [a, b, c] = dh(x, y, z), testa = passo(0.084, 0.1, b) * passo(0.12, 0.08, c), bo = passo(0.082, 0.1, Math.abs(a)) * passo(0.085, 0.05, c) * passo(0.07, 0.03, b); return Math.max(testa, bo) * passo(0.18, 0.34, ruido(x * 22, y * 16, z * 22)); };
  const tr = { u: uT, mask: mT, sig: 0.05 };
  F.grupo({ cel: 0.026, sig: 0.045, borda: 0.013, pinta, zonas: [{ cel: 0.0145, min: [-0.29, 0.87, 0.98], max: [0.29, 1.4, 1.56] }] });
  F.eli('peito', [0, 0.885, 0.38], [0.205 * m, 0.285, 0.34], { k: 0.1, ...tr }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.89, -0.06], [0.192, 0.225, 0.45], { k: 0.12, ...tr }); F.eli('barriga', [0, 0.74, -0.06], [0.15, 0.125, 0.34], { k: 0.12, ...tr }); F.eli('quadril', [0, 0.905, -0.46], [0.185, 0.225, 0.27], { k: 0.1, ...tr });
  F.cap('peito', [0, 1.12, 0.42], [0, 1.06, 0], 0.056, 0.052, { k: 0.09, ...tr }); F.cap('quadril', [0, 1.06, 0], [0, 1.085, -0.45], 0.052, 0.066, { k: 0.09, ...tr }); F.cap('quadril', [0, 1.085, -0.45], [0, 0.99, -0.72], 0.066, 0.052, { k: 0.07, ...tr }); F.eli('peito', [0, 0.85, 0.63], [0.128 * m, 0.17, 0.12], { k: 0.09 });
  F.cap('pescoco', [0, 1.0, 0.55], lerp(J.pescoco, J.cabeca, 0.5), 0.185 * m, 0.158 * m, { k: 0.1, ...tr }); F.cap('pescoco2', lerp(J.pescoco, J.cabeca, 0.4), hp(0, 0, -0.05), 0.16 * m, 0.128, { k: 0.08, ...tr });
  F.lados((s, L) => {
    F.eli('peito', [s * 0.122 * m, 0.95, 0.45], [0.074, 0.2, 0.135], { k: 0.09, rot: [-0.3, 0, 0], ...tr }); const [a, b, c] = P4(J, 'pernaF' + L), f = 'pernaF' + L, o = { u: uF, mask: mF };
    F.cap(f + '1', [s * 0.138 * m, 0.83, 0.45], add(a, [0, -0.02, 0]), 0.112, 0.098, { k: 0.07, ...o }); F.eli(f + '1', add(a, [0, 0.02, -0.055]), [0.055, 0.07, 0.058], { k: 0.05, ...o }); F.cap(f + '1', a, add(b, [0, 0.05, 0]), 0.092, 0.069, { k: 0.05, ...o }); F.eli(f + '1', add(lerp(a, b, 0.25), [s * 0.008, 0, 0.012]), [0.079, 0.14, 0.083], { k: 0.05, ...o }); F.cap(f + '2', add(b, [0, 0.05, 0]), c, 0.067, 0.064, { k: 0.03 }); patinha(F, f + '3', [c[0], 0, c[2] + 0.055], 1.42, 'pata');
    const [d, e, g] = P4(J, 'pernaT' + L), t = 'pernaT' + L, q = { u: uH, mask: mH };
    F.eli(t + '1', add(lerp(d, e, 0.45), [s * 0.006, 0.02, -0.03]), [0.096, 0.22, 0.165], { k: 0.09, rot: [0.32, 0, 0], ...q }); F.eli(t + '1', [d[0], 0.82, -0.65], [0.085, 0.135, 0.085], { k: 0.08, ...q }); F.cap(t + '2', add(e, [0, 0.03, -0.02]), add(g, [0, 0.03, 0.02]), 0.09, 0.053, { k: 0.08, ...q }); F.eli(t + '2', add(lerp(e, g, 0.3), [0, 0.02, -0.02]), [0.06, 0.115, 0.075], { k: 0.07, ...q });
    F.eli(t + '3', add(g, [0, 0.012, -0.028]), [0.038, 0.05, 0.037], { k: 0.03 }); F.cap(t + '3', g, [g[0], 0.07, g[2] + 0.06], 0.056, 0.057, { k: 0.03 }); patinha(F, t + '3', [g[0], 0, g[2] + 0.1], 1.28, 'pata');
  });
  // cabeça: crânio largo, manchas brancas em cima dos olhos, bochechas brancas, focinho claro
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.02, u: uC, mask: mC, ...o }), br = { gris: 0.5 }, fo = { det: 0.5, gris: 0.8, mask: 0 };
  e([0, 0.022, -0.02], [0.122, 0.104, 0.118], { k: 0.05, gris: 0.3 }); e([0, 0.064, 0.045], [0.082, 0.042, 0.072], { k: 0.04, gris: 0.4 }); e([0, 0.024, 0.112], [0.053, 0.038, 0.085], { k: 0.035, mask: 0 }); e([0, -0.014, 0.118], [0.068, 0.05, 0.075], { k: 0.04, ...br, mask: 0 });
  F.lados(s => { e([s * 0.086, -0.03, 0.02], [0.056, 0.07, 0.072], { k: 0.045, ...br }); e([s * 0.052, 0.062, 0.082], [0.03, 0.019, 0.026], { k: 0.022, ...br, mask: 0 }); e([s * 0.04, -0.03, 0.158], [0.049, 0.043, 0.048], { k: 0.02, ...fo }); F.cava('cabeca', hp(s * 0.061, 0.029, 0.105), mul([0.028, 0.02, 0.024], hp.s), { k: 0.022, rot: R }); e([s * 0.057, 0.002, 0.092], [0.031, 0.012, 0.03], { k: 0.02, ...br, mask: 0 }); });
  e([0, -0.052, 0.138], [0.041, 0.03, 0.05], { k: 0.02, ...fo }); bigode(F, hp, C.escuro, -0.02, 0.196, 0.056);
  F.grupo({ cel: 0.013, sig: 0.02, borda: 0.01 }); const jm = (c, r, o) => F.eli('mandibula', hp(...c), mul(r, hp.s), { rot: R, ...fo, cor: 'branco', ...o }); jm([0, -0.076, 0.09], [0.057, 0.028, 0.085], { k: 0.03 }); jm([0, -0.073, 0.157], [0.036, 0.026, 0.028], { k: 0.025 });
  if (!F.longe) { F.bola('mandibula', hp(0, -0.067, 0.12), mul([0.037, 0.016, 0.065], hp.s), { cor: 'boca', rot: R, n: 8 }); F.bola('cabeca', hp(0, -0.056, 0.11), mul([0.041, 0.016, 0.07], hp.s), { cor: 'boca', rot: R, n: 8 }); if (!B) F.lados(s => F.tubo('mandibula', [[hp(s * 0.022, -0.063, 0.165), 0.0065], [hp(s * 0.022, -0.045, 0.17), 0.002]], { n: 4, cor: 'dente' })); }
  F.grupo({ cel: 0.009, sig: 0.02, borda: 0.004, det: 0, brilho: 0.35 }); const n1 = { k: 0.012, cor: 'nariz', nariz: 1, mask: 0 }; e([0, 0.003, 0.203], [0.033, 0.018, 0.017], n1); e([0, -0.013, 0.207], [0.012, 0.018, 0.012], n1); F.lados(s => F.cava('cabeca', hp(s * 0.016, -0.001, 0.221), mul([0.006, 0.005, 0.008], hp.s), { k: 0.004 }));
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.058, 0.027, 0.09), (B ? 0.029 : 0.026) * hp.s, hp.d(s * 0.42, 0.06, 1), { iris: B ? '#6a8fa6' : '#d8a92c', fora: '#241710', borda: '#3a200c', pupilaTam: B ? 0.5 : 0.4, irisTam: 0.95, palpebra: 'branco', aberto: 1.75 });
    orelha(F, hp, s, [s * 0.088, 0.088, -0.035], [s * 0.6, 1, -0.2], [s * 0.45, 0.05, 1], 0.082, 0.05, { cor: 'escuro', dentro: 'dentro' }); if (!F.longe) F.bola('cabeca', hp(s * 0.11, 0.125, -0.058), mul([0.02, 0.018, 0.009], hp.s), { cor: 'branco', n: 7, rot: [R[0] - 0.1, s * 0.4, 0] }); });
  // tufos da bochecha (maiores no macho)
  if (!B) { F.sem = 23; const n = F.longe ? 5 : 11, q = M ? 1 : 0.6; F.lados(s => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = mix(0.5, -1.15, t), b = hp(s * 0.115 * Math.cos(a * 0.55), -0.025 + Math.sin(a) * 0.075, -0.005 - t * 0.01), L = (0.075 + F.rnd() * 0.022 + Math.sin(t * 3.1) * 0.03) * q * hp.s, d = norm(hp.d(s * (0.75 - t * 0.35), Math.sin(a) * 0.7 - 0.45, -0.75)), c = i % 3 === 1 ? v3.lerp(C.branco, C.base, 0.75) : C.branco; F.mecha('cabeca', b, add(b, add(mul(d, L * 0.5), hp.d(s * 0.014, 0, 0))), add(b, mul(d, L)), 0.022 * hp.s * (F.longe ? 1.8 : 1), 0.013, tinge(c, 0.92), c, { dentro: hp(0, 0, -0.03), k: F.longe ? 2 : 3, n: 4 }); } }); }
  // cauda grossa com anéis, ponta escura virada para cima
  const fim = add(J.cauda3, [0, 0.03, -0.27]), pr = [[0, 1.0, -0.7], J.cauda1, J.cauda2, J.cauda3, fim];
  caudaAnel(F, pr, [0.054, 0.047, 0.04, 0.036, 0.03], t => (t > 0.94 ? C.escuro : t > 0.12 && fracao(t * 8.5) > 0.6 ? C.escuro : v3.lerp(C.dorso, C.base, t)));
  if (B) F.escalas = { cabeca: 1.4, pernaFE1: [1.18, 1, 1.14], pernaFD1: [1.18, 1, 1.14], pernaTE1: [1.1, 1, 1.05], pernaTD1: [1.1, 1, 1.05], cauda1: 0.85 }; return F.fim();
}
tigre.jeito = { padrao: 1, corA: '#0d0806', larg: 0.3, ond: 0.62, fio: 0.12, forca: 0.26, pernaY: 0.5, alt: 1.3, corB: '#6f5a3e' };
const fracao = x => x - Math.floor(x);
// cauda em curva com cor por comprimento (anéis nítidos): f(t) dá a cor de 0 (base) a 1 (ponta)
function caudaAnel(F, P, R, f, o = {}) {
  const nomes = ['quadril', 'cauda1', 'cauda2', 'cauda3', 'cauda3'], q = F.longe ? 4 : 11, n = P.length - 1, L = [], c = (a, b, c2, d, t) => [0, 1, 2].map(i => 0.5 * (2 * b[i] + (c2[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c2[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c2[i] + d[i]) * t * t * t));
  for (let i = 0; i < n; i++) for (let j = 0; j < (i === n - 1 ? q + 1 : q); j++) { const t = j / q, g = (i + t) / n, pt = g > 0.93 ? Math.sqrt(Math.max(0.02, 1 - ((g - 0.93) / 0.07) ** 2)) : 1, w = i === 0 ? [['quadril', 1 - t * 0.5 + 0.001], ['cauda1', t * 0.5 + 0.001]] : [[nomes[i - 1], Math.max(0.001, 0.5 - t)], [nomes[i], 1 - Math.abs(t - 0.5)], [nomes[Math.min(4, i + 1)], Math.max(0.001, t - 0.5)]].filter((x, k, a) => a.findIndex(y => y[0] === x[0]) === k); L.push([c(P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n, i + 2)], t), mix(R[i], R[i + 1], t) * pt, f(g), w]); }
  F.tubo('cauda1', L, { n: F.longe ? 5 : 9, det: 0.9, ...o });
}

// ---------------- panda-gigante ----------------
export function panda(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: '#f0ebe0', dorso: '#e6dfd0', ventre: '#f5f1e8', preto: '#2b2828', pretoC: '#3a3534', nariz: '#231f1f', focinho: '#f8f4ea', boca: '#a85f5a', unha: '#8a7f74', bambu: '#7fa63c', bambuE: '#5d8429', folha: '#6fae3a' }), m = M ? 1.05 : 0.98;
  F.osso('barriga', 'coluna', [0, 0.62, -0.04]); F.osso('mandibula', 'cabeca', [0, 0.79, 0.86]);
  const faixa = (x, y, z) => { const q = z + (y - 0.75) * 0.12 + (ruido(x * 14, y * 14, z * 14) - 0.5) * 0.045; return passo(0.225, 0.245, q) * passo(0.475, 0.455, q); };
  const tronco = (x, y, z, nx, ny) => { const f = faixa(x, y, z); let c = v3.lerp(v3.lerp(C.base, C.dorso, passo(0.3, 0.95, ny) * 0.6), C.ventre, passo(0, -0.7, ny)); return v3.lerp(c, C.preto, f); };
  const O = [0, 0.905, 0.78], hp = moldura(O, 0.12, B ? 1.04 : M ? 1.2 : 1.14), R = hp.rot, dh = naCabeca(O, hp), tr = { pinta: tronco }, pinta = (c, x, y, z) => { if (z < 0.74) return c; return v3.lerp(c, C.preto, mancha(dh(x, y, z), [0.076, 0.022, 0.11], [0.036, 0.054, 0.09], 0.62, 0.16)); };
  F.grupo({ cel: 0.029, sig: 0.05, borda: 0.012, pinta, zonas: [{ cel: 0.0155, min: [-0.32, 0.66, 0.68], max: [0.32, 1.24, 1.2] }] });
  F.eli('peito', [0, 0.69, 0.27], [0.29 * m, 0.29, 0.3], { k: 0.13, ...tr }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.65, -0.06], [0.335 * m, 0.32, 0.36], { k: 0.14, ...tr }); F.eli('quadril', [0, 0.63, -0.36], [0.29 * m, 0.295, 0.29], { k: 0.13, ...tr }); F.eli('barriga', [0, 0.5, -0.05], [0.24, 0.18, 0.3], { k: 0.12, ...tr });
  F.eli('peito', [0, 0.86, 0.3], [0.17, 0.13, 0.17], { k: 0.12, ...tr }); F.cap('pescoco', [0, 0.77, 0.45], hp(0, -0.01, -0.06), 0.215, 0.17, { k: 0.1, pinta: tronco });
  F.lados((s, L) => {
    F.eli('peito', [s * 0.19 * m, 0.69, 0.34], [0.12, 0.2, 0.135], { k: 0.09, cor: 'preto' }); const [a, b, c] = P4(J, 'pernaF' + L), f = 'pernaF' + L;
    F.cap(f + '1', add(a, [0, 0.02, 0]), b, 0.127, 0.1, { k: 0.07, cor: 'preto' }); F.cap(f + '2', b, add(c, [0, 0.01, -0.01]), 0.1, 0.09, { k: 0.05, cor: 'preto' }); patinha(F, f + '3', [c[0], 0, c[2] + 0.03], 1.62, 'preto', { dedos: 5, garra: 'unha' });
    const [d, e, g] = P4(J, 'pernaT' + L), t = 'pernaT' + L; F.eli(t + '1', add(lerp(d, e, 0.35), [s * 0.01, 0.01, 0]), [0.145, 0.185, 0.18], { k: 0.09, cor: 'preto' }); F.cap(t + '1', d, e, 0.13, 0.108, { k: 0.07, cor: 'preto' }); F.cap(t + '2', e, add(g, [0, 0.01, 0]), 0.106, 0.09, { k: 0.05, cor: 'preto' }); patinha(F, t + '3', [g[0], 0, g[2] + 0.05], 1.62, 'preto', { dedos: 5, garra: 'unha', comp: 1.15 });
  });
  // cabeça bem redonda, bochechas largas, manchas inclinadas nos olhos
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.03, ...o }), fo = { cor: 'focinho', det: 0.6, gris: 0.6 };
  e([0, 0.03, -0.03], [0.178, 0.165, 0.165], { k: 0.06, gris: 0.2 }); F.lados(s => { e([s * 0.112, -0.035, 0.0], [0.095, 0.105, 0.115], { k: 0.06, gris: 0.2 }); F.cava('cabeca', hp(s * 0.074, 0.03, 0.15), mul([0.03, 0.026, 0.02], hp.s), { k: 0.03, rot: R }); });
  e([0, -0.02, 0.115], [0.072, 0.062, 0.085], { k: 0.04, ...fo }); e([0, -0.045, 0.15], [0.064, 0.046, 0.06], { k: 0.03, ...fo }); e([0, 0.015, 0.12], [0.04, 0.04, 0.07], { k: 0.04 });
  F.grupo({ cel: 0.0145, sig: 0.02, borda: 0.01 }); F.eli('mandibula', hp(0, -0.088, 0.1), mul([0.06, 0.03, 0.085], hp.s), { rot: R, k: 0.03, ...fo }); if (!F.longe) { F.bola('mandibula', hp(0, -0.073, 0.125), mul([0.042, 0.016, 0.062], hp.s), { cor: 'boca', rot: R, n: 8 }); F.bola('cabeca', hp(0, -0.07, 0.12), mul([0.044, 0.014, 0.065], hp.s), { cor: 'boca', rot: R, n: 8 }); }
  F.grupo({ cel: 0.01, sig: 0.02, borda: 0.004, det: 0, brilho: 0.35 }); e([0, -0.006, 0.203], [0.033, 0.021, 0.02], { k: 0.012, cor: 'nariz', nariz: 1 }); e([0, -0.028, 0.203], [0.01, 0.02, 0.012], { k: 0.01, cor: 'nariz', nariz: 1 }); F.lados(s => F.cava('cabeca', hp(s * 0.016, -0.008, 0.222), mul([0.007, 0.006, 0.009], hp.s), { k: 0.004 }));
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.07, 0.034, 0.118), (B ? 0.034 : 0.031) * hp.s, hp.d(s * 0.36, 0.02, 1), { iris: '#6a3f22', fora: '#120f0f', borda: '#241510', pupilaTam: 0.52, irisTam: 0.98, palpebra: 'preto', aberto: 1.5 });
    F.grupo({ cel: 0.014, sig: 0.02, borda: 0.01 }); e([s * 0.128, 0.165, -0.045], [0.062, 0.062, 0.034], { k: 0.01, cor: 'preto', rot: [R[0], s * 0.35, 0] }); F.cava('cabeca', hp(s * 0.13, 0.163, -0.005), mul([0.036, 0.036, 0.018], hp.s), { k: 0.02, rot: R }); });
  cauda(F, [[0, 0.68, -0.56], [0, 0.655, -0.63], [0, 0.615, -0.655], [0, 0.58, -0.66], [0, 0.555, -0.655]], [0.085, 0.08, 0.066, 0.048, 0.012], [C.base, C.base, C.base, C.dorso, C.dorso]);
  // bambu na pata direita (escondido até comer)
  { const g = J.pernaFD3; F.osso('bambu', 'pernaFD3', [g[0], g[1] - 0.05, g[2] + 0.06]); const b = J.bambu, d = norm([-0.55, 0.12, 0.35]), a = k => add(b, mul(d, k)); const pts = []; for (let i = 0; i <= 8; i++) { const k = -0.18 + i * 0.068; pts.push([a(k), i % 2 ? 0.0165 : 0.0215, i % 2 ? C.bambu : C.bambuE]); } F.tubo('bambu', pts, { n: F.longe ? 4 : 7, brilho: 0.15 }); for (const [k, q] of [[0.3, 1], [0.34, -1], [0.36, 0.3], [0.2, -0.6]]) { const p = a(k), l = norm([-0.5 + q * 0.4, 0.55, q * 0.7]); F.mecha('bambu', p, add(p, mul(l, 0.075)), add(p, add(mul(l, 0.15), [0, -0.045, 0])), 0.02, 0.004, C.folha, C.bambu, { k: 2, n: 4 }); } }
  if (B) F.escalas = { cabeca: 1.3, pernaFE1: [0.96, 1, 0.96], pernaFD1: [0.96, 1, 0.96] }; return F.fim();
}
panda.jeito = { fio: 0.14, forca: 0.4, pernaY: 0.45, alt: 1.15, corB: '#8a744f' };

// ---------------- panda-vermelho ----------------
export function panda_vermelho(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#b0693c' : '#b1511f', dorso: B ? '#a05a30' : '#97400f', ventre: '#2c1c17', perna: '#33201a', branco: '#fbf3e6', lagrima: '#9c4514', nariz: '#1f1715', boca: '#a85f5a', dentro: '#f3e6d4', escuro: '#2a1a14', anel: '#d9a06a', unha: '#d8cbb8' }), m = M ? 1.05 : 1;
  F.osso('barriga', 'coluna', [0, 0.33, -0.02]); F.osso('mandibula', 'cabeca', [0, 0.418, 0.43]);
  const O = [0, 0.482, 0.39], hp = moldura(O, 0.1, B ? 0.74 : M ? 0.82 : 0.78), R = hp.rot, dh = naCabeca(O, hp);
  const pinta = (c, x, y, z, nx, ny) => { if (z > 0.345 && y > 0.35) { const p = dh(x, y, z), [a, b, q] = p, A = Math.abs(a), w = Math.max(mancha(p, [0.06, 0.069, 0.06], [0.034, 0.021, 0.08], -0.4, 0.16), mancha(p, [0.1, -0.02, 0.03], [0.048, 0.058, 0.08], 0.25, 0.16), passo(0.1, 0.115, q) * passo(0.024, 0.008, b), passo(-0.05, -0.062, b)), lg = mancha(p, [0.058, -0.032, 0.09], [0.0165, 0.052, 0.07], 0.34, 0.2); return v3.lerp(v3.lerp(v3.lerp(c, C.base, 1), C.branco, w), C.lagrima, lg * passo(0.135, 0.12, q)); }
    let r = v3.lerp(c, C.dorso, passo(0.2, 0.95, ny) * 0.5 * passo(0.24, 0.32, y)); return v3.lerp(r, C.ventre, passo(-0.2, -0.55, ny) * passo(0.36, 0.32, y)); };
  F.grupo({ cel: 0.0145, sig: 0.024, borda: 0.007, pinta, zonas: [{ cel: 0.0082, min: [-0.17, 0.34, 0.33], max: [0.17, 0.68, 0.62] }] });
  F.eli('peito', [0, 0.35, 0.15], [0.112 * m, 0.118, 0.145], { k: 0.06 }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.345, -0.03], [0.116 * m, 0.114, 0.18], { k: 0.06 }); F.eli('quadril', [0, 0.335, -0.2], [0.112 * m, 0.118, 0.13], { k: 0.055 }); F.cap('pescoco', [0, 0.39, 0.22], hp(0, -0.015, -0.05), 0.09, 0.08, { k: 0.05 });
  F.lados((s, L) => {
    const [a, b, c] = P4(J, 'pernaF' + L), f = 'pernaF' + L; F.eli('peito', [s * 0.075, 0.32, 0.17], [0.045, 0.075, 0.055], { k: 0.04 }); F.cap(f + '1', a, b, 0.05, 0.041, { k: 0.03, cor: 'perna' }); F.cap(f + '2', b, c, 0.041, 0.037, { k: 0.02, cor: 'perna' }); patinha(F, f + '3', [c[0], 0, c[2] + 0.012], 0.66, 'perna', { garra: 'unha' });
    const [d, e, g] = P4(J, 'pernaT' + L), t = 'pernaT' + L; F.eli(t + '1', add(lerp(d, e, 0.3), [s * 0.004, 0.005, 0]), [0.055, 0.082, 0.075], { k: 0.04 }); F.cap(t + '1', lerp(d, e, 0.4), e, 0.05, 0.043, { k: 0.03, cor: 'perna' }); F.cap(t + '2', e, g, 0.043, 0.037, { k: 0.02, cor: 'perna' }); patinha(F, t + '3', [g[0], 0, g[2] + 0.024], 0.66, 'perna', { garra: 'unha', comp: 1.12 });
  });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.015, ...o }), br = { gris: 0.3 };
  e([0, 0.022, -0.02], [0.132, 0.115, 0.115], { k: 0.04 }); e([0, 0.055, 0.045], [0.085, 0.045, 0.06], { k: 0.04 }); e([0, -0.012, 0.1], [0.048, 0.04, 0.066], { k: 0.03, ...br }); e([0, 0.018, 0.1], [0.028, 0.026, 0.055], { k: 0.025, cor: 'base' }); e([0, -0.022, 0.142], [0.036, 0.03, 0.032], { k: 0.015, ...br });
  F.lados(s => { e([s * 0.092, -0.028, 0.012], [0.058, 0.062, 0.07], { k: 0.03, ...br }); e([s * 0.054, 0.072, 0.072], [0.024, 0.014, 0.02], { k: 0.012, ...br }); F.cava('cabeca', hp(s * 0.052, 0.022, 0.108), mul([0.027, 0.022, 0.02], hp.s), { k: 0.012, rot: R }); });
  if (!F.longe) bigode(F, hp, C.escuro, -0.026, 0.158, 0.024);
  F.grupo({ cel: 0.0078, sig: 0.012, borda: 0.006 }); F.eli('mandibula', hp(0, -0.062, 0.088), mul([0.036, 0.02, 0.058], hp.s), { rot: R, k: 0.02, cor: 'branco', det: 0.6 }); if (!F.longe) { F.bola('mandibula', hp(0, -0.05, 0.105), mul([0.026, 0.01, 0.042], hp.s), { cor: 'boca', rot: R, n: 7 }); F.bola('cabeca', hp(0, -0.045, 0.1), mul([0.028, 0.01, 0.045], hp.s), { cor: 'boca', rot: R, n: 7 }); }
  F.grupo({ cel: 0.006, sig: 0.012, borda: 0.003, det: 0, brilho: 0.4 }); e([0, -0.004, 0.172], [0.021, 0.014, 0.013], { k: 0.008, cor: 'nariz', nariz: 1 }); F.lados(s => F.cava('cabeca', hp(s * 0.01, -0.006, 0.184), mul([0.0045, 0.004, 0.006], hp.s), { k: 0.003 }));
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.051, 0.021, 0.096), (B ? 0.029 : 0.0265) * hp.s, hp.d(s * 0.36, 0.03, 1), { iris: '#5a3018', fora: '#17100d', borda: '#20120c', pupilaTam: 0.6, irisTam: 1.0, palpebra: 'base', aberto: 1.55 });
    orelha(F, hp, s, [s * 0.09, 0.068, -0.03], [s * 0.75, 1, -0.12], [s * 0.3, 0.05, 1], 0.115, 0.056, { cor: 'branco', dentro: 'escuro' }); orelha(F, hp, s, [s * 0.091, 0.07, -0.045], [s * 0.75, 1, -0.12], [s * 0.3, 0.05, 1], 0.108, 0.053, { cor: 'base', dentro: 'base' }); });
  F.sem = 11; { const n = F.longe ? 4 : 8; F.lados(s => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = mix(0.55, -1.0, t), b = hp(s * 0.128 * Math.cos(a * 0.6), -0.02 + Math.sin(a) * 0.062, -0.005), L = (0.05 + F.rnd() * 0.016) * hp.s, d = norm(hp.d(s * (0.9 - t * 0.3), Math.sin(a) * 0.6 - 0.2, -0.6)); F.mecha('cabeca', b, add(b, mul(d, L * 0.55)), add(b, mul(d, L)), 0.022 * hp.s * (F.longe ? 1.7 : 1), 0.012 * hp.s, tinge(C.branco, 0.93), C.branco, { dentro: hp(0, 0, -0.03), k: 2, n: 4 }); } }); }
  // cauda peluda com anéis
  const fim = add(J.cauda3, [0, 0.0, -0.17]); caudaAnel(F, [[0, 0.35, -0.24], J.cauda1, J.cauda2, J.cauda3, fim], [0.045, 0.062, 0.071, 0.07, 0.05].map(v => v * (B ? 0.85 : 1)), t => (t > 0.93 ? C.escuro : t > 0.17 && fracao(t * 6.2) > 0.56 ? C.anel : C.base));
  if (B) F.escalas = { cabeca: 1.3, cauda1: 0.85 }; return F.fim();
}
panda_vermelho.jeito = { fio: 0.1, forca: 0.5, pernaY: 0.25, alt: 0.62, corB: '#7a6040' };

// ---------------- capivara ----------------
export function capivara(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#9c7450' : '#876040', dorso: B ? '#866040' : '#6a4a2e', ventre: '#b48c62', focinho: '#6e4c33', focinhoE: '#4a3427', pata: '#4d382b', nariz: '#33261f', boca: '#a5625a', dente: '#ead9ae', dentro: '#c09a78', escuro: '#33251c', glandula: '#3d2c22', asa: '#6d6a4c', asaE: '#4a4836', peitoP: '#f2cf3f', bico: '#3b3228', cabecaP: '#8f8f82' }), m = M ? 1.05 : 1;
  F.osso('barriga', 'coluna', [0, 0.49, -0.04]); F.osso('mandibula', 'cabeca', [0, 0.575, 0.75]);
  const pinta = (c, x, y, z, nx, ny) => { if (z > 0.66) return c; let r = v3.lerp(c, C.dorso, passo(0.1, 0.95, ny) * 0.55); r = v3.lerp(r, C.ventre, passo(-0.1, -0.7, ny) * 0.8 * passo(0.24, 0.32, y)); return v3.lerp(r, C.pata, passo(0.2, 0.09, y) * 0.9); };
  const hp = moldura([0, 0.705, 0.69], 0.2, B ? 0.98 : M ? 1.08 : 1.03), R = hp.rot;
  F.grupo({ cel: 0.0235, sig: 0.04, borda: 0.012, pinta, zonas: [{ cel: 0.0135, min: [-0.2, 0.46, 0.58], max: [0.2, 0.93, 1.1] }] });
  F.eli('peito', [0, 0.52, 0.28], [0.19 * m, 0.215, 0.26], { k: 0.09 }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.505, -0.05], [0.215 * m, 0.225, 0.34], { k: 0.1 }); F.eli('quadril', [0, 0.52, -0.36], [0.2 * m, 0.225, 0.25], { k: 0.09 }); F.eli('barriga', [0, 0.39, -0.03], [0.165, 0.12, 0.28], { k: 0.09 });
  F.cap('pescoco', [0, 0.57, 0.4], hp(0, -0.02, -0.06), 0.165, 0.128, { k: 0.09 }); F.eli('peito', [0, 0.46, 0.46], [0.12, 0.13, 0.1], { k: 0.08 });
  F.lados((s, L) => {
    const [a, b, c] = P4(J, 'pernaF' + L), f = 'pernaF' + L; F.eli('peito', [s * 0.115, 0.46, 0.35], [0.07, 0.13, 0.095], { k: 0.06 }); F.cap(f + '1', a, b, 0.07, 0.049, { k: 0.05 }); F.cap(f + '2', b, c, 0.048, 0.04, { k: 0.03 }); casquinhos(F, f + '3', c, 4);
    const [d, e, g] = P4(J, 'pernaT' + L), t = 'pernaT' + L; F.eli(t + '1', add(lerp(d, e, 0.35), [s * 0.004, 0.01, -0.01]), [0.085, 0.145, 0.13], { k: 0.07 }); F.cap(t + '1', d, e, 0.08, 0.062, { k: 0.05 }); F.cap(t + '2', e, g, 0.06, 0.041, { k: 0.04 }); casquinhos(F, t + '3', g, 3);
  });
  // cabeça em bloco: focinho alto e quadrado, narinas em cima, olhos e orelhas pequenos lá no alto
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.025, ...o }), fo = { cor: 'focinho', gris: 0.6, det: 0.7 };
  e([0, 0.01, -0.03], [0.098, 0.105, 0.12], { k: 0.05, gris: 0.2 }); e([0, 0.0, 0.1], [0.078, 0.088, 0.13], { k: 0.06, gris: 0.3 }); e([0, 0.035, 0.12], [0.056, 0.05, 0.13], { k: 0.05, gris: 0.4 }); if (M) e([0, 0.082, 0.135], [0.03, 0.017, 0.05], { k: 0.012, cor: 'glandula', det: 0.1 });
  e([0, -0.005, 0.225], [0.066, 0.076, 0.06], { k: 0.045, ...fo }); F.lados(s => { e([s * 0.036, -0.02, 0.232], [0.042, 0.062, 0.05], { k: 0.03, ...fo }); e([s * 0.06, -0.035, 0.05], [0.05, 0.07, 0.085], { k: 0.045, gris: 0.2 }); e([s * 0.07, 0.066, 0.02], [0.03, 0.024, 0.036], { k: 0.025 }); e([s * 0.03, 0.045, 0.262], [0.024, 0.02, 0.02], { k: 0.015, cor: 'nariz', nariz: 1, det: 0.1 }); F.cava('cabeca', hp(s * 0.032, 0.048, 0.284), mul([0.009, 0.006, 0.012], hp.s), { k: 0.006, rot: R }); });
  F.grupo({ cel: 0.0125, sig: 0.02, borda: 0.01 }); F.eli('mandibula', hp(0, -0.088, 0.12), mul([0.055, 0.03, 0.12], hp.s), { rot: R, k: 0.03, cor: 'base' }); F.eli('mandibula', hp(0, -0.086, 0.215), mul([0.04, 0.026, 0.04], hp.s), { rot: R, k: 0.025, cor: 'focinho', gris: 0.6 }); if (!F.longe) { F.bola('mandibula', hp(0, -0.07, 0.17), mul([0.034, 0.014, 0.07], hp.s), { cor: 'boca', rot: R, n: 8 }); F.tubo('mandibula', [[hp(0, -0.075, 0.245), 0.012], [hp(0, -0.05, 0.254), 0.009]], { n: 4, cor: 'dente' }); }
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.083, 0.062, 0.045), (B ? 0.0265 : 0.0225) * hp.s, hp.d(s * 1, 0.12, 0.55), { iris: '#4a2a16', fora: '#1f1510', pupilaTam: 0.62, irisTam: 1.05, palpebra: 'base', aberto: 1.45 }); orelha(F, hp, s, [s * 0.072, 0.09, -0.07], [s * 0.45, 1, -0.45], [s * 0.7, 0.15, 0.8], 0.06, 0.032, { cor: 'dorso', dentro: 'dentro' }); });
  cauda(F, [[0, 0.55, -0.54], [0, 0.52, -0.6], [0, 0.49, -0.612], [0, 0.465, -0.612], [0, 0.45, -0.61]], [0.05, 0.034, 0.026, 0.02, 0.004], [C.base, C.base, C.base, C.base, C.base]);
  passarinho(F, C, [0, 0.725, -0.12]);
  if (B) F.escalas = { cabeca: 1.26 }; return F.fim();
}
capivara.jeito = { fio: 0.11, forca: 0.62, pernaY: 0.3, alt: 0.95, corB: '#6b573c' };
function casquinhos(F, o, c, n) { F.eli(o, [c[0], 0.034, c[2] + 0.02], [0.042, 0.032, 0.05], { k: 0.02, cor: 'pata' }); for (let i = 0; i < n; i++) { const d = (i / (n - 1) - 0.5) * 1.5, x = c[0] + d * 0.05, z = c[2] + 0.06 - Math.abs(d) * 0.018; F.cap(o, [x * 0.5 + c[0] * 0.5, 0.032, c[2] + 0.025], [x, 0.018, z], 0.019, 0.016, { k: 0.008, cor: 'pata', det: 0.4 }); if (!F.longe) F.bola(o, [x, 0.014, z + 0.012], [0.011, 0.012, 0.014], { cor: 'nariz', n: 5, det: 0 }); } }
// passarinho amarelo que pousa nas costas (bem pequeno; ossos: passaro, passaE, passaD)
function passarinho(F, C, p) {
  F.osso('passaro', 'coluna', p); F.lados((s, L) => F.osso('passa' + L, 'passaro', add(p, [s * 0.022, 0.062, 0.0]))); const o = 'passaro', q = (a, b, c) => add(p, [a, b, c]), n = F.longe ? 6 : 10;
  F.bola(o, q(0, 0.05, 0), [0.03, 0.032, 0.046], { cor: 'peitoP', n, det: 0.5, rot: [-0.35, 0, 0] }); F.bola(o, q(0, 0.06, -0.008), [0.028, 0.028, 0.044], { cor: 'asa', n, det: 0.5, rot: [-0.35, 0, 0] }); F.bola(o, q(0, 0.094, 0.032), [0.026, 0.025, 0.027], { cor: 'cabecaP', n, det: 0.5 });
  F.tubo(o, [[q(0, 0.092, 0.054), 0.007], [q(0, 0.089, 0.066), 0.005], [q(0, 0.087, 0.078), 0.001]], { n: 4, cor: 'bico', brilho: 0.2 }); F.mecha(o, q(0, 0.045, -0.035), q(0, 0.035, -0.07), q(0, 0.022, -0.108), 0.013, 0.005, C.asaE, C.asa, { k: 2, n: 4, reta: true, lado: [1, 0, 0] });
  F.lados((s, L) => { F.bola(o, q(s * 0.0215, 0.1, 0.044), 0.0052, { cor: '#0d0a08', brilho: 1, n: 5 }); F.tubo(o, [[q(s * 0.012, 0.024, 0.004), 0.003], [q(s * 0.012, 0.0, 0.01), 0.003]], { n: 3, cor: 'bico' }); F.folha('passa' + L, q(s * 0.024, 0.066, 0.012), [s * 0.12, -0.18, -1], [s, 0.4, 0], 0.08, t => 0.024 * Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.66) ** 2)), { cor: 'asaE', dentro: 'asa', esp: 0.006, nu: 3, nv: 3 }); });
}

// ---------------- suricato ----------------
export function suricato(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#b59a72' : '#ab8a5c', dorso: B ? '#9b8260' : '#8d7049', ventre: '#e3d2b0', rosto: '#ecdfc4', mancha: '#3a2c22', nariz: '#2b1f1a', orelha: '#33261e', pata: '#c3a578', boca: '#a5625a', ponta: '#33261e', unha: '#4a3a2c' }), m = M ? 1.05 : 1;
  F.osso('barriga', 'coluna', [0, 0.21, -0.02]); F.osso('mandibula', 'cabeca', [0, 0.286, 0.305]);
  const O = [0, 0.325, 0.283], hp = moldura(O, 0.16, B ? 0.47 : 0.46), R = hp.rot, dh = naCabeca(O, hp);
  const pinta = (c, x, y, z, nx, ny) => { if (z > 0.25 && y > 0.26) { const p = dh(x, y, z), [a, b, q] = p; let r = v3.lerp(C.base, C.rosto, Math.max(passo(0.0, 0.05, q), passo(0.0, -0.05, b))); r = v3.lerp(r, C.dorso, passo(0.05, 0.085, b) * passo(0.09, 0.03, q) * 0.8); return v3.lerp(v3.lerp(r, C.dorso, passo(0.15, 0.19, q) * 0.5), C.mancha, mancha(p, [0.058, 0.026, 0.07], [0.041, 0.036, 0.07], -0.35, 0.18)); } const r = v3.lerp(c, C.dorso, passo(0.1, 0.95, ny) * 0.55); return v3.lerp(r, C.ventre, passo(0.0, -0.6, ny) * passo(0.12, 0.17, y)); };
  const tr = { u: (x, y, z) => z / 0.034, mask: (x, y, z, nx, ny) => passo(0.06, -0.03, z) * passo(-0.1, 0.4, ny) * 0.55 };
  F.grupo({ cel: 0.0095, sig: 0.016, borda: 0.005, pinta, zonas: [{ cel: 0.0052, min: [-0.095, 0.24, 0.235], max: [0.095, 0.43, 0.42] }] });
  F.eli('peito', [0, 0.232, 0.115], [0.056 * m, 0.062, 0.09], { k: 0.035, ...tr }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.222, -0.02], [0.058 * m, 0.06, 0.12], { k: 0.035, ...tr }); F.eli('quadril', [0, 0.22, -0.145], [0.06 * m, 0.064, 0.08], { k: 0.03, ...tr }); F.cap('pescoco', [0, 0.25, 0.165], hp(0, -0.01, -0.05), 0.046, 0.04, { k: 0.03 });
  F.lados((s, L) => {
    const [a, b, c] = P4(J, 'pernaF' + L), f = 'pernaF' + L; F.eli('peito', [s * 0.043, 0.21, 0.14], [0.023, 0.042, 0.03], { k: 0.02 }); F.cap(f + '1', a, b, 0.023, 0.017, { k: 0.015 }); F.cap(f + '2', b, c, 0.0165, 0.0135, { k: 0.01 }); patinha(F, f + '3', [c[0], 0, c[2] + 0.01], 0.3, 'pata', { garra: 'unha' });
    const [d, e, g] = P4(J, 'pernaT' + L), t = 'pernaT' + L; F.eli(t + '1', add(lerp(d, e, 0.35), [s * 0.002, 0, 0]), [0.03, 0.052, 0.045], { k: 0.022 }); F.cap(t + '1', d, e, 0.027, 0.021, { k: 0.015 }); F.cap(t + '2', e, g, 0.021, 0.0145, { k: 0.012 }); patinha(F, t + '3', [g[0], 0, g[2] + 0.022], 0.31, 'pata', { garra: 'unha', comp: 1.35 });
  });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.009, borda: 0.003, ...o }), ro = { cor: 'rosto', gris: 0.4 };
  e([0, 0.015, -0.025], [0.094, 0.088, 0.105], { k: 0.03 }); e([0, 0.034, 0.045], [0.06, 0.04, 0.065], { k: 0.03, ...ro }); e([0, -0.006, 0.1], [0.044, 0.041, 0.09], { k: 0.035, ...ro }); e([0, -0.006, 0.17], [0.026, 0.026, 0.055], { k: 0.025, ...ro }); F.lados(s => { e([s * 0.052, -0.026, 0.02], [0.044, 0.05, 0.072], { k: 0.025, ...ro }); });
  F.grupo({ cel: 0.005, sig: 0.008, borda: 0.004 }); F.eli('mandibula', hp(0, -0.05, 0.105), mul([0.028, 0.018, 0.075], hp.s), { rot: R, k: 0.02, cor: 'rosto', det: 0.6 }); if (!F.longe) F.bola('mandibula', hp(0, -0.037, 0.125), mul([0.022, 0.01, 0.05], hp.s), { cor: 'boca', rot: R, n: 6 });
  F.grupo({ cel: 0.0042, sig: 0.008, borda: 0.002, det: 0, brilho: 0.4 }); e([0, 0.003, 0.224], [0.021, 0.016, 0.016], { k: 0.01, cor: 'nariz', nariz: 1 });
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.054, 0.03, 0.073), (B ? 0.034 : 0.031) * hp.s, hp.d(s * 0.55, 0.05, 1), { iris: '#5a351b', fora: '#17100d', borda: '#20130c', pupilaTam: 0.55, irisTam: 0.98, palpebra: 'mancha', aberto: 1.5 }); orelha(F, hp, s, [s * 0.083, 0.005, -0.04], [s * 1, 0.4, -0.35], [s * 0.35, 0.1, 1], 0.05, 0.036, { cor: 'orelha', dentro: 'mancha' }); });
  const fim = add(J.cauda3, [0, -0.02, -0.12]); caudaAnel(F, [[0, 0.225, -0.19], J.cauda1, J.cauda2, J.cauda3, fim], [0.026, 0.02, 0.0165, 0.013, 0.009], t => (t > 0.86 ? C.ponta : v3.lerp(C.dorso, C.base, t)));
  if (B) F.escalas = { cabeca: 1.32, cauda1: 0.88 }; return F.fim();
}
suricato.jeito = { padrao: 1, corA: '#5d472e', larg: 0.42, ond: 0.4, fio: 0.05, forca: 0.32, pernaY: 0.15, alt: 0.42, corB: '#8a6f48' };
