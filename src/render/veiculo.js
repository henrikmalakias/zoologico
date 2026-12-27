// 1.8.7f: veículo de captura no estilo safári dos prédios (madeira, lona creme, verde). Mesmas medidas do antigo: comprimento, largura,
// altura e posição da carroceria. Uma peça só com cor por vértice + vidro + rodas (que giram); 2 a 3 vezes menos chamadas de desenho.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { luzCeu } from './ultra.js';
const cache = new Map();
export const fosco = (kit, o = {}) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }); if (kit.ultra) { m.onBeforeCompile = luzCeu; m.customProgramCacheKey = () => 'veicCeu'; } return m; };
export class Pecas {
  constructor() { this.g = []; }
  poe(geo, cor, x, y, z, rot) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))).setPosition(x, y, z); geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(m); geo.deleteAttribute('uv'); const c = new THREE.Color(cor), n = geo.attributes.position.count, a = new Float32Array(n * 3), p = geo.attributes.position; for (let i = 0; i < n; i++) { const k = 0.8 + 0.2 * Math.min(1, Math.max(0, p.getY(i) / 0.9)); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.g.push(geo); return this; }
  caixa(w, h, d, cor, x, y, z, rot, r = 0.04) { return this.poe(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), cor, x, y, z, rot); }
  cil(a, b, h, cor, x, y, z, rot, n = 12) { return this.poe(new THREE.CylinderGeometry(a, b, h, n), cor, x, y, z, rot); }
  bola(r, cor, x, y, z, e = [1, 1, 1]) { const g = new THREE.SphereGeometry(r, 10, 7); g.scale(...e); return this.poe(g, cor, x, y, z); }
  tudo() { const g = mergeGeometries(this.g, false); this.g.forEach(q => q.dispose()); return g; }
}
function desenho(big) {
  const L = big ? 5.6 : 3.6, W = big ? 1.6 : 1.4, V = '#3f7a45', V2 = '#2f5f36', M = '#a9713d', M2 = '#8a5a2f', CR = '#f0e2bd', E = '#2a2c2e', F = '#4a4f52', D = '#e0a93a', p = new Pecas(), cz = L / 2 - (big ? 1.0 : 0.85), cl = big ? 1.75 : 1.45, H = Math.PI / 2;
  // chassi, para-lamas e cabine arredondada em dois tons
  p.caixa(W * 0.8, 0.16, L - 0.1, E, 0, 0.55, 0); p.caixa(W - 0.04, 0.42, cl, V, 0, 0.86, cz, 0, 0.12); p.caixa(W - 0.1, 0.62, cl * 0.72, CR, 0, 1.42, cz - cl * 0.12, 0, 0.12); p.caixa(W + 0.02, 0.09, cl * 0.86, V2, 0, 1.76, cz - cl * 0.1, 0, 0.04); p.caixa(W - 0.14, 0.2, cl * 0.42, V, 0, 1.12, cz + cl * 0.27, [0.12, 0, 0], 0.08);
  p.caixa(W + 0.03, 0.07, cl * 0.98, D, 0, 0.98, cz, 0, 0.02);
  for (const z of [L / 2 - 0.8, -L / 2 + 0.8].concat(big ? [-L / 2 + 1.9] : [])) for (const s of [-1, 1]) p.poe(new THREE.TorusGeometry(0.5, 0.055, 6, 12, Math.PI).rotateY(H), V2, s * (W / 2 + 0.03), 0.44, z);
  // frente: grade, faróis (a luz é outra peça), quebra-mato, estepe e bagageiro no teto
  p.caixa(W * 0.5, 0.2, 0.05, E, 0, 0.86, L / 2 - 0.1, 0, 0.02); for (let i = -2; i <= 2; i++) p.caixa(0.035, 0.18, 0.03, CR, i * W * 0.085, 0.86, L / 2 - 0.07, 0, 0.01);
  for (const s of [-1, 1]) { p.cil(0.13, 0.13, 0.07, D, s * W * 0.36, 0.9, L / 2 - 0.09, [H, 0, 0]); p.cil(0.028, 0.028, 0.52, F, s * W * 0.27, 0.8, L / 2 + 0.03); p.caixa(0.09, 0.17, 0.13, E, s * (W / 2 + 0.07), 1.42, cz + cl * 0.22, 0, 0.03); }
  p.cil(0.03, 0.03, W * 0.82, F, 0, 1.04, L / 2 + 0.03, [0, 0, H]); p.cil(0.03, 0.03, W * 0.82, F, 0, 0.72, L / 2 + 0.03, [0, 0, H]); p.caixa(W, 0.13, 0.14, F, 0, 0.55, L / 2 - 0.02, 0, 0.04);
  p.poe(new THREE.TorusGeometry(0.24, 0.095, 8, 16).rotateX(H), E, 0, 1.88, cz - cl * 0.1); p.cil(0.12, 0.12, 0.08, D, 0, 1.87, cz - cl * 0.1); for (const s of [-1, 1]) p.cil(0.018, 0.018, cl * 0.74, F, s * W * 0.42, 1.86, cz - cl * 0.1, [H, 0, 0], 6);
  // patinha nas portas
  for (const s of [-1, 1]) { const x = s * (W / 2 - 0.02), z = cz - cl * 0.12; p.cil(0.15, 0.15, 0.03, CR, x, 0.86, z, [0, 0, H], 16); const q = x + s * 0.018; p.bola(0.055, V2, q, 0.835, z, [0.3, 0.85, 1.1]); for (const [a, b] of [[-0.075, 0.035], [-0.027, 0.075], [0.027, 0.075], [0.075, 0.035]]) p.bola(0.025, V2, q, 0.845 + b, z + a, [0.4, 1.2, 0.9]); }
  // carroceria: assoalho e laterais de tábuas, palha, grade com cantoneiras e arco de lona enrolada
  const bL = L - (big ? 2.1 : 1.8), bZ = -L / 2 + bL / 2 + 0.05, cH = big ? 2.4 : 1.2, n = Math.round(bL / 0.36);
  p.caixa(W, 0.12, bL, M2, 0, 0.94, bZ, 0, 0.02); for (let i = 0; i < 9; i++) p.caixa(0.3, 0.05, 0.22, i % 2 ? '#e2bf5a' : '#d1a844', Math.sin(i * 2.4) * W * 0.3, 1.01, bZ + ((i + 0.5) / 9 - 0.5) * bL * 0.88, [0, i * 1.7, 0.06], 0.03);
  for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) p.caixa(0.06, 0.17, bL, k ? M : M2, s * (W / 2 - 0.03), 1.1 + k * 0.185, bZ, 0, 0.02); for (let i = 0; i <= n; i++) p.cil(0.024, 0.024, cH - 0.3, F, s * (W / 2 - 0.05), 1.32 + (cH - 0.34) / 2, bZ - bL / 2 + bL * i / n, null, 6); for (const y of [1.0 + cH, 1.0 + cH * 0.62]) p.cil(0.035, 0.035, bL, y > 1.9 && big ? D : D, s * (W / 2 - 0.05), y, bZ, [H, 0, 0], 8); for (const z of [-1, 1]) p.caixa(0.1, cH + 0.1, 0.1, M, s * (W / 2 - 0.05), 1.0 + cH / 2, bZ + z * (bL / 2 - 0.05), 0, 0.02); }
  for (const z of [-1, 1]) { p.cil(0.035, 0.035, W - 0.1, D, 0, 1.0 + cH, bZ + z * (bL / 2 - 0.05), [0, 0, H], 8); for (let k = 0; k < 2; k++) p.caixa(W - 0.1, 0.17, 0.06, k ? M : M2, 0, 1.1 + k * 0.185, bZ + z * (bL / 2 - 0.03), 0, 0.02); }
  p.cil(0.085, 0.085, W - 0.06, CR, 0, 1.02 + cH, bZ + bL / 2 - 0.14, [0, 0, H], 10); for (const x of [-0.45, 0, 0.45]) p.cil(0.093, 0.093, 0.05, V2, x * W * 0.8, 1.02 + cH, bZ + bL / 2 - 0.14, [0, 0, H], 10);
  for (const s of [-1, 1]) p.caixa(0.12, 0.08, 0.04, '#d8402f', s * W * 0.4, 0.8, -L / 2 + 0.02, 0, 0.02);
  const v = new Pecas(); v.caixa(W - 0.24, 0.36, 0.04, '#9fd3e6', 0, 1.45, cz + cl * 0.245, [-0.06, 0, 0], 0.015); for (const s of [-1, 1]) v.caixa(0.04, 0.34, cl * 0.5, '#9fd3e6', s * (W / 2 - 0.045), 1.45, cz - cl * 0.12, 0, 0.015);
  const f = new Pecas(); for (const s of [-1, 1]) f.bola(0.1, '#ffffff', s * W * 0.36, 0.9, L / 2 - 0.05, [1, 1, 0.45]);
  const r = new Pecas(); r.cil(0.42, 0.42, 0.26, E, 0, 0, 0, [0, 0, H], 18); r.cil(0.43, 0.43, 0.1, '#3a3d40', 0, 0, 0, [0, 0, H], 18); r.cil(0.24, 0.24, 0.28, CR, 0, 0, 0, [0, 0, H], 14); for (let i = 0; i < 5; i++) r.bola(0.035, D, 0.14, Math.cos(i * 1.257) * 0.14, Math.sin(i * 1.257) * 0.14).bola(0.035, D, -0.14, Math.cos(i * 1.257) * 0.14, Math.sin(i * 1.257) * 0.14);
  return { corpo: p.tudo(), vidro: v.tudo(), farol: f.tudo(), roda: r.tudo(), L, W, bL, bZ, wz: [L / 2 - 0.8, -L / 2 + 0.8].concat(big ? [-L / 2 + 1.9] : []) };
}
export function veiculo(kit, kind) {
  const big = kind === 'caminhao', D = cache.get(kind) || cache.set(kind, desenho(big)).get(kind), g = new THREE.Group(), M = kit.veic ||= { c: fosco(kit, { color: '#d8d4cc' }), v: fosco(kit, { transparent: true, opacity: 0.75 }) };
  const add = (geo, m, s = true) => { const o = new THREE.Mesh(geo, m); o.castShadow = s; o.receiveShadow = true; g.add(o); return o; };
  add(D.corpo, M.c); add(D.vidro, M.v, false); if (kit.lamp) add(D.farol, kit.lamp, false); const wheels = []; for (const z of D.wz) for (const s of [-1, 1]) { const w = add(D.roda, M.c); w.position.set(s * (D.W / 2 - 0.02), 0.42, z); wheels.push(w); }
  g.userData = { wheels, bedY: 1.02, bedZ: D.bZ, kind, L: D.L }; return g;
}
