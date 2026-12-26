// 1.8.7f: a parte viva do desenho dos animais: diferenças entre indivíduos, sujeira, doente, idoso, grávida, olhos e gestos.
// Só aparência: lê o estado do animal e não muda nada na simulação. Tudo sai do id (o mesmo animal é sempre igual).
import * as THREE from 'three';
import { poseDe } from '../models.js';
import { palpebras } from './modelo.js';
const cl = x => (x < 0 ? 0 : x > 1 ? 1 : x), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, sorte = (id, k) => { let h = Math.imul(id * 73856093 ^ k * 19349663, 1274126177); h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };
// variante da malha: bebê, jovem com juba curta, macho ou fêmea
const DIM = { leao: 1, gorila: 1, elefante: 1, girafa: 1, rinoceronte: 1 };
export function varianteDe(sp, a, fase) { if (fase === 'bebe') return 'B'; if (fase === 'jovem') return sp === 'leao' && a.sex === 'M' ? 'J' : 'F'; return DIM[sp] && a.sex === 'M' ? 'M' : 'F'; }
const FOCINHO = { leao: [0.03, 1.12, 1.3, 0.016], zebra: [0.02, 1.36, 1.32, 0.02], elefante: [0.12, 1.75, 1.9, 0.05] };
// [coluna dobrada, pescoço desce, pescoço vira, cabeça desce, corpo tomba, patas da frente]
const SONO = { padrao: [0.16, 0.32, 0.35, 0.18, 0.05, 0.2], leao: [0.2, 0.42, 0.3, 0.1, 0.06, 0.24], zebra: [0.12, 0.5, 0.42, 0.12, 0.05, 0.1, 2.3, 0.11], girafa: [0.1, 0.4, 0.4, 0.3, 0.03, 0.1, 2.3, 0.2], elefante: [0.08, 0.2, 0.1, 0.12, 0.05, 0.2] };
export function individuo(o, a) { // uma vez por animal
  const E = o.userData.sdf.E, r = k => sorte(a.id, k); E.ind.set(r(1) * 7, r(2) * 2 - 1, r(3) * 2 - 1, r(4) * 2 - 1); const T = o.userData.sdf.T, p = FOCINHO[a.sp];
  E.ext.x = r(5) < 0.22 ? (T.perto.boundingBox.max.y || 1) * 0.022 : 0; if (p && r(6) < 0.35) E.pinta.set(p[0] * (r(7) < 0.5 ? -1 : 1), p[1], p[2], p[3]);
}
// info = { sujo 0..1, idoso 0..1, molhado 0..1, lama 0..1, gravida 0..1, dt, eco, perto, parado }
export function vivo(o, a, info) {
  const u = o.userData.sdf, E = u.E, B = u.bones, dt = info.dt, k = Math.min(1, dt * 1.5), V = u.V ||= { t: sorte(a.id, 9) * 40, sujo: info.sujo, doente: a.sick ? 1 : 0, palp: 0, m: 0 }; V.t += dt;
  V.sujo += (info.sujo - V.sujo) * k; V.doente += ((a.sick ? 1 : 0) - V.doente) * k; E.est.set(V.sujo, V.doente, info.idoso, info.molhado); E.ext.y = info.lama;
  if (B.barriga) { const g = info.gravida; B.barriga.scale.set(1 + g * 0.55, 1 + g * 0.5, 1 + g * 0.12); }
  const pose = poseDe(a), dorme = a.st === 'sleep' || a.st === 'tree_sleep' || a.st === 'sedado' || a.st === 'in_toca', deitado = pose === 'deitado';
  // olhos: fechados dormindo, meio fechados doente, piscando acordado
  const cic = (V.t + sorte(a.id, 8) * 5) % (3.2 + sorte(a.id, 7) * 2.5), pisca = info.eco ? 0 : ss(0, 0.07, cic) * (1 - ss(0.1, 0.2, cic)), alvo = dorme ? 1 : Math.max(V.doente * 0.52, deitado ? 0.35 : 0); V.palp += (alvo - V.palp) * Math.min(1, dt * 4); if (info.perto) palpebras(o, Math.max(V.palp, pisca));
  // dormindo: cabeça nas patas, corpo enrolado de lado, cauda em volta e respiração funda
  V.sono = (V.sono ?? (dorme ? 1 : 0)) + ((dorme ? 1 : 0) - (V.sono ?? 0)) * Math.min(1, dt * 1.6);
  if (V.sono > 0.01 && B.coluna) { const z = V.sono, ld = sorte(a.id, 11) < 0.5 ? -1 : 1, P = SONO[a.sp] || SONO.padrao, ar = Math.sin(V.t * 1.15); B.coluna.rotation.y += ld * z * P[0]; if (B.pescoco) { B.pescoco.rotation.x += z * P[1]; B.pescoco.rotation.y = ld * z * P[2]; } if (B.cabeca) { B.cabeca.rotation.x += z * P[3]; B.cabeca.rotation.y += ld * z * P[2] * 0.6; } if (B.cauda1) { B.cauda1.rotation.x += z * 0.5; B.cauda2.rotation.y = B.cauda3.rotation.y = -ld * z * 0.8; } B.peito.scale.setScalar(1 + z * 0.02 * ar); if (B.barriga) B.barriga.scale.multiplyScalar(1 + z * 0.035 * ar); if (P[7]) B.raiz.position.y -= z * P[7]; B.raiz.rotation.z += a.st === 'sedado' ? 0 : ld * z * P[4]; for (const k of ['FE', 'FD']) { const b = B['perna' + k + '1']; if (b) b.rotation.x += -z * P[5]; if (P[6]) B['perna' + k + '2'].rotation.x += z * P[6]; if (B['perna' + k + '3']) B['perna' + k + '3'].rotation.x += z * (P[6] ? 0.5 : P[5] * 0.7); } }
  if (V.doente > 0.02 && !deitado) { const d = V.doente; if (B.pescoco) B.pescoco.rotation.x += d * 0.24; if (B.cabeca) { B.cabeca.rotation.x += d * 0.16; B.cabeca.rotation.y *= 1 - d * 0.7; } }
}
