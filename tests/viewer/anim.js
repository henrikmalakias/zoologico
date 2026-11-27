// 1.8.4: tira de poses da animação do Ultra (uma cópia do animal por fase do ciclo), vista de lado.
// anim.html?sp=zebra&v=M&rel=0.7&n=8&st=walk  (st=drink|bath|walk; rel = velocidade relativa; humano: sp=humano&v=tratador)
import * as THREE from 'three';
import { buildMesh } from '../../src/render/sdf.js';
import { makeTemplate, instance } from '../../src/render/sdfThree.js';
import { animateUltraAnimal, animateUltraHuman } from '../../src/render/animUltra.js';
import { addSkinDetail, gradeMaterial, mudMaterial } from '../../src/render/ultra.js';
const specs = import.meta.glob('../../src/content/modelos/*.json', { eager: true, import: 'default' });
const Q = new URLSearchParams(location.search), sp = Q.get('sp') || 'zebra', vr = Q.get('v') || 'F', rel = +(Q.get('rel') ?? 0.7), n = +(Q.get('n') ?? 8), stq = Q.get('st') || 'walk', ry = +(Q.get('ry') ?? Math.PI / 2);
const SPD = { leao: 1.6, zebra: 1.5, elefante: 1.1, girafa: 1.3, macaco: 1.4, hipopotamo: 1.0, rinoceronte: 1.2, flamingo: 0.9, gorila: 1.0, tartaruga: 0.25, humano: 1.6 };
const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(r.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#9fcbe8');
sc.add(new THREE.HemisphereLight('#d8ecff', '#5a6b3a', 1.1)); const sun = new THREE.DirectionalLight('#fff3dd', 2.6); sun.position.set(3, 9, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 8, bottom: -8 }); sc.add(sun);
const gr = new THREE.Mesh(new THREE.PlaneGeometry(80, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#8a9b65' })); gr.receiveShadow = true; sc.add(gr);
const tpl = makeTemplate(buildMesh(specs[`../../src/content/modelos/${sp}.json`], vr, { ultra: true }));
if (Q.get('pele')) { addSkinDetail(tpl, sp); if (Q.get('mud')) { const g0 = tpl.children[0].geometry; g0.computeBoundingBox(); tpl.children[0].material = mudMaterial(tpl.children[0].material, +Q.get('mud'), g0.boundingBox.max.y); } }
const box = new THREE.Box3().setFromObject(tpl), W = (box.max.z - box.min.z) * 1.15, H = box.max.y;
let x = -(n - 1) * W / 2;
for (let i = 0; i < n; i++) {
  const o = instance(tpl); o.position.x = x; x += W; o.rotation.y = ry; sc.add(o);
  const a = { sp, st: stq, sex: vr, age: 99 }, base = SPD[sp] || 1.2;
  const inf = { sd: specs[`../../src/content/modelos/${sp}.json`], moving: stq === 'walk' && rel > 0, v: base * rel, base, eco: false, lama: stq === 'bath' ? (Q.get('lama') ? +Q.get('lama') : 1) : 0 };
  for (let k = 0; k < 80; k++) { if (sp === 'humano') animateUltraHuman(o, 0.05, inf, Q.get('acao'), k * 0.05); else animateUltraAnimal(o, a, 0.05, inf); }
  o.userData.sdf.fase = i / n; o.userData.sdf.t = 3 + i * 0.4;
  if (sp === 'humano') animateUltraHuman(o, 1e-6, inf, Q.get('acao'), 4 + i); else animateUltraAnimal(o, a, 1e-6, inf);
}
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 200);
const fovx = 2 * Math.atan(Math.tan(15 * Math.PI / 180) * innerWidth / innerHeight), dist = Math.max((n * W / 2) / Math.tan(fovx / 2), (H * 0.6) / Math.tan(15 * Math.PI / 180)) * 1.02;
cam.position.set(0, H * 0.5, dist); cam.lookAt(0, H * 0.45, 0);
r.render(sc, cam); window.__done = true;
