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
  const R = {}, P = m.position; m.ossos.forEach((b, k) => { if (!/^perna.*3$|^pe[ED]$/.test(b.nome)) return; const L = []; let mn = 9; for (let i = 0; i < m.vertices; i++) for (let j = 0; j < 4; j++) if (m.skinIndex[i * 4 + j] === k && m.skinWeight[i * 4 + j] > 0.7) L.push(i); if (L.length) mn = L.map(i => P[i * 3 + 1]).sort((x, y) => x - y)[L.length > 6 ? 1 : 0]; /* 1.8.7g: ignora o ponto solto mais baixo (mão do macaco) */
    let a = 9, c = -9; for (const i of L) if (P[i * 3 + 1] < mn + 0.012) { a = Math.min(a, P[i * 3 + 2]); c = Math.max(c, P[i * 3 + 2]); } if (L.length) R[b.nome] = [a - b.pos[2], c - b.pos[2], mn]; }); return R;
}
export function molde(par) { // par = { perto, longe, jeito }
  const perto = geometria(par.perto), longe = par.longe ? geometria(par.longe) : perto, b = perto.boundingBox;
  return { novo: true, raio: perto.boundingSphere.radius + perto.boundingSphere.center.length() * 0.5, tam: Math.max(0.5, Math.min(3, (b.max.y - b.min.y) / 1.3)), perto, longe, ossos: par.perto.ossos, olhos: par.perto.olhos, solas: solas(par.perto), jeito: par.jeito || {}, meta: par.meta || {}, userData: { estilo: true, novo: true, pegada: [b.max.x - b.min.x, b.max.z - b.min.z, (b.max.z + b.min.z) / 2] },
    dispose() { perto.dispose(); if (longe !== perto) longe.dispose(); } };
}
export const ESCONDE = ['lequeE', 'lequeD', 'bambu', 'passaro']; // peças que só aparecem num gesto
export function copia(T, leve) {
  const bones = [], B = {}; for (const o of T.ossos) { const b = new THREE.Bone(); b.name = o.nome; B[o.nome] = b; bones.push(b); const p = o.pai ? T.ossos.find(x => x.nome === o.pai).pos : [0, 0, 0]; b.position.set(o.pos[0] - p[0], o.pos[1] - p[1], o.pos[2] - p[2]); b.userData.rest = b.position.clone(); if (o.pai) B[o.pai].add(b); }
  const E = novoEstado(), mat = material(T.jeito, leve, E), mesh = new THREE.SkinnedMesh(T.longe, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); for (const k of ESCONDE) B[k]?.scale.setScalar(0.001); /* asa aberta, bambu e passarinho ficam escondidos */ mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = T.perto.boundingSphere.clone(); mesh.boundingSphere.radius *= 1.4; mesh.frustumCulled = true;
  const o = new THREE.Group(); o.add(mesh); o.userData.sdf = { mesh, bones: B, phase: Math.random() * 6, E, olhos: T.olhos.map(q => ({ b: B[q.osso], eixo: new THREE.Vector3(...q.eixo), fecha: q.fecha })), T }; return o;
}
export const usaPerto = (o, perto) => { const { mesh, T } = o.userData.sdf, g = perto ? T.perto : T.longe; if (mesh.geometry !== g) mesh.geometry = g; };
const Q = new THREE.Quaternion();
export function palpebras(o, f) { for (const q of o.userData.sdf.olhos) if (q.b) q.b.quaternion.setFromAxisAngle(q.eixo, f * q.fecha); }
