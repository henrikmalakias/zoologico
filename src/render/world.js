import * as THREE from 'three';
import { escalaIdade, adultoDe } from '../sim/filhotes.js';
import { RuaView } from './rua.js';
import { ObraView } from './obras.js';
import { Kit, buildAnimal, animateAnimal, buildPerson, buildPlant, buildFurn, furnParts, groupParts, mergeStatic, mergeRig, buildVehicle, buildTool, buildCones, buildToca } from './models.js';
import { preparaPredios, grupoPredio, partesBancoCaminho, PrediosView } from './predios.js'; // 1.8.7d
import { estadoDe } from '../sim/gastos.js';
import { tocaCenter, tocaAltura } from '../sim/tocas.js';
import { ModelLibrary, animateSDFAnimal, animateSDFHuman, spec as modelSpec } from './library.js';
import { animateUltraAnimal, animateUltraHuman } from './animUltra.js';
import { instance as sdfInstance } from './sdfThree.js';
import { estilo } from './sdf.js';
let LIB = null; export const library = () => (LIB ||= new ModelLibrary());
import { content } from '../content/registry.js';
import { MAP, TILE, HALF, idx, inMap, tileToWorld, AREAS, CW, heightAt, walkY, WATER_Y, bridgeTiles, isPathT, isPath, DIR_ROT } from '../sim/grid.js';
import { edges } from '../sim/habshape.js';
import { DRAFT, speedOf } from '../sim/animals.js';
import { hourOf } from '../sim/util.js';
import { RIM, SAT, UltraSky, loadTerrainArrays, terrainData, fillTerrainData, terrainMaterial, waterNormalTexture, Grass, addFur, addSkinDetail, gradeMaterial, mudMaterial } from './ultra.js';
// 1.7.2e: giro suave (menor arco, com velocidade máxima em rad/s) para animais, equipe e veículos não virarem de uma vez
const giro = (cur, alvo, dt, taxa) => { if (cur === undefined) return alvo; const d = ((alvo - cur + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, m = taxa * dt; return Math.abs(d) <= m ? alvo : cur + Math.sign(d) * m; };
const suave = f => f * f * (3 - 2 * f);

const EST = { velho: 1, ruim: 2 }; // desgaste do prédio no desenho
const C3 = c => new THREE.Color(c);
const freeMerged = o => o.traverse(m => { if (m.userData?.merged) m.geometry.dispose(); });
// pedras do muro (clara, para ser tingida pela cor do desgaste)
const stoneWall = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#cfc8bb'; g.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 6; r++) { const y = r * 21.3, off = r % 2 ? 0 : 32; for (let x = -64; x < 128; x += 64) { const v = 205 + ((r * 7 + x) % 5) * 9; g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.fillRect(x + off + 2, y + 2, 60, 18); } }
  g.strokeStyle = 'rgba(70,60,48,0.35)'; g.lineWidth = 2; for (let r = 0; r <= 6; r++) { g.beginPath(); g.moveTo(0, r * 21.3); g.lineTo(128, r * 21.3); g.stroke(); } return c; };
// 1.8.4b: tom do gráfico único, aplicado dentro de cada material (sem passada extra de tela): curva neutra (não apaga a cor
// como o ACES), cor um pouco mais viva e levemente quente, como nos jogos de zoológico infantojuvenis
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping( vec3 color ) { vec3 c = NeutralToneMapping( color ); float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = mix( vec3( l ), c, 1.1 ) * vec3( 1.025, 1.0, 0.965 ); return clamp( c, 0.0, 1.0 ); }');
const EXPO = 0.95; // 1.8.4b: o tom neutro clareia mais que o ACES
const PERFIL = { baixo: 'leve', alto: 'equilibrado', ultra: 'maximo' };
// sombra de contato: disco escuro e macio no chão (textura gerada), um por animal/funcionário, numa malha instanciada só
function sombraContato(sc) {
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  gr.addColorStop(0, 'rgba(0,0,0,0.62)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
  const tex = new THREE.CanvasTexture(c), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: '#1a140c' });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, 700); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; m.userData.tex = tex; sc.add(m); return m;
}
const SKY = { night: C3('#0d1a33'), dawn: C3('#e9a36a'), day: C3('#8fc6ea') };
const VCOLS = ['#d64545', '#3a7bd5', '#f2c230', '#4caf50', '#9c27b0', '#ff8a3d', '#e0e0e0', '#26a69a'];

// pele/pelo molhado no Ultra (1.7.2a): mais escuro e com mais brilho até secar
// 1.8.4: lama no corpo (3 estágios) para os que rolam na lama no Ultra
const LAMA_SP = new Set(['elefante', 'rinoceronte', 'hipopotamo']);
function lamaMaterial(tpl, near, nivel) {
  const key = 'lama' + nivel + (near ? 'N' : 'F'), U = tpl.userData; if (U[key]) return U[key];
  const g = tpl.children[0].geometry; if (!g.boundingBox) g.computeBoundingBox();
  return (U[key] = mudMaterial(near ? U.skinMat : U.farMat, nivel, g.boundingBox.max.y));
}
// funcionário no Ultra: 2 aparências por função (pele e cabelo), escolhidas pelo id
const pessoaU = (st) => { const H = modelSpec('humano'), v = st.role + ((st.id * 7 + 3) % 2 ? '2' : ''); return H?.ultra?.variantes?.[v] ? 'humano:' + v + ':u' : H?.ultra?.variantes?.[st.role] ? 'humano:' + st.role + ':u' : null; };
// 1.8.4b: prepara o modelo do estilo novo (cor viva + luz de borda em todos os perfis; pelo e pele fina fora do Leve)
function pegada(tpl) { const g = tpl.children[0].geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; tpl.userData.pegada = [b.max.x - b.min.x, b.max.z - b.min.z, (b.max.z + b.min.z) / 2]; }
function prepAnimal(tpl, sp, S, ultra) {
  const U = tpl.userData, B = tpl.children[0].material; U.estilo = true; gradeMaterial(B); U.baseMat = B; pegada(tpl);
  if (ultra) { U.ultra = true; addFur(tpl, sp, S); addSkinDetail(tpl, sp, S); U.skinMat = tpl.children[0].material; U.farMat = gradeMaterial(B.clone()); tpl.children[0].material = B; }
  else U.skinMat = U.farMat = B;
}
function wetMaterial(tpl, near) {
  const key = near ? 'wetNear' : 'wetFar', U = tpl.userData; if (U[key]) return U[key];
  const src = near ? U.skinMat : U.farMat, m = src.clone();
  m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey;
  m.color.setScalar(0.62); m.roughness = Math.min(m.roughness, 0.5);
  return (U[key] = m);
}
export class World {
  constructor(container, quality) { this.container = container; this.build(quality); }
  build(q) {
    // 1.8.4b: gráfico único com 3 perfis de desempenho (o save continua guardando baixo/alto/ultra):
    // Leve (baixo) = animais e funcionários do estilo novo com malha mais leve, sem sombra do sol, céu simples;
    // Equilibrado (alto) = céu 360°, terreno com textura, capim e pelo mais curto; Máximo (ultra) = tudo.
    this.q = q; this.perfil = PERFIL[q] || 'leve'; this.leve = this.perfil === 'leve'; this.max = this.perfil === 'maximo';
    this.hi = true; this.ultra = !this.leve; this.kit = new Kit(this.leve ? 'alto' : 'ultra'); preparaPredios(this.kit, this.leve);
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: !this.leve, powerPreference: this.leve ? 'low-power' : 'high-performance' });
    r.setPixelRatio(this.pixelRatio() * (this.pxScale ?? 1));
    r.setSize(this.container.clientWidth, this.container.clientHeight);
    r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = this.ultra ? 0.92 : 1.05; // 1.8.4b: tom do estilo novo (ver TOM)
    if (!this.leve) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; }
    this.container.prepend(r.domElement); r.domElement.className = 'gl';
    const sc = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, this.container.clientWidth / this.container.clientHeight, 0.3, this.ultra ? 900 : 600);
    this.hemi = new THREE.HemisphereLight('#cfe8ff', '#5a6b3a', 0.9); sc.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff3dd', 2.0); sc.add(this.sun); sc.add(this.sun.target);
    if (this.hi) {
      const s = this.sun.shadow; this.sun.castShadow = !this.leve; s.mapSize.set(this.max ? 2048 : 1024, this.max ? 2048 : 1024);
      Object.assign(s.camera, { left: -80, right: 80, top: 80, bottom: -80, near: 10, far: 300 }); s.bias = -0.0005; s.normalBias = 0.04; if (this.ultra) s.radius = this.max ? 3 : 2;
      sc.fog = new THREE.Fog('#8fc6ea', 120, 330);
      const pm = new THREE.PMREMGenerator(r); const envScene = new THREE.Scene();
      const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 16, 8), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }));
      const pos = sky.geometry.attributes.position, cols = []; for (let i = 0; i < pos.count; i++) { const t = (pos.getY(i) + 50) / 100; const c = C3('#6b7b4a').lerp(C3('#bfe3ff'), Math.min(1, t * 1.6)); cols.push(c.r, c.g, c.b); }
      sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); envScene.add(sky);
      sc.environment = pm.fromScene(envScene, 0.04).texture; sc.environmentIntensity = 0.45; pm.dispose();
    }
    if (this.ultra) {
      sc.fog = new THREE.Fog('#c4d6e6', 160, 520); this.sun.shadow.camera.far = 400;
      fetch('./ultra/meta.json').then(r => r.json()).then(meta => { if (this.renderer !== r) return; this.usky = new UltraSky(r, sc, meta); }).catch(e => console.warn('céu', e));
      loadTerrainArrays().then(arr => { if (this.renderer !== r) { arr.cor.dispose(); arr.nor.dispose(); return; } this.tarr = arr; this.tdata = terrainData(); if (this._s) fillTerrainData(this.tdata, this._s); this.ground.material = terrainMaterial(arr, this.tdata); }).catch(e => console.warn('terreno', e));
      this.grass = new Grass(sc, this.max ? 28000 : 9000, this.max ? 21 : 14);
    }
    // terreno
    this.ppt = this.leve ? 12 : 16;
    this.tc = document.createElement('canvas'); this.tc.width = this.tc.height = MAP * this.ppt; this.tg = this.tc.getContext('2d');
    this.ttex = new THREE.CanvasTexture(this.tc); this.ttex.colorSpace = THREE.SRGBColorSpace; this.ttex.anisotropy = this.hi ? 8 : 1;
    const tg = new THREE.PlaneGeometry(MAP * TILE, MAP * TILE, MAP, MAP); tg.rotateX(-Math.PI / 2);
    this.ground = new THREE.Mesh(tg, this.hi ? new THREE.MeshStandardMaterial({ map: this.ttex, roughness: 0.95 }) : new THREE.MeshLambertMaterial({ map: this.ttex }));
    // 1.8.4b: no Leve o chão pintado puxa para o capim seco/terra do terreno com textura (mesma cara dos outros perfis)
    if (this.leve) this.ground.material.onBeforeCompile = s2 => { s2.fragmentShader = s2.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float lumC = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(vec3(lumC), diffuseColor.rgb, 0.5) * vec3(1.32, 1.08, 0.6); }'); };
    this.ground.receiveShadow = !this.leve; sc.add(this.ground);
    this.blobs = sombraContato(sc); // 1.8.4b: sombra macia embaixo de cada animal e funcionário (todos os perfis)
    // chão distante: 4 faixas em volta do mapa (não cobre lagos e fossos)
    const fm = this.kit.mat('#55703a'), E = MAP * TILE / 2, W2 = 450;
    for (const [w, d, x, z] of [[2 * W2, W2 - E, 0, -(E + (W2 - E) / 2)], [2 * W2, W2 - E, 0, E + (W2 - E) / 2], [W2 - E, 2 * E, -(E + (W2 - E) / 2), 0], [W2 - E, 2 * E, E + (W2 - E) / 2, 0]]) {
      const far = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), fm); far.position.set(x, -0.02, z); sc.add(far);
    }
    this.waterG = new THREE.Group(); sc.add(this.waterG);
    this.waterMat = this.ultra ? new THREE.MeshStandardMaterial({ color: '#24607a', roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.86, normalMap: waterNormalTexture(), normalScale: new THREE.Vector2(0.45, 0.45) }) : this.hi ? new THREE.MeshStandardMaterial({ color: '#2f7fb0', roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.82 }) : new THREE.MeshLambertMaterial({ color: '#3d86b3' });
    // vidro das tocas (1.7.2b): um material só, transparente, nos três níveis de gráfico
    this.glassMat = this.hi ? new THREE.MeshStandardMaterial({ color: '#cfe6ef', transparent: true, opacity: 0.24, roughness: 0.06, metalness: 0, depthWrite: false, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ color: '#cfe6ef', transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    this.layers = {}; for (const k of ['habs', 'facs', 'objs', 'tocas', 'furn', 'animals', 'staff', 'fx']) { this.layers[k] = new THREE.Group(); sc.add(this.layers[k]); }
    this.maps = { habs: new Map(), facs: new Map(), objs: new Map(), tocas: new Map(), furn: new Map(), animals: new Map(), staff: new Map() }; this._furnH = null; this._furnParts = {}; this._furnMeshes = []; this._plantH = null; this._plantParts = {}; this._plantMeshes = [];
    this.kit.lamp = this.hi ? new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#ffc766', emissiveIntensity: 0 }) : new THREE.MeshLambertMaterial({ color: '#fff4c8', emissive: '#ffc766' }); this.kit.lamp.emissiveIntensity = 0; this.lampOn = false;
    this.predView = new PrediosView(sc, this); // 1.8.7d: prédios (perto/longe, vento, noite, fumaça)
    this.ruaView = new RuaView(this.kit, sc); this.predView.extras.push(this.ruaView.portao); // 1.7.3: rua da frente
    this.obraView = new ObraView(this.kit, sc, this); // 1.8.3: obras com tapume, andaime, operários e guindaste
    // visitantes instanciados
    const cap = 220; // 1.7.3: até 100 visitantes + as crianças das famílias
    this.vBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.24, 1.2, 6), this.kit.mat('#ffffff'), cap);
    this.vHead = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), this.kit.mat('#d9a87e'), cap);
    for (const m of [this.vBody, this.vHead]) { m.count = 0; m.frustumCulled = false; m.castShadow = this.hi; sc.add(m); }
    const poo = new THREE.SphereGeometry(0.09, this.hi ? 8 : 5, this.hi ? 6 : 4); poo.scale(1, 0.55, 1.2);
    this.dirtMesh = [new THREE.InstancedMesh(poo, this.kit.mat('#4a3420', { rough: 0.6 }), 800), new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.06, 0.12), this.kit.mat('#8fae3e'), 800)];
    for (const m of this.dirtMesh) { m.count = 0; m.frustumCulled = false; m.receiveShadow = this.hi; sc.add(m); }
    this.fx = { sparks: new Map(), darts: new Map(), cones: new Map() };
    this.litter = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.06, 0.16), this.kit.mat('#eeeeee'), 500); this.litter.count = 0; sc.add(this.litter);
    // grade e prévias
    this.grid = new THREE.GridHelper(MAP * TILE, MAP, '#ffffff', '#ffffff'); this.grid.material.opacity = 0.12; this.grid.material.transparent = true; this.grid.position.y = 0.03; this.grid.visible = false; sc.add(this.grid);
    this.prev = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#4caf50', transparent: true, opacity: 0.35, depthWrite: false })); this.prev.visible = false; sc.add(this.prev);
    this.cellsPrev = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.94, 1, TILE * 0.94), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false }), 1200); this.cellsPrev.count = 0; this.cellsPrev.frustumCulled = false; sc.add(this.cellsPrev);
    // 1.8.3: segunda camada da prévia (caminho em volta do recinto rápido)
    this.cellsPrev2 = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE * 0.94, 1, TILE * 0.94), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }), 600); this.cellsPrev2.count = 0; this.cellsPrev2.frustumCulled = false; sc.add(this.cellsPrev2);
    this.sel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe14d' })); this.sel.visible = false; sc.add(this.sel);
    this.raycaster = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.cache = { terrain: null, area: -1, ver: -1, litterSig: '', hver: -1 };
    this.t = 0;
  }
  setQuality(q, s) { if (q === this.q) return; this.dispose(); this.build(q); if (s) this.update(s, 0); }
  dispose() {
    this.renderer.forceContextLoss?.(); this.renderer.dispose(); this.renderer.domElement.remove(); // libera a memória da GPU do contexto antigo
    this.kit.lamp?.dispose(); this.predView?.dispose(); this.kit.predios?.dispose(); this.kit.dispose(); this.ttex.dispose(); // 1.7.2d: estas três chamadas estavam dentro do comentário da linha acima
    this.glassMat?.dispose(); this.waterMat?.dispose(); this.ground?.material?.dispose?.();
    this.blobs?.userData.tex.dispose(); this.blobs?.material.dispose(); this.usky?.dispose(); this.grass?.dispose(); this.tarr?.cor.dispose(); this.tarr?.nor.dispose(); this.tdata?.dispose(); this.waterMat.normalMap?.dispose(); this.lakeMat?.dispose(); this.lakeMat = null;
    this.usky = this.grass = this.tarr = this.tdata = null; this.obraView?.dispose();
    this.scene.traverse(o => { if (o.isInstancedMesh || o === this.ground || o.userData?.merged) o.geometry.dispose(); });
  }
  pixelRatio() { return this.leve ? Math.min(devicePixelRatio, this.eco ? 1 : 1.25) : Math.min(devicePixelRatio, this.eco || !this.max ? 1.5 : 2); }
  setEco(on) { if (!!on === !!this.eco) return; this.eco = !!on; this.renderer.setPixelRatio(this.pixelRatio() * (this.pxScale ?? 1)); this.resize(); }
  setPixelScale(k) { this.pxScale = k; this.renderer.setPixelRatio(this.pixelRatio() * k); this.resize(); }
  resize() { const w = this.container.clientWidth, h = this.container.clientHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }

  // ---------- terreno ----------
  paintTile(s, i, locked) {
    const C = content(s), t = s.terrain[i], x = i % MAP, y = (i / MAP) | 0, p = this.ppt, g = this.tg;
    const base = C3(C.terrains[t]?.cor || '#7d9b45'); if (locked) base.multiplyScalar(0.62);
    // calçada: borda clara nos lados que não têm outro caminho ao lado
    const side = t === 'k' ? [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx < 0 || ny < 0 || nx >= MAP || ny >= MAP || !isPathT(s.terrain[idx(nx, ny)]); }) : null; // N, S, O, L
    const walk = C3('#d9d4c6'); if (locked) walk.multiplyScalar(0.62);
    const bw = Math.max(1, Math.round(p * 0.28));
    if (!this.hi) {
      g.fillStyle = '#' + base.getHexString(); g.fillRect(x * p, y * p, p, p);
      if (side) { g.fillStyle = '#' + walk.getHexString(); if (side[0]) g.fillRect(x * p, y * p, p, 1); if (side[1]) g.fillRect(x * p, y * p + p - 1, p, 1); if (side[2]) g.fillRect(x * p, y * p, 1, p); if (side[3]) g.fillRect(x * p + p - 1, y * p, 1, p); }
      return;
    }
    // margem de lago: terra molhada escurecendo em direção à água
    const isW = (dx, dy) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < MAP && ny < MAP && s.terrain[idx(nx, ny)] === 'w'; };
    const shore = t !== 'w' && !isPathT(t) ? [isW(0, -1), isW(0, 1), isW(-1, 0), isW(1, 0), isW(-1, -1), isW(1, -1), isW(-1, 1), isW(1, 1)] : null;
    const hasShore = shore && shore.some(Boolean), wetC = C3('#5e5340');
    const img = g.createImageData(p, p); let seed = i * 9301 + 49297;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < p * p; k++) {
      const px = k % p, py = (k / p) | 0; let v = 0.9 + rnd() * 0.2, c = base;
      if (t === 'p' && (px === 0 || py === 0 || (py === p >> 1 && px > 0) )) v *= 0.86;
      if (t === 'q') { v = 0.86 + rnd() * 0.28; if (rnd() < 0.05) v *= 0.8; }
      if (t === 'c' || t === 'k') { v = 0.96 + rnd() * 0.08; if (px === 0 || py === 0 || px === p >> 1 || py === p >> 1) v *= 0.9; }
      if (side) { const onWalk = (side[0] && py < bw) || (side[1] && py >= p - bw) || (side[2] && px < bw) || (side[3] && px >= p - bw); if (onWalk) { c = walk; v = 0.97 + rnd() * 0.06; if ((side[0] && py === bw - 1) || (side[1] && py === p - bw) || (side[2] && px === bw - 1) || (side[3] && px === p - bw)) v *= 0.8; } }
      if (t === 'g' && rnd() < 0.08) v *= 1.18; if (t === 'r' && rnd() < 0.15) v *= 0.8;
      if (hasShore) { const u = (px + 0.5) / p, w = (py + 0.5) / p, R = 0.55; let wet = 0;
        if (shore[0]) wet = Math.max(wet, 1 - w / R); if (shore[1]) wet = Math.max(wet, 1 - (1 - w) / R); if (shore[2]) wet = Math.max(wet, 1 - u / R); if (shore[3]) wet = Math.max(wet, 1 - (1 - u) / R);
        if (shore[4]) wet = Math.max(wet, 1 - Math.hypot(u, w) / R); if (shore[5]) wet = Math.max(wet, 1 - Math.hypot(1 - u, w) / R); if (shore[6]) wet = Math.max(wet, 1 - Math.hypot(u, 1 - w) / R); if (shore[7]) wet = Math.max(wet, 1 - Math.hypot(1 - u, 1 - w) / R);
        wet = Math.max(0, wet) * (0.75 + rnd() * 0.25); if (wet > 0) { c = c.clone().lerp(wetC, Math.min(1, wet * 0.85)); v *= 1 - 0.12 * wet; } }
      img.data[k * 4] = Math.min(255, c.r * 255 * v); img.data[k * 4 + 1] = Math.min(255, c.g * 255 * v); img.data[k * 4 + 2] = Math.min(255, c.b * 255 * v); img.data[k * 4 + 3] = 255;
    }
    g.putImageData(img, x * p, y * p);
  }
  syncTerrain(s) {
    const a = AREAS[s.areaLevel], prev = this.cache.terrain, areaChanged = this.cache.area !== s.areaLevel;
    let changed = false, water = false;
    const todo = new Set();
    for (let i = 0; i < MAP * MAP; i++) {
      if (!areaChanged && prev && prev[i] === s.terrain[i]) continue;
      todo.add(i);
      if (prev) { const x = i % MAP, y = (i / MAP) | 0, wet = s.terrain[i] === 'w' || prev[i] === 'w';
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < MAP && ny < MAP && (wet || (s.terrain[idx(nx, ny)] === 'k' && !(dx && dy)))) todo.add(idx(nx, ny)); } }
      if (s.terrain[i] === 'w' || (prev && prev[i] === 'w')) water = true;
    }
    for (const i of todo) { const x = i % MAP, y = (i / MAP) | 0; this.paintTile(s, i, !(x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1)); changed = true; }
    if (changed) { this.dirty = true; this.ttex.needsUpdate = true; this.cache.terrain = s.terrain.slice(); this.cache.area = s.areaLevel; this.tsig = (this.tsig || 0) + 1; if (this.tdata) fillTerrainData(this.tdata, s); }
    if (water || !this.waterBuilt || this.cache.wver !== s._ver) { this.cache.wver = s._ver; this.rebuildWater(s); }
    if (s.height && this.cache.hver !== (s._hver || 0)) {
      this.cache.hver = s._hver || 0; const pos = this.ground.geometry.attributes.position;
      for (let i = 0; i < CW * CW; i++) pos.setY(i, s.height[i]);
      pos.needsUpdate = true; this.ground.geometry.computeVertexNormals(); this.ground.geometry.computeBoundingSphere();
      if (this.waterG.children.length) this.rebuildWater(s);
    }
  }
  // lagos: a superfície cobre a água e a margem vizinha; o chão mais alto esconde o excesso e a água fica
  // transparente onde é rasa, então a borda acompanha o relevo em vez de terminar em quadrados
  rebuildWater(s) {
    this.waterBuilt = true;
    for (const c of [...this.waterG.children]) { c.geometry.dispose(); this.waterG.remove(c); }
    // a margem só entra em blocos do mesmo lado da cerca (mesmo habitat, ou ambos fora) e sem caminho nem instalação:
    // a água termina na linha do muro/cerca e não aparece por baixo dele nem em cima da calçada (1.7.2a)
    const cover = new Set(), O = s._occ, edge = i => !O || (!O.fac[i] && !isPathT(s.terrain[i]));
    for (let i = 0; i < MAP * MAP; i++) if (s.terrain[i] === 'w') {
      const x = i % MAP, y = (i / MAP) | 0, zone = O ? O.hab[i] : 0; cover.add(i);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!inMap(x + dx, y + dy)) continue; const j = idx(x + dx, y + dy); if (s.terrain[j] === 'w' || ((!O || O.hab[j] === zone) && edge(j))) cover.add(j); }
    }
    if (!cover.size) return;
    if (!this.lakeMat) { this.lakeMat = this.waterMat.clone(); this.lakeMat.vertexColors = true; this.lakeMat.transparent = true; this.lakeMat.depthWrite = false; this.lakeMat.normalMap = this.waterMat.normalMap; }
    const N = 2, pos = [], col = [], ind = [], Hh = (x, z) => heightAt(s, x, z);
    for (const i of cover) {
      const x0 = (i % MAP) * TILE - HALF, z0 = ((i / MAP) | 0) * TILE - HALF, base = pos.length / 3;
      for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) {
        const x = x0 + (a / N) * TILE, z = z0 + (b / N) * TILE, depth = WATER_Y - Hh(x, z);
        const al = Math.max(0, Math.min(1, (depth + 0.05) / 0.45)); // rasa = clara e transparente
        pos.push(x, WATER_Y, z); col.push(0.8 + 0.2 * (1 - al), 0.88 + 0.12 * (1 - al), 1, this.hi ? Math.min(1, al * 1.3) : 1);
      }
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = base + b * (N + 1) + a; ind.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    const uv = []; for (let k = 0; k < pos.length; k += 3) uv.push(pos[k] / 8, pos[k + 2] / 8); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(ind); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, this.lakeMat); m.receiveShadow = this.hi; m.renderOrder = 2; this.waterG.add(m);
  }
  // ---------- habitats ----------
  habKey(h, s) {
    let hs = 0, pv = 0; for (const e of edges(h)) { if (s.height) hs += (heightAt(s, e.ax, e.az) + heightAt(s, e.mx, e.mz) * 0.5) * ((e.c % 97) + 1); if (h.fence === 'muro' && isPath(s, e.out[0], e.out[1])) pv += (e.c % 13) + 1; }
    return [h.cells.length, h.cells[0], h.cells[h.cells.length - 1], h.x, h.y, h.w, h.h, h.fence, h.gateOpen, h.gateOut.join(), h.feed.join(), h.water.join(), Math.round(h.fenceHp * 5), (h.breaches || []).map(b => b.side + b.k).join(), hs.toFixed(1), pv].join('|');
  }
  buildHabitat(s, h) {
    const k = this.kit, g = new THREE.Group(), C = content(s), F = C.fences[h.fence] || {}, Y = (x, z) => heightAt(s, x, z);
    const x0 = h.x * TILE - HALF, x1 = (h.x + h.w) * TILE - HALF, z0 = h.y * TILE - HALF, z1 = (h.y + h.h) * TILE - HALF;
    const wear = 1 - h.fenceHp, isMuro = h.fence === 'muro', isTela = !!F.teto, isFosso = !!F.fosso;
    const col = isMuro ? C3('#d9cbb0').lerp(C3('#7d705e'), wear) : C3(isTela ? '#2f3a33' : '#3d4146').lerp(C3('#8a4b24'), wear);
    const mat = isMuro ? k.mat('#' + col.getHexString(), { rough: 0.95, map: k.tex('muro', stoneWall) }) : k.mat('#' + col.getHexString(), { metal: 0.5, rough: 0.45 });
    const capM = k.mat('#9a8b72'), H = isMuro ? 3 : isTela ? 3.2 : 2.4;
    const br = new Set((h.breaches || []).map(b => b.side + ':' + b.k));
    const add = (geo, m, x, y, z) => { const o = k.mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
    const beam = (geo, m, ax, ay, az, bx, by, bz) => { const o = k.mesh(geo, m); o.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); o.lookAt(bx, by, bz); g.add(o); return o; };
    const bars = []; // barras da cerca de ferro: uma InstancedMesh só para o habitat inteiro
    const seg = (ax, az, bx, bz) => {
      const ha = Y(ax, az), hb = Y(bx, bz), dh = Math.abs(ha - hb), len = Math.hypot(bx - ax, bz - az), l3 = Math.hypot(len, hb - ha);
      if (isMuro) {
        const hh = H + dh + 0.3, w = add(k.box(0.45, hh, len), mat, (ax + bx) / 2, Math.min(ha, hb) - 0.3 + hh / 2, (az + bz) / 2); w.rotation.y = Math.atan2(bx - ax, bz - az);
        beam(k.box(0.6, 0.15, l3 + 0.12), capM, ax, ha + H, az, bx, hb + H, bz);
      } else if (isFosso) {
        const hh = 0.9 + dh, w = add(k.box(0.35, hh, len), k.mat('#a89a80'), (ax + bx) / 2, Math.min(ha, hb) + hh / 2 - 0.05, (az + bz) / 2); w.rotation.y = Math.atan2(bx - ax, bz - az);
      } else {
        for (const yy of [0.35, 1.3, H - 0.15]) beam(k.box(0.07, 0.07, l3), mat, ax, ha + yy, az, bx, hb + yy, bz);
        if (this.hi) for (let i = 0; i < 7; i++) { const f = (i + 0.5) / 7; bars.push([ax + (bx - ax) * f, ha + (hb - ha) * f + H / 2, az + (bz - az) * f]); }
      }
    };
    const debris = (ax, az, bx, bz) => {
      const cx = (ax + bx) / 2, cz = (az + bz) / 2, y = Y(cx, cz);
      for (let i = 0; i < 4; i++) { const o = add(isMuro ? k.box(0.5, 0.3, 0.4) : k.box(0.07, 0.07, 1.6), mat, cx + (i - 1.5) * 0.45, y + 0.15, cz + ((i * 37) % 5 - 2) * 0.25); o.rotation.set(0.1 * i, i * 1.3, 1.2 + i * 0.2); }
      const p = add(k.cyl(0.07, 0.07, H), mat, ax, Y(ax, az) + 0.1, az); p.rotation.z = 1.35;
    };
    const E = edges(h), ge = E.find(e => e.out[0] === h.gateOut[0] && e.out[1] === h.gateOut[1]);
    const verts = new Map(); // cantos: contam as direções das cercas que chegam neles
    const vk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
    for (const e of E) {
      for (const [x, z] of [[e.ax, e.az], [e.bx, e.bz]]) { const v = verts.get(vk(x, z)) || { x, z, dirs: new Set() }; v.dirs.add(e.d === 'N' || e.d === 'S' ? 'h' : 'v'); verts.set(vk(x, z), v); }
      if (e === ge) {
        if (isFosso) continue;
        const hinge = new THREE.Group(); hinge.position.set(e.ax, Y(e.ax, e.az), e.az);
        const gate = k.mesh(k.box(0.08, H * 0.85, TILE), k.mat(isMuro ? '#6b4a2b' : '#2b2f33')); gate.position.set(0, H * 0.43, TILE / 2);
        if (e.d === 'N' || e.d === 'S') hinge.rotation.y = Math.PI / 2;
        hinge.add(gate); if (h.gateOpen) hinge.rotation.y += e.d === 'S' || e.d === 'L' ? -1.4 : 1.4; g.add(hinge);
        continue;
      }
      if (br.has(e.d + ':' + e.c)) { debris(e.ax, e.az, e.bx, e.bz); continue; }
      seg(e.ax, e.az, e.bx, e.bz);
    }
    // postes da cerca de ferro em todos os cantos; pilares do muro nas quinas e a cada 3 trechos
    let n = 0;
    for (const v of verts.values()) {
      const y = Y(v.x, v.z), corner = v.dirs.size > 1;
      if (isFosso) continue;
      if (isMuro) { if (corner || n++ % 3 === 0) { add(k.box(0.72, H + 0.55, 0.72), mat, v.x, y + (H + 0.55) / 2 - 0.25, v.z); add(k.box(0.86, 0.14, 0.86), capM, v.x, y + H + 0.36, v.z); } }
      else add(k.cyl(0.07, 0.07, H), mat, v.x, y + H / 2, v.z);
    }
    if (bars.length) { const im = new THREE.InstancedMesh(k.cyl(0.018, 0.018, H - 0.2), mat, bars.length), m = new THREE.Matrix4(); bars.forEach((p, i) => { m.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m); }); im.castShadow = true; im.computeBoundingSphere(); g.add(im); }
    // muro com plataforma: mirantes do lado de fora, dentro da folga de 1 bloco (não invadem o habitat vizinho)
    if (isMuro && F.plataforma) {
      const wood = k.mat('#8a6236'), dark = k.mat('#5e4128'), picks = [], far = (e, list) => list.every(p => Math.hypot(p.mx - e.mx, p.mz - e.mz) > 7);
      const good = E.filter(e => e !== ge && !br.has(e.d + ':' + e.c) && inMap(e.out[0], e.out[1]) && !s._occ.fac[idx(e.out[0], e.out[1])]);
      const gx = ge ? ge.mx : 0, gz = ge ? ge.mz : 0, dGate = e => Math.hypot(e.mx - gx, e.mz - gz);
      const path = good.filter(e => isPath(s, e.out[0], e.out[1]) && dGate(e) > 3).sort((a, b) => dGate(a) - dGate(b));
      const max = Math.max(1, Math.min(3, Math.floor(E.length / 14)));
      for (const e of path) { if (picks.length >= max) break; if (far(e, picks)) picks.push(e); }
      if (!picks.length && ge) { const nb = good.filter(e => e.d === ge.d && dGate(e) > 1 && dGate(e) < 2.5)[0]; if (nb) picks.push(nb); }
      for (const e of picks) {
        const cx = e.mx + e.nx * 1.0, cz = e.mz + e.nz * 1.0, y = Math.max(Y(cx, cz), Y(e.mx, e.mz)) + 1.35, along = e.nx ? [0, 1] : [1, 0];
        const deck = add(k.box(e.nx ? 1.5 : 1.9, 0.14, e.nx ? 1.9 : 1.5), wood, cx, y, cz);
        for (const a of [-0.85, 0.85]) for (const o of [-0.62, 0.62]) { const px = cx + along[0] * a + e.nx * o, pz = cz + along[1] * a + e.nz * o, py = Y(px, pz); add(k.box(0.12, y - py, 0.12), dark, px, py + (y - py) / 2, pz); }
        const ry = y + 0.55; // guarda-corpo: frente e laterais
        add(k.box(e.nx ? 0.06 : 1.9, 0.06, e.nx ? 1.9 : 0.06), dark, cx + e.nx * 0.72, ry, cz + e.nz * 0.72);
        for (const a of [-0.92, 0.92]) add(k.box(e.nx ? 1.5 : 0.06, 0.06, e.nx ? 0.06 : 1.5), dark, cx + along[0] * a, ry, cz + along[1] * a);
        for (const a of [-0.92, 0, 0.92]) add(k.box(0.05, 0.55, 0.05), dark, cx + e.nx * 0.72 + along[0] * a, y + 0.28, cz + e.nz * 0.72 + along[1] * a);
        // escadinha descendo pela lateral, rente à cerca
        for (let st = 0; st < 4; st++) { const off = 1.15 + st * 0.32, sy = y - (st + 1) * 0.32, px = cx + along[0] * off - e.nx * 0.35, pz = cz + along[1] * off - e.nz * 0.35, gy = Y(px, pz);
          if (sy <= gy) break; add(k.box(e.nx ? 0.7 : 0.32, sy - gy + 0.07, e.nx ? 0.32 : 0.7), wood, px, gy + (sy - gy) / 2, pz); }
        void deck;
      }
    }
    if (isTela) { // rede por cima (viveiro), só sobre os blocos do habitat
      let top = -9; for (const e of E) top = Math.max(top, Y(e.ax, e.az));
      const net = k.tex('rede', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); q.strokeStyle = 'rgba(40,48,44,0.9)'; q.lineWidth = 2; for (let i = 0; i <= 64; i += 8) { q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 64); q.stroke(); q.beginPath(); q.moveTo(0, i); q.lineTo(64, i); q.stroke(); } return c; });
      const nm = k._netMat || (k._netMat = new THREE.MeshStandardMaterial({ map: net, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 })); // um material só para todos os viveiros
      const pos = [], uv = [], yy = top + H;
      for (const i of h.cells) { const cx = (i % MAP) * TILE - HALF, cz = ((i / MAP) | 0) * TILE - HALF;
        for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(cx + a * TILE, yy, cz + b * TILE); uv.push((cx + a * TILE) / TILE, (cz + b * TILE) / TILE); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
      const nmesh = new THREE.Mesh(geo, nm); nmesh.userData.merged = true; g.add(nmesh); // geometria própria: liberada ao refazer o habitat
    }
    if (isFosso) { // ponte sobre o fosso e portão na beira da ilha
      const bt = bridgeTiles(h), a0 = tileToWorld(h.gateOut[0], h.gateOut[1]), a1 = tileToWorld(h.gateIn[0], h.gateIn[1]);
      const len = Math.hypot(a1.x - a0.x, a1.z - a0.z), wood = k.mat('#8a6236');
      beam(k.box(1.8, 0.15, len), wood, a0.x, 0.3, a0.z, a1.x, 0.3, a1.z);
      for (const sgn of [-1, 1]) { const nx = (a1.z - a0.z) / len * 0.9 * sgn, nz = -(a1.x - a0.x) / len * 0.9 * sgn; beam(k.box(0.06, 0.06, len), wood, a0.x + nx, 1.2, a0.z + nz, a1.x + nx, 1.2, a1.z + nz); for (const f of [0.15, 0.5, 0.85]) add(k.cyl(0.05, 0.05, 0.9), wood, a0.x + (a1.x - a0.x) * f + nx, 0.75, a0.z + (a1.z - a0.z) * f + nz); }
      const gx = a1.x + (a0.x - a1.x) / len * 0.9, gz = a1.z + (a0.z - a1.z) / len * 0.9;
      const gate = add(k.box(Math.abs(a1.x - a0.x) > 0.1 ? 0.08 : 1.8, 1.3, Math.abs(a1.x - a0.x) > 0.1 ? 1.8 : 0.08), k.mat('#5b3f26'), gx, 1.0, gz);
      if (h.gateOpen) gate.rotation.y = 1.2;
    }
    // comedouro e bebedouro
    const fp = tileToWorld(h.feed[0], h.feed[1]), wp = tileToWorld(h.water[0], h.water[1]), fy = Y(fp.x, fp.z), wy = Y(wp.x, wp.z);
    add(k.box(1.4, 0.4, 0.6), k.mat('#7a5230'), fp.x, fy + 0.2, fp.z);
    // comida e água mudam o tempo todo: ficam fora da junção e são só movidas (sem refazer o habitat)
    const fd = add(k.box(1.2, 0.12, 0.45), k.mat('#9bb34a'), fp.x, fy + 0.32, fp.z);
    add(k.cyl(0.6, 0.65, 0.4), k.mat('#9a948a'), wp.x, wy + 0.2, wp.z);
    const wv = k.mesh(k.cyl(0.52, 0.52, 0.05), this.waterMat, false); wv.position.set(wp.x, wy + 0.2, wp.z); g.add(wv);
    g.userData = { kind: 'hab', id: h.id, lv: { fd, wv, fy, wy, f: -1, w: -1 } };
    mergeStatic(g, new Set([fd, wv])); this.habLevels(g, h); return g;
  }
  habLevels(g, h) {
    const L = g.userData.lv; if (!L) return;
    const f = Math.round(h.food * 20), w = Math.round(h.waterLvl * 20); if (f === L.f && w === L.w) return;
    L.f = f; L.w = w; L.fd.visible = h.food > 0.05; L.fd.position.y = L.fy + 0.32 + 0.06 * h.food;
    L.wv.visible = h.waterLvl > 0.05; L.wv.position.y = L.wy + 0.2 + 0.18 * h.waterLvl; this.dirty = true;
  }

  // ---------- sincronização ----------
  // mobiliário de caminho: uma chamada de desenho por tipo e material (InstancedMesh), em vez de uma por peça
  syncFurn(s) {
    const list = s.furn || []; let hh = list.length * 7 + (s._ver || 0);
    for (const f of list) hh = (hh * 31 + f.id * 3 + f.tx * 7 + f.ty * 13 + Math.round((f.rot + 4) * 100) + Math.round((f.ox || 0) * 100) * 5 + Math.round((f.oz || 0) * 100) * 11) | 0;
    if (hh === this._furnH) return; this._furnH = hh; this.dirty = true;
    for (const im of this._furnMeshes) { this.layers.furn.remove(im); im.dispose(); }
    this._furnMeshes = [];
    const by = {}; for (const f of list) (by[f.type] ||= []).push(f);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    for (const type in by) {
      const arr = by[type], parts = (this._furnParts[type] ||= type === 'banco' ? partesBancoCaminho(this.kit) : furnParts(this.kit, type));
      for (const { geo, mat } of parts) {
        const im = new THREE.InstancedMesh(geo, mat, arr.length);
        arr.forEach((f, i) => { const p = tileToWorld(f.tx, f.ty), x = p.x + f.ox, z = p.z + f.oz; pos.set(x, heightAt(s, x, z), z); q.setFromAxisAngle(up, f.rot); m4.compose(pos, q, one); im.setMatrixAt(i, m4); });
        im.instanceMatrix.needsUpdate = true; im.castShadow = im.receiveShadow = !!this.hi; im.computeBoundingSphere(); im.userData.kind = 'furn';
        this.layers.furn.add(im); this._furnMeshes.push(im);
      }
    }
  }
  // plantas (fora do Ultra): uma chamada de desenho por tipo e material, em vez de uma por planta
  syncPlants(s) {
    const C = content(s), list = s.objects.filter(o => C.plants[o.type]); let hh = list.length * 5 + (s._ver || 0);
    for (const o of list) hh = (hh * 31 + o.id * 3 + o.tx * 7 + o.ty * 13 + Math.round((o.rot || 0) * 100) + Math.round((o.sc || 1) * 100) * 5) | 0;
    if (hh === this._plantH) return; this._plantH = hh; this.dirty = true;
    for (const im of this._plantMeshes) { this.layers.objs.remove(im); im.dispose(); }
    this._plantMeshes = [];
    const by = {}; for (const o of list) (by[o.type] ||= []).push(o);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const type in by) {
      const arr = by[type], parts = (this._plantParts[type] ||= groupParts(buildPlant(this.kit, C.plants[type].parecido || type, C.plants[type].cor)));
      for (const { geo, mat } of parts) {
        const im = new THREE.InstancedMesh(geo, mat, arr.length);
        arr.forEach((o, i) => { const p = tileToWorld(o.tx, o.ty); pos.set(p.x, heightAt(s, p.x, p.z), p.z); q.setFromAxisAngle(up, o.rot || 0); sc.setScalar(o.sc || 1); m4.compose(pos, q, sc); im.setMatrixAt(i, m4); });
        im.instanceMatrix.needsUpdate = true; im.castShadow = im.receiveShadow = !!this.hi; im.computeBoundingSphere();
        this.layers.objs.add(im); this._plantMeshes.push(im);
      }
    }
  }
  syncStatic(s) {
    const C = content(s);
    const syncSet = (map, layer, list, key, make) => {
      const seen = new Set();
      for (const e of list) {
        seen.add(e.id); const k = key(e), cur = map.get(e.id);
        if (cur && cur.k === k) continue;
        if (cur) { layer.remove(cur.o); freeMerged(cur.o); }
        const o = make(e); if (!o) { map.delete(e.id); continue; } layer.add(o); map.set(e.id, { o, k }); this.dirty = true;
      }
      for (const [id, v] of map) if (!seen.has(id)) { layer.remove(v.o); freeMerged(v.o); map.delete(id); }
    };
    syncSet(this.maps.habs, this.layers.habs, s.habitats, h => this.habKey(h, s), h => this.buildHabitat(s, h));
    for (const h of s.habitats) { const e = this.maps.habs.get(h.id); if (e) this.habLevels(e.o, h); }
    syncSet(this.maps.facs, this.layers.facs, s.facilities.filter(f => C.facilities[f.type]), f => f.type + f.tx + ',' + f.ty + ':' + (f.dir ?? '-') + ':' + (EST[estadoDe(f)] || 0) + ':' + heightAt(s, ...Object.values(tileToWorld(f.tx, f.ty))).toFixed(1), f => {
      const D = C.facilities[f.type], tp = D.parecido || f.type, o = grupoPredio(this.kit, tp, D, EST[estadoDe(f)] || 0, tp === f.type);
      const p = tileToWorld(f.tx, f.ty); o.position.set(p.x - TILE / 2 + D.w, heightAt(s, p.x - TILE / 2 + D.w, p.z - TILE / 2 + D.h), p.z - TILE / 2 + D.h);
      o.rotation.y = f.type === 'entrada' || f.dir == null ? 0 : DIR_ROT[f.dir]; Object.assign(o.userData, { kind: 'fac', id: f.id }); o.updateMatrixWorld(true); return o; });
    // tocas com vidro: cada uma é refeita só quando muda de lugar, de lado, de altura ou de porta (aberta/fechada)
    syncSet(this.maps.tocas, this.layers.tocas, s.tocas || [], t => { const c = tocaCenter(t); return [t.modelo, t.tx, t.ty, t.dir, t.porta, t.fechada ? 1 : 0, tocaAltura(s, t).toFixed(1), heightAt(s, c.x, c.z).toFixed(1)].join('|'); }, t => {
      const c = tocaCenter(t), o = buildToca(this.kit, t.modelo, tocaAltura(s, t), ((t.porta ?? (t.dir + 2) % 4) - t.dir + 4) % 4, !!t.fechada, this.glassMat);
      o.position.set(c.x, heightAt(s, c.x, c.z) + 0.1, c.z); o.rotation.y = DIR_ROT[t.dir]; o.userData = { kind: 'toca', id: t.id }; return o; });
    this.syncFurn(s);
    if (!this.ultra) this.syncPlants(s); else syncSet(this.maps.objs, this.layers.objs, s.objects.filter(o => C.plants[o.type]), o => o.type + o.tx + ',' + o.ty + ':' + heightAt(s, ...Object.values(tileToWorld(o.tx, o.ty))).toFixed(1), o => {
      const m = buildPlant(this.kit, C.plants[o.type].parecido || o.type, C.plants[o.type].cor), p = tileToWorld(o.tx, o.ty); m.position.set(p.x, heightAt(s, p.x, p.z), p.z); m.rotation.y = o.rot || 0; m.scale.setScalar(o.sc || 1); return m; });
  }
  update(s, dt) {
    this.t += dt; this._s = s;
    this.syncTerrain(s);
    this.syncStatic(s);
    this.ruaView.update(s, dt);
    this.obraView.update(s, dt);
    { const hr = hourOf(s.clock.min), on = hr >= 18 || hr < 6.5; if (on !== this.lampOn) { this.lampOn = on; this.kit.lamp.emissiveIntensity = on ? 1.6 : 0; } }
    this.predView.update(dt, hourOf(s.clock.min));
    const C = content(s), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    // animais
    const L = this.hi ? library() : null, seen = new Set();
    // 1.7.2e: animal sedado sendo carregado sobe na carroceria em vez de aparecer lá de repente
    const carga = new Map(); for (const st of s.staff) { const t = st.task; if (t && t.phase === 'load' && t.work0 > 0) carga.set(t.target, { id: st.id, f: suave(1 - Math.min(1, Math.max(0, t.work) / t.work0)) }); }
    const BL = []; // 1.8.4b: sombras de contato [x, y, z, giro, largura, comprimento, deslocamento]
    for (const a of s.animals) {
      if (!C.species[a.sp] || a.internado) continue; seen.add(a.id); // internado: está dentro da Clínica veterinária
      const vkey = (a.sp === 'leao' || a.sp === 'gorila' || C.species[a.sp].dimorfismo ? a.sp + ':' + a.sex : a.sp + ':F') + (this.leve ? ':l' : ':u'); // 1.8.4b: malha do estilo novo (Leve: mais leve)
      let tpl = null; if (L) { L.request(vkey); tpl = L.get(vkey); if (tpl && !tpl.userData.estilo) prepAnimal(tpl, a.sp, C.species[a.sp], !this.leve); }
      const kind = tpl ? 'sdf' : 'proc';
      let e = this.maps.animals.get(a.id);
      if (e && e.kind !== kind) { this.layers.animals.remove(e.o); freeMerged(e.o); e = null; }
      if (!e) { const o = tpl ? sdfInstance(tpl) : mergeRig(buildAnimal(this.kit, a.sp, a.sex === 'M', C.species[a.sp])); o.userData.kind = 'animal'; o.userData.id = a.id; o.position.set(a.x, 0, a.z); this.layers.animals.add(o); e = { o, px: a.x, pz: a.z, kind }; this.maps.animals.set(a.id, e); }
      const o = e.o, climbing = a.st === 'climb_up' || a.st === 'climb_down', moving = (Math.hypot(a.x - e.px, a.z - e.pz) > 0.002 || climbing) && dt > 0 && !a.carriedBy;
      const vInst = dt > 0 ? Math.hypot(a.x - e.px, a.z - e.pz) / dt : 0; e.v = (e.v ?? vInst) + (Math.min(vInst, 30) - (e.v ?? vInst)) * Math.min(1, dt * 8);
      e.px = a.x; e.pz = a.z;
      const S = C.species[a.sp]; let sc = escalaIdade(S, a);
      let x = a.x, z = a.z, rot = a.rot || 0, y = walkY(s, x, z) + (a.jy || 0) + (a.cy || 0) + (a.st === 'in_toca' ? 0.2 : 0);
      // na água funda o corpo boia na linha d'água (hipopótamo: só olhos e narinas de fora)
      if (!a.cy && s.height) { const fl = WATER_Y - (C.species[a.sp].calado ?? DRAFT[a.sp] ?? 1) * sc; if (fl > y && a._nada) y = fl; }
      if (a.carriedBy) { const v = this.maps.staff.get(a.carriedBy)?.veh; if (v) { const r = v.rotation.y; x = v.position.x - Math.sin(r) * (-v.userData.bedZ); z = v.position.z - Math.cos(r) * (-v.userData.bedZ); y = v.position.y + v.userData.bedY; rot = r; } } // deitado no sentido do veículo: cabe na via de 1 bloco
      else if (carga.has(a.id)) { const c = carga.get(a.id), v = this.maps.staff.get(c.id)?.veh; if (v) { const r = v.rotation.y, bx = v.position.x - Math.sin(r) * (-v.userData.bedZ), bz = v.position.z - Math.cos(r) * (-v.userData.bedZ); x += (bx - x) * c.f; z += (bz - z) * c.f; y += (v.position.y + v.userData.bedY - y) * c.f + Math.sin(c.f * Math.PI) * 0.9; rot = giro(e.rot, r, 1, 1); } }
      e.rot = a.carriedBy ? giro(e.rot, rot, dt, 9) : (carga.has(a.id) ? rot : giro(e.rot, rot, dt, a.escaping ? 12 : 7)); rot = e.rot;
      // subindo/descendo o tronco: corpo na vertical, de frente para a árvore
      e.pitch = (e.pitch || 0) + ((climbing ? -1.3 : 0) - (e.pitch || 0)) * Math.min(1, dt * 6);
      o.position.set(x, y, z); o.rotation.order = 'YXZ'; o.rotation.y = rot; o.rotation.x = e.pitch;
      if (a.carriedBy && (a.sp === 'girafa')) sc *= 0.75;
      const esc = sc * (kind === 'sdf' ? estilo(modelSpec(a.sp)).escala : 1); o.scale.setScalar(esc); // 1.8.4b: escala de jogo (macaco maior)
      if (!a.carriedBy && !climbing && !a._nada && a.st !== 'in_toca' && !a.cy) { const pg = tpl?.userData.pegada; BL.push(x, y, z, rot, (pg ? pg[0] * 1.35 : 0.9) * esc, (pg ? pg[1] * 1.1 : 1.5) * esc, (pg ? pg[2] : 0) * esc); }
      if (kind === 'sdf') {
        let lama = 0;
        if (tpl?.userData.estilo) {
          // 1.8.4: banho de lama (rola na beira rasa) e elefante esguichando; a lama fica no corpo uns 2 a 3 minutos
          if (a.st === 'bath' && LAMA_SP.has(a.sp) && !a.carriedBy) { e.bathT = (e.bathT || 0) + dt; const fundo = s.height ? WATER_Y - heightAt(s, a.x, a.z) : 0;
            if (a.sp === 'elefante') lama = fundo < 1.2 && (e.bathT % 14) > 7 ? 1 : 2; else lama = fundo < (a.sp === 'hipopotamo' ? 0.6 : 0.9) ? 1 : 0;
            if (lama === 1 && e.bathT > 1.5) e.mud = 1; }
          else { e.bathT = 0; if (e.mud) e.mud = Math.max(0, e.mud - dt / 160); }
          animateUltraAnimal(o, a, dt, { sd: modelSpec(a.sp), moving, v: e.v || 0, base: speedOf(s, a.sp) * (a.age < adultoDe(S, a) ? 0.8 : 1) * (this.moveMul || 1), eco: this.eco, lama });
        } else animateSDFAnimal(o, a, dt, moving, a.sp);
        if (tpl?.userData.estilo) { const d2 = this.camera.position.distanceToSquared(o.position), lim = (this.eco ? 0.6 : 1) * (this.max ? 1 : 0.6), near = this.ultra && tpl.userData.ultra && d2 < (e.near ? 1900 : 1500) * lim; e.near = near; for (const c of o.children) if (c.userData.fur) c.visible = near && (!c.userData.juba || d2 < (this.eco ? 500 : 1100) * (this.max ? 1 : 0.6)); /* 1.8.2: Economia encurta a distância do pelo e da juba; 1.8.4b: Equilibrado também */ const wet = (a._wet || 0) > 0.2 && !a.carriedBy;
          const nl = e.mud > 0.66 ? 1 : e.mud > 0.33 ? 2 : e.mud > 0.04 ? 3 : 0;
          o.children[0].material = nl && !(wet && nl > 1) ? lamaMaterial(tpl, near, nl) : wet ? wetMaterial(tpl, near) : near ? tpl.userData.skinMat : tpl.userData.farMat;
          if (!this.leve && !this.eco && o.userData.sdf.jato && near && d2 < 2000) this.fxJato(o, dt); }
      } else animateAnimal(o, a, dt, moving);
    }
    this.tickJato(dt);
    for (const [id, e] of this.maps.animals) if (!seen.has(id)) { this.layers.animals.remove(e.o); freeMerged(e.o); this.maps.animals.delete(id); }
    // equipe
    const ss = new Set();
    for (const st of s.staff) {
      ss.add(st.id); const pu = pessoaU(st), key = pu ? (this.leve ? pu.replace(/:u$/, ':l') : pu) : 'humano:' + st.role;
      let tpl = null; if (L) { L.request(key); tpl = L.get(key); if (!tpl && /:[ul]$/.test(key)) { L.request('humano:' + st.role); tpl = L.get('humano:' + st.role); } } // enquanto o Ultra gera, usa o do Alto
      if (tpl && /:[ul]$/.test(key) && tpl === L.get(key)) { tpl.userData.pessoaU = true; if (!tpl.userData.grade) { tpl.userData.grade = true; gradeMaterial(tpl.children[0].material, SAT.humano); pegada(tpl); } }
      const kind = tpl ? 'sdf' : 'proc';
      let e = this.maps.staff.get(st.id);
      if (e && e.tpl !== tpl && tpl) { this.layers.staff.remove(e.o); if (e.tool) e.tool.parent?.remove(e.tool); if (e.veh) this.layers.staff.remove(e.veh); e = null; }
      if (e && e.kind !== kind) { this.layers.staff.remove(e.o); if (e.veh) this.layers.staff.remove(e.veh); e = null; }
      if (!e) { const R = C.roles[st.role]; const o = tpl ? sdfInstance(tpl) : buildPerson(this.kit, R?.cor || '#888', st.role === 'seguranca' ? '#111' : st.role === 'tratador' ? '#6b8e23' : null); o.userData.kind = 'staff'; o.userData.id = st.id; this.layers.staff.add(o); e = { o, px: st.x, pz: st.z, kind, t: 0, tpl }; this.maps.staff.set(st.id, e); }
      // 1.7.3: em casa (folga) ou dentro do Centro de cuidados: não aparece
      if (st.fora || st.dentro) { e.o.visible = false; if (e.veh) e.veh.visible = false; e.px = st.x; e.pz = st.z; this.fxSparks(st.id, null); this.fxDart(st.id, null); continue; }
      if (e.veh) e.veh.visible = true;
      const t = st.task, mv = Math.hypot(st.x - e.px, st.z - e.pz), moving = mv > 0.002 && dt > 0;
      e.v = (e.v ?? 0) + ((dt > 0 ? Math.min(20, mv / dt) : 0) - (e.v ?? 0)) * Math.min(1, dt * 8);
      e.px = st.x; e.pz = st.z; e.t += dt;
      const driving = st.veh && t && (t.phase === 'travel' || t.phase === 'return');
      // veículo
      if (st.veh) {
        if (!e.veh || e.veh.userData.kind !== st.veh) { if (e.veh) this.layers.staff.remove(e.veh); e.veh = buildVehicle(this.kit, st.veh); e.veh.userData.kind = st.veh; this.layers.staff.add(e.veh); e.veh.position.set(st.x, walkY(s, st.x, st.z), st.z); e.veh.rotation.y = e.vrot = st.rot || 0; }
        if (driving) { e.veh.position.set(st.x, walkY(s, st.x, st.z), st.z); e.vrot = giro(e.vrot, st.rot || 0, dt, 4.5); e.veh.rotation.y = e.vrot; for (const w of e.veh.userData.wheels) w.rotation.x += mv / 0.42; }
        else if (!e.parked) { const r = e.veh.rotation.y; const pk = (e.veh.userData.L || 6) / 2 + 0.6; e.veh.position.x -= Math.sin(r) * pk; e.veh.position.z -= Math.cos(r) * pk; e.veh.position.y = walkY(s, e.veh.position.x, e.veh.position.z); e.parked = true; }
        if (driving) e.parked = false;
      } else if (e.veh) { this.layers.staff.remove(e.veh); e.veh = null; e.parked = false; }
      e.o.visible = !driving;
      const sy = walkY(s, st.x, st.z); e.o.position.set(st.x, sy, st.z); if (st.rot !== undefined) { e.rot = giro(e.rot, st.rot, dt, 9); e.o.rotation.y = e.rot; }
      if (!driving) BL.push(st.x, sy, st.z, e.rot || 0, 0.75, 0.6, 0);
      // ação e ferramenta
      const working = t && ['work', 'sedate', 'load', 'release', 'sedar', 'recolher'].includes(t.phase) && !(t.type === 'clean' && t.moving);
      const hab = t && s.habitats.find(h => h.id === t.target);
      let action = null, tool = null;
      if (t) {
        if (t.type === 'repair') { tool = hab?.fence === 'muro' ? 'martelo' : 'macarico'; action = tool === 'macarico' ? 'soldar' : 'martelar'; }
        else if (t.type === 'feed') { tool = 'balde'; action = 'alimentar'; } else if (t.type === 'water') { tool = 'baldeAgua'; action = 'alimentar'; }
        else if (t.type === 'clean' || t.type === 'wc' || t.type === 'litter') { tool = 'vassoura'; action = 'varrer'; }
        else if (t.type === 'sedar' || t.phase === 'sedar' || (t.type === 'treat' && t.modo !== 'internar')) { tool = 'dardo'; action = 'mirar'; }
        else if (t.type === 'checkup') { tool = 'maleta'; action = 'tratar'; }
        else if (t.type === 'recapture' || t.modo === 'internar' || t.type === 'transfer') { tool = t.phase === 'sedate' ? 'dardo' : null; action = t.phase === 'sedate' ? 'mirar' : 'carregar'; }
        else if (t.phase === 'recolher') action = 'carregar';
        else if (t.type === 'close') action = 'carregar';
        else if (t.type === 'rest' || t.type === 'ferido') action = 'descansar';
      }
      if (!working && action !== 'descansar') action = null;
      if ((e.tool?.userData.tipo || null) !== tool) {
        if (e.tool) e.tool.parent?.remove(e.tool); e.tool = null;
        if (tool) { e.tool = buildTool(this.kit, tool); e.tool.userData.tipo = tool; const hand = kind === 'sdf' ? e.o.userData.sdf.bones.maoD : e.o; if (kind !== 'sdf') e.tool.position.set(0.3, 0.95, 0.15); else e.tool.position.set(0, -0.05, 0.02); hand.add(e.tool); }
      }
      if (kind === 'sdf' && tpl?.userData.pessoaU) animateUltraHuman(e.o, dt, { moving: moving && !driving, v: e.v, base: 1.5 * (0.8 + 0.1 * (st.attrs?.rapidez ?? 3)) * (this.moveMul || 1), eco: this.eco }, action, this.t);
      else if (kind === 'sdf') animateSDFHuman(e.o, dt, moving && !driving, action, this.t);
      else { e.o.position.y = sy + (moving ? Math.abs(Math.sin(this.t * 9)) * 0.06 : 0); e.o.userData.body.rotation.x = working ? 0.35 + Math.sin(this.t * 5) * 0.12 : 0; }
      // efeitos: faíscas, cones, dardo
      this.fxSparks(st.id, action === 'soldar' ? e.o : null, dt);
      this.fxCones(st.id, t?.type === 'repair' && hab ? tileToWorld(hab.gateOut[0], hab.gateOut[1]) : null, hab?.side);
      // dardo: captura/transferência/internação (sedate), sedação no lugar (um por animal) e remédio por dardo
      const dk = !t ? null : t.phase === 'sedate' ? 'sd:' + t.target : (t.type === 'sedar' || t.phase === 'sedar') && t.alvo ? 'sl:' + t.alvo : t.type === 'treat' && t.modo !== 'internar' && t.phase === 'work' ? 'tr:' + t.target : null;
      if (dk) { if (e.lastDart !== dk) e.dart = 0; this.fxDart(st.id, e, s.animals.find(a => a.id === (dk[0] === 's' && dk[1] === 'l' ? t.alvo : t.target)), dt); } else this.fxDart(st.id, null);
      e.lastDart = dk; e.lastPhase = t?.phase;
    }
    for (const [id, e] of this.maps.staff) if (!ss.has(id)) { this.layers.staff.remove(e.o); if (e.veh) this.layers.staff.remove(e.veh); this.fxSparks(id, null); this.fxCones(id, null); this.fxDart(id, null); this.maps.staff.delete(id); }
    // sujeira nos habitats
    let nd = [0, 0];
    for (const h of s.habitats) for (const d of h.dirt || []) {
      const k = d[2] ? 1 : 0; if (nd[k] >= 800) continue;
      const r = ((d[0] * 13.7 + d[1] * 7.3) % 6.28);
      m.compose(new THREE.Vector3(d[0], heightAt(s, d[0], d[1]) + (k ? 0.03 : 0.05), d[1]), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), new THREE.Vector3(1, 1, 1));
      this.dirtMesh[k].setMatrixAt(nd[k]++, m);
      if (!k && nd[0] < 800) { m.compose(new THREE.Vector3(d[0] + 0.09, heightAt(s, d[0], d[1]) + 0.04, d[1] + 0.05), q, new THREE.Vector3(0.7, 0.7, 0.7)); this.dirtMesh[0].setMatrixAt(nd[0]++, m); }
    }
    this.dirtMesh.forEach((dm, k) => { dm.count = nd[k]; dm.instanceMatrix.needsUpdate = true; });
    // visitantes
    const col = new THREE.Color();
    const capV = this.vBody.instanceMatrix.count, kidS = new THREE.Vector3(0.62, 0.62, 0.62), one = new THREE.Vector3(1, 1, 1);
    let n = 0;
    for (let i = 0; i < s.visitors.length && n < capV; i++) {
      const v = s.visitors[i], anda = v.route.length || v.rua?.length, bob = (anda ? Math.abs(Math.sin(this.t * 9 + i)) * 0.05 : 0) + (v.rua ? 0.16 : walkY(s, v.x, v.z));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.rot || 0);
      m.compose(new THREE.Vector3(v.x, 0.6 + bob, v.z), q, one); this.vBody.setMatrixAt(n, m); BL.push(v.x, bob, v.z, 0, 0.7, 0.7, 0);
      m.compose(new THREE.Vector3(v.x, 1.38 + bob, v.z), q, one); this.vHead.setMatrixAt(n, m);
      this.vBody.setColorAt(n++, col.set(VCOLS[v.col % VCOLS.length]));
      // 1.7.3: criança andando ao lado (de mão dada com o adulto)
      if (v.kid && n < capV) { const r = v.rot || 0, kx = v.x + Math.cos(r) * 0.55, kz = v.z - Math.sin(r) * 0.55, kb = (anda ? Math.abs(Math.sin(this.t * 11 + i)) * 0.05 : 0) + (v.rua ? 0.16 : walkY(s, kx, kz));
        m.compose(new THREE.Vector3(kx, 0.37 + kb, kz), q, kidS); this.vBody.setMatrixAt(n, m);
        m.compose(new THREE.Vector3(kx, 0.86 + kb, kz), q, kidS); this.vHead.setMatrixAt(n, m);
        this.vBody.setColorAt(n++, col.set(VCOLS[(v.col + 3) % VCOLS.length])); }
    }
    this.vBody.count = this.vHead.count = n; this.visitaEsp(s);
    this.vBody.instanceMatrix.needsUpdate = this.vHead.instanceMatrix.needsUpdate = true; if (this.vBody.instanceColor) this.vBody.instanceColor.needsUpdate = true;
    // lixo
    const keys = Object.keys(s.litter), sig = keys.length + ':' + keys.slice(0, 5).join(',');
    if (sig !== this.cache.litterSig) {
      this.cache.litterSig = sig; let c = 0;
      for (const k of keys) { const i = +k, p = tileToWorld(i % MAP, (i / MAP) | 0);
        for (let j = 0; j < s.litter[k] && c < 500; j++) { const a = (i * 7 + j * 3) % 10 / 10; m.makeRotationY(a * 6); m.setPosition(p.x + (a - 0.5) * 1.4, heightAt(s, p.x, p.z) + 0.05, p.z + (((i + j * 5) % 7) / 7 - 0.5) * 1.4); this.litter.setMatrixAt(c++, m); } }
      this.litter.count = c; this.litter.instanceMatrix.needsUpdate = true;
    }
    if (this.waterG.children[0]) this.waterG.children[0].position.y = Math.sin(this.t * 0.8) * 0.02;
    { const B = this.blobs, cap = B.instanceMatrix.count, sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(); let nb = 0;
      for (let i = 0; i < BL.length && nb < cap; i += 7) { const r = BL[i + 3], dz = BL[i + 6]; p.set(BL[i] + Math.sin(r) * dz, BL[i + 1] + 0.03, BL[i + 2] + Math.cos(r) * dz);
        q.setFromAxisAngle(up, r); sv.set(BL[i + 4], 1, BL[i + 5]); m.compose(p, q, sv); B.setMatrixAt(nb++, m); }
      B.count = nb; B.instanceMatrix.needsUpdate = true; }
    this.updateLight(s, dt);
  }
  // 1.8.7c: adereços de quem visita (fiscal: capacete, colete e prancheta; VIP: óculos, cachecol e estrela; crítico: boina e caderno)
  visitaEsp(s) {
    const v = s.visitors.find(x => x.esp); let G = this._esp;
    if (!v) { if (G) { this.scene.remove(G); G.traverse(o => o.geometry?.dispose()); this._esp = null; } return; }
    if (!G || G.userData.k !== v.espTipo || G.parent !== this.scene) {
      if (G) { this.scene.remove(G); G.traverse(o => o.geometry?.dispose()); }
      G = this._esp = new THREE.Group(); G.userData.k = v.espTipo;
      const add = (g, c, x, y, z, rx = 0) => { const m = new THREE.Mesh(g, this.kit.mat(c)); m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = this.hi; G.add(m); return m; };
      const caixa = (w, h, d) => new THREE.BoxGeometry(w, h, d), cil = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
      if (v.espTipo === 'inspecao') { add(new THREE.SphereGeometry(0.19, 10, 6, 0, 6.3, 0, 1.57), '#fff3b0', 0, 1.42, 0); add(cil(0.25, 0.25, 0.03, 12), '#fff3b0', 0, 1.42, 0.03); add(cil(0.225, 0.25, 0.5), '#ff8a2a', 0, 0.86, 0); add(cil(0.236, 0.244, 0.07), '#f4f1d0', 0, 0.84, 0); add(caixa(0.24, 0.32, 0.03), '#c98a4b', 0, 0.92, 0.32, -0.5); add(caixa(0.19, 0.25, 0.035), '#fff8e6', 0, 0.925, 0.325, -0.5); }
      else if (v.espTipo === 'vip') { add(caixa(0.3, 0.07, 0.06), '#1b1b22', 0, 1.42, 0.14); add(new THREE.TorusGeometry(0.17, 0.06, 6, 12).rotateX(1.57), '#e0337a', 0, 1.2, 0); add(cil(0.21, 0.27, 0.85), '#f2c14e', 0, 0.62, 0); add(new THREE.OctahedronGeometry(0.13), '#ffd23f', 0, 1.86, 0).scale.set(1, 1.3, 1); }
      else { add(new THREE.SphereGeometry(0.2, 10, 6), '#7b2d2d', 0.04, 1.52, 0).scale.set(1.05, 0.42, 1.05); add(cil(0.215, 0.255, 0.7), '#3d3a52', 0, 0.72, 0); add(caixa(0.2, 0.26, 0.04), '#fff8e6', 0.12, 0.95, 0.3, -0.6); add(cil(0.012, 0.012, 0.2, 5), '#e0533a', -0.1, 1.0, 0.34, 0.5); }
      this.scene.add(G);
    }
    const anda = v.route.length; G.position.set(v.x, walkY(s, v.x, v.z) + (anda ? Math.abs(Math.sin(this.t * 9 + s.visitors.indexOf(v))) * 0.05 : 0), v.z); G.rotation.y = v.rot || 0;
  }
  fxSparks(id, person, dt) {
    let p = this.fx.sparks.get(id);
    if (!person) { if (p) { this.scene.remove(p.pts); p.pts.geometry.dispose(); p.pts.material.dispose(); this.fx.sparks.delete(id); } return; }
    if (!p) {
      const N = 40, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffb347', size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      p = { pts, v: new Float32Array(N * 3), life: new Float32Array(N) }; this.scene.add(pts); this.fx.sparks.set(id, p);
    }
    const r = person.rotation.y, ox = person.position.x + Math.sin(r) * 0.55, oz = person.position.z + Math.cos(r) * 0.55, oy = person.position.y + 0.95;
    const pos = p.pts.geometry.attributes.position.array;
    for (let i = 0; i < p.life.length; i++) {
      p.life[i] -= dt;
      if (p.life[i] <= 0) { p.life[i] = 0.2 + Math.random() * 0.5; pos[i * 3] = ox; pos[i * 3 + 1] = oy; pos[i * 3 + 2] = oz; p.v[i * 3] = (Math.random() - 0.5) * 3; p.v[i * 3 + 1] = Math.random() * 2.5; p.v[i * 3 + 2] = (Math.random() - 0.5) * 3; }
      p.v[i * 3 + 1] -= 9.8 * dt; pos[i * 3] += p.v[i * 3] * dt; pos[i * 3 + 1] = Math.max(person.position.y + 0.02, pos[i * 3 + 1] + p.v[i * 3 + 1] * dt); pos[i * 3 + 2] += p.v[i * 3 + 2] * dt;
    }
    p.pts.geometry.attributes.position.needsUpdate = true; p.pts.material.opacity = 0.6 + Math.random() * 0.4;
  }
  fxCones(id, at, side) {
    let c = this.fx.cones.get(id);
    if (!at) { if (c) { this.scene.remove(c); this.fx.cones.delete(id); } return; }
    if (!c) { c = buildCones(this.kit); this.scene.add(c); this.fx.cones.set(id, c); }
    c.position.set(at.x, this._s ? heightAt(this._s, at.x, at.z) : 0, at.z); c.rotation.y = side === 'N' ? Math.PI : side === 'L' ? -Math.PI / 2 : side === 'O' ? Math.PI / 2 : 0;
  }
  // 1.8.4: gotas de água que o elefante esguicha pela tromba (só no Ultra, sem a Economia); um único InstancedMesh para todas
  fxJato(o, dt) {
    let J = this.fx.jato;
    if (!J) { const N = 220, m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshStandardMaterial({ color: '#cfe6f2', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.75, depthWrite: false }), N);
      m.count = 0; m.frustumCulled = false; this.scene.add(m); J = this.fx.jato = { m, p: new Float32Array(N * 3), v: new Float32Array(N * 3), life: new Float32Array(N), n: N, i: 0, ativo: 0 }; }
    const B = o.userData.sdf.bones, tip = B.tromba4; if (!tip) return;
    o.updateMatrixWorld(); const w = tip.getWorldPosition(this._tmpV || (this._tmpV = new THREE.Vector3())), r = o.rotation.y;
    const nov = Math.min(6, Math.ceil(dt * 90));
    for (let k = 0; k < nov; k++) { const i = J.i; J.i = (J.i + 1) % J.n;
      J.p[i * 3] = w.x; J.p[i * 3 + 1] = w.y; J.p[i * 3 + 2] = w.z;
      const back = 1.2 + Math.random() * 1.6, sp = (Math.random() - 0.5) * 1.4; // para cima e para trás, sobre as costas
      J.v[i * 3] = -Math.sin(r) * back + Math.cos(r) * sp; J.v[i * 3 + 1] = 2.2 + Math.random() * 1.6; J.v[i * 3 + 2] = -Math.cos(r) * back - Math.sin(r) * sp; J.life[i] = 1.1 + Math.random() * 0.4; }
    J.ativo = 1.6;
  }
  tickJato(dt) {
    const J = this.fx.jato; if (!J) return;
    if (J.ativo <= 0) { J.m.count = 0; return; } J.ativo -= dt;
    const m = new THREE.Matrix4(), sc = new THREE.Vector3(), q = new THREE.Quaternion(); let n = 0;
    for (let i = 0; i < J.n; i++) { if (J.life[i] <= 0) continue; J.life[i] -= dt;
      J.v[i * 3 + 1] -= 9.8 * dt; J.p[i * 3] += J.v[i * 3] * dt; J.p[i * 3 + 1] += J.v[i * 3 + 1] * dt; J.p[i * 3 + 2] += J.v[i * 3 + 2] * dt;
      const g = this._s ? heightAt(this._s, J.p[i * 3], J.p[i * 3 + 2]) : 0; if (J.p[i * 3 + 1] < Math.max(g, WATER_Y)) { J.life[i] = 0; continue; }
      const k = 0.6 + 0.6 * Math.min(1, J.life[i]); sc.set(k, k * 1.4, k); m.compose(new THREE.Vector3(J.p[i * 3], J.p[i * 3 + 1], J.p[i * 3 + 2]), q, sc); J.m.setMatrixAt(n++, m); }
    J.m.count = n; J.m.instanceMatrix.needsUpdate = true;
  }
  fxDart(id, e, a, dt) {
    let d = this.fx.darts.get(id);
    if (!e || !a) { if (d) { this.scene.remove(d); d.geometry.dispose(); d.material.dispose(); this.fx.darts.delete(id); } return; }
    e.dart += dt; const T = 0.5;
    if (e.dart > T + 0.2) { if (d) { this.scene.remove(d); d.geometry.dispose(); d.material.dispose(); this.fx.darts.delete(id); } return; }
    if (!d) { d = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3d71' })); this.scene.add(d); this.fx.darts.set(id, d); }
    const f = Math.min(1, e.dart / T), sx = e.o.position.x, sz = e.o.position.z;
    const by = e.o.position.y; d.position.set(sx + (a.x - sx) * f, by + 1.4 - 0.5 * f, sz + (a.z - sz) * f); d.lookAt(a.x, by + 0.9, a.z);
  }
  focus() { // ponto do chão no centro da tela
    const d = new THREE.Vector3(); this.camera.getWorldDirection(d); const c = this.camera.position;
    if (d.y > -0.05) return { x: c.x + d.x * 40, z: c.z + d.z * 40 }; const t = -c.y / d.y; return { x: c.x + d.x * t, z: c.z + d.z * t };
  }
  updateLight(s, dt = 0) {
    if (this.ultra) {
      const f = this.focus(), h = (s.clock.min % 1440) / 60;
      if (this.usky) {
        const dir = this.usky.update(h, this.sun, this.hemi, this.scene.fog, this.camera.position);
        this.hemi.intensity *= 1.6; this.scene.environmentIntensity *= 1.35; // 1.8.4b: sombra macia e clara (mais luz do céu), sol inteiro
        this.renderer.toneMappingExposure *= EXPO; RIM.value.copy(this.sun.color).multiplyScalar(0.55 * Math.min(1, this.sun.intensity / 2)); // 1.8.4b: luz de borda com a cor do sol
        const span = Math.min(80, Math.max(25, this.camera.position.distanceTo(new THREE.Vector3(f.x, 0, f.z)) * 0.8));
        Object.assign(this.sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); this.sun.shadow.camera.updateProjectionMatrix();
        this.sun.target.position.set(f.x, 0, f.z); this.sun.position.set(f.x + dir.x * 150, dir.y * 150, f.z + dir.z * 150);
      } else this.scene.background = SKY.day;
      if (this.grass) this.grass.update(s, f.x, f.z, this.camera.position.y, dt, (this.tsig || 0) + ':' + (s._hver || 0) + ':' + s.facilities.length);
      if (this.waterMat.normalMap) { this.waterMat.normalMap.offset.x += dt * 0.012; this.waterMat.normalMap.offset.y += dt * 0.007; }
      return;
    }
    const h = hourOf(s.clock.min), day = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI));
    const dawn = Math.max(0, 1 - Math.abs(h - 6.5) / 1.5) + Math.max(0, 1 - Math.abs(h - 18) / 1.5);
    const ang = ((h - 6) / 12) * Math.PI;
    this.sun.position.set(Math.cos(ang) * 90, Math.max(8, Math.sin(ang) * 110), 40);
    this.sun.intensity = (this.hi ? 2.4 : 1.6) * Math.max(0.05, day);
    this.hemi.intensity = 0.35 + 0.65 * day;
    const sky = SKY.night.clone().lerp(SKY.day, day).lerp(SKY.dawn, Math.min(0.6, dawn * 0.6));
    this.scene.background = sky; if (this.scene.fog) this.scene.fog.color.copy(sky);
    this.sun.color.set('#fff3dd').lerp(C3('#ffb27a'), Math.min(1, dawn)); RIM.value.copy(this.sun.color).multiplyScalar(0.55 * day + 0.04);
  }
  // economia: a sombra do sol é recalculada a cada 2 quadros (metade do trabalho da sombra, diferença invisível)
  render() {
    const sm = this.renderer.shadowMap;
    if (sm.enabled) { sm.autoUpdate = !this.eco; if (this.eco) sm.needsUpdate = (this._sf = ((this._sf || 0) + 1) % 2) === 0 || this.dirty; }
    this.renderer.render(this.scene, this.camera);
  }

  // ---------- interação ----------
  ndc(cx, cy) { const r = this.renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); }
  groundAt(cx, cy) { this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera); const hit = this.raycaster.intersectObject(this.ground, false)[0]; if (hit) return hit.point; const p = new THREE.Vector3(); return this.raycaster.ray.intersectPlane(this.plane, p) ? p : null; }
  pickEntity(cx, cy) {
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    const hits = this.raycaster.intersectObjects([this.obraView.g, this.layers.animals, this.layers.staff, this.layers.facs, this.layers.tocas, this.layers.habs], true);
    for (const hh of hits) { let o = hh.object; while (o && !o.userData?.kind) o = o.parent; if (o) return { kind: o.userData.kind, id: o.userData.id }; }
    return null;
  }
  project(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.camera); const r = this.renderer.domElement; return { x: (v.x + 1) / 2 * r.clientWidth, y: (1 - v.y) / 2 * r.clientHeight, vis: v.z < 1 && v.z > -1 }; }
  showPreview(x0, y0, w, h, ok, height = 0.3) {
    const a = tileToWorld(x0, y0); this.prev.visible = true;
    const cx = a.x - TILE / 2 + (w * TILE) / 2, cz = a.z - TILE / 2 + (h * TILE) / 2, by = this._s ? heightAt(this._s, cx, cz) : 0; this.prev.scale.set(w * TILE, height, h * TILE); this.prev.position.set(cx, by + height / 2, cz);
    this.prev.material.color.set(ok ? '#4caf50' : '#e53935'); this.dirty = true;
  }
  hidePreview() { this.prev.visible = false; this.cellsPrev.count = 0; if (this.cellsPrev2) this.cellsPrev2.count = 0; this.dirty = true; }
  // prévia bloco a bloco (habitat com formato livre): verde = entra, vermelho = fica de fora/inválido
  showCells(list, color, height = 0.5) {
    const m = new THREE.Matrix4(), cp = this.cellsPrev, n = Math.min(list.length, 1200); cp.material.color.set(color);
    for (let k = 0; k < n; k++) { const i = list[k], p = tileToWorld(i % MAP, (i / MAP) | 0), y = this._s ? heightAt(this._s, p.x, p.z) : 0; m.makeScale(1, height, 1); m.setPosition(p.x, y + height / 2, p.z); cp.setMatrixAt(k, m); }
    cp.count = n; cp.instanceMatrix.needsUpdate = true; this.dirty = true;
  }
  showCells2(list, color, height = 0.25) {
    const m = new THREE.Matrix4(), cp = this.cellsPrev2, n = Math.min(list.length, 600); cp.material.color.set(color);
    for (let k = 0; k < n; k++) { const i = list[k], p = tileToWorld(i % MAP, (i / MAP) | 0), y = this._s ? heightAt(this._s, p.x, p.z) : 0; m.makeScale(1, height, 1); m.setPosition(p.x, y + height / 2, p.z); cp.setMatrixAt(k, m); }
    cp.count = n; cp.instanceMatrix.needsUpdate = true; this.dirty = true;
  }
  setGrid(v) { this.grid.visible = v; }
  showSelection(x, z, r) { this.dirty = true; this.sel.visible = true; this.sel.position.set(x, (this._s ? walkY(this._s, x, z) : 0) + 0.08, z); this.sel.scale.setScalar(r); }
  hideSelection() { this.dirty = true; this.sel.visible = false; }
}
