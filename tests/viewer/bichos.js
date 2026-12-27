// 1.8.7f: bancada de modelagem (vite dev): window.foto(itens, vistas, opções) devolve uma folha com cada modelo em cada vista.
import * as THREE from 'three';
import { gerar } from '../../src/render/bichos/index.js';
import { molde, copia, usaPerto, palpebras } from '../../src/render/bichos/modelo.js';
import { animaBicho } from '../../src/render/bichos/anima.js';
import { animaPessoa } from '../../src/render/bichos/pessoa.js';
import { ferramenta } from '../../src/render/ferramentas.js';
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
  itens.forEach((it, li) => { const [id, v] = it.split(':'), k = it + (o.leve ? 'l' : ''); const T = cache[k] ||= molde(gerar(id, v, specs[`../../src/content/modelos/${id}.json`].ultra.ossos, !!o.leve)); const ob = copia(T, !!o.leve); usaPerto(ob, !o.longe); const E = ob.userData.sdf.E, B = ob.userData.sdf.bones; if (o.ind) E.ind.set(...o.ind); if (o.est) E.est.set(...o.est); if (o.ext) E.ext.set(...o.ext); if (o.pinta) E.pinta.set(...o.pinta); palpebras(ob, o.palp || 0); if (o.asa) for (const q of ['E', 'D']) { B['leque' + q]?.scale.setScalar(o.asa); } for (const [b, rx] of Object.entries(o.rot || {})) if (B[b]) B[b].rotation.x = rx; for (const [b, s] of Object.entries(o.escala || {})) if (B[b]) B[b].scale.setScalar(s); ob.scale.setScalar(o.tam || 1); sc.add(ob);
    const bb = T.perto.boundingBox, c = bb.getCenter(new THREE.Vector3()), S = bb.getSize(new THREE.Vector3()), R = Math.max(S.y, S.z, S.x) * 0.5, cab = new THREE.Vector3(...(T.ossos.find(b => b.nome === 'cabeca').pos));
    const olho = T.olhos[0] ? new THREE.Vector3(...T.ossos.find(b => b.nome === T.olhos[0].osso).pos) : cab.clone(); olho.x = 0; const rc = o.rc || Math.max(0.12, olho.distanceTo(cab) * 2.1);
    vistas.forEach((vi, ci) => { cam.aspect = W / H; let a = { lado: 1.5708, tq: 0.75, frente: 0, costas: 2.6, cima: 0.7, cara: 0.6, perfil: 1.5708, face: 0 }[vi] ?? 0.7, el = { cima: 0.95, costas: 0.35, cara: 0.12, perfil: 0.03, face: 0.05 }[vi] ?? 0.14, alvo = c, D = R / Math.tan(0.244) * 1.12; if (['cara', 'perfil', 'face'].includes(vi)) { alvo = olho; D = rc / Math.tan(0.244) * 1.05; }
      cam.position.set(alvo.x + Math.sin(a) * Math.cos(el) * D, alvo.y + Math.sin(el) * D, alvo.z + Math.cos(a) * Math.cos(el) * D); cam.lookAt(alvo); cam.updateProjectionMatrix(); sun.target.position.copy(c); sun.position.set(c.x + 4, 9 + c.y, c.z + 7);
      r.setViewport(ci * W, (itens.length - 1 - li) * H, W, H); r.setScissor(ci * W, (itens.length - 1 - li) * H, W, H); r.render(sc, cam); });
    sc.remove(ob); });
  return r.domElement.toDataURL('image/jpeg', 0.92); };
// folha de poses: poses = [{ n, v (velocidade), base, st, gesto, t (segundos), lama, doente, gravida, senta, acao, ferr }]; ang = giro da câmera
window.poses = (it, poses, o = {}) => {
  const W = o.w || 300, H = o.h || 260, C = o.col || 6, L = Math.ceil(poses.length / C), [id, vr] = it.split(':'), sd = specs[`../../src/content/modelos/${id}.json`], T = cache[it] ||= molde(gerar(id, vr, sd.ultra.ossos, false)); r.setSize(W * C, H * L); r.setScissorTest(true);
  const bb = T.perto.boundingBox, c = bb.getCenter(new THREE.Vector3()), S = bb.getSize(new THREE.Vector3()), R = Math.max(S.y, S.z, S.x) * 0.5;
  poses.forEach((q, i) => { const ob = copia(T, false); usaPerto(ob, true); sc.add(ob); let z = 0; const a = { id: q.id || 5, sp: id, st: q.st || 'idle', sex: 'F', _nada: q.nada }, base = q.base || 1.3, dt = 1 / 30, tt = q.t ?? 2, F = q.ferr ? ferramenta({ ultra: false }, q.ferr) : null; if (F) { F.userData.tipo = q.ferr; ob.add(F); }
    for (let f = 0, n = Math.round((tt + 1) * 30); f < n; f++) { z += (q.v || 0) * dt; ob.position.z = z; ob.updateMatrixWorld(); const pg = f === 30 ? q.gesto : null; if (id === 'humano') animaPessoa(ob, dt, { id: a.id, moving: !!q.v, v: q.v || 0, base: 1.65, perto: true, energia: q.energia ?? 0.9, humor: 0.7, funcao: 'tratador', ferramenta: F, pedeGesto: pg }, q.acao || null); else { if (q.senta && ob.userData.sdf.A) ob.userData.sdf.A.paradoT = 99; animaBicho(ob, a, dt, { sd, moving: !!q.v, v: q.v || 0, base, perto: true, lama: q.lama || 0, fase: vr === 'B' ? 'bebe' : 'adulto', filhote: vr === 'B', doente: q.doente || 0, gravida: q.gravida || 0, pedeGesto: pg }); } }
    const ang = q.ang ?? o.ang ?? 1.15, el = q.el ?? 0.12, D = R / Math.tan(0.244) * (o.zoom || 1.25), al = new THREE.Vector3(c.x, c.y * 0.92, c.z + z); cam.aspect = W / H; cam.position.set(al.x + Math.sin(ang) * Math.cos(el) * D, al.y + Math.sin(el) * D, al.z + Math.cos(ang) * Math.cos(el) * D); cam.lookAt(al); cam.updateProjectionMatrix(); sun.target.position.copy(al); sun.position.set(al.x + 4, 9, al.z + 7); const x = i % C, y = L - 1 - Math.floor(i / C); r.setViewport(x * W, y * H, W, H); r.setScissor(x * W, y * H, W, H); r.render(sc, cam); sc.remove(ob); });
  return r.domElement.toDataURL('image/jpeg', 0.92); };
window.pronto = true;
