// 1.8.7f: diferenças entre indivíduos e estado do corpo (sujo, lama, doente, idoso, molhado). O movimento fica em anima.js.
// Só aparência: lê o estado do animal e não muda nada na simulação. Tudo sai do id (o mesmo animal é sempre igual).
import { sorte } from './anima.js';
// variante da malha: bebê, jovem com juba curta, macho ou fêmea
const DIM = { leao: 1, gorila: 1, elefante: 1, girafa: 1, rinoceronte: 1, hipopotamo: 1, tigre: 1, panda: 1, panda_vermelho: 1, capivara: 1, suricato: 1 };
export function varianteDe(sp, a, fase) { if (fase === 'bebe') return 'B'; if (fase === 'jovem') return sp === 'leao' && a.sex === 'M' ? 'J' : 'F'; return DIM[sp] && a.sex === 'M' ? 'M' : 'F'; }
const FOCINHO = { leao: [0.035, 1.12, 1.26, 0.016], girafa: [0.05, 3.42, 1.98, 0.035], elefante: [0.12, 1.75, 1.75, 0.05], hipopotamo: [0.12, 1.02, 1.78, 0.045], rinoceronte: [0.08, 0.98, 1.6, 0.04], gorila: [0.05, 1.07, 0.62, 0.02], macaco: [0.02, 0.56, 0.39, 0.008], tartaruga: [0.03, 0.52, 0.82, 0.012], flamingo: [0.02, 1.76, 0.32, 0.007],
  tigre: [0.045, 1.09, 1.29, 0.013], panda: [0.05, 0.86, 0.98, 0.012], panda_vermelho: [0.03, 0.47, 0.52, 0.006], capivara: [0.05, 0.69, 0.95, 0.012], suricato: [0.014, 0.32, 0.37, 0.004] };
export function individuo(o, a) { // uma vez por animal
  const E = o.userData.sdf.E, r = k => sorte(a.id, k); E.ind.set(r(1) * 7, r(2) * 2 - 1, r(3) * 2 - 1, r(4) * 2 - 1); const T = o.userData.sdf.T, p = FOCINHO[a.sp];
  E.ext.x = r(5) < 0.22 ? (T.perto.boundingBox.max.y || 1) * 0.022 : 0; if (p && r(6) < 0.35) E.pinta.set(p[0] * (r(7) < 0.5 ? -1 : 1), p[1], p[2], p[3]);
}
// estado do corpo no material: info = { sujo, idoso, molhado, lama } de 0 a 1; devolve quanto o animal está doente (entra e sai devagar)
export function vivo(o, a, info) {
  const u = o.userData.sdf, E = u.E, k = Math.min(1, info.dt * 1.5), V = u.V ||= { sujo: info.sujo, doente: a.sick ? 1 : 0 };
  V.sujo += (info.sujo - V.sujo) * k; V.doente += ((a.sick ? 1 : 0) - V.doente) * k; E.est.set(V.sujo, V.doente, info.idoso, info.molhado); E.ext.y = info.lama; return V.doente < 0.01 ? 0 : V.doente;
}
