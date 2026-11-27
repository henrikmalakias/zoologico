import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

const BRILHO = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
// Converte a malha gerada (sdf.js) num modelo three.js com esqueleto, pronto para clonar.
export function makeTemplate(m, opts = {}) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
  g.setAttribute('color', new THREE.BufferAttribute(m.color, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(m.skinIndex, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(m.skinWeight, 4));
  if (m.pelo) g.setAttribute('pelo', new THREE.BufferAttribute(m.pelo, 1)); // 1.8.2: pelo mais longo (juba) no Ultra
  g.setIndex(new THREE.BufferAttribute(m.index, 1));
  g.computeBoundingSphere();
  const bones = [], byName = {};
  for (const b of m.ossos) {
    const bone = new THREE.Bone(); bone.name = b.nome; byName[b.nome] = bone; bones.push(bone);
    const par = b.pai ? m.ossos.find(x => x.nome === b.pai) : null;
    bone.position.set(b.pos[0] - (par ? par.pos[0] : 0), b.pos[1] - (par ? par.pos[1] : 0), b.pos[2] - (par ? par.pos[2] : 0));
    if (b.pai) byName[b.pai].add(bone);
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: opts.rough ?? 0.88, metalness: 0 });
  const mesh = new THREE.SkinnedMesh(g, mat);
  const root = bones[0];
  mesh.add(root); mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0c0a08', roughness: 0.12, metalness: 0.1 }), eyeGeo = new THREE.SphereGeometry(1, 12, 8);
  for (const e of m.extras) if (e.tipo === 'olho') {
    const b = m.ossos.find(x => x.nome === e.osso), eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.scale.setScalar(e.r); eye.position.set(e.pos[0] - b.pos[0], e.pos[1] - b.pos[1], e.pos[2] - b.pos[2]); byName[e.osso].add(eye);
    // 1.8.4b: brilho no olho (ponto branco para fora, um pouco acima): olhar vivo do estilo novo
    if (opts.brilho) { const d = new THREE.Vector3(e.pos[0] - b.pos[0], 0, e.pos[2] - b.pos[2]).normalize(), out = new THREE.Vector3(Math.sign(e.pos[0]) || 0, 0, 0);
      const dir = d.multiplyScalar(0.8).add(out.multiplyScalar(0.45)).add(new THREE.Vector3(0, 0.55, 0)).normalize(), hl = new THREE.Mesh(eyeGeo, BRILHO);
      hl.scale.setScalar(0.32); hl.position.copy(dir.multiplyScalar(0.78)); hl.userData.brilho = true; eye.add(hl); }
  }
  const group = new THREE.Group(); group.add(mesh);
  return group;
}
export function instance(template) {
  const o = cloneSkinned(template);
  const mesh = o.children[0], bones = {};
  mesh.skeleton.bones.forEach(b => { bones[b.name] = b; b.userData.rest = b.position.clone(); });
  o.userData.sdf = { mesh, bones, phase: Math.random() * 6 };
  // 1.8.4b: animal/funcionário fora da tela não é desenhado (esfera da pose de repouso com folga para as poses animadas)
  for (const c of o.children) if (c.isSkinnedMesh && c.geometry.boundingSphere) { c.boundingSphere = c.geometry.boundingSphere.clone(); c.boundingSphere.radius *= 1.4; c.frustumCulled = true; }
  return o;
}
