// 1.8.7f: ferramentas da equipe, maiores e coloridas para mostrar o serviço de longe. Uma peça só, cor por vértice.
// userData.pega = onde cada mão segura (no espaço da ferramenta): D = direita, E = esquerda.
import * as THREE from 'three';
import { Pecas, fosco } from './veiculo.js';
const cache = new Map(), H = Math.PI / 2;
const DES = {
  // origem na ponta de baixo, cabo para cima
  vassoura: p => { p.cil(0.017, 0.017, 1.36, '#c08a4a', 0, 0.8, 0, null, 8); p.cil(0.024, 0.024, 0.12, '#2f66b3', 0, 1.42, 0, null, 8); p.cil(0.045, 0.085, 0.1, '#2f66b3', 0, 0.2, 0, null, 10); for (let i = -4; i <= 4; i++) p.caixa(0.032, 0.2, 0.07, i % 2 ? '#e6c25a' : '#d3a93f', i * 0.036, 0.09, 0, [0, 0, -i * 0.05], 0.008); return { D: [0, 1.22, 0], E: [0, 0.82, 0] }; },
  balde: p => { p.cil(0.17, 0.125, 0.26, '#e8772e', 0, -0.13, 0, null, 16); p.poe(new THREE.TorusGeometry(0.17, 0.013, 6, 18).rotateX(H), '#ffd36a', 0, 0, 0); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.035 + (i % 4) * 0.03; if (i % 3 === 0) p.bola(0.045, '#e5533a', Math.cos(a) * r, 0.0, Math.sin(a) * r); else if (i % 3 === 1) p.cil(0.022, 0.012, 0.14, '#ff9a2e', Math.cos(a) * r, 0.02, Math.sin(a) * r, [0.6, a, 0.4], 7); else p.bola(0.05, '#7fb83a', Math.cos(a) * r, 0.0, Math.sin(a) * r, [1, 0.7, 1]); } p.poe(new THREE.TorusGeometry(0.17, 0.008, 5, 16, Math.PI), '#d8d8d2', 0, 0, 0); return { D: [0.165, -0.03, 0], E: [-0.165, -0.03, 0], alca: [0, 0.17, 0] }; },
  baldeAgua: p => { p.cil(0.17, 0.125, 0.26, '#2f7fd0', 0, -0.13, 0, null, 16); p.poe(new THREE.TorusGeometry(0.17, 0.013, 6, 18).rotateX(H), '#e9f4ff', 0, 0, 0); p.cil(0.155, 0.155, 0.01, '#8fd3f5', 0, -0.02, 0, null, 16); p.poe(new THREE.TorusGeometry(0.17, 0.008, 5, 16, Math.PI), '#d8d8d2', 0, 0, 0); return { D: [0.165, -0.03, 0], E: [-0.165, -0.03, 0], alca: [0, 0.17, 0] }; },
  // cabo ao longo de +y, cabeça em cima
  martelo: p => { p.cil(0.017, 0.02, 0.34, '#d2402f', 0, 0.12, 0, null, 8); p.caixa(0.07, 0.07, 0.16, '#8f979d', 0, 0.31, 0.01, 0, 0.012); p.cil(0.04, 0.04, 0.05, '#aab2b8', 0, 0.31, 0.1, [H, 0, 0], 10); return { D: [0, 0, 0] }; },
  // bico para +z
  macarico: p => { p.cil(0.02, 0.026, 0.26, '#b8862e', 0, 0.02, 0.14, [H + 0.25, 0, 0], 8); p.cil(0.012, 0.018, 0.1, '#5a6166', 0, -0.03, 0.31, [H + 0.25, 0, 0], 8); p.cil(0.055, 0.055, 0.2, '#2f7fd0', 0, -0.12, -0.02, null, 12); p.bola(0.055, '#2f7fd0', 0, -0.02, -0.02, [1, 0.5, 1]); return { D: [0, 0.02, 0.02] }; },
  // cano para +z, coronha para trás
  dardo: p => { p.caixa(0.05, 0.12, 0.24, '#8a5a2f', 0, -0.03, -0.14, [0.12, 0, 0], 0.02); p.caixa(0.055, 0.08, 0.26, '#2f8f89', 0, 0.0, 0.1, 0, 0.02); p.cil(0.018, 0.02, 0.52, '#4a5257', 0, 0.02, 0.46, [H, 0, 0], 8); p.cil(0.028, 0.028, 0.07, '#ff8a2a', 0, 0.02, 0.72, [H, 0, 0], 8); p.caixa(0.03, 0.035, 0.14, '#2a2c2e', 0, 0.07, 0.1, 0, 0.01); p.caixa(0.035, 0.1, 0.045, '#8a5a2f', 0, -0.08, 0.02, [0.3, 0, 0], 0.01); return { D: [0, -0.07, 0.02], E: [0, -0.03, 0.34] }; },
  // alça em cima
  maleta: p => { p.caixa(0.4, 0.27, 0.15, '#f6f6f2', 0, -0.17, 0, 0, 0.03); p.caixa(0.41, 0.03, 0.155, '#3aa655', 0, -0.13, 0, 0, 0.01); for (const s of [-1, 1]) { p.caixa(0.12, 0.036, 0.012, '#3aa655', 0, -0.21, s * 0.077, 0, 0.004); p.caixa(0.036, 0.12, 0.012, '#3aa655', 0, -0.21, s * 0.077, 0, 0.004); } p.poe(new THREE.TorusGeometry(0.06, 0.014, 6, 12, Math.PI), '#4a5257', 0, -0.035, 0); return { D: [0, 0.03, 0], alca: [0, 0.03, 0] }; },
};
export function ferramenta(kit, tipo) {
  let c = cache.get(tipo); if (!c) { const p = new Pecas(), pega = DES[tipo]?.(p) || {}; c = { g: p.g.length ? p.tudo() : new THREE.BufferGeometry(), pega }; cache.set(tipo, c); } const M = kit.ferr ||= fosco(kit, { color: '#d8d4cc' }), g = new THREE.Group(), m = new THREE.Mesh(c.g, M); m.castShadow = true; m.receiveShadow = true; g.add(m); g.userData.pega = c.pega; return g;
}
