// Gráfico Ultra: céu 360° do Poly Haven que muda com a hora, luz do ambiente (HDRI),
// terreno com texturas reais, capim 3D com vento, água com ondas e pelo nos animais.
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MAP, TILE, HALF, CW, heightAt, AREAS, idx } from '../sim/grid.js';

const BASE = './ultra/';
export const LAYERS = ['g', 'd', 's', 'm', 'r', 'p', 'w'];
const ALIAS = { q: 'd', c: 'p', k: 'p' }; // caminhos de terra e de cimento usam a textura de terra e de pedra

// ---------- carregamento ----------
const img = url => new Promise((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = url; });
async function arrayTexture(kind, size, srgb, an) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  const data = new Uint8Array(size * size * 4 * LAYERS.length);
  const ims = await Promise.all(LAYERS.map(k => img(`${BASE}terreno/${k}_${kind}.jpg`)));
  ims.forEach((im, i) => { g.drawImage(im, 0, 0, size, size); data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); });
  const t = new THREE.DataArrayTexture(data, size, size, LAYERS.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = an; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}
export async function loadTerrainArrays(max = true) { // Equilibrado: leitura mais simples do chão visto de lado (o relevo fino quase não aparece)
  const [cor, nor] = await Promise.all([arrayTexture('cor', 512, true, max ? 4 : 2), arrayTexture('nor', 512, false, max ? 4 : 1)]);
  return { cor, nor };
}

// ---------- luz do céu barata (1.8.7e) ----------
// Chão, capim, plantas e cercas são foscos: em vez de ler o mapa de reflexos do céu em cada ponto (caro), usam a mesma luz resumida em
// 9 números (harmônicos esféricos) calculados uma vez por céu. A cor é a mesma; o celular trabalha bem menos.
export const CEU = { sh: { value: Array.from({ length: 9 }, (_, i) => new THREE.Vector3().setScalar(i ? 0 : 2.6)) }, rot: { value: new THREE.Vector2(1, 0) }, k: { value: 0.5 } };
export function shDoCeu(t) { // imagem HDR 360° -> 9 coeficientes de cor
  const { data, width: W, height: H } = t.image, meio = data instanceof Uint16Array, v = i => (meio ? THREE.DataUtils.fromHalfFloat(data[i]) : data[i]), n = data.length / (W * H), c = Array.from({ length: 9 }, () => new THREE.Vector3()), pas = Math.max(1, Math.floor(W / 128));
  for (let y = 0; y < H; y += pas) { const el = (0.5 - (y + pas / 2) / H) * Math.PI, ce = Math.cos(el), dy = Math.sin(el), w = ce * (Math.PI * pas / H) * (2 * Math.PI * pas / W); for (let x = 0; x < W; x += pas) { const a = ((x + pas / 2) / W - 0.5) * 2 * Math.PI, dx = ce * Math.cos(a), dz = ce * Math.sin(a), k = (y * W + x) * n, R = v(k) * w, G = v(k + 1) * w, B = v(k + 2) * w;
    const Y = [0.282095, 0.488603 * dy, 0.488603 * dz, 0.488603 * dx, 1.092548 * dx * dy, 1.092548 * dy * dz, 0.315392 * (3 * dz * dz - 1), 1.092548 * dx * dz, 0.546274 * (dx * dx - dy * dy)]; for (let i = 0; i < 9; i++) { c[i].x += R * Y[i]; c[i].y += G * Y[i]; c[i].z += B * Y[i]; } } }
  return c;
}
export function luzCeu(s) { // acrescenta a luz do céu num material fosco (Lambert)
  Object.assign(s.uniforms, { shCeu: CEU.sh, rotCeu: CEU.rot, kCeu: CEU.k });
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 shCeu[9]; uniform vec2 rotCeu; uniform float kCeu;')
    .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      { vec3 nC = inverseTransformDirection(normal, viewMatrix); nC = vec3(nC.x * rotCeu.x - nC.z * rotCeu.y, nC.y, nC.x * rotCeu.y + nC.z * rotCeu.x); irradiance += max(vec3(0.0), shGetIrradianceAt(nC, shCeu)) * kCeu * 0.94; }`);
}

// ---------- terreno ----------
// textura de dados MAP x MAP: R = camada do terreno, G = 255 se fora da área liberada
export function terrainData() {
  const t = new THREE.DataTexture(new Uint8Array(MAP * MAP * 4), MAP, MAP, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export const jeitoGrama = b => (/savana|deserto|seco/.test(b || '') ? 1 : 2);
export function fillTerrainData(tex, s) {
  const a = AREAS[s.areaLevel], d = tex.image.data, BIO = {}; for (const h of s.habitats || []) BIO[h.id] = jeitoGrama(h.biome);
  for (let y = 0; y < MAP; y++) for (let x = 0; x < MAP; x++) {
    const i = idx(x, y), k = i * 4; d[k] = Math.max(0, LAYERS.indexOf(ALIAS[s.terrain[i]] || s.terrain[i]));
    d[k + 1] = x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1 ? 0 : 255;
    d[k + 2] = (BIO[s._occ?.hab[i]] || 0) * 60; d[k + 3] = { k: 60, c: 120, q: 180, p: 240 }[s.terrain[i]] || 0; // 1.8.7e: B = jeito da grama (0 parque, 1 seca, 2 mata), A = tipo de caminho
  }
  tex.needsUpdate = true;
}
let _rui; const ruido = () => { if (_rui) return _rui; const n = 128, a = new Uint8Array(n * n * 4); let s = 9176; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = (s >> 8) & 255; } _rui = new THREE.DataTexture(a, n, n, THREE.RGBAFormat); _rui.wrapS = _rui.wrapT = THREE.RepeatWrapping; _rui.minFilter = _rui.magFilter = THREE.LinearFilter; _rui.needsUpdate = true; return _rui; };
export function terrainMaterial(arr, data) {
  const m = new THREE.MeshLambertMaterial();
  m.onBeforeCompile = sh => { luzCeu(sh);
    Object.assign(sh.uniforms, { tCor: { value: arr.cor }, tNor: { value: arr.nor }, tData: { value: data }, tRui: { value: ruido() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      uniform sampler2DArray tCor; uniform sampler2DArray tNor; uniform sampler2D tData;
      varying vec3 vWP; varying vec3 vWN;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      uniform sampler2D tRui; float vn(vec2 p){ vec2 i = floor(p), f = fract(p); return textureLod(tRui, (i + f*f*(3.0-2.0*f) + 0.5) / 128.0, 0.0).r; } // 1.8.7e: ruído lido de uma textura pequena (antes eram 4 contas de seno por leitura)
      vec4 tile(ivec2 c){ c = clamp(c, ivec2(0), ivec2(${MAP - 1})); return texelFetch(tData, c, 0); }
      vec3 gAlb; vec3 gNor; float gLock;
      void terr(){
        vec2 t = (vWP.xz + ${HALF.toFixed(1)}) / ${TILE.toFixed(1)} - 0.5;
        ivec2 c0 = ivec2(floor(t)); float cam = step(0.1, max(max(tile(c0).a, tile(c0 + ivec2(1, 0)).a), max(tile(c0 + ivec2(0, 1)).a, tile(c0 + ivec2(1, 1)).a)));
        t += (vec2(vn(vWP.xz * 1.3), vn(vWP.xz * 1.3 + 17.0)) - 0.5) * mix(0.45, 0.07, cam); // bordas orgânicas; a do caminho é quase reta
        vec2 i0 = floor(t); vec2 f = smoothstep(0.15, 0.85, fract(t));
        vec2 uv = vec2(vWP.x, -vWP.z) / 3.0;
        vec2 uv2 = uv * 0.37 + 0.31;
        gAlb = vec3(0.0); gNor = vec3(0.0); gLock = 0.0;
        float wS = 0.0, wM = 0.0, wG = 0.0, wK = 0.0, wP = 0.0, wQ = 0.0, longeT = smoothstep(22.0, 75.0, distance(cameraPosition, vWP));
        vec4 dA = tile(ivec2(i0)); bool igual = dA == tile(ivec2(i0) + ivec2(1, 0)) && dA == tile(ivec2(i0) + ivec2(0, 1)) && dA == tile(ivec2(i0) + ivec2(1, 1)); // 1.8.7e: 4 blocos iguais = 1 leitura em vez de 4
        for (int k = 0; k < 4; k++) {
          if (igual && k > 0) break; ivec2 o = ivec2(k & 1, k >> 1);
          float w = igual ? 1.0 : (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y);
          if (w < 0.001) continue;
          vec4 d = tile(ivec2(i0) + o); float L = floor(d.r * 255.0 + 0.5);
          vec3 a = mix(texture(tCor, vec3(uv, L)).rgb, texture(tCor, vec3(uv2, L)).rgb, 0.35 + 0.45 * longeT); float B = floor(d.b * 255.0 / 60.0 + 0.5), P = floor(d.a * 255.0 / 60.0 + 0.5);
          if (L < 0.5) { float l = dot(a, vec3(0.3, 0.55, 0.15)); vec3 alvo = B > 1.5 ? vec3(0.40, 0.72, 0.20) : B > 0.5 ? vec3(0.98, 0.80, 0.33) : vec3(0.50, 0.80, 0.26); a = mix(a, alvo * l * 1.55, 0.72); wG += w; } // 1.8.7e: grama do parque verde, savana dourada, mata verde-escura
          else if (B > 1.5 && L < 3.5) a *= vec3(0.86, 0.90, 0.80);
          if (P > 0.5) { wP += w; if (P < 2.5) { wK += w; float l = dot(a, vec3(0.3, 0.55, 0.15)); a = (P < 1.5 ? vec3(0.80, 0.69, 0.52) : vec3(0.70, 0.67, 0.61)) * (0.62 + 0.75 * l); } else if (P < 3.5) a *= vec3(1.30, 1.12, 0.90); else a *= vec3(1.45, 1.35, 1.18); }
          gAlb += a * w; if (longeT < 0.7) gNor += (texture(tNor, vec3(uv, L)).xyz * 2.0 - 1.0) * w; else gNor.z += w; // de longe o relevo do chão nem aparece
          gLock += d.g * w;
        }
        float g1 = vn(vWP.xz * 0.08), g2 = vn(vWP.xz * 0.31 + 9.0), g3 = vn(vWP.xz * 1.9 + 4.0); gAlb *= 0.86 + 0.18 * g1 + 0.10 * g2; // variação grande para esconder a repetição
        gAlb = mix(gAlb, gAlb * vec3(1.22, 1.06, 0.72), wG * smoothstep(0.35, 0.9, g2 * 0.5 + g1 * 0.5) * 0.45); gAlb = mix(gAlb, gAlb * vec3(0.70, 0.86, 0.62), wG * smoothstep(0.4, 1.0, 1.0 - g2) * 0.45);
        if (wP > 0.02) { // calçamento: lajes de 1 m e meio-fio de pedra clara na borda
          if (wK > 0.3) { vec2 q = vWP.xz; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 fq = abs(fract(q) - 0.5), id = floor(q); float jt = smoothstep(0.455, 0.485, max(fq.x, fq.y)) * (1.0 - 0.8 * longeT); gAlb *= mix(0.92 + 0.16 * h21(id), 0.62, jt * smoothstep(0.55, 0.8, wP)); }
          float bd = smoothstep(0.40, 0.46, wP) * (1.0 - smoothstep(0.62, 0.68, wP)), pd = vn(vWP.xz * 3.2); gAlb = mix(gAlb, vec3(0.62, 0.54, 0.42) * (0.72 + 0.55 * pd) * (0.55 + 0.45 * smoothstep(0.18, 0.4, pd)), bd * 0.85); gAlb *= 1.0 - 0.35 * smoothstep(0.22, 0.40, wP) * (1.0 - smoothstep(0.40, 0.46, wP)); }
        { float mo = 1.0 - smoothstep(-0.16, 0.03, vWP.y + (g3 - 0.5) * 0.05), fu = 1.0 - smoothstep(-1.5, -0.15, vWP.y); vec3 areia = vec3(0.56, 0.45, 0.28) * (0.75 + 0.45 * g3); // margem: areia molhada; fundo do lago: areia clara que some no azul
          gAlb = mix(gAlb, areia * mix(1.0, 0.55, smoothstep(0.35, 0.8, mo)), mo * 0.85 * (1.0 - wP)); gAlb *= mix(vec3(1.0), vec3(0.35, 0.55, 0.60), fu); }
        gAlb *= 0.92 - 0.41 * gLock;
      }`)
      .replace('#include <map_fragment>', 'terr(); diffuseColor.rgb *= gAlb;')
      .replace('#include <normal_fragment_maps>', `{
        vec3 N = normalize(vWN); vec3 T = normalize(vec3(1.0, 0.0, 0.0) - N * N.x); vec3 B = cross(N, T);
        vec3 tn = normalize(vec3(gNor.xy * 1.2, max(0.2, gNor.z)));
        vec3 wn = normalize(T * tn.x - B * tn.y + N * tn.z);
        normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
      }`);
  };
  return m;
}

// ---------- céu que muda com a hora ----------
// horários de cada céu (mesmo lugar fotografado em horas diferentes) e a cor/força do sol
const KEYS = [
  { k: 'noite', h: -3.5 }, { k: 'amanhecer', h: 6 }, { k: 'manha', h: 8.5 }, { k: 'meiodia', h: 12 }, { k: 'tarde', h: 15.5 },
  { k: 'porsol', h: 18 }, { k: 'crepusculo', h: 19.2 }, { k: 'noite', h: 20.5 }, { k: 'amanhecer', h: 30 },
];
const SUN = {
  amanhecer: { c: [1, 0.72, 0.48], i: 1.1, env: 0.4, exp: 0.85, fog: '#d9b48f' }, manha: { c: [1, 0.95, 0.86], i: 2.0, env: 0.5, exp: 0.88, fog: '#b9cde0' },
  meiodia: { c: [1, 0.98, 0.95], i: 2.3, env: 0.55, exp: 0.82, fog: '#c4d6e6' }, tarde: { c: [1, 0.92, 0.8], i: 2.0, env: 0.5, exp: 0.88, fog: '#c9d2dc' },
  porsol: { c: [1, 0.66, 0.42], i: 1.2, env: 0.4, exp: 0.88, fog: '#e0b28a' }, crepusculo: { c: [0.62, 0.55, 0.75], i: 0.3, env: 0.35, exp: 0.62, fog: '#6d6a86' },
  noite: { c: [0.55, 0.66, 1], i: 0.22, env: 0.25, exp: 0.42, fog: '#1d2433' },
};
const domeVS = `varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const domeFS = hdr => `uniform sampler2D tA; uniform sampler2D tB; uniform float uMix; uniform float uRot; uniform float uGain; varying vec3 vDir;
  vec2 eq(vec3 d){ return vec2(atan(d.z, d.x) * 0.15915494 + 0.5 + uRot, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5); }
  void main(){ vec3 d = normalize(vDir); vec2 uv = eq(d); uv.x = fract(uv.x);
    vec3 c = mix(textureLod(tA, uv, 0.0).rgb, textureLod(tB, uv, 0.0).rgb, uMix) * uGain;
    gl_FragColor = vec4(c, 1.0);
${hdr ? '' : '#include <colorspace_fragment>'}
}`;

export class UltraSky {
  constructor(renderer, scene, meta) {
    this.r = renderer; this.scene = scene; this.meta = meta; this.tex = {}; this.hdr = {}; this.loading = new Set();
    const mk = hdr => new THREE.ShaderMaterial({ vertexShader: domeVS, fragmentShader: domeFS(hdr), side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { tA: { value: null }, tB: { value: null }, uMix: { value: 0 }, uRot: { value: 0 }, uGain: { value: 1 } } });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mk(false)); this.dome.renderOrder = 3; this.dome.frustumCulled = false; this.dome.visible = false;
    scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envDome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mk(true)); this.envScene.add(this.envDome);
    this.pm = new THREE.PMREMGenerator(renderer); this.lastEnv = -99; this.rgbe = new HDRLoader();
  }
  need(k) {
    if (this.tex[k] || this.loading.has(k)) return; this.loading.add(k);
    new THREE.TextureLoader().load(`${BASE}ceu/${k}.jpg`, t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; this.tex[k] = t; this.loading.delete(k); this.lastEnv = -99; });
    // céu HDR guardado em base64 (.txt) para funcionar em qualquer hospedagem
    fetch(`${BASE}ceu/${k}_hdr.txt`).then(r => r.text()).then(b64 => {
      const bin = Uint8Array.from(atob(b64.trim()), c => c.charCodeAt(0)), url = URL.createObjectURL(new Blob([bin]));
      this.rgbe.load(url, t => { URL.revokeObjectURL(url); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.userData = { sh: shDoCeu(t) }; this.hdr[k] = t; this.lastEnv = -99; });
    }).catch(e => console.warn('céu hdr', k, e));
  }
  // devolve a direção do sol e as cores para a hora h
  update(h, sun, hemi, fog, camPos) {
    let i = 0; const H = h;
    for (i = 0; i < KEYS.length - 1; i++) if (H >= KEYS[i].h && H < KEYS[i + 1].h) break;
    const A = KEYS[i], B = KEYS[i + 1];
    // segura o céu e faz a troca suave na última parte do intervalo
    const st = Math.max(A.h, B.h - Math.min(1.5, (B.h - A.h) * 0.45)); let m = Math.min(1, Math.max(0, (H - st) / (B.h - st)));
    m = m * m * (3 - 2 * m);
    this.need(A.k); this.need(B.k); if (m > 0) this.need(KEYS[Math.min(KEYS.length - 1, i + 2)].k);
    const ok = this.tex[A.k] && this.tex[B.k];
    // sol: nasce a leste (+x), passa pelo sul (+z) e se põe a oeste (-x). 1.8.4b: antes passava pelo norte e a câmera
    // (que olha para o norte) via tudo contra a luz; agora os animais ficam iluminados de frente, como nos jogos de zoológico
    const az = Math.PI * Math.min(1.05, Math.max(-0.05, (h - 6) / 12));
    const ev = k => this.meta.ceu[k] ? (0.5 - this.meta.ceu[k].v) * Math.PI : 0.3;
    const elev = Math.max(0.05, ev(A.k) * (1 - m) + ev(B.k) * m);
    const night = A.k === 'noite' || (A.k === 'crepusculo' && m > 0.5);
    const dir = night ? new THREE.Vector3(-0.3, 0.9, 0.35).normalize() : new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
    const uS = this.meta.ceu.meiodia?.u ?? 0.6, rot = uS - 0.5 - az / (2 * Math.PI);
    const SA = SUN[A.k], SB = SUN[B.k], lerp = (a, b) => a + (b - a) * m;
    sun.color.setRGB(lerp(SA.c[0], SB.c[0]), lerp(SA.c[1], SB.c[1]), lerp(SA.c[2], SB.c[2]));
    sun.intensity = lerp(SA.i, SB.i); this.dir = dir;
    hemi.intensity = 0.15 + 0.25 * Math.min(1, sun.intensity / 2.5);
    if (fog) fog.color.set(SA.fog).lerp(new THREE.Color(SB.fog), m);
    this.scene.environmentIntensity = lerp(SA.env, SB.env); this.r.toneMappingExposure = lerp(SA.exp, SB.exp);
    for (const d of [this.dome, this.envDome]) { const u = d.material.uniforms; u.uMix.value = m; u.uRot.value = rot; }
    const du = this.dome.material.uniforms;
    if (ok) { du.tA.value = this.tex[A.k]; du.tB.value = this.tex[B.k]; this.dome.visible = true; this.scene.background = null; }
    this.dome.position.copy(camPos);
    const ha = this.hdr[A.k]?.userData.sh, hb = this.hdr[B.k]?.userData.sh; if (ha && hb) CEU.sh.value.forEach((q, j) => q.copy(ha[j]).lerp(hb[j], m)); CEU.rot.value.set(Math.cos(rot * 2 * Math.PI), Math.sin(rot * 2 * Math.PI));
    // luz do ambiente: refaz o mapa de reflexos quando o céu muda o bastante
    const eu = this.envDome.material.uniforms;
    if (this.hdr[A.k] && this.hdr[B.k] && Math.abs(h - this.lastEnv) > 0.2) {
      eu.tA.value = this.hdr[A.k]; eu.tB.value = this.hdr[B.k]; eu.uGain.value = 1;
      const old = this.envRT; this.envRT = this.pm.fromScene(this.envScene, 0); this.scene.environment = this.envRT.texture; old?.dispose(); this.lastEnv = h;
    }
    return dir;
  }
  dispose() { this.pm.dispose(); this.envRT?.dispose(); for (const t of [...Object.values(this.tex), ...Object.values(this.hdr)]) t.dispose(); }
}

// ---------- água com ondas ----------
export function waterNormalTexture() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N);
  const h = (x, y) => { let v = 0; for (const [fx, fy, a, p] of [[3, 2, 1, 0], [5, -4, 0.6, 1.3], [-7, 6, 0.35, 2.1], [11, 9, 0.2, 0.7], [-13, -15, 0.12, 3.3]]) v += a * Math.sin(2 * Math.PI * (fx * x + fy * y) / N + p); return v; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1), k = (y * N + x) * 4;
    const nx = -dx * 0.35, ny = -dy * 0.35, l = Math.hypot(nx, ny, 1);
    im.data[k] = (nx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.35, 0.35); return t;
}

// 1.8.7e: lago raso claro e fundo azul, com espuma fina que respira na beira (a profundidade vem na cor do vértice)
export function aguaLago(m, uT) {
  m.color.set('#ffffff'); m.onBeforeCompile = s => { s.uniforms.uAg = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAg = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAg; uniform float uAg;').replace('#include <color_fragment>', `float fA = vColor.a, oA = sin(vAg.x * 2.1 + uAg * 0.7) * sin(vAg.y * 1.8 - uAg * 0.5) + 0.5 * sin(vAg.x * 4.7 - vAg.y * 3.9 + uAg * 1.1);
      diffuseColor.rgb = mix(vec3(0.22, 0.44, 0.38), vec3(0.028, 0.135, 0.175), smoothstep(0.1, 1.0, fA)); float ca = pow(max(0.0, 1.0 - abs(oA) * 1.5), 3.0); diffuseColor.rgb += vec3(0.10, 0.16, 0.14) * ca * (1.0 - fA * 0.75);
      float es = smoothstep(0.02, 0.12, fA) * (1.0 - smoothstep(0.26 + 0.07 * oA, 0.52 + 0.07 * oA, fA)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.88, 0.84), es * 0.55); diffuseColor.a = min(0.95, smoothstep(0.0, 0.5, fA) * 0.62 + 0.32 * fA + es * 0.25);`); };
  m.customProgramCacheKey = () => 'lago187e'; return m;
}

// ---------- capim 3D com vento ----------
export class Grass {
  constructor(scene, cap = 28000, raio = 21) {
    this.raio = raio; this.dens = raio > 16 ? 46 : 38;
    const g = new THREE.BufferGeometry(), seg = 2, pos = [], ind = [], hgt = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg, w = 0.03 * (1 - t * 0.9); pos.push(-w, t, 0, w, t, 0); hgt.push(t, t); }
    for (let i = 0; i < seg; i++) { const a = i * 2; ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('hgt', new THREE.Float32BufferAttribute(hgt, 1)); g.setIndex(ind); g.computeVertexNormals();
    this.mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    this.uTime = { value: 0 };
    this.mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = this.uTime; luzCeu(sh);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float hgt; uniform float uTime; varying float vH;')
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
          vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float wv = sin(uTime * 1.7 + ip.x * 0.35 + ip.z * 0.27) * 0.6 + sin(uTime * 3.1 + ip.x * 0.9) * 0.25;
          transformed.z += wv * hgt * hgt * 0.18; vH = hgt;`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.5, 1.0, vH);')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    // 1.8.7e: o capim é dividido em 9 quadros; só os que aparecem na tela são desenhados
    this.lado = Math.ceil((Math.ceil(raio / TILE) * 2 + 1) / 3); const cq = this.lado * this.lado * this.dens; this.mesh = new THREE.Group(); this.mesh.count = 0;
    for (let k = 0; k < 9; k++) { const o = new THREE.InstancedMesh(g, this.mat, cq); o.count = 0; o.receiveShadow = true; o.boundingSphere = new THREE.Sphere(); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cq * 3), 3); o.raycast = () => {}; this.mesh.add(o); } this.geo = g;
    this.cap = cap; this.center = null; this.sig = ''; scene.add(this.mesh);
  }
  update(s, cx, cz, dist, dt, sig) {
    this.uTime.value += dt;
    const show = dist < 70; this.mesh.visible = show; if (!show) return;
    if (this.center && Math.hypot(cx - this.center[0], cz - this.center[1]) < 6 && sig === this.sig) return;
    this.center = [cx, cz]; this.sig = sig;
    const R = this.raio, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    const t0x = Math.floor((cx + HALF) / TILE), t0y = Math.floor((cz + HALF) / TILE), rt = Math.ceil(R / TILE);
    let n = 0, seed = 1; const Q = this.mesh.children, N = new Array(9).fill(0), y0 = new Array(9).fill(1e9), y1 = new Array(9).fill(-1e9);
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let ty = t0y - rt; ty <= t0y + rt && n < this.cap; ty++) for (let tx = t0x - rt; tx <= t0x + rt && n < this.cap; tx++) {
      if (tx < 0 || ty < 0 || tx >= MAP || ty >= MAP) continue;
      if (ty >= 52 && ty <= 60) continue; // 1.7.3: rua da frente (muro, calçadas e asfalto)
      const i = idx(tx, ty); if (s.terrain[i] !== 'g' || s._occ.fac[i] || s._occ.obj?.[i] === -1) continue;
      const wx = tx * TILE - HALF + 1, wz = ty * TILE - HALF + 1; if (Math.hypot(wx - cx, wz - cz) > R) continue;
      seed = (i * 7919) % 2147483647 || 1; const hb = s._occ.hab[i] ? s.habitats.find(h => h.id === s._occ.hab[i]) : null, jg = hb ? jeitoGrama(hb.biome) : 0;
      const c = Math.floor((ty - t0y + rt) / this.lado) * 3 + Math.floor((tx - t0x + rt) / this.lado), qm = Q[c];
      for (let k = 0; k < this.dens && n < this.cap; k++) {
        const x = wx + (rnd() - 0.5) * TILE, z = wz + (rnd() - 0.5) * TILE;
        v.set(x, heightAt(s, x, z), z); e.set((rnd() - 0.5) * 0.35, rnd() * Math.PI, (rnd() - 0.5) * 0.35); q.setFromEuler(e);
        const hh = 0.1 + rnd() * rnd() * 0.28; sc.set((0.8 + rnd()) * 1.4, hh, 1); m.compose(v, q, sc); qm.setMatrixAt(N[c], m); y0[c] = Math.min(y0[c], v.y); y1[c] = Math.max(y1[c], v.y);
        const y = rnd(); jg === 1 ? col.setRGB(0.62 + y * 0.18, 0.55 + y * 0.12, 0.22 + y * 0.08, THREE.SRGBColorSpace) : jg === 2 ? col.setRGB(0.26 + y * 0.14, 0.46 + y * 0.14, 0.14 + y * 0.05, THREE.SRGBColorSpace) : col.setRGB(0.38 + y * 0.16, 0.54 + y * 0.12, 0.17 + y * 0.06, THREE.SRGBColorSpace); qm.setColorAt(N[c]++, col); n++;
      }
    }
    this.mesh.count = n; const L = this.lado * TILE; Q.forEach((o, c) => { o.count = N[c]; o.visible = N[c] > 0; if (!N[c]) return; o.boundingSphere.set(v.set((t0x - rt + (c % 3 + 0.5) * this.lado) * TILE - HALF, (y0[c] + y1[c]) / 2 + 0.2, (t0y - rt + (Math.floor(c / 3) + 0.5) * this.lado) * TILE - HALF), Math.hypot(L * 0.72, (y1[c] - y0[c]) / 2 + 0.5)); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; });
  }
  dispose() { for (const o of this.mesh.children) o.dispose(); this.geo.dispose(); this.mat.dispose(); }
}

// ---------- pelo em camadas (só para modelos realistas, de perto) ----------
// 1.8.4b: estilo do gráfico único ("Zoo Life"): cor viva (+15% de saturação) e luz de borda quente (contorno claro
// contra o fundo), com a cor da luz do sol; vale para animais, pelo e funcionários em todos os perfis.
export const RIM = { value: new THREE.Color(0, 0, 0) };
export const GRADE = 'float lumG = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = max(mix(vec3(lumG), diffuseColor.rgb, uSat), vec3(0.0)) * 1.03 + 0.012;';
const RIMGL = '{ float rimF = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0); totalEmissiveRadiance += uRim * (rimF * rimF * rimF) * (diffuseColor.rgb + 0.12); }';
export const SAT = { animal: 1.06, humano: 0.94 }; // pessoas: roupa e pele já têm cor forte
export function estiloShader(s2, sat = SAT.animal) {
  s2.uniforms.uRim = RIM; s2.uniforms.uSat = { value: sat };
  s2.fragmentShader = s2.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform float uSat;')
    .replace('#include <color_fragment>', '#include <color_fragment>\n' + GRADE)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + RIMGL);
}
export function gradeMaterial(m, sat = SAT.animal) {
  m.onBeforeCompile = s2 => estiloShader(s2, sat);
  m.customProgramCacheKey = () => 'estilo'; return m;
}
export const FUR = { leao: { len: 0.022, den: 260 }, macaco: { len: 0.016, den: 320 }, gorila: { len: 0.026, den: 240 }, hipopotamo: null };
export const SKIN = { elefante: 0.3, rinoceronte: 0.28, hipopotamo: 0.35, tartaruga: 0.3 };
export function addFur(group, sp, S) {
  const F = S && 'pelo' in S ? S.pelo : FUR[sp]; const base = group.children[0]; if (!F || !base?.isSkinnedMesh) return;
  const src = base.geometry, pel = src.attributes.pelo;
  group.add(furShell(base, src, F, 5, null, false));
  // 1.8.2: juba (vértices com pelo > 1,6): casca extra só da região, com mais camadas e fios mais grossos e longos
  if (pel) { const ix = src.index.array, keep = [];
    for (let t = 0; t < ix.length; t += 3) if (pel.array[ix[t]] + pel.array[ix[t + 1]] + pel.array[ix[t + 2]] > 4.8) keep.push(ix[t], ix[t + 1], ix[t + 2]);
    if (keep.length) { const j = furShell(base, src, { len: F.len, den: F.den * 0.45 }, 9, keep, true); j.userData.juba = true; group.add(j); } }
}
function furShell(base, src, F, L, sub, longo) {
  const n = src.attributes.position.count, g = new THREE.BufferGeometry(), pel = src.attributes.pelo;
  for (const name of ['position', 'normal', 'color', 'skinIndex', 'skinWeight', ...(pel ? ['pelo'] : [])]) {
    const a = src.attributes[name], arr = new a.array.constructor(a.array.length * L);
    for (let l = 0; l < L; l++) arr.set(a.array, l * a.array.length);
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized));
  }
  const sh = new Float32Array(n * L); for (let l = 0; l < L; l++) sh.fill((l + 1) / L, l * n, (l + 1) * n); g.setAttribute('shell', new THREE.BufferAttribute(sh, 1));
  const si = sub || src.index.array, ix = new (n * L > 65535 ? Uint32Array : Uint16Array)(si.length * L);
  for (let l = 0; l < L; l++) for (let k = 0; k < si.length; k++) ix[l * si.length + k] = si[k] + l * n;
  g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = src.boundingSphere;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  if (pel) mat.defines = { PELO: '', ...(longo ? { LONGO: '' } : {}) };
  mat.onBeforeCompile = s2 => {
    s2.uniforms.uLen = { value: F.len }; s2.uniforms.uDen = { value: F.den };
    s2.vertexShader = s2.vertexShader.replace('#include <common>', '#include <common>\nattribute float shell; uniform float uLen; varying float vShell; varying vec3 vOP;\n#ifdef PELO\nattribute float pelo;\n#endif')
      .replace('#include <begin_vertex>', `float pl = 1.0;
        #ifdef PELO
        pl = pelo;
        #ifndef LONGO
        pl = min(pl, 1.35);
        #endif
        #endif
        vec3 transformed = vec3(position) + objectNormal * shell * uLen * pl - vec3(0.0, shell * shell * uLen * pl * (pl > 1.5 ? 0.9 : 0.35), 0.0); vShell = shell; vOP = position;`);
    s2.fragmentShader = s2.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uDen; varying float vShell; varying vec3 vOP;
      float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 q = vOP * uDen; vec3 c = floor(q); float r = h31(c); vec3 f = fract(q) - 0.5;
        if (length(f.xz) > 0.55 * (1.0 - vShell * 0.85) || r < vShell * 0.75) discard;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.62, 1.08, vShell) * (0.9 + 0.2 * h31(c + 3.0));');
    estiloShader(s2);
  };
  mat.customProgramCacheKey = () => 'fur' + (pel ? (longo ? 'L' : 'P') : '');
  const fur = new THREE.SkinnedMesh(g, mat); fur.castShadow = false; fur.receiveShadow = true; fur.frustumCulled = false;
  fur.bind(base.skeleton, base.bindMatrix); fur.userData.fur = true; return fur;
}
// relevo fino na pele (rugas) sem textura: ruído 3D na posição do modelo
export function addSkinDetail(group, sp, S) {
  const amt = S?.pele ?? SKIN[sp]; const base = group.children[0]; if (!amt || !base) return;
  const mat = base.material.clone(); base.material = mat;
  mat.onBeforeCompile = s2 => {
    s2.uniforms.uAmt = { value: amt };
    s2.vertexShader = s2.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying mat3 vNM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vNM = normalMatrix;');
    s2.fragmentShader = s2.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uAmt; varying vec3 vOP; varying mat3 vNM;
      float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
      // 1.8.2: vincos finos (rachaduras) em vez de caroços: platôs lisos separados por sulcos estreitos
      float wr(vec3 p){ float a = abs(n3(p * 13.0) - 0.5) * 2.0, b = abs(n3(p * 29.0 + 7.0) - 0.5) * 2.0; return pow(a, 0.4) * 0.65 + pow(b, 0.4) * 0.35; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = 0.012, h0 = wr(vOP); vec3 gr = vec3(wr(vOP + vec3(e,0,0)) - h0, wr(vOP + vec3(0,e,0)) - h0, wr(vOP + vec3(0,0,e)) - h0) / e;
          vec3 gv = normalize(vNM * gr + 1e-5); float fd = 1.0 - smoothstep(4.0, 16.0, length(vViewPosition)); normal = normalize(normal - gv * uAmt * 0.045 * fd * min(length(gr), 7.0)); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.93 + 0.08 * n3(vOP * 8.0) * (1.0 - smoothstep(4.0, 16.0, length(vViewPosition)));');
    estiloShader(s2);
  };
}

// 1.8.4: lama no corpo depois do banho (elefante, rinoceronte, hipopótamo): marrom molhado da pata até o meio do corpo,
// respingos nas costas; 3 estágios (fresca, secando, quase sumindo) em materiais separados, sem textura
const LAMA = [null, { cor: [0.34, 0.21, 0.11], alt: 0.62, rough: 0.62, f: 0.95 }, { cor: [0.47, 0.35, 0.22], alt: 0.5, rough: 0.92, f: 0.85 }, { cor: [0.6, 0.51, 0.38], alt: 0.36, rough: 0.95, f: 0.6 }];
export function mudMaterial(src, nivel, topo) {
  const L = LAMA[nivel], m = src.clone(), base = src.onBeforeCompile, key0 = src.customProgramCacheKey?.() || '';
  m.roughness = Math.min(1, L.rough); m.userData.lama = nivel;
  m.onBeforeCompile = s2 => {
    base?.call(src, s2);
    s2.uniforms.uMudC = { value: L.cor }; s2.uniforms.uMudH = { value: L.alt * topo }; s2.uniforms.uMudF = { value: L.f };
    s2.vertexShader = s2.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMudP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMudP = position;');
    s2.fragmentShader = s2.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uMudC; uniform float uMudH; uniform float uMudF; varying vec3 vMudP;
      float mh31(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float mn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(mh31(i), mh31(i+vec3(1,0,0)), f.x), mix(mh31(i+vec3(0,1,0)), mh31(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(mh31(i+vec3(0,0,1)), mh31(i+vec3(1,0,1)), f.x), mix(mh31(i+vec3(0,1,1)), mh31(i+vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float n = mn3(vMudP * 5.0) * 0.65 + mn3(vMudP * 17.0) * 0.35;
          float m = 1.0 - smoothstep(uMudH - 0.12, uMudH + 0.05, vMudP.y + (n - 0.5) * 0.35);
          m = max(m, smoothstep(0.66, 0.74, mn3(vMudP * 3.2 + 9.0)) * 0.85);
          diffuseColor.rgb = mix(diffuseColor.rgb, uMudC * (0.8 + 0.4 * n), m * uMudF); }`);
  };
  m.customProgramCacheKey = () => key0 + 'lama';
  return m;
}
