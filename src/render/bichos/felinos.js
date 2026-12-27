import { Forma, v3, cor, passo, mix, tinge } from './forma.js';
const { add, mul, norm, lerp } = v3;
// moldura da cabeça: a = lado, b = para cima, c = para a frente (escala s)
export const moldura = (O, dir, s = 1) => { const f = [0, -Math.sin(dir), Math.cos(dir)], u = [0, Math.cos(dir), Math.sin(dir)], hp = (a, b, c) => [O[0] + a * s, O[1] + (u[1] * b + f[1] * c) * s, O[2] + (u[2] * b + f[2] * c) * s]; hp.rot = [dir, 0, 0]; hp.f = f; hp.u = u; hp.d = (a, b, c) => [a, u[1] * b + f[1] * c, u[2] * b + f[2] * c]; hp.s = s; return hp; };
export const paleta = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, cor(v)]));

export function leao(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, M = V === 'M', B = V === 'B', jov = V === 'J', C = F.cores = paleta({ base: '#b98c52', dorso: '#966a38', ventre: '#ead2a4', focinho: '#f3e4c6', nariz: '#6e4038', pata: '#cfa062', escuro: '#33211a', juba: '#7d4a22', jubaE: '#46271a', jubaC: '#c98f4a', dentro: '#e9c9a8', boca: '#a2504a', unha: '#3a2c22', dente: '#f7f0df' });
  const T = [0, 0.86, 0.36], A = [0, 0.875, -0.06], Q = [0, 0.885, -0.42];
  F.osso('barriga', 'coluna', [0, 0.9, -0.08]); F.osso('mandibula', 'cabeca', [0, 1.07, 1.04]);
  const pinta = (c, x, y, z, nx, ny) => { const up = passo(0.2, 0.95, ny) * 0.55, dn = passo(-0.1, -0.75, ny) * passo(0.5, 0.62, y); let r = c; const k = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; if (z < 0.92) { r = k(r, C.dorso, up); r = k(r, C.ventre, dn * 0.9); } return r; };
  const hp = moldura([0, 1.135, 1.02], 0.26, B ? 1.1 : 1.16), R = hp.rot;
  F.grupo({ cel: 0.026, sig: 0.045, borda: 0.012, pinta, zonas: [{ cel: 0.0145, min: [-0.26, 0.93, 0.96], max: [0.26, 1.42, 1.5] }] });
  F.eli('peito', T, [0.178, 0.262, 0.33], { k: 0.1 });
  F.eli([['coluna', 0.3], ['barriga', 0.7]], A, [0.158, 0.2, 0.42], { k: 0.12 });
  F.eli('barriga', [0, 0.72, -0.08], [0.115, 0.1, 0.3], { k: 0.12 });
  F.eli('quadril', Q, [0.162, 0.215, 0.26], { k: 0.1 });
  F.cap('peito', [0, 1.08, 0.42], [0, 1.03, 0.0], 0.055, 0.05, { k: 0.09 }); F.cap('quadril', [0, 1.03, 0], [0, 1.055, -0.42], 0.05, 0.065, { k: 0.09 }); F.cap('quadril', [0, 1.055, -0.42], [0, 0.97, -0.66], 0.065, 0.05, { k: 0.07 });
  F.eli('peito', [0, 0.82, 0.6], [0.12, 0.17, 0.12], { k: 0.09 }); // peito da frente
  // pescoço
  F.cap('pescoco', [0, 0.98, 0.52], lerp(J.pescoco, J.cabeca, 0.5), 0.175, 0.145, { k: 0.1 }); F.cap('pescoco2', lerp(J.pescoco, J.cabeca, 0.4), hp(0, 0.0, -0.05), 0.148, 0.12, { k: 0.08 });
  F.lados((s, L) => {
    F.eli('peito', [s * 0.115, 0.92, 0.42], [0.07, 0.19, 0.13], { k: 0.09, rot: [-0.3, 0, 0] }); // escápula
    const a = J['pernaF' + L + '1'], b = J['pernaF' + L + '2'], c = J['pernaF' + L + '3'], f = 'pernaF' + L;
    F.cap(f + '1', [s * 0.128, 0.8, 0.42], add(a, [0, -0.02, 0]), 0.092, 0.078, { k: 0.07 }); F.eli(f + '1', add(a, [0, 0.02, -0.055]), [0.05, 0.065, 0.055], { k: 0.05 });
    F.cap(f + '1', a, add(b, [0, 0.05, 0]), 0.074, 0.05, { k: 0.05 }); F.eli(f + '1', add(lerp(a, b, 0.25), [s * 0.008, 0, 0.012]), [0.062, 0.12, 0.066], { k: 0.05 });
    F.cap(f + '2', add(b, [0, 0.05, 0]), c, 0.049, 0.048, { k: 0.03 }); pata(F, f + '3', [c[0], 0, c[2] + 0.055], 1.08, C);
    const t = 'pernaT' + L, d = J[t + '1'], e = J[t + '2'], g = J[t + '3'];
    F.eli(t + '1', add(lerp(d, e, 0.45), [s * 0.006, 0.02, -0.03]), [0.088, 0.21, 0.155], { k: 0.09, rot: [0.32, 0, 0] }); F.eli(t + '1', [d[0], 0.78, -0.6], [0.08, 0.13, 0.08], { k: 0.08 });
    F.cap(t + '2', add(e, [0, 0.03, -0.02]), add(g, [0, 0.03, 0.02]), 0.076, 0.04, { k: 0.08 }); F.eli(t + '2', add(lerp(e, g, 0.3), [0, 0.02, -0.02]), [0.056, 0.11, 0.07], { k: 0.07 });
    F.eli(t + '3', add(g, [0, 0.012, -0.028]), [0.034, 0.045, 0.034], { k: 0.03 }); F.cap(t + '3', g, [g[0], 0.065, g[2] + 0.055], 0.043, 0.044, { k: 0.03 }); pata(F, t + '3', [g[0], 0, g[2] + 0.095], 1.0, C);
  });
  // cabeça
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.02, ...o }), cr = { cor: 'focinho', det: 0.5, gris: 1 };
  e([0, 0.018, -0.025], [0.112, 0.1, 0.115], { k: 0.05, gris: 0.3 }); e([0, 0.06, 0.045], [0.075, 0.04, 0.07], { k: 0.04, gris: 0.4 }); // crânio e testa
  e([0, 0.03, 0.125], [0.046, 0.036, 0.095], { k: 0.035, gris: 0.5 }); e([0, -0.012, 0.12], [0.066, 0.05, 0.075], { k: 0.04, gris: 0.8 }); // nariz comprido
  F.lados((s) => { e([s * 0.074, -0.022, 0.025], [0.052, 0.066, 0.075], { k: 0.045, gris: 0.6 }); e([s * 0.05, 0.07, 0.06], [0.034, 0.014, 0.03], { k: 0.035 }); e([s * 0.035, -0.03, 0.172], [0.041, 0.038, 0.044], { k: 0.02, ...cr });
    F.cava('cabeca', hp(s * 0.06, 0.03, 0.105), mul([0.027, 0.02, 0.024], hp.s), { k: 0.022, rot: R });
    e([s * 0.055, 0.004, 0.09], [0.03, 0.012, 0.03], { k: 0.02, cor: 'ventre', gris: 0.6 }); }); // claro embaixo do olho
  e([0, -0.05, 0.14], [0.04, 0.03, 0.05], { k: 0.02, ...cr });
  if (!F.longe) { const br = C.escuro; F.lados(s => { for (let i = 0; i < 6; i++) F.bola('cabeca', hp(s * (0.05 + (i % 3) * 0.011), -0.02 - ((i / 3) | 0) * 0.016, 0.205 - (i % 3) * 0.013), 0.0032 * hp.s, { cor: br, n: 4 }); }); }
  // mandíbula (abre no rugido e no bocejo)
  F.grupo({ cel: 0.013, sig: 0.02, borda: 0.01 }); const jm = (c, r, o) => F.eli('mandibula', hp(...c), mul(r, hp.s), { rot: R, ...cr, ...o }); jm([0, -0.074, 0.09], [0.054, 0.027, 0.085], { k: 0.03 }); jm([0, -0.071, 0.158], [0.035, 0.025, 0.028], { k: 0.025 });
  if (!F.longe) { F.bola('mandibula', hp(0, -0.066, 0.12), mul([0.036, 0.016, 0.065], hp.s), { cor: 'boca', rot: R, n: 8 }); F.bola('cabeca', hp(0, -0.055, 0.11), mul([0.04, 0.016, 0.07], hp.s), { cor: 'boca', rot: R, n: 8 }); if (!B) F.lados(s => F.tubo('mandibula', [[hp(s * 0.022, -0.062, 0.165), 0.0065], [hp(s * 0.022, -0.045, 0.17), 0.002]], { n: 4, cor: 'dente' })); }
  // trufa
  F.grupo({ cel: 0.009, sig: 0.02, borda: 0.004, det: 0, brilho: 0.35 }); e([0, 0.004, 0.214], [0.031, 0.017, 0.017], { k: 0.012, cor: 'nariz', nariz: 1 }); e([0, -0.012, 0.218], [0.012, 0.018, 0.012], { k: 0.01, cor: 'nariz', nariz: 1 }); F.lados(s => F.cava('cabeca', hp(s * 0.015, 0.0, 0.232), mul([0.006, 0.005, 0.008], hp.s), { k: 0.004 }));
  F.lados((s) => { F.olho('cabeca', s, hp(s * 0.057, 0.027, 0.09), (B ? 0.029 : 0.0255) * hp.s, hp.d(s * 0.42, 0.06, 1), { iris: B ? '#5a86a0' : '#c98a22', fora: '#2a1a10', borda: '#3a200c', pupilaTam: B ? 0.5 : 0.4, irisTam: 0.95, palpebra: 'base', aberto: 1.75 });
    F.folha('cabeca', hp(s * 0.082, 0.082, -0.04), hp.d(s * 0.55, 1, -0.2), hp.d(s * 0.45, 0.05, 1), 0.085 * hp.s, t => 0.05 * hp.s * Math.sqrt(Math.max(0, 1 - ((t - 0.42) / 0.6) ** 2)), { cor: 'dorso', dentro: 'dentro', conca: 0.02, esp: 0.012, corte: s }); });
  // cauda com tufo
  const fim = add(J.cauda3, [0, -0.12, -0.11]); cauda(F, [[0, 0.98, -0.62], J.cauda1, J.cauda2, J.cauda3, fim], [0.046, 0.036, 0.024, 0.018, 0.015], [C.dorso, C.dorso, C.base, C.base, C.base]); F.tubo('cauda3', [[fim, 0.014, C.escuro], [add(fim, [0, -0.05, -0.035]), 0.045, C.escuro], [add(fim, [0, -0.11, -0.05]), 0.036, C.escuro], [add(fim, [0, -0.18, -0.055]), 0.002, C.escuro]], { det: 0.8 });
  if (M || jov) juba(F, hp, jov ? 0.55 : 1, C);
  if (B) F.escalas = { cabeca: 1.42, pernaFE1: [1.22, 1, 1.18], pernaFD1: [1.22, 1, 1.18], pernaTE1: [1.12, 1, 1.05], pernaTD1: [1.12, 1, 1.05], cauda1: 0.85 }; else if (jov) F.escalas = { cabeca: 1.12 };
  return F.fim();
}
// cauda em curva suave passando pelas juntas (Catmull-Rom), com os pesos divididos entre os ossos vizinhos
export function cauda(F, P, R, K, o = {}) { const nomes = ['quadril', 'cauda1', 'cauda2', 'cauda3', 'cauda3'], q = F.longe ? 2 : 4, n = P.length - 1, L = [], c = (a, b, c2, d, t) => [0, 1, 2].map(i => 0.5 * (2 * b[i] + (c2[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c2[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c2[i] + d[i]) * t * t * t));
  for (let i = 0; i < n; i++) for (let j = 0; j < (i === n - 1 ? q + 1 : q); j++) { const t = j / q; L.push([c(P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n, i + 2)], t), mix(R[i], R[i + 1], t), v3.lerp(K[i], K[i + 1], t), i === 0 ? [['quadril', 1 - t * 0.5 + 0.001], ['cauda1', t * 0.5 + 0.001]] : [[nomes[i - 1], Math.max(0.001, 0.5 - t)], [nomes[i], 1 - Math.abs(t - 0.5)], [nomes[Math.min(4, i + 1)], Math.max(0.001, t - 0.5)]].filter((x, k, a) => a.findIndex(y => y[0] === x[0]) === k)]); }
  F.tubo('cauda1', L, { n: F.longe ? 4 : 7, det: 0.8, ...o }); }
function pata(F, o, P, s, C) { F.eli(o, add(P, [0, 0.046 * s, -0.015]), [0.062 * s, 0.046 * s, 0.08 * s], { k: 0.03, cor: 'pata' }); for (const d of [-0.6, -0.2, 0.2, 0.6]) { F.eli(o, add(P, [d * 0.068 * s, 0.03 * s, 0.062 * s - Math.abs(d) * 0.024]), [0.022 * s, 0.028 * s, 0.03 * s], { k: 0.008, cor: 'pata' }); } }
// juba: volume por baixo e mechas grandes em fileiras, clara em volta do rosto e escura no peito e atrás
function juba(F, hp, q, C) {
  const J = F.J, nb = J.pescoco, ne = J.cabeca, pts = [];
  F.sem = 41; F.grupo({ cel: 0.034, sig: 0.05, borda: 0.05, det: 0.7 });
  F.eli('pescoco2', add(lerp(nb, ne, 0.55), [0, 0.03, -0.01]), [0.235 * mix(0.8, 1, q), 0.255 * mix(0.8, 1, q), 0.2], { k: 0.1, cor: 'juba', juba: 1 }); if (q > 0.8) { F.eli('pescoco', add(nb, [0, 0.0, 0]), [0.215, 0.235, 0.19], { k: 0.1, cor: 'jubaE', juba: 1 }); F.eli('peito', [0, 0.8, 0.62], [0.14, 0.17, 0.13], { k: 0.1, cor: 'jubaE', juba: 1 }); }
  // fileiras: [posição no eixo do pescoço (0 = ombro, 1 = rosto), raio x, raio y, quantas, comprimento, cor]
  const fil = q > 0.8 ? [[-0.3, 0.19, 0.21, 24, 0.21, 0], [-0.05, 0.22, 0.24, 28, 0.21, 0.08], [0.17, 0.238, 0.258, 31, 0.2, 0.2], [0.4, 0.247, 0.267, 33, 0.19, 0.36], [0.63, 0.247, 0.264, 34, 0.18, 0.54], [0.85, 0.235, 0.252, 35, 0.165, 0.74]] : [[0.35, 0.19, 0.21, 12, 0.1, 0.3], [0.8, 0.185, 0.2, 14, 0.1, 0.7]], eixo = norm(v3.sub(ne, nb)), up = [0, eixo[2], -eixo[1]];
  const tom = t => t < 0.5 ? v3.lerp(C.jubaE, C.juba, t * 2) : v3.lerp(C.juba, C.jubaC, (t - 0.5) * 2), k = F.longe ? 2 : 1;
  for (const [t, rx, ry, n0, cm, cl] of fil) { const n = Math.round(n0 / k), P0 = add(lerp(nb, ne, t), [0, 0.025, 0]); for (let i = 0; i < n; i++) { const a = (i + F.rnd() * 0.5 + (t * 10 % 1) * 0.5) / n * Math.PI * 2, rad = [Math.sin(a), up[1] * Math.cos(a), up[2] * Math.cos(a)], baixo = passo(0.2, -0.9, Math.cos(a)), base = add(P0, [rad[0] * rx * 0.9, rad[1] * ry * 0.9, rad[2] * ry * 0.9]), L = cm * (0.72 + F.rnd() * 0.62) * (1 + baixo * 0.45), d = norm(add(add(mul(rad, 0.62), mul(eixo, -0.75)), [0, -0.35 - baixo * 0.4, 0])), m = add(base, add(mul(rad, L * 0.42), mul(eixo, -L * 0.2))), pt = add(base, mul(d, L)), c = tom(Math.max(0, cl - baixo * 0.35 + (F.rnd() - 0.5) * 0.18));
    F.mecha(t < 0.4 ? (baixo > 0.6 ? 'peito' : 'pescoco') : 'pescoco2', base, m, pt, (0.027 + F.rnd() * 0.011) * mix(0.75, 1, q) * (k > 1 ? 1.6 : 1), 0.017, tinge(c, 0.84), tinge(c, 1.1), { dentro: P0, juba: 1, k: F.longe ? 2 : 4, n: F.longe ? 3 : 4 }); } }
  // moldura do rosto: mechas claras que abrem para trás, deixando a testa e as orelhas à vista
  const n = Math.round((q > 0.8 ? 46 : 26) / k); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, s = Math.sin(a), c0 = Math.cos(a), baixo = Math.max(0, -c0), topo = Math.max(0, c0), base = hp(s * 0.108, 0.005 + c0 * 0.1, -0.03 - topo * 0.05), L = (0.115 + F.rnd() * 0.03 + baixo * 0.05 - topo * 0.035) * mix(0.55, 1, q) * hp.s, d = norm(add(hp.d(s * 0.95, c0 * 0.9 - topo * 0.35, -0.62 - topo * 0.5), [0, -0.12 - baixo * 0.5, 0])), m = add(base, mul(norm(hp.d(s, c0, 0.12)), L * 0.55)), c = tom(Math.min(1, 0.8 + topo * 0.2 - baixo * 0.3 + (F.rnd() - 0.5) * 0.2));
    F.mecha('cabeca', base, m, add(base, mul(d, L)), 0.026 * mix(0.8, 1, q) * hp.s * (k > 1 ? 2 : 1), 0.014, tinge(c, 0.86), tinge(c, 1.12), { dentro: hp(0, 0, -0.05), juba: 1, k: F.longe ? 2 : 3 }); }
}
leao.jeito = { fio: 0.13, forca: 0.3, pernaY: 0.5, alt: 1.25, corB: '#7d6446' };
