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

// ---------------- girafa ----------------
export function girafa(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: '#f0dfb8', dorso: '#e8d2a2', ventre: '#f6ebcd', focinho: '#cfae84', casco: '#4a3a2c', dentro: '#e6c8ae', nariz: '#8a6450', boca: '#a5605a', crina: B ? '#a5673a' : '#7a4526', escuro: '#3a2416' });
  F.osso('barriga', 'coluna', [0, 1.88, 0]); F.osso('mandibula', 'cabeca', [0, 3.62, 1.68]);
  const pinta = (c, x, y, z, nx, ny) => v3.lerp(c, C.ventre, passo(-0.2, -0.85, ny) * (y > 1.1 ? 1 : 0.3)), nb = J.pescoco, ne = J.cabeca, dN = norm(sub(ne, nb)), up = [0, dN[2], -dN[1]];
  const hp = moldura([0, 3.66, 1.655], 0.52, B ? 1.16 : 1.16), R = hp.rot;
  F.grupo({ cel: 0.037, sig: 0.06, borda: 0.02, mask: 1, pinta, zonas: [{ cel: 0.018, min: [-0.3, 3.28, 1.42], max: [0.3, 4.2, 2.3] }] });
  F.eli('peito', [0, 1.93, 0.36], [0.27, 0.37, 0.4], { k: 0.14 }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 1.83, -0.03], [0.268, 0.29, 0.42], { k: 0.16 }); F.eli('quadril', [0, 1.75, -0.42], [0.232, 0.27, 0.27], { k: 0.12 });
  F.cap('peito', [0, 2.26, 0.4], [0, 2.09, 0.0], 0.085, 0.08, { k: 0.12 }); F.cap('quadril', [0, 2.09, 0], [0, 1.95, -0.42], 0.08, 0.085, { k: 0.12 }); F.cap('quadril', [0, 1.95, -0.42], [0, 1.82, -0.62], 0.085, 0.07, { k: 0.09 });
  F.eli('peito', [0, 1.86, 0.66], [0.17, 0.24, 0.13], { k: 0.12 }); F.cap('pescoco', [0, 1.98, 0.6], lerp(nb, ne, 0.3), M ? 0.235 : 0.215, 0.15, { k: 0.16 }); F.cap('pescoco', lerp(nb, ne, 0.28), lerp(nb, ne, 0.52), 0.153, 0.122, { k: 0.08 }); F.cap('pescoco2', lerp(nb, ne, 0.48), add(ne, [0, -0.02, 0.0]), 0.125, 0.085, { k: 0.08 });
  F.lados((s, L) => {
    F.eli('peito', [s * 0.165, 1.93, 0.45], [0.095, 0.29, 0.15], { k: 0.12, rot: [-0.3, 0, 0] });
    const a = J['pernaF' + L + '1'], b = J['pernaF' + L + '2'], c = J['pernaF' + L + '3'], f = 'pernaF' + L, m = { mask: 0.7 }, z = { mask: 0.12 };
    F.cap(f + '1', [s * 0.17, 1.66, 0.46], add(a, [0, 0, -0.01]), 0.115, 0.088, { k: 0.1 }); F.cap(f + '1', a, add(b, [0, 0.06, 0]), 0.085, 0.048, { k: 0.06, ...m }); F.eli(f + '2', b, [0.056, 0.075, 0.056], { k: 0.03, ...m }); F.cap(f + '2', b, add(c, [0, 0.02, 0]), 0.041, 0.036, { k: 0.03, ...z }); cascoG(F, f + '3', c, 0.03, z);
    const t = 'pernaT' + L, d = J[t + '1'], e = J[t + '2'], g = J[t + '3']; F.eli(t + '1', add(lerp(d, e, 0.35), [s * 0.012, 0.04, -0.05]), [0.115, 0.33, 0.18], { k: 0.12, rot: [0.2, 0, 0] }); F.cap(t + '2', add(e, [0, 0.03, -0.02]), add(g, [0, 0.04, 0.02]), 0.092, 0.05, { k: 0.08, ...m }); F.eli(t + '3', add(g, [0, 0.01, 0]), [0.049, 0.075, 0.06], { k: 0.03, ...m }); F.eli(t + '3', add(g, [0, 0.045, -0.05]), [0.03, 0.05, 0.03], { k: 0.03, ...m });
    const h = [g[0], 0.15, g[2] + 0.03]; F.cap(t + '3', g, h, 0.043, 0.037, { k: 0.03, ...z }); cascoG(F, t + '3', h, 0.035, z);
  });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.03, mask: 0.45, ...o }), fo = { cor: 'focinho', mask: 0, nariz: 0.5, gris: 0.7 };
  e([0, 0.01, -0.02], [0.082, 0.088, 0.105], { k: 0.05 }); e([0, 0.045, 0.06], [0.064, 0.045, 0.12], { k: 0.05 }); e([0, 0.005, 0.18], [0.053, 0.052, 0.15], { k: 0.05, mask: 0.15 }); e([0, -0.012, 0.32], [0.058, 0.05, 0.066], { k: 0.03, ...fo }); e([0, 0.075, 0.05], [0.032, 0.03, 0.045], { k: 0.035 });
  F.lados(s => { e([s * 0.045, -0.05, 0.01], [0.04, 0.066, 0.09], { k: 0.04 }); e([s * 0.066, 0.036, 0.03], [0.026, 0.024, 0.044], { k: 0.025 }); F.cava('cabeca', hp(s * 0.036, 0.014, 0.372), mul([0.01, 0.016, 0.014], hp.s), { k: 0.008, rot: R }); F.cap('cabeca', hp(s * 0.04, 0.075, -0.055), hp(s * 0.05, 0.215, -0.085), 0.03 * (B ? 0.8 : 1), (M ? 0.027 : 0.022) * (B ? 0.8 : 1), { k: 0.02, sig: 0.03, mask: 0.4 }); });
  F.grupo({ cel: 0.016, sig: 0.03, borda: 0.015 }); const jm = (c, r, o) => F.eli('mandibula', hp(...c), mul(r, hp.s), { rot: R, ...o }); jm([0, -0.062, 0.16], [0.04, 0.028, 0.13], { k: 0.03 }); jm([0, -0.06, 0.29], [0.042, 0.027, 0.05], { k: 0.025, cor: 'focinho', gris: 0.7 });
  F.lados(s => { F.bola('cabeca', hp(s * 0.05, 0.225, -0.087), (M ? 0.03 : 0.035) * hp.s * (B ? 0.8 : 1), { cor: M ? 'focinho' : 'escuro', det: 0.6 });
    F.olho('cabeca', s, hp(s * 0.073, 0.02, 0.045), (B ? 0.034 : 0.029) * hp.s, hp.d(s * 1, 0.05, 0.55), { iris: '#4a2c17', pupilaTam: 0.62, irisTam: 1.05, palpebra: 'base', aberto: 1.45 });
    if (!F.longe) F.lados(q => 0); if (!F.longe) for (let i = 0; i < 4; i++) F.tubo('cabeca', [[hp(s * 0.092, 0.042, 0.03 + i * 0.012), 0.003], [hp(s * (0.116 - i * 0.003), 0.05, 0.04 + i * 0.017), 0.001]], { cor: 'escuro', n: 3 });
    F.folha('cabeca', hp(s * 0.066, 0.058, -0.075), hp.d(s * 1, 0.42, -0.4), hp.d(s * 0.2, 0.15, 1), 0.175 * hp.s, t => 0.045 * hp.s * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.86)), 0.8), { cor: 'base', dentro: 'dentro', conca: 0.026, esp: 0.014, corte: s, curva: 0.02 }); });
  // crina curta em pé, cor de ferrugem
  const k = F.longe ? 7 : 30; F.grade('pescoco', k, F.longe ? 4 : 6, (a, v, i) => { const t = mix(-0.06, 1.1, a), h = 0.085 * Math.min(1, Math.min(t + 0.08, 1.14 - t) * 9) * (1 + 0.08 * Math.sin(i * 2.1)) * (B ? 0.75 : 1), r = t < 0.5 ? mix(0.19, 0.118, Math.max(0, t) * 2) : mix(0.118, 0.085, (t - 0.5) * 2), p0 = add(lerp(nb, ne, t), mul(up, r)), q = Math.pow(v < 0.5 ? v * 2 : (1 - v) * 2, 0.7), sd = v < 0.5 ? -1 : 1; return { p: add(p0, add(mul(up, h * q - 0.04), [sd * (1 - q) * 0.026, 0, 0])), c: q > 0.6 ? C.crina : tinge(C.crina, 1.25), w: t < 0.35 ? 'pescoco' : t < 0.6 ? [['pescoco', 1], ['pescoco2', 1]] : t < 0.97 ? 'pescoco2' : 'cabeca', bx: [0, 0, 0.9, 0.4] }; }, { centro: lerp(nb, ne, 0.5) });
  const fim = add(J.cauda3, [0, -0.24, -0.02]); cauda(F, [[0, 1.86, -0.62], J.cauda1, J.cauda2, J.cauda3, fim], [0.05, 0.036, 0.026, 0.02, 0.017], [C.base, C.base, C.base, C.base, C.base], { mask: 0.5 });
  F.tubo('cauda3', [[add(J.cauda3, [0, -0.1, 0]), 0.015, C.escuro], [fim, 0.045, C.escuro], [add(fim, [0, -0.17, -0.01]), 0.046, C.escuro], [add(fim, [0, -0.36, -0.01]), 0.003, C.escuro]], { det: 0.8, achata: [0.8, 1] });
  if (B) F.escalas = { cabeca: 1.4, pescoco: [1.12, 0.84, 0.94], 'cabeca!': 1 }; return F.fim();
}
function cascoG(F, o, B, dz, x) { F.eli(o, add(B, [0, 0, -0.012]), [0.044, 0.05, 0.048], { k: 0.03, ...x }); const q = [B[0], 0.085, B[2] + dz]; F.cap(o, B, q, 0.036, 0.04, { k: 0.02, ...x }); F.lados(l => F.cap(o, [q[0] + l * 0.013, 0.085, q[2]], [q[0] + l * 0.022, 0.024, q[2] + 0.024], 0.038, 0.047, { k: 0.008, cor: 'casco', mask: 0, det: 0 })); F.cava(o, [q[0], -0.06, q[2]], [0.3, 0.062, 0.3], { k: 0.006 }); }
girafa.jeito = { padrao: 2, corA: '#80491f', cel: 1.32, linha: 0.17, ond: 0.03, fio: 0.13, forca: 0.14, pernaY: 1.1, alt: 4.2, corB: '#86694a' };
