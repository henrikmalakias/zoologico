// 1.8.7f: bancada de modelagem (vite dev): window.foto(itens, vistas, opções) devolve uma folha com cada modelo em cada vista.
import * as THREE from 'three';
import { gerar } from '../../src/render/bichos/index.js';
import { molde, copia, usaPerto, palpebras } from '../../src/render/bichos/modelo.js';
import { RIM, CEU } from '../../src/render/ultra.js';
const specs = import.meta.glob('../../src/content/modelos/*.json', { eager: true, import: 'default' });
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { vec3 c = NeutralToneMapping( color ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = mix( vec3( l ), c, 1.1 ) * vec3( 1.025, 1.0, 0.965 ); return clamp( c, 0.0, 1.0 ); }');
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.shadowMap.enabled = true; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 0.9; document.body.append(r.domElement);
const sc = new THREE.Scene(); sc.background = new THREE.Color('#a9cfe6'); const hemi = new THREE.HemisphereLight('#d8ecff', '#6a7a4a', 1.1); sc.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d8', 2.6); sun.position.set(4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3 }); sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; sc.add(sun, sun.target); RIM.value.set(0.5, 0.47, 0.42); CEU.k.value = 0.35;
const gr = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#9a9a52' })); gr.receiveShadow = true; sc.add(gr);
const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 200), cache = {};
window.foto = (itens, vistas, o = {}) => {
  const W = o.w || 420, H = o.h || 380; r.setSize(W * vistas.length, H * itens.length); r.setScissorTest(true); if (o.limpa) for (const k in cache) delete cache[k];
  itens.forEach((it, li) => { const [id, v] = it.split(':'), k = it + (o.leve ? 'l' : ''); const T = cache[k] ||= molde(gerar(id, v, specs[`../../src/content/modelos/${id}.json`].ultra.ossos, !!o.leve)); const ob = copia(T, !!o.leve); usaPerto(ob, !o.longe); const E = ob.userData.sdf.E, B = ob.userData.sdf.bones; if (o.ind) E.ind.set(...o.ind); if (o.est) E.est.set(...o.est); if (o.ext) E.ext.set(...o.ext); if (o.pinta) E.pinta.set(...o.pinta); palpebras(ob, o.palp || 0); for (const [b, rx] of Object.entries(o.rot || {})) if (B[b]) B[b].rotation.x = rx; for (const [b, s] of Object.entries(o.escala || {})) if (B[b]) B[b].scale.setScalar(s); ob.scale.setScalar(o.tam || 1); sc.add(ob);
    const bb = T.perto.boundingBox, c = bb.getCenter(new THREE.Vector3()), S = bb.getSize(new THREE.Vector3()), R = Math.max(S.y, S.z, S.x) * 0.5, cab = new THREE.Vector3(...(T.ossos.find(b => b.nome === 'cabeca').pos));
    const olho = T.olhos[0] ? new THREE.Vector3(...T.ossos.find(b => b.nome === T.olhos[0].osso).pos) : cab.clone(); olho.x = 0; const rc = o.rc || Math.max(0.12, olho.distanceTo(cab) * 2.1);
    vistas.forEach((vi, ci) => { cam.aspect = W / H; let a = { lado: 1.5708, tq: 0.75, frente: 0, costas: 2.6, cima: 0.7, cara: 0.6, perfil: 1.5708, face: 0 }[vi] ?? 0.7, el = { cima: 0.95, costas: 0.35, cara: 0.12, perfil: 0.03, face: 0.05 }[vi] ?? 0.14, alvo = c, D = R / Math.tan(0.244) * 1.12; if (['cara', 'perfil', 'face'].includes(vi)) { alvo = olho; D = rc / Math.tan(0.244) * 1.05; }
      cam.position.set(alvo.x + Math.sin(a) * Math.cos(el) * D, alvo.y + Math.sin(el) * D, alvo.z + Math.cos(a) * Math.cos(el) * D); cam.lookAt(alvo); cam.updateProjectionMatrix(); sun.target.position.copy(c); sun.position.set(c.x + 4, 9 + c.y, c.z + 7);
      r.setViewport(ci * W, (itens.length - 1 - li) * H, W, H); r.setScissor(ci * W, (itens.length - 1 - li) * H, W, H); r.render(sc, cam); });
    sc.remove(ob); });
  return r.domElement.toDataURL('image/jpeg', 0.92); };
window.pronto = true;
