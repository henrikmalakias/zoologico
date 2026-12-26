// 1.8.7e: plantas e enfeites da natureza (pedras, flores, cogumelos, troncos, taboa, vitória-régia).
// Tudo por código: galhos em tubo, copa = miolo fechado com folhas pintadas + cartões de folhas em volta (recorte na textura).
// Cada planta tem 3 formatos sorteados pelo id, com malha de perto, de longe e de sombra (só as partes fechadas).
// Tronco, altura do galho e raio da copa são os mesmos de antes: a simulação (colisão, macacos) não muda.
import * as THREE from 'three';
import { RIM, luzCeu } from './ultra.js';

const sorte = seed => { seed = (seed % 2147483646) + 1; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; };
const cz = (v, q = 1) => { v = Math.max(0, Math.min(255, v)); return `rgb(${Math.round(v)},${Math.round(v)},${Math.round(v * q)})`; };

// ---------- texturas em camadas (geradas no jogo; claras, a cor vem do vértice) ----------
export const NAT = { liso: 0, casca: 1, casca2: 2, miuda: 3, larga: 4, oval: 5, fronde: 6, flores: 7, rocha: 8, agua: 9 };
const NN = 10;
const folha = (g, x, y, a, L, W, v, ner = 0.25) => { g.save(); g.translate(x, y); g.rotate(a);
  const gr = g.createLinearGradient(-L / 2, 0, L / 2, 0); gr.addColorStop(0, cz(v * 0.78, 0.9)); gr.addColorStop(1, cz(v * 1.08, 0.86)); g.fillStyle = gr;
  g.beginPath(); g.moveTo(-L / 2, 0); g.bezierCurveTo(-L * 0.25, -W, L * 0.2, -W * 0.9, L / 2, 0); g.bezierCurveTo(L * 0.2, W * 0.9, -L * 0.25, W, -L / 2, 0); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.13)'; g.beginPath(); g.moveTo(-L / 2, 0); g.bezierCurveTo(-L * 0.25, W, L * 0.2, W * 0.9, L / 2, 0); g.fill();
  if (ner) { g.strokeStyle = `rgba(255,255,235,${ner})`; g.lineWidth = Math.max(1, W * 0.12); g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L * 0.42, 0); g.stroke(); } g.restore(); };
// folhas espalhadas num disco (o cartão fica redondo, sem quina)
const ramo = (g, seed, n, L0, L1, prop, raio = 236) => { const r = sorte(seed); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * raio * (1 - i / n * 0.35), L = L0 + r() * (L1 - L0), f = i / n;
  const x = 256 + Math.cos(a) * Math.max(0, d - L * 0.4), y = 256 + Math.sin(a) * Math.max(0, d - L * 0.4); folha(g, x, y, a + (r() - 0.5) * 1.5, L, L * prop * (0.85 + r() * 0.3), 138 + f * 88 + r() * 26); } };
const FLOR = [ // 16 quadradinhos de 128: flores, cogumelo, folha caída, borboleta
  (g) => { for (let i = 0; i < 5; i++) { g.save(); g.translate(64, 64); g.rotate(i * 1.2566); const gr = g.createLinearGradient(0, 0, 0, -56); gr.addColorStop(0, '#b9a9a9'); gr.addColorStop(0.35, '#ffffff'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-36, -22, -26, -60, 0, -56); g.bezierCurveTo(26, -60, 36, -22, 0, 0); g.fill(); g.strokeStyle = 'rgba(90,40,60,0.2)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -46); g.stroke(); g.restore(); } g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(64, 64, 11, 0, 6.3); g.fill(); }, // 0 hibisco
  (g) => { for (let i = 0; i < 12; i++) { g.save(); g.translate(64, 64); g.rotate(i * 0.5236); g.fillStyle = i % 2 ? '#ffffff' : '#ece8e4'; g.beginPath(); g.ellipse(0, -38, 9, 21, 0, 0, 6.3); g.fill(); g.restore(); } g.fillStyle = '#f2b21c'; g.beginPath(); g.arc(64, 64, 17, 0, 6.3); g.fill(); g.fillStyle = '#c98612'; g.beginPath(); g.arc(64, 67, 11, 0, 6.3); g.fill(); }, // 1 margarida
  (g) => { const r = sorte(5); for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 46, v = 215 + r() * 40; g.fillStyle = cz(v); g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 9 + r() * 5, 0, 6.3); g.fill(); g.fillStyle = 'rgba(120,80,40,0.35)'; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 3, 0, 6.3); g.fill(); } }, // 2 cacho (ipê)
  (g) => { for (const [n, R, w, c] of [[9, 58, 13, '#e9e4ea'], [8, 44, 12, '#ffffff'], [6, 28, 10, '#fff7f2']]) for (let i = 0; i < n; i++) { g.save(); g.translate(64, 64); g.rotate(i * 6.283 / n + R); g.fillStyle = c; g.beginPath(); g.moveTo(-w * 0.6, 0); g.quadraticCurveTo(-w, -R * 0.6, 0, -R); g.quadraticCurveTo(w, -R * 0.6, w * 0.6, 0); g.fill(); g.strokeStyle = 'rgba(120,90,120,0.25)'; g.lineWidth = 1.5; g.stroke(); g.restore(); } g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(64, 64, 10, 0, 6.3); g.fill(); }, // 3 lótus
  (g) => folha(g, 64, 64, 0.5, 104, 34, 220, 0.4), // 4 folha solta
  (g) => { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(4, 70); g.bezierCurveTo(10, 10, 80, -8, 122, 14); g.bezierCurveTo(128, 50, 90, 70, 70, 74); g.bezierCurveTo(104, 84, 98, 124, 66, 122); g.bezierCurveTo(34, 118, 10, 100, 4, 74); g.fill(); g.strokeStyle = '#2a1d16'; g.lineWidth = 9; g.beginPath(); g.moveTo(40, 18); g.bezierCurveTo(80, 0, 118, 6, 121, 16); g.bezierCurveTo(124, 48, 92, 66, 72, 73); g.bezierCurveTo(100, 86, 94, 120, 66, 120); g.stroke(); g.fillStyle = '#2a1d16'; g.beginPath(); g.arc(98, 30, 8, 0, 6.3); g.arc(72, 100, 7, 0, 6.3); g.fill(); }, // 5 asa de borboleta
];
const DES = {
  liso(g) { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); },
  casca(g) { const r = sorte(17); g.fillStyle = cz(196); g.fillRect(0, 0, 512, 512); // sulcos verticais
    for (let i = 0; i < 90; i++) { const x = r() * 512, w = 7 + r() * 20, y = r() * 512, h = 90 + r() * 200, v = 205 + r() * 50; for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) { g.fillStyle = cz(v); g.beginPath(); g.ellipse(x + dx, y + dy, w * 0.6, h / 2, (r() - 0.5) * 0.1, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(40,28,20,0.4)'; g.lineWidth = 3; g.stroke(); } }
    for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(40,28,20,0.25)'; g.lineWidth = 2 + r() * 3; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + 14 + r() * 30); g.stroke(); } },
  casca2(g) { const r = sorte(29); g.fillStyle = cz(214); g.fillRect(0, 0, 512, 512); // casca lisa com anéis e manchas claras
    for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 512, a = 14 + r() * 46, b = 8 + r() * 22; g.globalAlpha = 0.25 + r() * 0.3; g.fillStyle = r() < 0.5 ? cz(250) : cz(168); for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) { g.beginPath(); g.ellipse(x + dx, y + dy, b, a, 0.1, 0, 6.3); g.fill(); } } g.globalAlpha = 1;
    for (let i = 0; i < 46; i++) { const y = r() * 512, x = r() * 512, L = 60 + r() * 160; g.strokeStyle = 'rgba(50,38,28,0.3)'; g.lineWidth = 2 + r() * 3; for (const dx of [0, -512]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + L / 2, y + 8, x + dx + L, y); g.stroke(); } } },
  miuda(g) { const r = sorte(7); // raminhos de folíolos (acácia)
    for (let i = 0; i < 74; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 200, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, dir = a + (r() - 0.5) * 2, L = 70 + r() * 34, v = 142 + (i / 74) * 84 + r() * 24; g.save(); g.translate(x, y); g.rotate(dir); g.strokeStyle = cz(v * 0.6, 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke();
      for (let k = 0; k < 7; k++) { const t = -L / 2 + (k + 0.6) / 7 * L, w = 17 * Math.sin((k + 1) / 8 * 3.14) + 7; g.fillStyle = cz(v * (0.9 + r() * 0.2), 0.84); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(t + 3, s * w * 0.62, w * 0.62, 5.6, s * 1.05, 0, 6.3); g.fill(); } } g.restore(); } },
  larga(g) { ramo(g, 3, 44, 88, 148, 0.25); },
  oval(g) { ramo(g, 11, 104, 46, 78, 0.34); },
  fronde(g) { // uma folha de samambaia: base em baixo (v = 1), ponta em cima
    g.strokeStyle = cz(120, 0.7); g.lineWidth = 9; g.beginPath(); g.moveTo(256, 512); g.lineTo(256, 20); g.stroke();
    for (let i = 0; i < 25; i++) { const t = i / 25, y = 492 - t * 468, w = 236 * Math.sin(Math.min(1, t * 3.2 + 0.28) * 1.57) * (1 - t * t * 0.97); for (const s of [-1, 1]) folha(g, 256 + s * w * 0.5, y - w * 0.13, s > 0 ? -0.32 : Math.PI + 0.32, w * 1.03, 11 + (1 - t) * 5, 168 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 13, 0.2); } },
  flores(g) { FLOR.forEach((f, i) => { g.save(); g.translate((i % 4) * 128, (i >> 2) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(g); g.restore(); }); },
  rocha(g) { const r = sorte(43); g.fillStyle = cz(212); g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.globalAlpha = 0.07 + r() * 0.13; g.fillStyle = r() < 0.5 ? cz(255) : cz(130); const x = r() * 512, y = r() * 512, a = 12 + r() * 60, b = 6 + r() * 26; for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, b, 0.4, 0, 6.3); g.fill(); } } g.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { let x = r() * 512, y = r() * 512; g.strokeStyle = 'rgba(60,52,44,0.34)'; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.4) * 60; y += (r() - 0.3) * 50; g.lineTo(x, y); } g.stroke(); } },
  agua(g) { // vitória-régia vista de cima
    g.fillStyle = cz(190, 0.8); g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 246, 0.16, 6.283 - 0.16); g.closePath(); g.fill(); g.strokeStyle = cz(246, 0.85); g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 236, 0.16, 6.283 - 0.16); g.stroke();
    for (let i = 0; i < 18; i++) { const a = 0.3 + i * (5.7 / 17); g.strokeStyle = cz(232, 0.85); g.lineWidth = 6; g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(a) * 226, 256 + Math.sin(a) * 226); g.stroke(); } for (const R of [90, 160]) { g.strokeStyle = 'rgba(255,255,220,0.35)'; g.lineWidth = 4; g.beginPath(); g.arc(256, 256, R, 0.2, 6.08); g.stroke(); } },
};
function texturaNat(N) {
  const data = new Uint8Array(N * N * 4 * NN), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true });
  for (const [k, i] of Object.entries(NAT)) { g.setTransform(N / 512, 0, 0, N / 512, 0, 0); g.globalAlpha = 1; g.lineCap = 'round'; g.clearRect(0, 0, 512, 512); DES[k](g); const px = g.getImageData?.(0, 0, N, N).data; if (!px) continue;
    const o = i * N * N * 4; for (let j = 0; j < N * N * 4; j += 4) { const a = px[j + 3] / 255; for (let q = 0; q < 3; q++) data[o + j + q] = px[j + q] * a + (q === 2 ? 118 : 140) * (1 - a); data[o + j + 3] = px[j + 3]; } } // fora da folha: cor média (sem contorno preto)
  const t = new THREE.DataArrayTexture(data, N, N, NN); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = N > 256 ? 2 : 1; t.needsUpdate = true; return t;
}

// ---------- material único da natureza ----------
export const UN = { tempo: { value: 0 }, vento: { value: 1 } };
export function materialNat(tex, bom, lados = THREE.DoubleSide) {
  const m = new THREE.MeshLambertMaterial({ color: '#fff', vertexColors: true, side: lados });
  m.onBeforeCompile = s => { if (bom) luzCeu(s);
    Object.assign(s.uniforms, { tNat: { value: tex }, uTempo: UN.tempo, uVento: UN.vento, uRim: RIM });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; varying vec3 vAux; varying vec2 vUvN; uniform float uTempo; uniform float uVento;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; vAux = aux.xyw; vUvN = uv;
        #ifdef USE_INSTANCING
          vec3 orgN = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 orgN = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        float fN = orgN.x * 0.31 + orgN.z * 0.23, wN = uVento * (aux.z + pow(max(position.y, 0.0) * 0.155, 1.7)); float rN = 0.6 + 0.4 * sin(uTempo * 0.37 + fN * 0.4);
        transformed.x += wN * rN * (sin(uTempo * 1.15 + fN) * 0.075 + 0.03); transformed.z += wN * rN * sin(uTempo * 0.9 + fN * 1.7) * 0.05;
        if (aux.y > 0.5 && aux.y < 1.5) transformed += uVento * vec3(sin(uTempo * 2.7 + position.x * 5.0 + fN), sin(uTempo * 3.3 + position.z * 6.0 + fN), cos(uTempo * 2.3 + position.y * 5.0)) * 0.014;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tNat; uniform vec3 uRim; varying vec3 vAux; varying vec2 vUvN;')
      .replace('#include <map_fragment>', `vec4 txN = texture(tNat, vec3(vUvN, floor(vAux.x + 0.5)));
        if (vAux.y > 0.5 && vAux.y < 1.5) { if (txN.a < 0.42) discard; diffuseColor.rgb *= txN.rgb; }
        else if (vAux.y > 1.5) diffuseColor.rgb *= mix(vec3(0.17, 0.21, 0.15), txN.rgb * 0.92, txN.a); else diffuseColor.rgb *= txN.rgb;`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;') // folha não escurece no verso
      .replace('#include <emissivemap_fragment>', '{ float rN = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += uRim * diffuseColor.rgb * (rN * rN * 0.55 + 0.10) * step(0.5, vAux.y); }');
  };
  m.customProgramCacheKey = () => 'natureza' + (bom ? 'b' : '') + lados; return m;
}

// ---------- montador ----------
const _c = new THREE.Color(), COR = new Map();
const lin = h => { let c = COR.get(h); if (!c) { _c.set(h); COR.set(h, c = [_c.r, _c.g, _c.b]); } return c; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mixC = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export class Broto {
  constructor(det, seed = 1) { this.det = det; this.r = sorte(seed); this.pos = []; this.nor = []; this.uv = []; this.cor = []; this.aux = []; this.fech = []; this.cart = []; }
  get n() { return this.pos.length / 3; }
  rr(a, b) { return a + this.r() * (b - a); }
  v(p, n, u, w, c, cam, modo = 0, vento = 0, extra = 0) { this.pos.push(p.x, p.y, p.z); this.nor.push(n.x, n.y, n.z); this.uv.push(u, w); this.cor.push(c[0], c[1], c[2]); this.aux.push(NAT[cam] ?? 0, modo, vento, extra); return this.n - 1; }
  // tubo ao longo de pontos: raio por ponto; forma(ângulo, t) deixa o tronco irregular (raízes, gomos)
  tubo(pts, raios, o = {}) {
    const lados = o.lados || (this.det ? 9 : 5), cam = o.t || 'casca', c0 = lin(o.c || '#8a6f58'), c1 = o.c2 ? lin(o.c2) : c0, nP = pts.length, base = this.n; let L = 0; const up = V(0, 1, 0);
    for (let i = 0; i < nP; i++) { const p = V(...pts[i]), a = V(...pts[Math.max(0, i - 1)]), b = V(...pts[Math.min(nP - 1, i + 1)]), d = b.sub(a).normalize(), t = i / (nP - 1); if (i) L += V(...pts[i - 1]).distanceTo(p);
      const X = Math.abs(d.y) > 0.98 ? V(1, 0, 0) : V(0, 0, 0).crossVectors(up, d).normalize(), Z = V(0, 0, 0).crossVectors(X, d).normalize(); X.crossVectors(d, Z).normalize(); const c = mixC(c0, c1, t);
      for (let k = 0; k <= lados; k++) { const an = k / lados * 6.28319, f = o.forma ? o.forma(an, t) : 1, ca = Math.cos(an), sa = Math.sin(an), n = V(X.x * ca + Z.x * sa, X.y * ca + Z.y * sa, X.z * ca + Z.z * sa), R = raios[i] * f, q = V(p.x + n.x * R, p.y + n.y * R, p.z + n.z * R), oc = (o.ao ? 0.55 + 0.45 * Math.min(1, q.y / o.ao) : 1) * (f < 1 ? 0.55 + 0.45 * f : 1); this.v(q, n, k / lados * (o.ur || Math.max(1, Math.round(raios[0] * 6))), L * (o.vr || 0.9), [c[0] * oc, c[1] * oc, c[2] * oc], cam, 0, o.vento || 0); } }
    for (let i = 0; i < nP - 1; i++) for (let k = 0; k < lados; k++) { const a = base + i * (lados + 1) + k, b = a + lados + 1; this.fech.push(a, b, a + 1, a + 1, b, b + 1); }
    if (o.tampa) { const t = V(...pts[nP - 1]), c = this.v(t, up, 0.5, 0.5, c1, cam); for (let k = 0; k < lados; k++) this.fech.push(base + (nP - 1) * (lados + 1) + k, c, base + (nP - 1) * (lados + 1) + k + 1); }
  }
  // curva suave entre pontos (para galhos)
  curva(pts, n) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); return c.getPoints(n).map(p => [p.x, p.y, p.z]); }
  galho(a, m, b, r0, r1, o = {}) { const n = this.det ? 4 : 2, P = this.curva([a, m, b], n); this.tubo(P, P.map((_, i) => r0 + (r1 - r0) * i / n), { lados: this.det ? 6 : 4, ...o }); }
  // bola irregular fechada (miolo da copa ou pedra)
  bola(x, y, z, rx, ry, rz, o = {}) {
    const seg = o.seg || (this.det ? 12 : 7), an = Math.max(4, Math.round(seg * 0.62)), base = this.n, cam = o.t || 'oval', modo = o.modo ?? 2, c = lin(o.c || '#4c8a35'), ce = o.centro || [x, y, z], f1 = this.r() * 6, f2 = this.r() * 6, f3 = this.r() * 6, am = o.am ?? 0.12, e = o.esc || 0.9;
    for (let j = 0; j <= an; j++) for (let i = 0; i <= seg; i++) { const th = i / seg * 6.28319, ph = j / an * 3.14159, sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th);
      const k = 1 + am * (Math.sin(sx * 4.1 + f1) * Math.cos(sz * 3.7 + f2) + 0.7 * Math.sin(sy * 5.3 + f3 + sx * 3.0)), p = V(x + sx * rx * k, Math.max(o.chao ?? -99, y + sy * ry * k), z + sz * rz * k), n = V(sx / rx, sy / ry, sz / rz).normalize();
      if (o.centro) { const m = V(p.x - ce[0], (p.y - ce[1]) * 1.2 + 0.35, p.z - ce[2]).normalize(); n.lerp(m, 0.55).normalize(); }
      const oc = modo === 2 ? 0.42 + 0.46 * (sy * 0.5 + 0.5) : (o.ao ?? 0.6) + (1 - (o.ao ?? 0.6)) * (sy * 0.5 + 0.5), cc = o.topo && sy > 0.25 ? mixC(c, lin(o.topo), Math.min(1, (sy - 0.25) * 2.2)) : c; this.v(p, n, i / seg * Math.max(1, Math.round(rx * 6.28 * e)), j / an * ry * 3.14 * e + rx * 0.5, [cc[0] * oc, cc[1] * oc, cc[2] * oc], cam, modo, o.vento || 0); }
    for (let j = 0; j < an; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; if (j) this.fech.push(a, a + 1, b); if (j < an - 1) this.fech.push(a + 1, b + 1, b); }
  }
  // cartão de folhas: quadrado recortado pela textura; n = normal da luz (macia, aponta para fora da copa)
  cartao(p, dir, n, s, cam, c, o = {}) {
    const d = dir.clone().normalize(), g = this.r() * 6.283, a = Math.abs(d.y) < 0.95 ? V(0, 1, 0) : V(1, 0, 0), X = V(0, 0, 0).crossVectors(a, d).normalize(), Y = V(0, 0, 0).crossVectors(d, X), ca = Math.cos(g), sa = Math.sin(g), U = o.reto ? X : X.clone().multiplyScalar(ca).addScaledVector(Y, sa), W = o.reto ? Y : X.clone().multiplyScalar(-sa).addScaledVector(Y, ca), k = this.n, h = s / 2, [u0, v0, u1, v1] = o.uv || [0, 0, 1, 1];
    [[-1, -1, u0, v1], [1, -1, u1, v1], [1, 1, u1, v0], [-1, 1, u0, v0]].forEach(([x, y, u, w]) => this.v(V(p.x + U.x * x * h + W.x * y * h, p.y + U.y * x * h + W.y * y * h, p.z + U.z * x * h + W.z * y * h), n, u, w, c, cam, 1, o.vento || 0)); this.cart.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // copa: várias bolas + cartões na superfície (só onde não está dentro de outra bola)
  copa(bolas, o) {
    const cor = o.cores.map(lin), ce = o.centro || bolas.reduce((s, b) => [s[0] + b[0] / bolas.length, s[1] + b[1] / bolas.length, s[2] + b[2] / bolas.length], [0, 0, 0]), dentro = (p, k) => bolas.some((b, i) => i !== k && ((p.x - b[0]) / b[3]) ** 2 + ((p.y - b[1]) / b[4]) ** 2 + ((p.z - b[2]) / (b[5] || b[3])) ** 2 < 0.72);
    let y0 = 9, y1 = -9; for (const b of bolas) { y0 = Math.min(y0, b[1] - b[4]); y1 = Math.max(y1, b[1] + b[4]); }
    bolas.forEach((b, k) => this.bola(b[0], b[1], b[2], b[3] * 0.8, b[4] * 0.78, (b[5] || b[3]) * 0.8, { t: o.t, c: o.cores[k % o.cores.length], centro: ce, seg: this.det ? (b[3] > 1 ? 12 : 9) : 7, esc: o.esc || 0.8, vento: o.vento, am: 0.09 }));
    bolas.forEach((b, k) => { const rz = b[5] || b[3], area = 4 * Math.PI * ((b[3] * b[4]) ** 1.6 / 3 + (b[3] * rz) ** 1.6 / 3 + (rz * b[4]) ** 1.6 / 3) ** (1 / 1.6), n = Math.max(3, Math.round(area * (this.det ? o.dens ?? 3.2 : (o.dens ?? 3.2) * 0.27)));
      for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, a = i * 2.39996 + k * 1.7, q = Math.sqrt(1 - y * y), d = V(q * Math.cos(a), y, q * Math.sin(a)), f = this.rr(0.9, 1.04) * (this.det ? 0.97 : 0.86), p = V(b[0] + d.x * b[3] * f, b[1] + d.y * b[4] * f, b[2] + d.z * rz * f); if (dentro(p, k)) continue;
        const nb = V(d.x / b[3], d.y / b[4], d.z / rz).normalize(), nc = V(p.x - ce[0], (p.y - ce[1]) * 1.2 + 0.4, p.z - ce[2]).normalize(), nl = nb.clone().lerp(nc, 0.6).normalize(), dir = nb.clone().add(V(this.rr(-0.75, 0.75), this.rr(-0.3, 0.9), this.rr(-0.75, 0.75)));
        const h = (p.y - y0) / (y1 - y0), oc = 0.62 + 0.42 * h + this.rr(-0.07, 0.07), c = cor[(this.r() * cor.length) | 0]; this.cartao(p, dir, nl, (o.tam || 0.8) * this.rr(0.8, 1.2) * (this.det ? 1 : 1.75), o.t, [c[0] * oc, c[1] * oc, c[2] * oc], { vento: o.vento }); } });
    return { ce, y0, y1, dentro };
  }
  // enfeite recortado (flor) preso na superfície da copa
  flores(bolas, n, i, tam, cores, o = {}) { const u = (i % 4) / 4, w = (i >> 2) / 4, uv = [u + 0.004, w + 0.004, u + 0.246, w + 0.246]; for (let k = 0; k < n; k++) { const b = bolas[(this.r() * bolas.length) | 0], a = this.r() * 6.283, y = this.rr(o.y0 ?? -0.1, 0.95), q = Math.sqrt(1 - y * y), d = V(q * Math.cos(a), y, q * Math.sin(a)), f = o.f ?? 1.06, p = V(b[0] + d.x * b[3] * f, b[1] + d.y * b[4] * f, b[2] + d.z * (b[5] || b[3]) * f); if (bolas.some(e => e !== b && ((p.x - e[0]) / e[3]) ** 2 + ((p.y - e[1]) / e[4]) ** 2 + ((p.z - e[2]) / (e[5] || e[3])) ** 2 < 0.95)) continue;
      const n2 = d.clone().add(V(0, 0.5, 0)).normalize(); this.cartao(p, d.clone().add(V(this.rr(-0.3, 0.3), 0.35, this.rr(-0.3, 0.3))), n2, tam * this.rr(0.8, 1.2), 'flores', lin(cores[(this.r() * cores.length) | 0]), { uv, vento: o.vento }); } }
  fruta(p, r, c) { this.bola(p[0], p[1], p[2], r, r * 1.1, r, { t: 'liso', modo: 0, c, seg: this.det ? 7 : 5, am: 0, ao: 0.62 }); }
  // folha em fita com 3 pontos de largura (samambaia)
  fita(p0, dir, L, larg, arco, cam, c, o = {}) { const n = this.det ? 5 : 3, base = this.n, lado = V(-dir.z, 0, dir.x), ct = o.ponta ? lin(o.ponta) : c; let p = p0.clone(), el = o.el ?? 1.1; for (let i = 0; i <= n; i++) { const t = i / n, w = larg * (o.fino ? 1 - t * 0.96 : 1) / 2, dob = o.dobra ?? 0.25, nn = V(dir.x * -Math.sin(el), Math.cos(el) + 0.35, dir.z * -Math.sin(el)).normalize(), oc = 0.5 + 0.55 * t, cc = mixC(c, ct, t).map(q => q * oc); for (const s of [-1, 0, 1]) this.v(V(p.x + lado.x * w * s, p.y + Math.abs(s) * w * dob, p.z + lado.z * w * s), nn.clone().addScaledVector(lado, s * 0.3).normalize(), 0.5 + s * 0.5, 1 - t, cc, cam, o.modo ?? 1, t * t * (o.vento ?? 0.8)); const st = L / n; p = p.clone().add(V(dir.x * Math.cos(el) * st, Math.sin(el) * st, dir.z * Math.cos(el) * st)); el -= arco / n; } const I = o.modo === 0 ? this.fech : this.cart; for (let i = 0; i < n; i++) for (const s of [0, 1]) { const a = base + i * 3 + s; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
  lamina(x, z, a, h, larg, inc, c0, c1, y0 = 0) { const k = this.n, d = V(Math.cos(a), 0, Math.sin(a)), l = V(-d.z, 0, d.x), n = V(d.x * 0.25, 0.95, d.z * 0.25).normalize(), A = lin(c0).map(q => q * 0.55), B = lin(c0), C = lin(c1), P = (t, s, c) => this.v(V(x + d.x * inc * t * t + l.x * larg * s, y0 + h * t * (1 - 0.12 * inc * t), z + d.z * inc * t * t + l.z * larg * s), n, 0.5, 0.5, c, 'liso', 0, t * t * 0.9); if (this.det) { P(0, -0.5, A); P(0, 0.5, A); P(0.5, -0.42, B); P(0.5, 0.42, B); P(1, 0, C); this.fech.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); } else { P(0, -0.7, A); P(0, 0.7, A); P(1, 0, C); this.fech.push(k, k + 1, k + 2); } }
  geometria() {
    const g = new THREE.BufferGeometry(), at = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); at('position', this.pos, 3); at('normal', this.nor, 3); at('uv', this.uv, 2); at('color', this.cor, 3); at('aux', this.aux, 4); g.setIndex(this.fech.concat(this.cart)); g.computeBoundingSphere();
    const s = new THREE.BufferGeometry(); for (const k of ['position']) s.setAttribute(k, g.attributes[k]); s.setIndex(this.fech.length ? this.fech : this.cart); s.boundingSphere = g.boundingSphere; g.userData = { sombra: s, tri: (this.fech.length + this.cart.length) / 3 }; return g;
  }
}

// ---------- as plantas (v = formato 0, 1 ou 2; cor = folhagem de DLC) ----------
const CASCA_S = '#9a7d62', CASCA_F = '#8d7458';
const verdes = (cor, lista) => { if (!cor) return lista; const c = new THREE.Color(cor), f = k => '#' + c.clone().multiplyScalar(k).getHexString(); return [f(0.82), f(1), f(1.22)]; };
const PLANTAS = {
  acacia(b, v, cor) { // guarda-chuva: tronco que abre em galhos e pratos de folhas em alturas diferentes
    const F = verdes(cor, [['#7f9a3a', '#93ab48', '#6c8a34'], ['#8ba03e', '#a0b04c', '#738b36'], ['#74953f', '#88a84a', '#628438']][v]), inc = [0.14, -0.2, 0.05][v];
    b.tubo(b.curva([[0, -0.1, 0], [inc * 0.4, 0.7, 0.04], [inc, 1.55, -0.03]], b.det ? 5 : 2), b.det ? [0.29, 0.21, 0.18, 0.165, 0.155, 0.15] : [0.27, 0.18, 0.15], { c: CASCA_S, ao: 0.7, forma: (a, t) => 1 + (1 - t) * 0.16 * Math.sin(a * 3 + v) });
    const n = 5, bolas = [[0, 3.42, 0, 0.95, 0.3]]; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + v * 0.7, R = 1.18 + 0.1 * Math.sin(i * 2.3 + v), y = 3.12 + 0.16 * Math.sin(i * 1.9 + v * 2); bolas.push([Math.cos(a) * R, y, Math.sin(a) * R, 0.86 + 0.08 * Math.cos(i * 3), 0.25]); }
    bolas.slice(1).forEach((q, i) => { if (!b.det && i % 2) return; b.galho([inc, 1.5, 0], [q[0] * 0.42 + inc * 0.5, 2.35, q[2] * 0.42], [q[0] * 0.9, q[1] - 0.08, q[2] * 0.9], 0.1, 0.035, { c: CASCA_S }); }); b.galho([inc, 1.5, 0], [inc * 0.4, 2.4, 0.1], [0, 3.3, 0], 0.11, 0.05, { c: CASCA_S });
    b.copa(bolas, { t: 'miuda', cores: F, dens: 3.4, tam: 0.78, centro: [0, 1.6, 0], esc: 0.7 }); if (v === 1 && b.det) b.flores(bolas, 34, 2, 0.2, ['#ffd23f', '#ffc21f'], { y0: 0.2 });
  },
  baoba(b, v, cor) { // tronco-garrafa com gomos e copa rala em tufos
    const F = verdes(cor, [['#6f8f38', '#86a146', '#5c7c30'], ['#7a9438', '#8fa648', '#668233'], ['#668a3a', '#7c9e48', '#567a34']][v]), casc = ['#b0947a', '#a88b76', '#b89c80'][v], N = b.det ? 9 : 5, H = 4.0, perf = t => 0.94 - 0.16 * Math.min(1, t * 6) + 0.1 * Math.sin(t * 3.1) * (v === 1 ? 1.2 : 0.7) - 0.36 * t ** 3, P = [], R = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([0.05 * Math.sin(t * 3 + v), -0.12 + t * (H + 0.12), 0.05 * Math.cos(t * 2 + v)]); R.push(perf(t)); }
    b.tubo(P, R, { c: casc, c2: '#a88b70', lados: b.det ? 18 : 9, ao: 1.1, ur: 5, vr: 0.5, tampa: 1, forma: (a, t) => 1 + 0.045 * Math.sin(a * 7 + v + Math.sin(t * 4)) + (1 - t) ** 5 * 0.1 * Math.sin(a * 4 + v) });
    const n = 6, bolas = []; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + v * 0.5, R2 = 1.12 + 0.12 * Math.sin(i * 2.7 + v), y = 4.95 + 0.25 * Math.sin(i * 1.7 + v); const x = Math.cos(a), z = Math.sin(a); b.galho([x * 0.3, 3.75, z * 0.3], [x * 0.72, 4.35, z * 0.72], [x * R2, y, z * R2], 0.21, 0.06, { c: casc }); if (b.det) b.galho([x * 0.72, 4.35, z * 0.72], [x * 0.9 + z * 0.2, 4.6, z * 0.9 - x * 0.2], [x * 1.15 + z * 0.48, 4.72, z * 1.15 - x * 0.48], 0.09, 0.03, { c: casc }); bolas.push([x * R2, y + 0.05, z * R2, 0.56, 0.3]); if (i % 2 === 0) bolas.push([x * 1.18 + z * 0.5, 4.82, z * 1.18 - x * 0.5, 0.38, 0.2]); }
    b.galho([0, 3.8, 0], [0.08, 4.5, 0.05], [0.05, 5.2, 0], 0.18, 0.05, { c: casc }); bolas.push([0.05, 5.32, 0, 0.6, 0.3]); b.copa(bolas, { t: 'oval', cores: F, dens: 4.6, tam: 0.58, centro: [0, 3.9, 0], esc: 0.9 });
    if (v !== 2) for (let i = 0; i < (b.det ? 7 : 3); i++) { const a = i * 2.4 + v, q = 1.05 + 0.15 * Math.sin(i), y = 4.45; if (v === 0) { b.tubo([[Math.cos(a) * q, y + 0.35, Math.sin(a) * q], [Math.cos(a) * q, y, Math.sin(a) * q]], [0.012, 0.012], { lados: 3, c: '#6b5a3a' }); b.bola(Math.cos(a) * q, y - 0.12, Math.sin(a) * q, 0.08, 0.14, 0.08, { t: 'liso', modo: 0, c: '#a08a4c', seg: 6, am: 0 }); } } if (v === 1 && b.det) b.flores(bolas, 18, 0, 0.24, ['#fffaf0'], { y0: -0.6 });
  },
  arvore_floresta(b, v, cor) { // árvore tropical: raízes em tábua, galhos fortes, copa cheia
    const F = verdes(cor, [['#3c8432', '#4f9a3c', '#2f702c'], ['#4a8c34', '#62a540', '#3a7530'], ['#2f7a3c', '#418f48', '#266634']][v]), N = b.det ? 7 : 3, P = [], R = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([0.12 * Math.sin(t * 2.6 + v * 2), -0.1 + t * 3.7, 0.1 * Math.sin(t * 3 + v)]); R.push(0.31 - 0.1 * t + 0.16 * Math.exp(-t * 16)); }
    b.tubo(P, R, { t: 'casca2', c: CASCA_F, c2: '#9a8264', lados: b.det ? 15 : 7, ao: 1.0, forma: (a, t) => 1 + Math.exp(-t * 9) * 0.5 * Math.max(0, Math.sin(a * 5 + v)) ** 3 });
    const T = P[N], bolas = [[[0, 5.3, 0, 1.25, 0.95], [1.02, 4.62, 0.3, 0.98, 0.74], [-0.92, 4.72, -0.42, 1.0, 0.78], [0.12, 4.55, -1.05, 0.9, 0.7], [-0.2, 4.5, 1.0, 0.95, 0.72], [0.55, 5.75, -0.35, 0.72, 0.55]], [[0.1, 5.15, 0.1, 1.35, 0.8], [1.1, 4.7, -0.4, 0.95, 0.62], [-1.05, 4.62, 0.3, 1.0, 0.68], [0.2, 4.5, 1.05, 0.95, 0.62], [-0.35, 4.75, -1.05, 0.9, 0.66], [-0.3, 5.75, 0.1, 0.8, 0.5]], [[0, 5.45, 0, 1.05, 0.95], [0.8, 4.85, 0.55, 0.95, 0.8], [-0.85, 4.95, 0.2, 0.92, 0.8], [0.1, 4.8, -0.9, 0.95, 0.8], [0.1, 6.0, 0.1, 0.72, 0.55], [0.75, 4.25, -0.6, 0.62, 0.45], [-0.7, 4.2, 0.75, 0.62, 0.45]]][v];
    bolas.forEach((q, i) => { if (!b.det && i > 3) return; b.galho([T[0] * (i % 2 ? 0.9 : 1), 3.0 + (i % 3) * 0.22, T[2]], [q[0] * 0.45 + T[0] * 0.5, 3.75, q[2] * 0.45], [q[0] * 0.85, q[1] - 0.15, q[2] * 0.85], 0.13, 0.05, { t: 'casca2', c: CASCA_F }); });
    b.copa(bolas, { t: 'larga', cores: F, dens: 4.4, tam: 0.95, centro: [0, 4.2, 0], esc: 0.85 });
    if (v === 0) for (let i = 0; i < (b.det ? 13 : 7); i++) { const q = bolas[i % 6], a = i * 2.4; b.fruta([q[0] + Math.cos(a) * q[3] * 0.93, q[1] - q[4] * 0.45, q[2] + Math.sin(a) * q[3] * 0.93], 0.085, i % 3 ? '#f08a24' : '#e8541f'); }
    if (v === 1) b.flores(bolas, b.det ? 95 : 36, 2, b.det ? 0.34 : 0.5, ['#ffd02e', '#ffc010', '#ffe05a'], { y0: -0.1 }); // ipê-amarelo
  },
  arvore_cipo(b, v, cor) { // tronco torcido, copa larga, cipós e bromélias
    const F = verdes(cor, [['#3f8038', '#54963f', '#33702f'], ['#4b8a3c', '#639f45', '#3b7634'], ['#377840', '#4a8f4a', '#2d6838']][v]), N = b.det ? 7 : 3, P = [], R = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([0.2 * Math.sin(t * 4 + v * 2) * t, -0.1 + t * 3.6, 0.18 * Math.sin(t * 3.4 + v) * t]); R.push(0.29 - 0.07 * t + 0.13 * Math.exp(-t * 14)); }
    b.tubo(P, R, { t: 'casca', c: '#84694c', c2: '#8f7656', lados: b.det ? 13 : 7, ao: 1.0, forma: (a, t) => 1 + 0.13 * Math.sin(a * 3 + t * 7) + Math.exp(-t * 8) * 0.25 * Math.max(0, Math.sin(a * 4 + v)) });
    const T = P[N], bolas = [[0, 4.98, 0, 1.3, 0.8]]; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + v * 0.6; bolas.push([Math.cos(a) * 1.18, 4.5 + 0.22 * Math.sin(i * 2.1 + v), Math.sin(a) * 1.18, 0.92 + 0.06 * Math.sin(i * 3 + v), 0.62]); } bolas.push([0.4 - v * 0.4, 5.55, 0.2, 0.75, 0.48]);
    bolas.forEach((q, i) => { if (!b.det && i > 3) return; b.galho([T[0], 2.9 + (i % 3) * 0.24, T[2]], [q[0] * 0.5 + T[0] * 0.5, 3.6, q[2] * 0.5], [q[0] * 0.88, q[1] - 0.1, q[2] * 0.88], 0.13, 0.05, { c: '#84694c' }); });
    b.copa(bolas, { t: 'oval', cores: F, dens: 4.2, tam: 0.84, centro: [0, 4.0, 0], esc: 0.75 });
    const nc = b.det ? 11 : 6, vc = lin(cor || '#5f9a38'); for (let i = 0; i < nc; i++) { const a = i * 6.283 / nc + v, q = 1.05 + 0.5 * ((i * 7) % 5) / 5, x = Math.cos(a) * q, z = Math.sin(a) * q, y0 = 4.35, L = 1.3 + 0.75 * ((i * 3) % 4) / 3, P2 = b.curva([[x, y0, z], [x + 0.08 * Math.sin(i), y0 - L * 0.5, z + 0.08 * Math.cos(i * 2)], [x + 0.03, y0 - L, z]], b.det ? 5 : 2);
      b.tubo(P2, P2.map(() => 0.02), { lados: 3, c: '#6f8a3c', vento: 0.25 }); if (b.det || i % 2) for (let k = 0; k < (b.det ? 5 : 2); k++) { const p = P2[Math.min(P2.length - 1, k + 1)]; b.cartao(V(p[0], p[1] + 0.05, p[2]), V(Math.cos(a), 0.15, Math.sin(a)), V(Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6).normalize(), b.det ? 0.32 : 0.5, 'oval', vc.map(q2 => q2 * (0.8 + 0.08 * k)), { vento: 0.12 + 0.05 * k }); } }
    if (b.det) { const c = b.curva([[-0.9, 4.2, 0.5], [0, 3.25, 0.75], [0.95, 4.25, 0.45]], 7); b.tubo(c, c.map(() => 0.028), { lados: 4, c: '#7a6a42', vento: 0.1 }); for (const [y, a] of [[2.0, 0.6 + v], [2.75, 3.4 + v]]) for (let i = 0; i < 7; i++) { const g = a + (i - 3) * 0.34; b.fita(V(Math.cos(a) * 0.2 + T[0] * 0.5, y, Math.sin(a) * 0.2 + T[2] * 0.5), V(Math.cos(g), 0, Math.sin(g)), 0.42, 0.07, 1.7, 'liso', lin('#5f9c46'), { ponta: i % 2 ? '#c9473d' : '#8fbf55', fino: 1, modo: 0, vento: 0.1 }); } if (v === 1) b.flores(bolas, 26, 0, 0.26, ['#ff8fb8', '#ff6f9f'], { y0: -0.5 }); }
  },
  arbusto(b, v, cor) {
    const F = verdes(cor, [['#4f9238', '#66a844', '#3e7a30'], ['#589a34', '#74b144', '#468230'], ['#3f8a44', '#55a052', '#33733a']][v]), B = [[[0, 0.62, 0, 0.6, 0.52], [0.42, 0.44, 0.22, 0.46, 0.4], [-0.38, 0.48, 0.26, 0.45, 0.42], [0.05, 0.42, -0.44, 0.48, 0.4]], [[0.1, 0.52, 0, 0.66, 0.46], [-0.45, 0.4, -0.12, 0.44, 0.36], [0.32, 0.4, 0.42, 0.42, 0.36], [-0.05, 0.86, -0.05, 0.4, 0.3]], [[-0.15, 0.7, 0.05, 0.5, 0.52], [0.35, 0.5, -0.1, 0.5, 0.46], [-0.1, 0.38, 0.45, 0.44, 0.34], [-0.42, 0.36, -0.3, 0.42, 0.34], [0.2, 1.0, 0, 0.32, 0.26]]][v];
    b.copa(B, { t: 'oval', cores: F, dens: 7.5, tam: 0.44, centro: [0, 0.15, 0], esc: 1.2, vento: 0.08 }); b.flores(B, b.det ? 20 : 11, v === 2 ? 1 : 0, b.det ? 0.21 : 0.27, [['#ff5f8f', '#ff7fa8'], ['#ffb02e', '#ff8a2a'], ['#ffffff', '#fff0c8']][v], { y0: 0.05, f: 1.12, vento: 0.08 });
  },
  arbusto_seco(b, v, cor) { // moita de galhos com folhas ralas e frutinhas
    const F = verdes(cor, [['#a39a52', '#b5a960', '#8a8748'], ['#9b9a4e', '#adab5c', '#808744'], ['#b09a58', '#c0a866', '#968650']][v]), n = b.det ? 13 : 6, B = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + v, R = 0.32 + 0.4 * ((i * 5) % 7) / 7, h = 0.62 + 0.36 * ((i * 3) % 5) / 5, x = Math.cos(a) * R, z = Math.sin(a) * R; b.galho([x * 0.12, 0, z * 0.12], [x * 0.42, h * 0.55, z * 0.42], [x, h, z], 0.032, 0.01, { c: '#8b7154', lados: b.det ? 4 : 3, vento: 0.05 }); B.push([x, h, z]); if (b.det) b.galho([x * 0.42, h * 0.55, z * 0.42], [x * 0.5 + z * 0.15, h * 0.7, z * 0.5 - x * 0.15], [x * 0.6 + z * 0.5, h * 0.8, z * 0.6 - x * 0.5], 0.016, 0.006, { c: '#8b7154', lados: 3 }); }
    b.bola(0, 0.58, 0, 0.4, 0.2, 0.4, { t: 'miuda', c: F[2], esc: 1.2, seg: b.det ? 9 : 6 }); const cs = F.map(lin); B.forEach((p, i) => { for (let k = 0; k < (b.det ? 4 : 2); k++) { const q = V(p[0] * b.rr(0.6, 1.08), p[1] * b.rr(0.72, 1.08), p[2] * b.rr(0.6, 1.08)), nn = V(q.x, 0.7, q.z).normalize(), f = b.rr(0.8, 1.12); b.cartao(q, V(q.x + b.rr(-0.5, 0.5), 0.5, q.z + b.rr(-0.5, 0.5)), nn, b.det ? 0.36 : 0.56, 'miuda', cs[(i + k) % 3].map(w => w * f), { vento: 0.1 }); } });
    if (v !== 1 && b.det) for (let i = 0; i < 9; i++) { const p = B[(i * 3) % n]; b.fruta([p[0] * 0.95 + 0.05, p[1] * 0.9, p[2] * 0.95], 0.03, v ? '#e8b030' : '#d6452f'); }
  },
  capim_alto(b, v, cor) { // touceira de lâminas curvas com espigas
    const F = cor ? verdes(cor) : [['#8f9a3e', '#d3bd62'], ['#9aa046', '#dcc56c'], ['#a39c48', '#cfae58']][v], n = b.det ? 46 : 20; for (let i = 0; i < n; i++) { const a = i * 2.39996, R = 0.42 * Math.sqrt((i + 0.5) / n), h = b.rr(0.62, 1.0) * (1 - R * 0.35); b.lamina(Math.cos(a) * R, Math.sin(a) * R, a + b.rr(-0.5, 0.5), h, b.det ? 0.05 : 0.085, 0.12 + R * 0.75 + b.rr(0, 0.1), F[0], F[F.length - 1]); }
    for (let i = 0; i < (b.det ? 11 : 5); i++) { const a = i * 2.4 + v, R = 0.05 + 0.24 * ((i * 3) % 5) / 5, h = b.rr(0.92, 1.12), x = Math.cos(a) * R, z = Math.sin(a) * R, dx = Math.cos(a) * 0.16, dz = Math.sin(a) * 0.16; b.tubo([[x, 0.2, z], [x + dx * 0.4, h * 0.7, z + dz * 0.4], [x + dx, h, z + dz]], [0.008, 0.007, 0.006], { t: 'liso', lados: 3, c: '#b9a452', vento: 0.5 }); b.tubo([[x + dx * 0.8, h - 0.05, z + dz * 0.8], [x + dx * 1.15, h + 0.09, z + dz * 1.15], [x + dx * 1.7, h + 0.2, z + dz * 1.7]], [0.014, 0.036, 0.004], { t: 'liso', lados: b.det ? 5 : 3, c: ['#e6cf86', '#d9b765', '#c99b58'][v], vento: 0.85 }); }
  },
  samambaia(b, v, cor) {
    const F = verdes(cor, [['#4f9a3c', '#66b048'], ['#5aa53a', '#78bd4c'], ['#3f8f48', '#58a85a']][v]).map(lin), n = b.det ? 13 : 8; for (let i = 0; i < n; i++) { const a = i * 2.39996 + v, dentro = i >= n * 0.62, L = dentro ? b.rr(0.62, 0.8) : b.rr(0.86, 1.05); b.fita(V(Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05), V(Math.cos(a), 0, Math.sin(a)), L, 0.34 + 0.06 * v, dentro ? 1.1 : 1.75, 'fronde', F[i % 2].map(q => q * b.rr(0.9, 1.1)), { el: dentro ? 1.42 : 1.12, vento: 0.35 }); }
    if (b.det) for (let i = 0; i < 3; i++) { const a = i * 2.1 + v, P = []; for (let k = 0; k <= 7; k++) { const t = k / 7; P.push([Math.cos(a) * (0.05 + 0.07 * Math.sin(t * 5) * (1 - t)), 0.42 * Math.min(1, t * 1.5) + 0.05 * Math.cos(t * 6), Math.sin(a) * (0.05 + 0.07 * Math.sin(t * 5) * (1 - t))]); } b.tubo(P, P.map((_, k) => 0.016 - k * 0.001), { t: 'liso', lados: 4, c: '#8fc257', vento: 0.1 }); }
  },
  // ---------- enfeites automáticos (só desenho) ----------
  pedras(b, v) { const c = ['#a89c88', '#9c958a', '#b3a184'][v], L = [[[0, 0.02, 0, 0.42, 0.24, 0.34], [0.42, 0, 0.2, 0.22, 0.13, 0.2], [-0.3, 0, 0.34, 0.16, 0.1, 0.15]], [[0, 0.03, 0, 0.34, 0.27, 0.36], [-0.36, 0, 0.1, 0.24, 0.15, 0.22]], [[0, 0.01, 0, 0.5, 0.17, 0.3], [0.3, 0.02, -0.26, 0.26, 0.2, 0.22], [0.5, 0, 0.18, 0.12, 0.08, 0.12]]][v]; for (const p of L) b.bola(p[0], p[1], p[2], p[3], p[4], p[5], { t: 'rocha', modo: 0, c, am: 0.13, seg: b.det ? 9 : 6, esc: 0.7, ao: 0.45, topo: '#c9bfa6' }); },
  pedras_musgo(b, v) { const L = [[[0, 0.02, 0, 0.4, 0.24, 0.34], [0.4, 0, 0.18, 0.2, 0.13, 0.2]], [[0, 0.03, 0, 0.34, 0.26, 0.36], [-0.36, 0, 0.1, 0.24, 0.14, 0.22]], [[0, 0.01, 0, 0.48, 0.17, 0.3], [0.3, 0.02, -0.26, 0.24, 0.19, 0.22]]][v]; for (const p of L) b.bola(p[0], p[1], p[2], p[3], p[4], p[5], { t: 'rocha', modo: 0, c: '#8b8878', am: 0.13, seg: b.det ? 9 : 6, esc: 0.7, ao: 0.45, topo: '#6f9a45' }); },
  flores(b, v) { const cs = [['#ffd23f', '#fff2c0'], ['#ff8f5a', '#ffc14a'], ['#ffffff', '#c9a6ff']][v], n = b.det ? 12 : 7; for (let i = 0; i < n; i++) { const a = i * 2.4 + v, R = 0.44 * Math.sqrt((i + 0.5) / n), h = b.rr(0.14, 0.27), x = Math.cos(a) * R, z = Math.sin(a) * R; if (b.det) b.lamina(x, z, a, h, 0.018, 0.02, '#6f9a3c', '#7fab48'); b.lamina(x + 0.03, z, a + 1.5, h * 0.8, 0.035, 0.09, '#6f9a3c', '#93b552'); b.cartao(V(x, h + 0.01, z), V(b.rr(-0.3, 0.3), 1, b.rr(0, 0.55)), V(0, 1, 0), b.det ? 0.13 : 0.19, 'flores', lin(cs[i % 2]), { uv: [0.254, 0.004, 0.496, 0.246], vento: 0.15 }); } },
  cogumelos(b, v) { const cs = ['#d8452f', '#e08a34', '#c9a06a'][v], n = [5, 4, 6][v]; for (let i = 0; i < n; i++) { const a = i * 2.4 + v, R = 0.05 + 0.1 * i / n * 2, s = b.rr(0.6, 1.1) * (i ? 0.8 : 1.15), x = Math.cos(a) * R, z = Math.sin(a) * R; b.tubo([[x, -0.02, z], [x + 0.01, 0.16 * s, z]], [0.035 * s, 0.024 * s], { t: 'liso', lados: b.det ? 6 : 4, c: '#f3e8d0' }); b.bola(x + 0.01, 0.155 * s, z, 0.1 * s, 0.075 * s, 0.1 * s, { t: 'liso', modo: 0, c: cs, seg: b.det ? 9 : 6, am: 0, ao: 0.5, chao: 0.14 * s }); if (v === 0 && b.det && i < 3) for (let k = 0; k < 4; k++) { const g = k * 1.4; b.bola(x + 0.01 + Math.cos(g) * 0.055 * s, 0.215 * s - (k % 2) * 0.014 * s, z + Math.sin(g) * 0.055 * s, 0.014 * s, 0.01 * s, 0.014 * s, { t: 'liso', modo: 0, c: '#fff6e6', seg: 4, am: 0 }); } } },
  tronco(b, v) { const L = [1.5, 1.2, 1.7][v] / 2, N = b.det ? 5 : 2, P = [], R = []; for (let i = 0; i <= N; i++) { const t = i / N; P.push([-L + 2 * L * t, 0.15 + 0.03 * Math.sin(t * 3), 0.06 * Math.sin(t * 2.6 + v)]); R.push(0.2 - 0.045 * t); } b.tubo(P, R, { t: 'casca', c: '#80664a', lados: b.det ? 11 : 6, forma: a => 1 + 0.06 * Math.sin(a * 4) }); for (const [i, s] of [[0, -1], [N, 1]]) { const p = P[i], c = b.v(V(p[0] + s * 0.004, p[1], p[2]), V(s, 0, 0), 0.5, 0.5, lin('#e0c391'), 'liso'), k = b.det ? 11 : 6, a0 = b.n; for (let j = 0; j <= k; j++) { const a = j / k * 6.283; b.v(V(p[0] + s * 0.004, p[1] + Math.cos(a) * R[i], p[2] + Math.sin(a) * R[i]), V(s, 0, 0), 0.5, 0.5, lin('#b98f5c'), 'liso'); } for (let j = 0; j < k; j++) b.fech.push(c, a0 + j, a0 + j + 1); }
    for (let i = 0; i < (b.det ? 4 : 2); i++) b.bola(-L * 0.6 + i * L * 0.42, 0.29, 0.02 * i - 0.04, 0.26, 0.075, 0.13, { t: 'oval', modo: 0, c: '#6f9c42', seg: 7, am: 0.1, ao: 0.7 }); b.galho([L * 0.25, 0.28, 0], [L * 0.32, 0.4, 0.1], [L * 0.45, 0.47, 0.22], 0.05, 0.025, { c: '#80664a' }); if (b.det) for (let i = 0; i < 3; i++) b.bola(-L * 0.3 + i * 0.13, 0.2 - i * 0.03, 0.2, 0.09, 0.025, 0.08, { t: 'liso', modo: 0, c: i % 2 ? '#e8b46a' : '#d99a4e', seg: 7, am: 0 }); },
  taboa(b, v) { const n = b.det ? 20 : 10; for (let i = 0; i < n; i++) { const a = i * 2.4 + v, R = 0.34 * Math.sqrt((i + 0.5) / n); b.lamina(Math.cos(a) * R, Math.sin(a) * R, a, b.rr(0.75, 1.15), b.det ? 0.045 : 0.075, 0.1 + R * 0.4, '#5c8f3c', '#a3bd5c', -0.35); } for (let i = 0; i < (b.det ? 5 : 3); i++) { const a = i * 2.2 + v, R = 0.08 + 0.05 * i, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 0.72 + 0.12 * ((i * 2) % 3); b.tubo([[x, -0.4, z], [x * 1.3, h + 0.34, z * 1.3]], [0.011, 0.007], { t: 'liso', lados: 3, c: '#8ba24a', vento: 0.25 }); b.tubo([[x * 1.2, h, z * 1.2], [x * 1.21, h + 0.03, z * 1.21], [x * 1.25, h + 0.2, z * 1.25], [x * 1.26, h + 0.23, z * 1.26]], [0.008, 0.034, 0.034, 0.008], { t: 'liso', lados: b.det ? 7 : 4, c: '#7a4a28', vento: 0.25 }); } },
  regia(b, v) { const L = [[[0, 0, 0.42], [0.62, 0.3, 0.28], [-0.35, 0.58, 0.24]], [[0, 0, 0.36], [-0.55, -0.25, 0.3]], [[0, 0, 0.46], [0.55, -0.42, 0.22], [0.5, 0.42, 0.26]]][v]; L.forEach(([x, z, r], i) => { const k = b.n, g = i * 2 + v, c = lin(['#5fa045', '#73b04c', '#4f9448'][i % 3]); [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([X, Z, u, w]) => b.v(V(x + (X * Math.cos(g) - Z * Math.sin(g)) * r, 0.012 + i * 0.004, z + (X * Math.sin(g) + Z * Math.cos(g)) * r), V(0, 1, 0), u, w, c, 'agua', 1)); b.cart.push(k, k + 2, k + 1, k, k + 3, k + 2); }); const c = lin(['#ff9fc6', '#ffffff', '#ffd6ea'][v]), uv = [0.754, 0.004, 0.996, 0.246]; b.cartao(V(L[0][0] + 0.12, 0.05, L[0][1] + 0.08), V(0, 1, 0.12), V(0, 1, 0), 0.32, 'flores', c, { uv }); b.cartao(V(L[0][0] + 0.12, 0.1, L[0][1] + 0.08), V(0, 1, 0.12), V(0, 1, 0), 0.2, 'flores', c.map(q => Math.min(1, q * 1.15)), { uv }); },
};
export const ENFEITES = ['pedras', 'pedras_musgo', 'flores', 'cogumelos', 'tronco', 'taboa', 'regia'];
export const FORMATOS = 3;
export function malhaPlanta(tipo, v, cor, det) { const b = new Broto(det, 101 + v * 977 + tipo.length * 53); (PLANTAS[tipo] || PLANTAS.arbusto)(b, v, cor); return b.geometria(); }

// guarda textura, material e malhas (uma vez por perfil)
export function preparaNatureza(kit, leve, max) {
  if (kit.natureza) return kit.natureza; const tex = texturaNat(max ? 512 : 256), P = kit.natureza = { tex, leve, mat: materialNat(tex, !leve), geos: new Map() };
  P.geo = (tipo, v, cor, det) => { const k = [tipo, v, cor || '', det ? 'p' : 'l'].join('|'); if (!P.geos.has(k)) P.geos.set(k, malhaPlanta(tipo, v, cor, det)); return P.geos.get(k); };
  P.dispose = () => { tex.dispose(); P.mat.dispose(); for (const g of P.geos.values()) { g.userData.sombra?.dispose(); g.dispose(); } kit.natureza = null; }; return P;
}
