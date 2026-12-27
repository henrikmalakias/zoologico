// 1.8.7f: transforma a malha gerada (forma.js) num modelo pronto para copiar: um esqueleto, uma malha só (perto e longe) e um material por animal.
import * as THREE from 'three';
import { material, novoEstado } from './pelagem.js';

function geometria(m) {
  const g = new THREE.BufferGeometry(), A = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
  A('position', m.position, 3); A('normal', m.normal, 3); A('color', m.color, 3); A('skinIndex', m.skinIndex, 4); A('skinWeight', m.skinWeight, 4); A('bx', m.bx, 4); A('by', m.by, 4, true);
  g.setIndex(new THREE.BufferAttribute(m.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// sola de cada pata em repouso: [calcanhar, ponta, altura] em relação à última junta (a animação apoia nesses pontos)
function solas(m) {
  const R = {}, P = m.position; m.ossos.forEach((b, k) => { if (!/^perna.*3$|^pe[ED]$/.test(b.nome)) return; const L = []; let mn = 9; for (let i = 0; i < m.vertices; i++) for (let j = 0; j < 4; j++) if (m.skinIndex[i * 4 + j] === k && m.skinWeight[i * 4 + j] > 0.7) { L.push(i); mn = Math.min(mn, P[i * 3 + 1]); }
    let a = 9, c = -9; for (const i of L) if (P[i * 3 + 1] < mn + 0.012) { a = Math.min(a, P[i * 3 + 2]); c = Math.max(c, P[i * 3 + 2]); } if (L.length) R[b.nome] = [a - b.pos[2], c - b.pos[2], mn]; }); return R;
}
// a planta do pé inteira segue a última junta: sem isso o pé entorta no apoio e parece escorregar
function firma(m) {
  const P = m.position, S = m.skinIndex, W = m.skinWeight, O = m.ossos, ix = Object.fromEntries(O.map((b, k) => [b.nome, k])), de = O.map(b => (/^perna.*[23]$/.test(b.nome) ? ix[b.nome.slice(0, -1) + '3'] ?? -1 : /^pe[ED]$/.test(b.nome) ? ix[b.nome] : /^perna[ED]2$/.test(b.nome) ? ix['pe' + b.nome[5]] ?? -1 : -1));
  for (let i = 0; i < m.vertices; i++) { let k3 = -1, mx = 0, s3 = 0; for (let j = 0; j < 4; j++) { const w = W[i * 4 + j], k = de[S[i * 4 + j]]; if (k >= 0 && w > mx) { mx = w; k3 = k; } } if (k3 < 0) continue; const h = O[k3].pos[1], y = P[i * 3 + 1] / Math.max(0.01, h); if (y > 0.85) continue; const f = Math.min(1, (0.85 - y) / 0.35); let q = -1; for (let j = 0; j < 4; j++) { if (S[i * 4 + j] === k3 && W[i * 4 + j] > 0) { q = j; } } if (q < 0) { q = 3; S[i * 4 + 3] = k3; W[i * 4 + 3] = 0; } for (let j = 0; j < 4; j++) { W[i * 4 + j] = W[i * 4 + j] * (1 - f) + (j === q ? f : 0); s3 += W[i * 4 + j]; } for (let j = 0; j < 4; j++) W[i * 4 + j] /= s3; }
}
// equipe: a manga segue só o braço e o tronco só o tronco, mesmo onde os dois quase se encostam em repouso
function manga(m) {
  const O = m.ossos, ix = Object.fromEntries(O.map((b, k) => [b.nome, k])); if (ix.bracoD1 === undefined || ix.quadril === undefined) return; const P = m.position, S = m.skinIndex, W = m.skinWeight, pos = n => O[ix[n]].pos, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const L = ['E', 'D'].map(l => ({ k: ['braco' + l + '1', 'braco' + l + '2', 'mao' + l].map(n => ix[n]), a: pos('braco' + l + '1'), b: pos('braco' + l + '2'), c: pos('mao' + l) })), seg = (p, a, b) => { const d = b.map((v, i) => v - a[i]), q = p.map((v, i) => v - a[i]), dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = Math.max(0, Math.min(1, (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / dd)); return [Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t), t]; };
  for (let i = 0; i < m.vertices; i++) { const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A = L[p[0] < 0 ? 0 : 1], w = O.map(() => 0); let arm = 0, mao = 0; for (let j = 0; j < 4; j++) { w[S[i * 4 + j]] += W[i * 4 + j]; } arm = w[A.k[0]] + w[A.k[1]] + w[A.k[2]]; mao = w[A.k[2]]; if (arm < 0.002 || mao > 0.9) continue;
    const baixo = ss(A.a[1] - 0.05, A.a[1] - 0.12, p[1]); if (!baixo) continue; const [d1, t1] = seg(p, A.a, A.b), [d2, t2] = seg(p, A.b, A.c), lb = Math.hypot(...A.b.map((v, q) => v - A.c[q])), la = Math.hypot(...A.b.map((v, q) => v - A.a[q])), eh = Math.min(d1, d2) < 0.066 && Math.abs(p[0]) > Math.abs(A.a[0]) - 0.075 ? 1 : 0, novo = O.map(() => 0);
    if (eh) { const s = d1 < d2 ? (t1 - 1) * la : t2 * lb, e = ss(-0.045, 0.045, s), h = ss(lb - 0.035, lb + 0.01, s) * (mao > 0 ? 1 : 0); novo[A.k[0]] = 1 - e; novo[A.k[1]] = e * (1 - h); novo[A.k[2]] = e * h; } else { let r = 0; for (let k = 0; k < O.length; k++) if (!A.k.includes(k)) { novo[k] = w[k]; r += w[k]; } if (r < 0.02) { novo.fill(0); novo[p[1] > 1.2 ? ix.peito : p[1] > 1.06 ? ix.coluna : ix.quadril] = 1; } else for (let k = 0; k < O.length; k++) novo[k] /= r; }
    const f = novo.map((v, k) => v * baixo + w[k] * (1 - baixo)), top = f.map((v, k) => k).sort((a, b) => f[b] - f[a]).slice(0, 4), tot = top.reduce((a, k) => a + f[k], 0); for (let j = 0; j < 4; j++) { S[i * 4 + j] = top[j]; W[i * 4 + j] = f[top[j]] / tot; } }
}
export function molde(par) { for (const m of par.longe ? [par.perto, par.longe] : [par.perto]) { firma(m); manga(m); } // par = { perto, longe, jeito }
  const perto = geometria(par.perto), longe = par.longe ? geometria(par.longe) : perto, b = perto.boundingBox;
  return { novo: true, raio: perto.boundingSphere.radius + perto.boundingSphere.center.length() * 0.5, tam: Math.max(0.5, Math.min(3, (b.max.y - b.min.y) / 1.3)), perto, longe, ossos: par.perto.ossos, olhos: par.perto.olhos, solas: solas(par.perto), jeito: par.jeito || {}, meta: par.meta || {}, userData: { estilo: true, novo: true, pegada: [b.max.x - b.min.x, b.max.z - b.min.z, (b.max.z + b.min.z) / 2] },
    dispose() { perto.dispose(); if (longe !== perto) longe.dispose(); } };
}
export function copia(T, leve) {
  const bones = [], B = {}; for (const o of T.ossos) { const b = new THREE.Bone(); b.name = o.nome; B[o.nome] = b; bones.push(b); const p = o.pai ? T.ossos.find(x => x.nome === o.pai).pos : [0, 0, 0]; b.position.set(o.pos[0] - p[0], o.pos[1] - p[1], o.pos[2] - p[2]); b.userData.rest = b.position.clone(); if (o.pai) B[o.pai].add(b); }
  const E = novoEstado(), mat = material(T.jeito, leve, E), mesh = new THREE.SkinnedMesh(T.longe, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); for (const k of ['lequeE', 'lequeD']) B[k]?.scale.setScalar(0.001); /* asa aberta fica escondida */ mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = T.perto.boundingSphere.clone(); mesh.boundingSphere.radius *= 1.4; mesh.frustumCulled = true;
  const o = new THREE.Group(); o.add(mesh); o.userData.sdf = { mesh, bones: B, phase: Math.random() * 6, E, olhos: T.olhos.map(q => ({ b: B[q.osso], eixo: new THREE.Vector3(...q.eixo), fecha: q.fecha })), T }; return o;
}
export const usaPerto = (o, perto) => { const { mesh, T } = o.userData.sdf, g = perto ? T.perto : T.longe; if (mesh.geometry !== g) mesh.geometry = g; };
const Q = new THREE.Quaternion();
export function palpebras(o, f) { for (const q of o.userData.sdf.olhos) if (q.b) q.b.quaternion.setFromAxisAngle(q.eixo, f * q.fecha); }
