import { Forma, v3, cor, passo, mix, tinge } from './forma.js';
import { moldura, paleta, cauda } from './felinos.js';
const { add, mul, norm, lerp, sub } = v3;

// perna de coluna com joelho, pregas e unhas
export function coluna(F, n, r, o = {}) {
  const A = F.J[n + '1'], B = F.J[n + '2'], C = F.J[n + '3'], fr = n[5] === 'F', s = Math.sign(A[0]), top = o.topo || 0;
  F.eli(n + '1', add(lerp(A, B, 0.25), [0, top, fr ? 0.01 : -0.03]), [r[0] * 1.12, (A[1] - B[1]) * 0.62, r[0] * 1.18], { k: 0.12 }); F.cap(n + '1', A, B, r[0], r[1], { k: 0.09 });
  F.eli(n + '2', add(B, [0, -0.01, fr ? 0.025 : 0.015]), [r[1] * 1.02, r[1] * 0.8, r[1] * 1.04], { k: 0.06 }); F.cap(n + '2', B, [C[0], C[1], C[2]], r[1] * 0.94, r[2] * 0.97, { k: 0.06 });
  F.cap(n + '3', [C[0], C[1] * 0.9, C[2]], [C[0], 0.045, C[2] + 0.015], r[2], r[2] * (o.pe ?? 1.13), { k: 0.05 }); F.cava(n + '3', [C[0], -0.1, C[2]], [r[2] * 3, 0.1, r[2] * 3], { k: 0.02 });
  if (!F.longe && o.pregas !== false) for (const y of o.pregas || [0.12, -0.09, -0.24]) { const c = [B[0] + (C[0] - B[0]) * 0.3, B[1] + y * (B[1] / 0.56), B[2] + (fr ? 0.02 : -0.01)], R = r[1] * 1.0; F.risca(n + (y > 0 ? '1' : '2'), add(c, [-R * 0.7, 0.01, R * 0.78]), add(c, [R * 0.7, 0.01, R * 0.78]), r[1] * 0.035, r[1] * 0.035, { k: r[1] * 0.12 }); }
  const q = o.unhas || 4, R = r[2] * (o.pe ?? 1.13), u = o.unha || [0.045, 0.045, 0.03]; for (let i = 0; i < q; i++) { const a = ((i + 0.5) / q - 0.5) * (o.leque || 2.1); F.bola(n + '3', [C[0] + Math.sin(a) * R * 0.95, u[1] * 0.95, C[2] + 0.015 + Math.cos(a) * R * 0.97], u, { cor: 'unha', rot: [0, a, 0], n: F.longe ? 5 : 8, det: 0 }); }
}
// ---------------- elefante ----------------
export function elefante(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#988d87' : '#8f8781', dorso: '#7a726b', ventre: '#968c84', rosa: '#b98f84', unha: '#d8cbb2', marfim: '#f2e8cf', marfimE: '#d8c49a', dentro: '#ab9088', escuro: '#2c2724', boca: '#b0706a' });
  F.osso('barriga', 'coluna', [0, 1.6, 0]); F.osso('mandibula', 'cabeca', [0, 1.62, 1.42]);
  const pinta = (c, x, y, z, nx, ny) => v3.lerp(v3.lerp(c, C.dorso, passo(0.2, 0.95, ny) * 0.45), C.ventre, passo(-0.1, -0.8, ny) * 0.6);
  F.grupo({ cel: 0.052, sig: 0.1, borda: 0.03, pinta, zonas: [{ cel: 0.034, min: [-0.6, 0.2, 1.12], max: [0.6, 2.75, 2.5] }] });
  F.eli('peito', [0, 1.52, 0.5], [0.55, 0.66, 0.62], { k: 0.25 }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 1.45, -0.05], [0.63, 0.66, 0.78], { k: 0.25 }); F.eli('barriga', [0, 1.12, -0.02], [0.46, 0.3, 0.6], { k: 0.22 }); F.eli('quadril', [0, 1.5, -0.58], [0.54, 0.62, 0.56], { k: 0.22 });
  F.cap('peito', [0, 2.0, 0.55], [0, 2.1, 0.02], 0.2, 0.2, { k: 0.22 }); F.cap('quadril', [0, 2.1, 0.02], [0, 1.96, -0.6], 0.2, 0.2, { k: 0.22 }); F.cap('quadril', [0, 1.96, -0.6], [0, 1.68, -1.0], 0.2, 0.15, { k: 0.18 });
  if (!F.longe) F.lados(s => { for (const [z, y, l] of [[0.03, 1.4, 0.42], [-0.1, 1.38, 0.44], [-0.22, 1.36, 0.4]]) F.risca('coluna', [s * 0.63, y + l * 0.55, z], [s * 0.6, y - l * 0.6, z + 0.05], 0.018, 0.014, { k: 0.07 }); F.risca('quadril', [s * 0.5, 1.5, -0.24], [s * 0.42, 1.0, -0.18], 0.022, 0.018, { k: 0.08 }); });
  F.cap('pescoco', [0, 1.75, 0.8], J.cabeca, 0.46, 0.38, { k: 0.2 });
  F.lados((s, L) => { F.eli('peito', [s * 0.36, 1.45, 0.62], [0.2, 0.48, 0.3], { k: 0.2 }); coluna(F, 'pernaF' + L, [0.225, 0.185, 0.185], { topo: 0.05 }); F.eli('quadril', [s * 0.34, 1.35, -0.6], [0.22, 0.46, 0.36], { k: 0.2 }); coluna(F, 'pernaT' + L, [0.245, 0.185, 0.18], { topo: 0.04 }); });
  // cabeça: dois domos na testa, bochecha funda, tromba saindo da testa
  const hp = moldura([0, 2.02, 1.5], 0.35, B ? 1.08 : 1.1), e = (b, c, r, o) => F.eli(b, hp(...c), mul(r, hp.s), { rot: hp.rot, sig: 0.06, ...o }), T = [J.tromba1, J.tromba2, J.tromba3, J.tromba4, add(J.tromba4, [0, -0.33, 0.07])];
  e('cabeca', [0, 0.02, -0.1], [0.31, 0.33, 0.3], { k: 0.12 }); F.lados(s => { e('cabeca', [s * 0.11, 0.24, -0.02], [0.17, 0.15, 0.19], { k: 0.1, gris: 0.3 }); e('cabeca', [s * 0.21, -0.02, 0.12], [0.1, 0.09, 0.12], { k: 0.08, gris: 0.5 }); e('cabeca', [s * 0.2, -0.2, 0.05], [0.12, 0.16, 0.17], { k: 0.1 }); F.cava('cabeca', hp(s * 0.335, 0.14, 0.06), mul([0.07, 0.1, 0.09], hp.s), { k: 0.1, rot: hp.rot }); });
  e('cabeca', [0, 0.02, 0.2], [0.19, 0.27, 0.16], { k: 0.12, gris: 0.4 });
  F.cap('cabeca', hp(0, -0.02, 0.24), T[0], 0.21, 0.195, { k: 0.1, gris: 0.3 }); const r = [0.2, 0.155, 0.118, 0.09, 0.066]; for (let i = 0; i < 4; i++) F.cap('tromba' + (i + 1), T[i], T[i + 1], r[i], r[i + 1], { k: 0.05, sig: 0.05 });
  if (!F.longe) for (let i = 0; i < 4; i++) for (let j = 1; j <= 5; j++) { const t = j / 5.5, p = lerp(T[i], T[i + 1], t), R = mix(r[i], r[i + 1], t); F.risca('tromba' + (i + 1), add(p, [-R * 0.72, 0, R * 0.78]), add(p, [R * 0.72, 0, R * 0.78]), R * 0.03, R * 0.03, { k: 0.05 }); }
  if (!F.longe) { F.lados(s => F.bola('tromba4', add(T[4], [s * 0.022, -0.052, 0.012]), [0.014, 0.012, 0.018], { cor: 'escuro', n: 6 })); }
  F.grupo({ cel: 0.036, sig: 0.05, borda: 0.02, det: 0.6 }); F.eli('mandibula', hp(0, -0.36, 0.05), mul([0.12, 0.075, 0.17], hp.s), { rot: hp.rot, k: 0.06, cor: 'base' }); F.eli('mandibula', hp(0, -0.385, 0.18), mul([0.06, 0.045, 0.08], hp.s), { rot: hp.rot, k: 0.05, cor: 'rosa' }); if (!F.longe) F.bola('mandibula', hp(0, -0.31, 0.12), mul([0.075, 0.03, 0.12], hp.s), { cor: 'boca', rot: hp.rot, n: 8 });
  F.lados((s, L) => {
    F.olho('cabeca', s, hp(s * 0.278, -0.01, 0.215), (B ? 0.062 : 0.045) * hp.s, hp.d(s * 1, 0.05, 0.75), { iris: '#6b4322', fora: '#4a423c', pupilaTam: 0.6, irisTam: 1.0, palpebra: 'base', aberto: 1.45 });
    if (!B) { const k = M ? 1 : 0.62, a = hp(s * 0.15, -0.27, 0.2), b = add(a, [s * 0.05 * k, -0.2 * k, 0.2 * k]), c = add(b, [s * 0.05 * k, 0.0, 0.26 * k]), d = add(c, [0, 0.12 * k, 0.15 * k]), R = M ? 0.056 : 0.042; const Bz = t => { const u = 1 - t, m = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], q0 = add(b, [0, -0.12 * k, 0.02]), q1 = add(c, [0, -0.12 * k, 0.06 * k]); return [0, 1, 2].map(i => a[i] * m[0] + q0[i] * m[1] + q1[i] * m[2] + d[i] * m[3]); }, nt = F.longe ? 4 : 9; F.tubo('cabeca', [...Array(nt + 1)].map((_, i) => [Bz(i / nt), Math.max(0.006, R * Math.sqrt(1 - (i / nt) ** 2.4)), i ? C.marfim : C.marfimE]), { brilho: 0.25, n: F.longe ? 5 : 9 }); }
    // orelha: aba larga em leque, com borda ondulada, lobo embaixo e o lado de dentro rosado
    const o = J['orelha' + L], nu = F.longe ? 5 : 11, nv = F.longe ? 7 : 20, E = B ? 0.9 : 1, tr = norm([s * 0.86, 0, -0.52]), W = 0.66 * E;
    const borda = [[0.0, 0.36], [0.16, 0.44], [0.34, 0.42], [0.54, 0.3], [0.74, 0.08], [0.86, -0.2], [0.78, -0.48], [0.6, -0.72], [0.38, -0.9], [0.2, -0.86], [0.08, -0.6]];
    const bv = v => { const q = v * (borda.length - 1), i = Math.min(borda.length - 2, q | 0), t = q - i, c = (k) => borda[Math.max(0, Math.min(borda.length - 1, k))], f = j => { const [a, b, d, g] = [c(i - 1)[j], c(i)[j], c(i + 1)[j], c(i + 2)[j]]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - g) * t * t + (3 * b - a - 3 * d + g) * t * t * t); }; return [f(0), f(1)]; };
    for (const lado of [1, -1]) F.grade('orelha' + L, nu, nv, (u, v) => { const [bx, by] = bv(v), x = bx * u, y = (by * 0.9 + 0.02) * u + 0.1 * (1 - u) * (0.5 - v), on = Math.sin(v * 21) * 0.014 * u * u * u, dob = passo(0.55, 1, u) * passo(0.32, 0.0, v) * 0.1, p = add(add(o, mul(tr, x * W / 0.66)), [s * (0.02 + 0.05 * Math.sin(u * 2.4)) + on, y * E, 0.12 * Math.sin(u * 1.9) * (1 - 0.4 * v) + dob + lado * 0.016 * (1 - u ** 4)]);
      return { p, c: lado > 0 ? v3.lerp(C.base, C.dentro, passo(1.02, 0.55, u) * passo(0, 0.25, u) * 0.75) : v3.lerp(C.base, C.dorso, 0.35), by: [0, passo(0.72, 1, u) * passo(0.5, 0.6, v) * passo(0.74, 0.66, v), 0, 0] }; }, { fora: [s * 0.5, 0, lado], det: 0.55 });
  });
  const fim = add(J.cauda3, [0, -0.3, -0.03]); cauda(F, [[0, 1.72, -0.98], J.cauda1, J.cauda2, J.cauda3, fim], [0.075, 0.05, 0.034, 0.026, 0.022], [C.base, C.base, C.base, C.base, C.base]);
  F.tubo('cauda3', [[add(fim, [0, 0.08, 0]), 0.018, C.escuro], [fim, 0.05, C.escuro], [add(fim, [0, -0.13, 0]), 0.045, C.escuro], [add(fim, [0, -0.28, -0.02]), 0.004, C.escuro]], { achata: [0.5, 1], det: 0.8 });
  if (B && !F.longe) for (let i = 0; i < 46; i++) { const a = (F.rnd() - 0.5) * 1.5, z = -0.2 + F.rnd() * 0.26, b = hp(Math.sin(a) * 0.2, 0.3 + Math.cos(a) * 0.06 - Math.abs(z) * 0.1, z); F.mecha('cabeca', b, add(b, [Math.sin(a) * 0.03, 0.04, -0.01]), add(b, [Math.sin(a) * 0.06, 0.055 + F.rnd() * 0.03, -0.06]), 0.011, 0.007, '#7a6455', '#a08066', { k: 2 }); }
  if (B) F.escalas = { cabeca: 1.24, orelhaE: 0.9, orelhaD: 0.9, tromba1: [1, 0.86, 1] }; return F.fim();
}
elefante.jeito = { fio: 0, cel: 1, forca: 0.42, ruga: 1.15, pernaY: 1, alt: 2.5, corB: '#7f6a52' };
elefante.fioPele = 1;

// ---------------- hipopótamo ----------------
export function hipopotamo(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#8d7370' : '#7d6a69', dorso: '#665657', ventre: '#c09a90', focinho: '#94797a', rosa: '#c4928a', boca: '#d07d7c', bocaE: '#a84f54', dente: '#f3e8c8', unha: '#cbb8a6', escuro: '#352a2a', nariz: '#8d6f6c' });
  F.osso('barriga', 'coluna', [0, 0.78, 0]); F.osso('mandibula', 'cabeca', [0, 0.93, 1.22]);
  const pinta = (c, x, y, z, nx, ny) => v3.lerp(v3.lerp(c, C.dorso, passo(0.1, 0.9, ny) * 0.55), C.ventre, passo(0.0, -0.75, ny) * 0.8);
  const hp = moldura([0, 1.03, 1.2], 0.24, B ? 1.02 : 1.0), R = hp.rot;
  F.grupo({ cel: 0.043, sig: 0.08, borda: 0.028, pinta, zonas: [{ cel: 0.027, min: [-0.5, 0.45, 0.98], max: [0.5, 1.6, 2.1] }] });
  F.eli('peito', [0, 0.76, 0.42], [0.5, 0.48, 0.55], { k: 0.22 }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.73, -0.05], [0.565, 0.5, 0.66], { k: 0.24 }); F.eli('quadril', [0, 0.78, -0.55], [0.5, 0.47, 0.5], { k: 0.2 }); F.cap('peito', [0, 1.1, 0.5], [0, 1.09, -0.4], 0.2, 0.2, { k: 0.22 });
  F.cap('pescoco', [0, 0.92, 0.75], hp(0, 0.0, -0.05), 0.4, 0.3, { k: 0.18 });
  if (!F.longe) F.lados(s => { for (const [z, k] of [[0.86, 1], [0.96, 0.92]]) F.risca('pescoco', [s * 0.36 * k, 1.12, z], [s * 0.38 * k, 0.72, z + 0.04], 0.018, 0.018, { k: 0.06 }); F.risca('quadril', [s * 0.53, 0.8, -0.28], [s * 0.42, 0.4, -0.3], 0.02, 0.02, { k: 0.07 }); });
  F.lados((s, L) => { F.eli('peito', [s * 0.3, 0.68, 0.58], [0.21, 0.3, 0.24], { k: 0.16 }); coluna(F, 'pernaF' + L, [0.185, 0.155, 0.15], { topo: 0.04, unha: [0.036, 0.034, 0.026], pregas: [0.02], pe: 1.1 }); F.eli('quadril', [s * 0.3, 0.68, -0.6], [0.22, 0.32, 0.28], { k: 0.16 }); coluna(F, 'pernaT' + L, [0.2, 0.155, 0.15], { topo: 0.04, unha: [0.036, 0.034, 0.026], pregas: [0.02], pe: 1.1 }); });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.05, ...o }), fo = { cor: 'focinho', gris: 0.5 };
  e([0, 0.04, -0.05], [0.265, 0.21, 0.27], { k: 0.1 }); e([0, 0.03, 0.2], [0.18, 0.13, 0.26], { k: 0.12 }); e([0, 0.0, 0.42], [0.245, 0.135, 0.15], { k: 0.09, ...fo });
  F.lados(s => { e([s * 0.15, -0.015, 0.45], [0.155, 0.15, 0.16], { k: 0.07, ...fo }); e([s * 0.2, -0.05, 0.1], [0.11, 0.13, 0.17], { k: 0.09 }); e([s * 0.165, 0.185, 0.06], [0.07, 0.07, 0.075], { k: 0.045, cor: 'rosa' }); e([s * 0.092, 0.145, 0.48], [0.05, 0.04, 0.055], { k: 0.03, ...fo }); F.cava('cabeca', hp(s * 0.095, 0.185, 0.505), mul([0.017, 0.015, 0.03], hp.s), { k: 0.012, rot: R }); });
  F.cava('cabeca', hp(0, -0.215, 0.5), mul([0.5, 0.1, 0.36], hp.s), { k: 0.02, rot: R });
  if (!F.longe) { F.bola('cabeca', hp(0, -0.105, 0.36), mul([0.2, 0.03, 0.2], hp.s), { cor: 'boca', rot: R, n: 10 }); const br = C.escuro; F.lados(s => { for (let i = 0; i < 5; i++) F.tubo('cabeca', [[hp(s * (0.12 + i * 0.035), -0.03 - (i % 2) * 0.035, 0.6 - i * 0.012), 0.004], [hp(s * (0.125 + i * 0.038), -0.035 - (i % 2) * 0.035, 0.632 - i * 0.012), 0.0015]], { cor: br, n: 3 }); }); }
  // mandíbula larga (abre no bocejo)
  F.grupo({ cel: 0.03, sig: 0.04, borda: 0.02 }); const jm = (c, r, o) => F.eli('mandibula', hp(...c), mul(r, hp.s), { rot: R, ...o }); jm([0, -0.148, 0.27], [0.212, 0.075, 0.27], { k: 0.06, ...fo }); jm([0, -0.146, 0.43], [0.2, 0.074, 0.1], { k: 0.06, ...fo }); jm([0, -0.105, 0.06], [0.2, 0.1, 0.15], { k: 0.09 }); if (F.longe) { } else F.cava('mandibula', hp(0, -0.05, 0.36), mul([0.16, 0.06, 0.2], hp.s), { k: 0.02, rot: R });
  if (!F.longe) { F.bola('mandibula', hp(0, -0.122, 0.34), mul([0.165, 0.032, 0.2], hp.s), { cor: 'boca', rot: R, n: 10 }); F.bola('mandibula', hp(0, -0.1, 0.33), mul([0.085, 0.028, 0.15], hp.s), { cor: 'bocaE', rot: R, n: 9 }); if (!B) F.lados(s => F.tubo('mandibula', [[hp(s * 0.135, -0.14, 0.46), 0.026], [hp(s * 0.14, -0.06, 0.475), 0.02], [hp(s * 0.138, -0.03, 0.465), 0.006]], { cor: 'dente', brilho: 0.25 })); }
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.192, 0.2, 0.092), (B ? 0.047 : 0.038) * hp.s, hp.d(s * 0.8, 0.12, 0.75), { iris: '#5a3420', fora: '#2a1c18', pupilaTam: 0.58, irisTam: 1.0, palpebra: 'rosa', aberto: 1.45 }); F.folha('cabeca', hp(s * 0.18, 0.2, -0.13), hp.d(s * 0.5, 1, -0.25), hp.d(s * 0.4, 0.2, 1), 0.115 * hp.s, t => 0.045 * hp.s * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.55) ** 2)), { cor: 'base', dentro: 'rosa', conca: 0.022, esp: 0.018, corte: s }); });
  cauda(F, [[0, 1.0, -0.94], J.cauda1, J.cauda2, J.cauda3, add(J.cauda3, [0, -0.09, 0])], [0.075, 0.055, 0.04, 0.032, 0.02], [C.base, C.base, C.base, C.base, C.escuro], { achata: [0.6, 1] });
  if (B) F.escalas = { cabeca: 1.2, pernaFE1: [0.95, 1, 0.95] }; else if (M) F.escalas = { cabeca: 1.06 }; return F.fim();
}
hipopotamo.jeito = { fio: 0, ruga: 0.95, forca: 0.2, pernaY: 0.5, alt: 1.45, corB: '#7a6248', liso: 0.22 };

// ---------------- rinoceronte ----------------
export function rinoceronte(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#99908a' : '#8f8982', dorso: '#7c766f', ventre: '#a39a90', boca: '#a88e86', chifre: '#6d5f50', chifreE: '#4c4238', unha: '#cbbfae', dentro: '#b49c92', escuro: '#322d2a', nariz: '#7a6a64', lingua: '#b0605c' });
  F.osso('barriga', 'coluna', [0, 0.98, 0]); F.osso('mandibula', 'cabeca', [0, 1.02, 1.28]);
  const pinta = (c, x, y, z, nx, ny) => v3.lerp(v3.lerp(c, C.dorso, passo(0.15, 0.95, ny) * 0.5), C.ventre, passo(-0.05, -0.8, ny) * 0.6), hp = moldura([0, 1.17, 1.28], 0.72, B ? 1.04 : 1.06), R = hp.rot;
  F.grupo({ cel: 0.042, sig: 0.075, borda: 0.025, pinta, zonas: [{ cel: 0.026, min: [-0.42, 0.45, 1.08], max: [0.42, 1.72, 2.1] }] });
  F.eli('peito', [0, 0.99, 0.45], [0.43, 0.46, 0.5], { k: 0.18 }); F.eli([['coluna', 0.3], ['barriga', 0.7]], [0, 0.95, -0.05], [0.475, 0.44, 0.6], { k: 0.2 }); F.eli('quadril', [0, 0.98, -0.56], [0.42, 0.44, 0.44], { k: 0.17 });
  F.eli('peito', [0, 1.42, 0.66], [0.21, 0.17, 0.27], { k: 0.16 }); F.cap('peito', [0, 1.33, 0.4], [0, 1.25, -0.05], 0.13, 0.14, { k: 0.16 }); F.cap('quadril', [0, 1.25, -0.05], [0, 1.29, -0.5], 0.14, 0.15, { k: 0.16 }); F.cap('quadril', [0, 1.29, -0.5], [0, 1.1, -0.88], 0.15, 0.12, { k: 0.12 });
  F.cap('pescoco', [0, 1.18, 0.78], hp(0, 0.02, -0.06), 0.36, 0.23, { k: 0.16 });
  F.lados(s => { const g = F.longe ? 0.03 : 0.024; F.risca('coluna', [s * 0.48, 1.36, 0.17], [s * 0.46, 0.66, 0.2], g, g, { k: 0.07 }); F.risca('quadril', [s * 0.47, 1.3, -0.3], [s * 0.45, 0.68, -0.22], g, g, { k: 0.07 }); if (!F.longe) { F.risca('pescoco', [s * 0.33, 1.38, 0.86], [s * 0.36, 0.92, 0.94], 0.022, 0.022, { k: 0.06 }); F.risca('pescoco', [s * 0.28, 1.36, 1.0], [s * 0.29, 0.92, 1.05], 0.018, 0.018, { k: 0.05 }); } });
  F.lados((s, L) => { F.eli('peito', [s * 0.27, 0.92, 0.6], [0.18, 0.33, 0.23], { k: 0.15 }); coluna(F, 'pernaF' + L, [0.172, 0.13, 0.125], { topo: 0.05, unhas: 3, unha: [0.046, 0.042, 0.03], leque: 2.0, pregas: [0.06, -0.12] }); F.eli('quadril', [s * 0.25, 0.86, -0.62], [0.19, 0.35, 0.28], { k: 0.15 }); coluna(F, 'pernaT' + L, [0.182, 0.13, 0.125], { topo: 0.05, unhas: 3, unha: [0.046, 0.042, 0.03], leque: 2.0, pregas: [0.06, -0.12] }); });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.05, ...o });
  e([0, 0.025, -0.05], [0.17, 0.165, 0.2], { k: 0.09 }); e([0, 0.0, 0.17], [0.135, 0.125, 0.21], { k: 0.09 }); e([0, -0.025, 0.37], [0.155, 0.1, 0.1], { k: 0.06, cor: 'boca', gris: 0.5 }); e([0, 0.06, 0.36], [0.1, 0.075, 0.09], { k: 0.05, gris: 0.4 });
  F.lados(s => { e([s * 0.115, -0.03, 0.02], [0.075, 0.105, 0.13], { k: 0.07 }); e([s * 0.125, 0.07, 0.09], [0.045, 0.035, 0.06], { k: 0.04 }); F.cava('cabeca', hp(s * 0.125, 0.045, 0.405), mul([0.02, 0.026, 0.024], hp.s), { k: 0.015, rot: R }); });
  F.grupo({ cel: 0.028, sig: 0.04, borda: 0.02 }); F.eli('mandibula', hp(0, -0.12, 0.17), mul([0.1, 0.055, 0.19], hp.s), { rot: R, k: 0.05 }); F.eli('mandibula', hp(0, -0.108, 0.33), mul([0.115, 0.045, 0.07], hp.s), { rot: R, k: 0.04, cor: 'boca', gris: 0.5 }); if (!F.longe) F.bola('mandibula', hp(0, -0.085, 0.27), mul([0.09, 0.018, 0.12], hp.s), { cor: 'lingua', rot: R, n: 8 });
  // chifres com anéis: o da frente comprido, o de trás curto
  const ch = (c, H, r, cv) => { const n = F.longe ? 3 : 9, P = []; for (let i = 0; i <= n; i++) { const t = i / n, q = hp(0, c[0] + H * t, c[1] + cv * t * t); P.push([q, Math.max(0.008, r * Math.pow(1 - t, 0.8) * (1 + (F.longe ? 0 : 0.045 * (i % 2)))) * hp.s, v3.lerp(C.chifre, C.chifreE, t < 0.12 ? 0.6 : t * 0.7)]); } F.tubo('cabeca', P, { n: F.longe ? 5 : 10, brilho: 0.18, achata: [0.86, 1.1] }); };
  if (B) { ch([0.1, 0.34], 0.07, 0.055, 0.02); } else { ch([0.1, 0.35], M ? 0.44 : 0.36, M ? 0.1 : 0.086, -0.1); ch([0.12, 0.13], M ? 0.2 : 0.15, 0.072, -0.03); }
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.155, 0.045, 0.115), (B ? 0.036 : 0.029) * hp.s, hp.d(s * 1, 0.05, 0.6), { iris: '#54321c', fora: '#261c16', pupilaTam: 0.6, irisTam: 1.0, palpebra: 'base', aberto: 1.45 });
    F.folha('cabeca', hp(s * 0.115, 0.135, -0.14), hp.d(s * 0.38, 1, -0.55), hp.d(s * 0.55, 0.4, 1), 0.215 * hp.s, t => 0.066 * hp.s * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.7), { cor: 'base', dentro: 'dentro', conca: 0.05, esp: 0.018, corte: s }); });
  const fim = add(J.cauda3, [0, -0.17, -0.02]); cauda(F, [[0, 1.12, -0.86], J.cauda1, J.cauda2, J.cauda3, fim], [0.07, 0.045, 0.03, 0.024, 0.02], [C.base, C.base, C.base, C.base, C.base]); F.tubo('cauda3', [[add(fim, [0, 0.05, 0]), 0.016, C.escuro], [fim, 0.034, C.escuro], [add(fim, [0, -0.13, -0.01]), 0.004, C.escuro]], { det: 0.8 });
  if (B) F.escalas = { cabeca: 1.2 }; return F.fim();
}
rinoceronte.jeito = { fio: 0, ruga: 1.1, forca: 0.24, pernaY: 0.7, alt: 1.65, corB: '#83694e' };
