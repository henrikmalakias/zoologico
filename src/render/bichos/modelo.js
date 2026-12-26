// 1.8.7f: transforma a malha gerada (forma.js) num modelo pronto para copiar: um esqueleto, uma malha só (perto e longe) e um material por animal.
import * as THREE from 'three';
import { material, novoEstado } from './pelagem.js';

function geometria(m) {
  const g = new THREE.BufferGeometry(), A = (n, a, k, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, norm));
  A('position', m.position, 3); A('normal', m.normal, 3); A('color', m.color, 3); A('skinIndex', m.skinIndex, 4); A('skinWeight', m.skinWeight, 4); A('bx', m.bx, 4); A('by', m.by, 4, true);
  g.setIndex(new THREE.BufferAttribute(m.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
export function molde(par) { // par = { perto, longe, jeito }
  const perto = geometria(par.perto), longe = par.longe ? geometria(par.longe) : perto, b = perto.boundingBox;
  return { novo: true, tam: Math.max(0.5, Math.min(3, (b.max.y - b.min.y) / 1.3)), perto, longe, ossos: par.perto.ossos, olhos: par.perto.olhos, jeito: par.jeito || {}, meta: par.meta || {}, userData: { estilo: true, novo: true, pegada: [b.max.x - b.min.x, b.max.z - b.min.z, (b.max.z + b.min.z) / 2] },
    dispose() { perto.dispose(); if (longe !== perto) longe.dispose(); } };
}
export function copia(T, leve) {
  const bones = [], B = {}; for (const o of T.ossos) { const b = new THREE.Bone(); b.name = o.nome; B[o.nome] = b; bones.push(b); const p = o.pai ? T.ossos.find(x => x.nome === o.pai).pos : [0, 0, 0]; b.position.set(o.pos[0] - p[0], o.pos[1] - p[1], o.pos[2] - p[2]); b.userData.rest = b.position.clone(); if (o.pai) B[o.pai].add(b); }
  const E = novoEstado(), mat = material(T.jeito, leve, E), mesh = new THREE.SkinnedMesh(T.longe, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.castShadow = mesh.receiveShadow = true;
  mesh.boundingSphere = T.perto.boundingSphere.clone(); mesh.boundingSphere.radius *= 1.4; mesh.frustumCulled = true;
  const o = new THREE.Group(); o.add(mesh); o.userData.sdf = { mesh, bones: B, phase: Math.random() * 6, E, olhos: T.olhos.map(q => ({ b: B[q.osso], eixo: new THREE.Vector3(...q.eixo), fecha: q.fecha })), T }; return o;
}
export const usaPerto = (o, perto) => { const { mesh, T } = o.userData.sdf, g = perto ? T.perto : T.longe; if (mesh.geometry !== g) mesh.geometry = g; };
const Q = new THREE.Quaternion();
export function palpebras(o, f) { for (const q of o.userData.sdf.olhos) if (q.b) q.b.quaternion.setFromAxisAngle(q.eixo, f * q.fecha); }
