// 1.7.3: desenho da rua da frente — muro com o portão, calçadas, asfalto com faixas, faixa de pedestres, ponto de ônibus,
// postes, o ônibus (estado na simulação), carros passando e carros parados nos estacionamentos.
import * as THREE from 'three';
import { RUA, TILE, HALF, MAP } from '../sim/grid.js';
import { buildCar, buildBus, labelCanvas } from './models.js';
import { grupoPredio, Malha } from './predios.js';
import { FAIXA_OESTE_Z, FAIXA_LESTE_Z, vagaPos, estacionamentos } from '../sim/rua.js';

const zRow = y => y * TILE - HALF;             // borda norte da linha y
const xCol = x => x * TILE - HALF;
const CORES = ['#c62828', '#1565c0', '#f5f5f5', '#424242', '#2e7d32', '#f9a825', '#6d4c41', '#90a4ae'];

export class RuaView {
  constructor(kit, scene) {
    this.kit = kit; this.g = new THREE.Group(); scene.add(this.g);
    this.static = this.buildStatic(); this.g.add(this.static);
    this.bus = buildBus(kit); this.bus.visible = false; this.g.add(this.bus);
    this.traffic = []; for (let i = 0; i < 5; i++) { const c = buildCar(kit, CORES[i % CORES.length]); this.g.add(c); this.traffic.push({ o: c, lane: i % 2, off: i * 37 + (i % 2) * 11, v: 8 + (i % 3) }); }
    this.parked = []; this.t = 0;
  }
  // 1.8.7e: chão da rua numa malha só; muro, pilares, ponto e postes entram em cópias (cenario.js), com malha de perto e de longe
  buildStatic() {
    const k = this.kit, g = new THREE.Group(), L = MAP * TILE + 80, M = new Malha(false), S = { seco: 1 }, zr0 = zRow(RUA.rua[0]), zr1 = zRow(RUA.rua[1] + 1);
    M.cx(0, 0.03, (zr0 + zr1) / 2, L, 0.06, zr1 - zr0, { c: '#4a4d50', ...S });
    for (const [a, b] of [RUA.calcN, RUA.calcS]) { const z0 = zRow(a), z1 = zRow(b + 1); M.cx(0, 0.08, (z0 + z1) / 2, L, 0.16, z1 - z0, { t: 'pedra', c: '#d8c8a8', esc: 0.55, ...S }); M.cx(0, 0.1, a === RUA.calcN[0] ? z1 - 0.12 : z0 + 0.12, L, 0.22, 0.24, { t: 'pedra', c: '#a8977c', ...S }); }
    const zm = zRow(RUA.rua[0] + 2), xp0 = xCol(RUA.portao[0]), xp1 = xCol(RUA.portao[1] + 1), risco = (x, z, w, d, c) => M.cx(x, 0.065, z, w, 0.02, d, { c, ...S }); for (const dz of [-0.12, 0.12]) risco(0, zm + dz, L, 0.1, '#f2c230');
    for (let x = -L / 2; x < L / 2; x += 6) for (const z of [zr0 + 0.4, zr1 - 0.4]) risco(x + 1.5, z, 3, 0.12, '#f1f1ec'); for (let z = zr0 + 0.5; z < zr1 - 0.3; z += 0.9) risco((xp0 + xp1) / 2, z, xp1 - xp0, 0.45, '#f1f1ec');
    const chao = new THREE.Mesh(M.geometria(), k.predios.mats[0]); chao.receiveShadow = !k.predios.leve; chao.renderOrder = 1; chao.raycast = () => {}; g.add(chao);
    const zw = zRow(RUA.muro) + TILE / 2, its = [], it = (tipo, x, z, ry = 0, v = 0, r = 2.6, y = 0, mt = 'c0', som = 1) => its.push({ mt, tipo, v, est: 0, m: new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z), x, y, z, r, som });
    let n = 0; for (const [x0, x1] of [[-L / 2 + 40, xp0], [xp1, L / 2 - 40]]) { const q = Math.max(1, Math.round((x1 - x0) / 4)), w = (x1 - x0) / q; for (let i = 0; i < q; i++) { const x = x0 + (i + 0.5) * w, v = [0, 1, 0, 2][n++ % 4]; its.push({ mt: 'c0', tipo: 'muro_rua', v, est: 0, m: new THREE.Matrix4().makeScale(w / 4, 1, 1).setPosition(x, 0, zw), x, y: 0, z: zw, r: 2.6, som: 1 }); }
      for (let i = 0; i <= q; i += 2) { const x = x0 + Math.min(i, q) * w; it('muro_rua_pilar', x, zw); it('arbusto', x, zw, n + i, i % 3, 0.7, 3.4, 'n', 0); its[its.length - 1].m.scale(new THREE.Vector3(0.42, 0.42, 0.42)); } }
    const px = xCol(RUA.ponto[0]) + 1, pz = zRow(RUA.ponto[1]) + 0.6; it('ponto', px, pz, 0, 0, 3);
    for (let x = -HALF + 6; x < HALF; x += 16) for (const z of [zRow(RUA.calcN[1] + 1) - 0.4, zRow(RUA.calcS[0]) + 0.4]) it('poste_rua', x, z, z < zm ? 0 : Math.PI, 0, 3.2); this.itens = its;
    // 1.8.3: portão único da entrada; desde a 1.8.7d o desenho está em predios.js (pilares de pedra, bichinhos, telhadinho e letreiro)
    this.portao = grupoPredio(k, 'portao', { w: 2, h: 1 }); this.portao.position.set((xp0 + xp1) / 2, 0, zw); this.portao.updateMatrixWorld(true); this.g.add(this.portao);
    const pb = k.tex('lblÔNIBUS#f2c230', () => labelCanvas('ÔNIBUS', '#f2c230', '#1d3b52')), pl = k.mesh(k.box(1.25, 0.38, 0.07), k.mat('#ffffff', { map: pb }), false); pl.position.set(px + 2.55, 2.5, pz + 0.53); g.add(pl); return g;
  }
  update(s, dt) {
    this.t += dt;
    // ônibus (o estado vem da simulação: chegando, parado no ponto, saindo)
    const b = s._bus; this.bus.visible = !!b;
    if (b) { this.bus.position.set(b.x, 0.06, FAIXA_OESTE_Z); this.bus.rotation.y = -Math.PI / 2; }
    // carros passando (faixa leste sempre; a faixa do lado do zoo fica livre enquanto o ônibus passa)
    const span = MAP * TILE + 60;
    for (const c of this.traffic) {
      const p = ((this.t * c.v + c.off) % span) - span / 2;
      if (c.lane) { c.o.position.set(p, 0.06, FAIXA_LESTE_Z); c.o.rotation.y = Math.PI / 2; c.o.visible = true; }
      else { const x = -p; c.o.position.set(x, 0.06, FAIXA_OESTE_Z); c.o.rotation.y = -Math.PI / 2; c.o.visible = !b || Math.abs(x - b.x) > 14; }
    }
    // carros parados: um por grupo de visitantes que veio de carro e ainda está no zoo
    const want = [];
    for (const f of estacionamentos(s)) {
      const n = s.visitors.filter(v => v.origem?.tipo === 'carro' && v.origem.est === f.id).length, k = Math.min(12, Math.ceil(n / 2) + Math.min(4, Math.floor((s.stats.visitorsIn || 0) / 25)));
      for (let i = 0; i < k; i++) { const v = (i * 5) % 12; want.push({ p: vagaPos(f, v), row: Math.floor(v / 6) }); }
    }
    while (this.parked.length < want.length) { const o = buildCar(this.kit, CORES[this.parked.length % CORES.length]); this.g.add(o); this.parked.push(o); }
    this.parked.forEach((o, i) => { const w = want[i]; o.visible = !!w; if (w) { o.position.set(w.p.x, 0.07, w.p.z); o.rotation.y = w.row ? Math.PI : 0; } }); // de frente para o corredor do meio
  }
  dispose(scene) { scene.remove(this.g); }
}
