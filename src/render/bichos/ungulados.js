import { Forma, v3, cor, passo, mix, tinge } from './forma.js';
import { moldura, paleta, cauda } from './felinos.js';
const { add, mul, norm, lerp, sub } = v3;

// ---------------- zebra ----------------
export function zebra(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', C = F.cores = paleta(B ? { base: '#efe5d2', listra: '#4a3222', ventre: '#f6efe0', focinho: '#4a3a33', casco: '#3a302a', dentro: '#cdb9a6', nariz: '#4a3a33', boca: '#a2605a' } : { base: '#f1ece0', listra: '#1d1916', ventre: '#f7f3ea', focinho: '#2b2523', casco: '#352d28', dentro: '#c9b8a8', nariz: '#2b2523', boca: '#8f5550' });
  F.osso('barriga', 'coluna', [0, 0.96, -0.03]); F.osso('mandibula', 'cabeca', [0, 1.43, 1.03]);
  const T = [0, 0.92, 0.34], A = [0, 0.905, -0.03], Q = [0, 0.945, -0.4], P = 0.098; // P = largura de uma listra
  // fase das listras: em pé no tronco, inclinadas na garupa, deitadas nas pernas, em anel no pescoço
  const uT = (x, y, z) => { const g = passo(-0.12, -0.5, z); return mix(z / P, (z * 0.6 - (y - 0.95) * 0.8 - 0.075) / (P * 1.25), g); }, nb = J.pescoco, ne = J.cabeca, dN = norm(sub(ne, nb)), uN = (x, y, z) => 0.5 + nb[2] / P + ((y - nb[1]) * dN[1] + (z - nb[2]) * dN[2]) / (P * 0.82), uF = (x, y, z) => (y - 0.62) / 0.064 + 1.5, uH = (x, y, z) => (z * 0.12 - (y - 0.62) * 1.0) / 0.078 + 0.75;
  const hp = moldura([0, 1.465, 1.015], 0.92, B ? 1.12 : 1.13), uC = (x, y, z) => { const c = (y - 1.465) * hp.f[1] + (z - 1.015) * hp.f[2], b = (y - 1.465) * hp.u[1] + (z - 1.015) * hp.u[2]; return (c * 0.35 - b * 0.55 + Math.abs(x) * 0.95) / 0.034; };
  const pinta = (c, x, y, z, nx, ny) => { const t = passo(-0.35, -0.9, ny) * (y > 0.6 ? 1 : 0) * (z < 0.8 ? 1 : 0); return v3.lerp(c, C.ventre, t); };
  F.grupo({ cel: 0.024, sig: 0.04, borda: 0.011, mask: 1, pinta, zonas: [{ cel: 0.0135, min: [-0.2, 1.05, 0.9], max: [0.2, 1.75, 1.6] }] }); const tr = { u: uT, sig: 0.05 };
  F.eli('peito', T, [0.185, 0.245, 0.3], { k: 0.1, ...tr }); F.eli([['coluna', 0.3], ['barriga', 0.7]], A, [0.192, 0.215, 0.36], { k: 0.12, ...tr }); F.eli('barriga', [0, 0.79, -0.03], [0.15, 0.115, 0.26], { k: 0.12, ...tr, mask: 0.55 }); F.eli('quadril', Q, [0.178, 0.2, 0.23], { k: 0.1, ...tr });
  F.cap('peito', [0, 1.13, 0.4], [0, 1.085, 0.02], 0.05, 0.055, { k: 0.08, ...tr }); F.cap('quadril', [0, 1.085, 0.02], [0, 1.115, -0.38], 0.055, 0.07, { k: 0.08, ...tr }); F.cap('quadril', [0, 1.115, -0.38], [0, 1.03, -0.57], 0.07, 0.06, { k: 0.07, ...tr });
  F.eli('peito', [0, 0.89, 0.56], [0.115, 0.15, 0.1], { k: 0.08, u: uN });
  F.cap('pescoco', [0, 1.0, 0.5], lerp(nb, ne, 0.5), 0.15, 0.098, { k: 0.09, u: uN }); F.cap('pescoco2', lerp(nb, ne, 0.4), add(ne, [0, 0, 0.02]), 0.1, 0.078, { k: 0.06, u: uN });
  F.lados((s, L) => {
    F.eli('peito', [s * 0.12, 0.96, 0.4], [0.06, 0.17, 0.11], { k: 0.09, rot: [-0.45, 0, 0], ...tr });
    const a = J['pernaF' + L + '1'], b = J['pernaF' + L + '2'], c = J['pernaF' + L + '3'], f = 'pernaF' + L, o = { u: uF };
    F.cap(f + '1', [s * 0.128, 0.8, 0.43], add(a, [0, 0, -0.01]), 0.082, 0.066, { k: 0.07, ...o }); F.eli(f + '1', add(a, [0, 0.03, -0.045]), [0.042, 0.055, 0.045], { k: 0.04, ...o });
    F.cap(f + '1', a, add(b, [0, 0.035, 0]), 0.06, 0.036, { k: 0.04, ...o }); F.eli(f + '2', b, [0.038, 0.045, 0.037], { k: 0.02, ...o });
    F.cap(f + '2', b, add(c, [0, 0.01, 0]), 0.0285, 0.0265, { k: 0.02, ...o }); casco(F, f + '3', c, s, 0.02, 0.043, o);
    const t = 'pernaT' + L, d = J[t + '1'], e = J[t + '2'], g = J[t + '3'], q = { u: uH };
    F.eli(t + '1', add(lerp(d, e, 0.35), [s * 0.01, 0.03, -0.045]), [0.092, 0.205, 0.155], { k: 0.09, rot: [0.28, 0, 0], ...q }); F.eli(t + '1', [d[0], 0.83, -0.54], [0.088, 0.13, 0.085], { k: 0.08, ...q });
    F.cap(t + '2', add(e, [0, 0.01, -0.01]), add(g, [0, 0.03, 0.015]), 0.074, 0.036, { k: 0.05, ...q }); F.eli(t + '3', add(g, [0, 0.005, 0]), [0.034, 0.05, 0.042], { k: 0.02, ...q }); F.eli(t + '3', add(g, [0, 0.03, -0.035]), [0.022, 0.034, 0.022], { k: 0.02, ...q });
    const h = [g[0], 0.085, g[2] + 0.02]; F.cap(t + '3', g, h, 0.03, 0.027, { k: 0.02, ...q }); casco(F, t + '3', h, s, 0.025, 0.042, q);
  });
  // cabeça comprida de cavalo: testa larga, focinho escuro, bochecha marcada
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: hp.rot, sig: 0.03, u: uC, ...o }), fo = { cor: 'focinho', mask: 0, nariz: 0.5, gris: 0.7 };
  e([0, 0.008, -0.025], [0.066, 0.07, 0.085], { k: 0.04 }); e([0, 0.036, 0.045], [0.058, 0.034, 0.1], { k: 0.04 }); e([0, 0.012, 0.15], [0.043, 0.043, 0.125], { k: 0.04, mask: 0.95 }); e([0, -0.025, 0.12], [0.042, 0.05, 0.12], { k: 0.04 });
  F.lados(s => { e([s * 0.04, -0.045, 0.0], [0.031, 0.066, 0.076], { k: 0.035 }); e([s * 0.053, 0.03, 0.02], [0.022, 0.018, 0.036], { k: 0.02 }); e([s * 0.024, 0.0, 0.268], [0.026, 0.03, 0.034], { k: 0.02, ...fo }); F.cava('cabeca', hp(s * 0.036, 0.004, 0.298), mul([0.01, 0.014, 0.012], hp.s), { k: 0.008, rot: hp.rot }); });
  e([0, -0.014, 0.265], [0.043, 0.041, 0.045], { k: 0.022, ...fo });
  F.grupo({ cel: 0.0125, sig: 0.02, borda: 0.012 }); const jm = (c, r, o) => F.eli('mandibula', hp(...c), mul(r, hp.s), { rot: hp.rot, u: uC, mask: 1, ...o }); jm([0, -0.062, 0.13], [0.033, 0.026, 0.1], { k: 0.03 }); jm([0, -0.055, 0.235], [0.032, 0.022, 0.04], { k: 0.02, cor: 'focinho', mask: 0, gris: 0.7 });
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.0625, 0.012, 0.03), (B ? 0.0245 : 0.0215) * hp.s, hp.d(s * 1, 0.1, 0.55), { iris: '#4a2c17', pupilaTam: 0.62, irisTam: 1.05, palpebra: 'base', aberto: 1.5 });
    F.folha('cabeca', hp(s * 0.036, 0.062, -0.075), hp.d(s * 0.32, 1, -0.55), hp.d(s * 0.55, 0.35, 1), 0.155 * hp.s * (B ? 1.05 : 1), t => 0.036 * hp.s * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.86)), 0.75), { cor: 'base', dentro: 'dentro', conca: 0.022, esp: 0.012, corte: s }); });
  // pontas pretas das orelhas e crina em pé, listrada
  const cr = [[-0.05, 0.02], [0.15, 0.05], [0.4, 0.06], [0.65, 0.065], [0.9, 0.066], [1.08, 0.05], [1.2, 0.02]], pN = t => add(lerp(nb, ne, t), mul([0, dN[2], -dN[1]], mix(0.118, 0.07, t))), k = F.longe ? 6 : 26, hC = t => { for (let i = 0; i < cr.length - 1; i++) if (t <= cr[i + 1][0]) return mix(cr[i][1], cr[i + 1][1], (t - cr[i][0]) / (cr[i + 1][0] - cr[i][0])); return 0.01; };
  F.grade('pescoco', k, F.longe ? 4 : 6, (a, v, i) => { const t = mix(-0.05, 1.2, a), h = hC(t) * (1 + 0.07 * Math.sin(i * 1.9)) * (B ? 0.8 : 1), p0 = pN(t), q = Math.pow(v < 0.5 ? v * 2 : (1 - v) * 2, 0.7), sd = v < 0.5 ? -1 : 1, p = add(p0, add(mul([0, dN[2], -dN[1]], h * q - 0.03), [sd * (1 - q) * 0.021, 0, 0])); return { p, c: C.base, w: t < 0.35 ? [['pescoco', 1]] : t < 0.6 ? [['pescoco', 1], ['pescoco2', 1]] : t < 0.95 ? 'pescoco2' : 'cabeca', bx: [uN(...p0), 1, 0.9, 0.5] }; }, { centro: lerp(nb, ne, 0.5) });
  // cauda com tufo
  const fim = add(J.cauda3, [0, -0.15, -0.01]); cauda(F, [[0, 1.04, -0.6], J.cauda1, J.cauda2, J.cauda3, fim], [0.036, 0.028, 0.021, 0.017, 0.015], [C.base, C.base, C.base, C.base, C.base], { mask: 0.8 });
  F.tubo('cauda3', [[add(J.cauda3, [0, -0.02, 0]), 0.012, C.listra], [fim, 0.034, C.listra], [add(fim, [0, -0.12, -0.012]), 0.036, C.listra], [add(fim, [0, -0.25, -0.01]), 0.003, C.listra]], { det: 0.8, achata: [0.8, 1] });
  if (B) F.escalas = { cabeca: 1.26, pescoco: [1.08, 0.94, 1.0], 'cabeca!': 1, cauda1: 0.8 }; return F.fim();
}
zebra.jeito = { padrao: 1, corA: '#241f1c', larg: 0.5, ond: 0.42, fio: 0.09, forca: 0.14, pernaY: 0.5, alt: 1.75, corB: '#8a7050' };
export function casco(F, o, B, s, dz, r, x) { F.eli(o, add(B, [0, 0, -0.01]), [0.031, 0.034, 0.034], { k: 0.02, ...x }); const q = [B[0], 0.052, B[2] + dz]; F.cap(o, B, q, 0.025, 0.028, { k: 0.015, ...x }); if (F.longe) { F.cap(o, q, [B[0], 0.012, q[2] + 0.016], 0.032, r, { k: 0.01, cor: 'casco', mask: 0, det: 0 }); return; }
  F.grade(o, 3, 10, (u, v) => { const a = v * Math.PI * 2, R = mix(0.031, r, passo(0, 0.7, u)), y = [0.062, 0.03, 0, 0][Math.round(u * 3)], k = u > 0.9 ? 0.01 : 1; return [q[0] + Math.cos(a) * R * k * 0.92, y, q[2] + 0.004 + (1 - y / 0.062) * 0.014 + Math.sin(a) * R * k * 1.1]; }, { fecha: true, cor: 'casco', centro: [q[0], 0.035, q[2]], brilho: 0.15 }); }
