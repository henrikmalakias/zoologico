import { Forma, v3, cor, passo, mix, tinge } from './forma.js';
import { moldura, paleta, cauda } from './felinos.js';
const { add, mul, norm, lerp, sub } = v3;

// mão (apoiada nos nós dos dedos ou aberta) e pé com dedão, em volta da junta C
function mao(F, o, C, fr, s, C3, nos) {
  if (nos) { F.eli(o, [C[0], fr * 0.62, C[2] + fr * 0.15], [fr * 0.72, fr * 0.5, fr * 0.66], { k: 0.02, cor: 'pele', det: 0.3 }); if (F.longe) return; for (let i = 0; i < 4; i++) { const x = C[0] + (i - 1.5) * fr * 0.4; F.cap(o, [x, fr * 0.62, C[2] + fr * 0.55], [x, fr * 0.2, C[2] + fr * 0.72], fr * 0.21, fr * 0.2, { k: 0.006, cor: 'pele', det: 0.2 }); F.cap(o, [x, fr * 0.2, C[2] + fr * 0.72], [x, fr * 0.22, C[2] + fr * 0.3], fr * 0.18, fr * 0.16, { k: 0.006, cor: 'pele', det: 0.2 }); } F.cap(o, [C[0] - s * fr * 0.6, fr * 0.6, C[2] + fr * 0.2], [C[0] - s * fr * 0.78, fr * 0.3, C[2] + fr * 0.5], fr * 0.18, fr * 0.15, { k: 0.01, cor: 'pele', det: 0.2 }); return; }
  F.eli(o, [C[0], fr * 0.36, C[2] + fr * 0.45], [fr * 0.6, fr * 0.33, fr * 0.72], { k: 0.012, cor: 'pele', det: 0.2 }); if (F.longe) return; for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.3; F.cap(o, [C[0] + x * fr, fr * 0.3, C[2] + fr * 0.95], [C[0] + x * fr * 1.25, fr * 0.18, C[2] + fr * (1.62 - Math.abs(x) * 0.4)], fr * 0.16, fr * 0.13, { k: 0.004, cor: 'pele', det: 0.2 }); } F.cap(o, [C[0] - s * fr * 0.45, fr * 0.3, C[2] + fr * 0.4], [C[0] - s * fr * 0.95, fr * 0.18, C[2] + fr * 0.95], fr * 0.17, fr * 0.14, { k: 0.006, cor: 'pele', det: 0.2 });
}
// ---------------- gorila ----------------
export function gorila(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#47423f' : '#3d3a39', dorso: '#312f2f', ventre: '#504a47', prata: '#a19c96', pele: '#38302d', rosto: B ? '#6a5a53' : '#4a403c', rostoC: B ? '#80706a' : '#64564f', nariz: '#2a2321', boca: '#a05a54', dente: '#f4ecdc', branco: '#ffffff' });
  F.osso('barriga', 'coluna', [0, 0.7, -0.02]); F.osso('mandibula', 'cabeca', [0, 1.05, 0.52]);
  const pinta = (c, x, y, z, nx, ny) => { let r = v3.lerp(c, C.dorso, passo(0.3, 0.95, ny) * 0.4); r = v3.lerp(r, C.ventre, passo(0, -0.8, ny) * 0.5); if (M) r = v3.lerp(r, C.prata, passo(0.18, -0.02, z) * passo(0.52, 0.72, y) * passo(-0.15, 0.55, ny + Math.abs(nx) * 0.45) * 0.9); return r; };
  const O = [0, 1.115, 0.5], hp = moldura(O, 0.12, B ? 1.1 : 1.12), R = hp.rot, bm = M ? 1.06 : 0.96;
  F.grupo({ cel: 0.026, sig: 0.05, borda: 0.013, pinta, zonas: [{ cel: 0.0145, min: [-0.28, 0.86, 0.4], max: [0.28, 1.5, 0.85] }] });
  F.eli('peito', [0, 0.87, 0.17], [0.3 * bm, 0.325, 0.285], { k: 0.14 }); F.eli([['coluna', 0.35], ['barriga', 0.65]], [0, 0.7, -0.02], [0.262, 0.262, 0.26], { k: 0.14 }); F.eli('quadril', [0, 0.57, -0.23], [0.228, 0.222, 0.21], { k: 0.12 });
  F.eli('peito', [0, 1.09, 0.24], [0.2 * bm, 0.13, 0.19], { k: 0.12 }); // trapézio
  F.cap('pescoco', [0, 1.0, 0.3], hp(0, -0.02, -0.03), 0.18, 0.13, { k: 0.1 });
  const fr = 0.088; F.lados((s, L) => {
    F.eli('peito', [s * 0.258 * bm, 1.0, 0.18], [0.125, 0.14, 0.14], { k: 0.09 }); F.eli('peito', [s * 0.125, 0.9, 0.39], [0.13, 0.115, 0.075], { k: 0.07, det: 0.5, cor: 'ventre' }); // ombro e peitoral
    const a = J['pernaF' + L + '1'], b = J['pernaF' + L + '2'], c = J['pernaF' + L + '3'], f = 'pernaF' + L;
    F.cap(f + '1', a, b, 0.125 * bm, 0.088, { k: 0.08 }); F.eli(f + '1', add(lerp(a, b, 0.4), [s * 0.012, 0, 0.015]), [0.112 * bm, 0.2, 0.118], { k: 0.06 }); F.cap(f + '2', b, add(c, [0, 0.05, 0]), 0.094, 0.064, { k: 0.05 }); F.eli(f + '2', add(lerp(b, c, 0.32), [s * 0.008, 0, 0]), [0.098, 0.12, 0.095], { k: 0.05 }); mao(F, f + '3', c, fr, s, C, true);
    const t = 'pernaT' + L, d = J[t + '1'], e = J[t + '2'], g = J[t + '3']; F.eli(t + '1', add(lerp(d, e, 0.42), [s * 0.01, 0, 0]), [0.118, 0.21, 0.135], { k: 0.09 }); F.cap(t + '1', d, e, 0.11, 0.08, { k: 0.07 }); F.cap(t + '2', e, g, 0.083, 0.056, { k: 0.05 }); F.eli(t + '2', add(lerp(e, g, 0.3), [0, 0, -0.02]), [0.075, 0.08, 0.08], { k: 0.05 }); mao(F, t + '3', g, fr * 0.95, s, C, false);
  });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.022, ...o }), ro = { cor: 'rosto', det: 0.12, gris: 0.5 };
  e([0, 0.03, -0.03], [0.118, 0.12, 0.125], { k: 0.05 }); if (M) e([0, 0.13, -0.05], [0.05, 0.075, 0.1], { k: 0.08 }); else if (B) e([0, 0.12, -0.02], [0.07, 0.04, 0.07], { k: 0.05 });
  e([0, 0.0, 0.07], [0.092, 0.09, 0.06], { k: 0.03, ...ro }); e([0, 0.066, 0.092], [0.09, 0.022, 0.03], { k: 0.02, ...ro }); e([0, -0.055, 0.105], [0.073, 0.052, 0.063], { k: 0.028, ...ro, cor: 'rostoC' });
  F.lados(s => { e([s * 0.043, 0.073, 0.1], [0.036, 0.014, 0.024], { k: 0.016, ...ro }); F.cava('cabeca', hp(s * 0.04, 0.024, 0.13), mul([0.03, 0.02, 0.022], hp.s), { k: 0.014, rot: R }); e([s * 0.024, -0.018, 0.143], [0.025, 0.02, 0.018], { k: 0.01, cor: 'nariz', det: 0, nariz: 1 }); F.cava('cabeca', hp(s * 0.018, -0.022, 0.163), mul([0.0085, 0.0075, 0.01], hp.s), { k: 0.005 }); e([s * 0.115, 0.01, -0.01], [0.016, 0.034, 0.026], { k: 0.01, cor: 'rosto', det: 0 }); });
  e([0, -0.006, 0.142], [0.012, 0.03, 0.014], { k: 0.014, ...ro });
  F.grupo({ cel: 0.0135, sig: 0.02, borda: 0.01, det: 0.1 }); F.eli('mandibula', hp(0, -0.095, 0.082), mul([0.066, 0.032, 0.062], hp.s), { rot: R, k: 0.03, cor: 'rostoC', gris: 0.5 }); F.eli('mandibula', hp(0, -0.11, 0.05), mul([0.075, 0.03, 0.06], hp.s), { rot: R, k: 0.03, cor: 'rosto' });
  if (!F.longe) { F.bola('mandibula', hp(0, -0.078, 0.09), mul([0.05, 0.016, 0.052], hp.s), { cor: 'boca', rot: R, n: 8 }); F.lados(s => F.tubo('mandibula', [[hp(s * 0.03, -0.076, 0.125), 0.006], [hp(s * 0.03, -0.055, 0.13), 0.002]], { n: 4, cor: 'dente' })); }
  F.lados(s => F.olho('cabeca', s, hp(s * 0.04, 0.026, 0.11), (B ? 0.032 : 0.0245) * hp.s, hp.d(s * 0.22, -0.02, 1), { iris: '#7a4420', fora: '#2a1c16', pupilaTam: 0.45, irisTam: 0.92, palpebra: 'rosto', aberto: 1.45, palpX: { det: 0.1 } }));
  if (B) F.escalas = { cabeca: 1.34, pernaFE1: [0.92, 1, 0.92], pernaFD1: [0.92, 1, 0.92] }; return F.fim();
}
gorila.jeito = { fio: 0.15, forca: 0.5, pernaY: 0.7, alt: 1.35, corB: '#7a6248' };

// ---------------- macaco-vervet ----------------
export function macaco(ossos, V, op) {
  const F = new Forma(ossos, op), J = F.J, B = V === 'B', M = V === 'M', C = F.cores = paleta({ base: B ? '#8a8272' : '#928d78', dorso: '#75705a', ventre: '#f4eede', rosto: '#2f2825', testa: '#fbf6ea', pele: '#34302e', nariz: '#1f1a18', boca: '#a85f58', orelha: '#3b3230', escuro: '#2a2522' });
  F.osso('barriga', 'coluna', [0, 0.385, 0]); F.osso('mandibula', 'cabeca', [0, 0.545, 0.31]);
  const pinta = (c, x, y, z, nx, ny) => { let r = v3.lerp(c, C.dorso, passo(0.2, 0.95, ny) * 0.55); return v3.lerp(r, C.ventre, passo(0.05, -0.55, ny) * passo(0.2, 0.32, y)); };
  const hp = moldura([0, 0.572, 0.3], 0.02, B ? 0.62 : 0.6), R = hp.rot;
  F.grupo({ cel: 0.0125, sig: 0.02, borda: 0.007, pinta, zonas: [{ cel: 0.0075, min: [-0.13, 0.46, 0.235], max: [0.13, 0.72, 0.45] }] });
  F.eli('peito', [0, 0.437, 0.115], [0.094, 0.1, 0.125], { k: 0.05 }); F.eli([['coluna', 0.35], ['barriga', 0.65]], [0, 0.395, 0], [0.083, 0.084, 0.13], { k: 0.05 }); F.eli('quadril', [0, 0.37, -0.135], [0.082, 0.09, 0.098], { k: 0.045 }); F.cap('pescoco', [0, 0.475, 0.18], hp(0, -0.02, -0.04), 0.062, 0.055, { k: 0.04 });
  const fr = 0.034; F.lados((s, L) => {
    const a = J['pernaF' + L + '1'], b = J['pernaF' + L + '2'], c = J['pernaF' + L + '3'], f = 'pernaF' + L; F.eli('peito', [s * 0.078, 0.462, 0.14], [0.034, 0.05, 0.045], { k: 0.035 }); F.cap(f + '1', a, b, 0.035, 0.024, { k: 0.025 }); F.cap(f + '2', b, add(c, [0, 0.008, 0]), 0.0255, 0.0175, { k: 0.015 }); mao(F, f + '3', c, fr, s, C, false);
    const t = 'pernaT' + L, d = J[t + '1'], e = J[t + '2'], g = J[t + '3']; F.eli(t + '1', add(lerp(d, e, 0.4), [s * 0.002, 0, 0]), [0.04, 0.095, 0.056], { k: 0.035, rot: [-0.12, 0, 0] }); F.cap(t + '1', d, e, 0.038, 0.028, { k: 0.03 }); F.cap(t + '2', e, g, 0.029, 0.018, { k: 0.02 }); mao(F, t + '3', g, fr * 1.05, s, C, false);
  });
  const e = (c, r, o) => F.eli('cabeca', hp(...c), mul(r, hp.s), { rot: R, sig: 0.012, ...o }), ro = { cor: 'rosto', det: 0.1, gris: 0.4 };
  e([0, 0.025, -0.025], [0.122, 0.118, 0.12], { k: 0.04, cor: 'base' }); e([0, 0.072, 0.066], [0.1, 0.034, 0.04], { k: 0.02, cor: 'testa' }); e([0, -0.012, 0.078], [0.078, 0.082, 0.05], { k: 0.02, ...ro }); e([0, -0.055, 0.112], [0.056, 0.045, 0.058], { k: 0.022, ...ro }); e([0, -0.028, 0.15], [0.023, 0.016, 0.018], { k: 0.012, cor: 'nariz', det: 0, nariz: 1 });
  F.lados(s => { e([s * 0.1, -0.025, 0.028], [0.046, 0.082, 0.048], { k: 0.02, cor: 'testa' }); F.cava('cabeca', hp(s * 0.038, 0.014, 0.125), mul([0.028, 0.022, 0.018], hp.s), { k: 0.012, rot: R }); F.cava('cabeca', hp(s * 0.01, -0.03, 0.17), mul([0.005, 0.005, 0.008], hp.s), { k: 0.003 }); });
  F.grupo({ cel: 0.0075, sig: 0.012, borda: 0.006, det: 0.1 }); F.eli('mandibula', hp(0, -0.082, 0.088), mul([0.046, 0.024, 0.05], hp.s), { rot: R, k: 0.02, cor: 'rosto' }); if (!F.longe) F.bola('mandibula', hp(0, -0.077, 0.1), mul([0.036, 0.012, 0.042], hp.s), { cor: 'boca', rot: R, n: 7 });
  F.lados(s => { F.olho('cabeca', s, hp(s * 0.039, 0.013, 0.1), (B ? 0.033 : 0.028) * hp.s, hp.d(s * 0.25, 0, 1), { iris: '#a5622a', fora: '#1d1512', pupilaTam: 0.44, irisTam: 0.98, palpebra: 'rosto', aberto: 1.5, palpX: { det: 0.1 } }); F.folha('cabeca', hp(s * 0.118, 0.0, -0.02), hp.d(s * 0.55, 0.75, -0.25), hp.d(s * 0.55, 0.1, 1), 0.07 * hp.s, t => 0.032 * hp.s * Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.58) ** 2)), { cor: 'orelha', dentro: 'orelha', conca: 0.008, esp: 0.007, corte: s, det: 0.1 }); });
  const fim = add(J.cauda3, [0, 0.06, 0.1]), cb = C.dorso; cauda(F, [[0, 0.4, -0.2], J.cauda1, J.cauda2, J.cauda3, fim], [0.024, 0.021, 0.018, 0.0155, 0.012], [cb, cb, C.base, C.base, C.escuro]); F.bola('cauda3', fim, 0.0135, { cor: 'escuro', n: 6, det: 0.6 });
  if (B) F.escalas = { cabeca: 1.3, cauda1: 0.9 }; else if (M) F.escalas = { cabeca: 1.05 }; return F.fim();
}
macaco.jeito = { fio: 0.06, forca: 0.3, pernaY: 0.3, alt: 0.72, corB: '#83684a' };
