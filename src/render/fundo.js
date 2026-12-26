// 1.8.7e: paisagem em volta do parque: chão, morros suaves e mata ao longe. Uma malha para o relevo e uma (em cópias) para as árvores; nada anima.
import * as THREE from 'three';
import { MAP, TILE } from '../sim/grid.js';
import { luzCeu } from './ultra.js';
import { Broto, materialNat } from './natureza.js';
const E = MAP * TILE / 2, sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647, suave = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// altura do relevo fora do mapa: plano junto do parque e no corredor da rua (que segue reta até sumir)
export function altoFundo(x, z) {
  const d = Math.max(Math.abs(x) - E, Math.abs(z) - E, 0), rua = Math.abs(x) > E - 4 ? 1 - suave((Math.abs(z - 42) - 14) / 34) : 0, sobe = suave((d - 14) / 120);
  const o = 0.55 + 0.25 * Math.sin(x * 0.021 + 1.3) + 0.22 * Math.sin(z * 0.026 + x * 0.008) + 0.16 * Math.sin((x + z) * 0.043 + 0.6); return Math.max(-0.02, sobe * (6 + 26 * Math.max(0.1, o)) * (1 - rua) - 0.02);
}
export class FundoView {
  constructor(scene, world) {
    this.scene = scene; const nat = world.cen.nat, N = world.leve ? 32 : 72, L = 380, pos = [], cor = [], ind = [], c1 = new THREE.Color('#5d6f3c'), c2 = new THREE.Color('#43603a'), c3 = new THREE.Color('#6d7544'), c = new THREE.Color();
    // grade que fica mais aberta longe; o miolo (o mapa) é pulado
    const eixo = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, a = Math.abs(t); eixo.push(Math.sign(t) * (a < 0.36 ? a / 0.36 * E : E + ((a - 0.36) / 0.64) ** 1.5 * (L - E))); }
    let k0 = 0; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = eixo[i], z = eixo[j], y = altoFundo(x, z), n = 0.5 + 0.5 * Math.sin(x * 0.05 + z * 0.031) * Math.cos(z * 0.043 - x * 0.017); pos.push(x, y, z); c.copy(c1).lerp(c3, n * 0.55).lerp(c2, Math.min(1, y / 22)); cor.push(c.r, c.g, c.b); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const mx = (eixo[i] + eixo[i + 1]) / 2, mz = (eixo[j] + eixo[j + 1]) / 2; if (Math.abs(mx) < E && Math.abs(mz) < E) continue; k0 = j * (N + 1) + i; ind.push(k0, k0 + N + 1, k0 + 1, k0 + 1, k0 + N + 1, k0 + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); g.setIndex(ind); g.computeVertexNormals();
    this.relevo = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); if (!world.leve) { this.relevo.material.onBeforeCompile = luzCeu; this.relevo.material.customProgramCacheKey = () => 'relevoCeu'; } this.relevo.renderOrder = 2; this.relevo.raycast = () => {}; scene.add(this.relevo);
    // rua que continua reta para os dois lados
    const asf = new THREE.PlaneGeometry(L - 110, 8).rotateX(-Math.PI / 2); this.asf = new THREE.InstancedMesh(asf, new THREE.MeshLambertMaterial({ color: '#46494c' }), 2); const m = new THREE.Matrix4(); [-1, 1].forEach((s, i) => this.asf.setMatrixAt(i, m.makeTranslation(s * (110 + (L - 110) / 2), 0.03, 42))); this.asf.renderOrder = 2; this.asf.raycast = () => {}; scene.add(this.asf);
    // mata: três formatos de árvore simples, em cópias
    const S = 10; this.geos = []; this.mat = materialNat(nat.tex, !world.leve, THREE.FrontSide); this.mata = []; const r = sorte(77), total = world.leve ? 190 : world.max ? 780 : 540, q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (let v = 0; v < 3; v++) { const b = new Broto(false, 500 + v), f = [['#4d7f37', '#5c913f'], ['#5f8c3c', '#729f46'], ['#416f35', '#50813c']][v]; b.tubo([[0, -1, 0], [0, 2.4, 0]], [0.42, 0.3], { lados: 4, c: '#6b543c' }); const B = [[[0, 5.2, 0, 2.5, 2.1], [1.5, 4.2, 0.6, 1.6, 1.3], [-1.4, 4.4, -0.5, 1.7, 1.4]], [[0, 4.6, 0, 2.9, 1.5], [0.6, 5.9, 0.3, 1.8, 1.2]], [[0, 5.4, 0, 1.9, 2.9], [0.4, 3.6, 0.5, 1.7, 1.4]]][v]; B.forEach((o, i) => b.bola(o[0], o[1] - 1.7, o[2], o[3], o[4], o[3], { t: 'larga', c: f[i % 2], seg: 7, am: 0.2, centro: [0, 1.8, 0], esc: 0.3 }));
      const geo = b.geometria(); this.geos.push(geo); let n = 0, g2 = 0; const set = Array.from({ length: S }, () => []); while (n < total / 3 && g2++ < 9000) { const a = r() * 6.283, d = 88 + r() ** 1.4 * 190, x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d, y = altoFundo(x, z); if (Math.max(Math.abs(x), Math.abs(z)) < E + 9 || Math.abs(z - 42) < 17) continue; const mata = Math.sin(x * 0.045 + 2) * Math.cos(z * 0.05) + r() * 0.9; if (mata < 0.12) continue; const e = 0.8 + r() * 0.8 + d / 260; n++; set[Math.floor(a / 6.2832 * S) % S].push([m.clone().compose(p.set(x, y - 0.3, z), q.setFromAxisAngle(up, r() * 6.28), s.set(e, e * (0.85 + r() * 0.35), e)), 0.85 + r() * 0.3, 0.9 + r() * 0.2, 0.8 + r() * 0.25, d]); }
      for (const l of set) if (l.length) { l.sort((p, q) => p[4] - q[4]); const o = new THREE.InstancedMesh(geo, this.mat, l.length); l.forEach((t, i) => { o.setMatrixAt(i, t[0]); o.setColorAt(i, c.setRGB(t[1], t[2], t[3])); }); o.computeBoundingSphere(); o.renderOrder = 2; o.raycast = () => {}; scene.add(o); this.mata.push(o); } } // em fatias: só a parte da mata que aparece é desenhada
  }
  dispose() { for (const o of [this.relevo, this.asf]) { o.geometry.dispose(); o.material.dispose(); } for (const o of this.mata) o.dispose(); for (const g of this.geos) g.dispose(); this.mat.dispose(); }
}
