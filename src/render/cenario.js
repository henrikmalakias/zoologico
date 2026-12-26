// 1.8.7e: cenário em cópias. Plantas, cercas e enfeites entram em "lotes" (InstancedMesh por desenho): cada lote tem a malha de perto,
// a de longe e a de sombra; a cada movimento da câmera só o que aparece na tela é copiado, e perto/longe troca pela distância.
// Também cuida da vida do cenário: vento, folhas caindo, borboletas de dia, vaga-lumes e lanternas à noite (a Economia desliga).
import * as THREE from 'three';
import { content } from '../content/registry.js';
import { MAP, TILE, HALF, idx, inMap, tileToWorld, heightAt, isPath, isPathT, WATER_Y, bridgeTiles } from '../sim/grid.js';
import { edges } from '../sim/habshape.js';
import { preparaNatureza, FORMATOS, NAT, UN } from './natureza.js';
import { materialCerca, malhaCerca, malhaNatCerca, malhaFeno, malhaToca, malhaTocaNat, ALT, ACO, alturaDe } from './cercas.js';
import { U, Malha, MAD, ESC, mix } from './predios.js';

const SOMBRA = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const estagioCerca = h => (h.fenceHp < 0.35 ? 2 : h.fenceHp < 0.7 ? 1 : 0);
export { estagioCerca };

export class CenarioView {
  constructor(scene, world) {
    this.scene = scene; this.w = world; this.g = new THREE.Group(); scene.add(this.g); const k = world.kit; this.nat = preparaNatureza(k, world.leve, world.max);
    this.mats = { n: this.nat.mat, c0: materialCerca(k.predios.tex, 0, !world.leve), c1: materialCerca(k.predios.tex, 1, !world.leve), c2: materialCerca(k.predios.tex, 2, !world.leve) };
    this.geos = new Map(); this.camadas = {}; this.lotes = new Map(); this.sig = ''; this.fr = new THREE.Frustum(); this.pv = new THREE.Matrix4(); this.sf = new THREE.Sphere(); this.R = world.leve ? 10 : world.max ? 40 : 27; this.t = 0; this.vida();
  }
  geo(k, fn) { if (!this.geos.has(k)) this.geos.set(k, fn()); return this.geos.get(k); }
  par(m, tipo, v, est, cor) { // malha de perto e de longe de um desenho
    if (m === 'n') return NATCERCA.has(tipo) ? [true, false].map(d => this.geo(['nc', tipo, v, d].join('|'), () => malhaNatCerca(tipo, v, d))) : [this.nat.geo(tipo, v, cor, true), this.nat.geo(tipo, v, cor, false)];
    return [true, false].map(d => this.geo([tipo, v, est, d].join('|'), () => malhaCerca(tipo, v, est, d)));
  }
  // item: { mt: material, tipo, v, est, cor, m: Matrix4, x, y, z, r: raio, c: cor da cópia, som: 1 sempre | 2 só perto | 0, fim: distância em que some }
  poe(camada, itens) { this.camadas[camada] = itens; this.refaz = true; }
  monta() {
    this.refaz = false; this.sig = ''; const by = new Map(); for (const l of Object.values(this.camadas)) for (const it of l) { const k = [it.mt, it.tipo, it.v, it.est || 0, it.cor || ''].join('|'); (by.get(k) || by.set(k, []).get(k)).push(it); }
    for (const [k, L] of this.lotes) if (!by.has(k)) { this.solta(L); this.lotes.delete(k); }
    for (const [k, itens] of by) { let L = this.lotes.get(k); if (L && L.cap < itens.length) { this.solta(L); L = null; }
      if (!L) { const i = itens[0], [gp, gl] = this.par(i.mt, i.tipo, i.v, i.est || 0, i.cor), cap = Math.max(4, Math.ceil(itens.length * 1.3)), mk = (g, mat, sombra) => { const o = new THREE.InstancedMesh(g, mat, cap); o.count = 0; o.frustumCulled = false; o.receiveShadow = !this.w.leve; o.raycast = () => {}; if (sombra) { o.castShadow = true; o.receiveShadow = false; o.onBeforeRender = () => { o.count = 0; }; o.onBeforeShadow = () => { o.count = o.userData.n; }; } else if (itens.some(q => q.c)) o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); this.g.add(o); return o; };
        L = { cap, perto: mk(gp, this.mats[i.mt]), longe: mk(gl, this.mats[i.mt]) }; if (!this.w.leve && i.som) L.sombra = mk(gl.userData.sombra || gl, SOMBRA, true); this.lotes.set(k, L); }
      L.itens = itens; }
  }
  solta(L) { for (const o of [L.perto, L.longe, L.sombra]) if (o) { this.g.remove(o); o.dispose(); } }
  // perto/longe/fora da tela: só refaz quando a câmera anda ou gira
  seleciona(cam) {
    const e = cam.matrixWorld.elements, sig = [e[12].toFixed(1), e[13].toFixed(1), e[14].toFixed(1), e[8].toFixed(2), e[9].toFixed(2), e[10].toFixed(2), cam.aspect.toFixed(2), cam.fov].join(); if (sig === this.sig) return; this.sig = sig;
    this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pv); const c = cam.position, R2 = this.R * this.R, foco = this.w.focus(), eco = this.w.eco; this.nPerto = 0;
    for (const L of this.lotes.values()) { for (const it of L.itens) it.d = (it.x - c.x) ** 2 + (it.y - c.y) ** 2 + (it.z - c.z) ** 2; L.itens.sort((p, q) => p.d - q.d); let a = 0, b = 0, s = 0, d0 = -1; // da frente para trás: o que está atrás nem é pintado
      const P = L.perto.instanceMatrix.array, Q = L.longe.instanceMatrix.array, S = L.sombra?.instanceMatrix.array, CP = L.perto.instanceColor?.array, CL = L.longe.instanceColor?.array;
      for (const it of L.itens) { const d2 = it.d; if (it.fim && d2 > it.fim * it.fim) continue; const perto = d2 < R2 * (it.mt === 'n' ? 1 : it.r > 2.3 ? (this.w.max ? 0.6 : 0.4) : 0.36);
        if (S && (it.som === 1 || perto) && (it.x - foco.x) ** 2 + (it.z - foco.z) ** 2 < 8100) S.set(it.m.elements, 16 * s++); this.sf.center.set(it.x, it.y + it.r * 0.8, it.z); this.sf.radius = it.r * 1.25; if (!this.fr.intersectsSphere(this.sf)) continue; if (d0 < 0) d0 = d2;
        if (perto) { P.set(it.m.elements, 16 * a); if (CP) CP.set(it.c || [1, 1, 1], 3 * a); a++; } else { Q.set(it.m.elements, 16 * b); if (CL) CL.set(it.c || [1, 1, 1], 3 * b); b++; } }
      for (const [o, n] of [[L.perto, a], [L.longe, b], [L.sombra, s]]) if (o) { o.count = o.userData.n = n; o.visible = n > 0; if (n) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; } } L.perto.renderOrder = L.longe.renderOrder = Math.min(0.9, Math.sqrt(Math.max(0, d0)) / 200) + (L.itens[0]?.tipo === 'muro' ? 0.05 : 0); this.nPerto += a; }
    this.lanternas(); this.w.dirty = true;
  }
  update(s, dt, hora) {
    const W = this.w, eco = !!W.eco; this.t += dt; if (!eco) UN.tempo.value = this.t % 3600; this.noite = U.noite.value; if (this.refaz) this.monta(); this.seleciona(W.camera);
    if (this._tm) this._tm.opacity = W.camera.position.y > 9 ? 0.3 : 0.62; // vista de cima: tela mais fina, para ver e tocar os animais
    if (W.leve && this._tm) this._tm.color.setScalar(0.85 - 0.65 * this.noite);
    if (this.poca) { this.poca.visible = this.noite > 0.02 && this.poca.count > 0; this.poca.material.color.setRGB(0.2 * this.noite, 0.115 * this.noite, 0.045 * this.noite); }
    this.anima(s, dt, hora); if (!eco && !W.leve && this.nPerto) W.dirty = true;
  }

  // ---------- plantas ----------
  plantas(s) {
    const C = content(s), out = []; for (const o of s.objects) { const D = C.plants[o.type]; if (!D) continue; const tipo = D.parecido || o.type, p = tileToWorld(o.tx, o.ty), sc = o.sc || 1, y = heightAt(s, p.x, p.z), a = hash(o.id, 3), b = hash(o.id, 7), alta = ALTAS.has(tipo);
      out.push({ mt: 'n', tipo, v: Math.floor(hash(o.id, 1) * FORMATOS) % FORMATOS, cor: D.cor, m: new THREE.Matrix4().compose(_p.set(p.x, y, p.z), _q.setFromAxisAngle(UP, o.rot || 0), _s.set(sc, sc, sc)), x: p.x, y, z: p.z, r: alta ? 3.6 * sc : 0.9 * sc, c: [0.88 + a * 0.2, 0.92 + b * 0.14, 0.86 + a * 0.14], som: alta ? 1 : 2, alta }); }
    this.poe('plantas', out); this.pl = out;
  }

  // ---------- cercas ----------
  // cópia de um trecho da cerca: x acompanha a cerca, z aponta para fora e o y sobe com o terreno
  trecho(e, ha, hb, ex = {}) { const X = [e.nz, -e.nx], sinal = Math.sign((e.bx - e.ax) * X[0] + (e.bz - e.az) * X[1]) || 1, inc = (hb - ha) / 2 * sinal, y = (ha + hb) / 2, m = new THREE.Matrix4(); m.set(X[0], 0, e.nx, e.mx, inc, 1, 0, y, X[1], 0, e.nz, e.mz, 0, 0, 0, 1); if (ex.g) m.multiply(ex.g); return { m, x: e.mx, y, z: e.mz, r: 2.0 }; }
  noChao(x, y, z, ry = 0, s = 1) { return { m: new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, ry), _s.set(s, s, s)), x, y, z, r: 1.6 }; }
  itensRecinto(s, h) {
    const F = content(s).fences[h.fence] || {}, tipo = F.fosso ? 'fosso' : F.teto ? 'tela' : h.fence === 'muro' || F.plataforma ? 'muro' : 'ferro', est = estagioCerca(h), mt = 'c' + est, out = [], Y = (x, z) => heightAt(s, x, z), E = edges(h), ge = E.find(e => e.out[0] === h.gateOut[0] && e.out[1] === h.gateOut[1]);
    const br = new Set((h.breaches || []).map(b => b.side + ':' + b.k)), verts = new Map(), vk = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2), H = ALT[tipo], som = { som: 1 };
    for (const e of E) {
      const ha = Y(e.ax, e.az), hb = Y(e.bx, e.bz), sd = Math.floor(hash(e.c, e.nx * 3 + e.nz * 5 + 11) * 6); for (const [x, z] of [[e.ax, e.az], [e.bx, e.bz]]) { const v = verts.get(vk(x, z)) || { x, z, dirs: new Set(), g: 0 }; v.dirs.add(e.d === 'N' || e.d === 'S' ? 'h' : 'v'); if (e === ge) v.g = 1; verts.set(vk(x, z), v); }
      if (e === ge) { if (tipo === 'fosso') continue; const alto = tipo === 'muro' || tipo === 'tela'; out.push({ mt, tipo: alto ? 'portal_alto' : 'portal', v: 0, est, ...this.trecho(e, ha, hb), r: 3, ...som });
        const abre = h.gateOpen ? new THREE.Matrix4().makeTranslation(-1, 0, 0).multiply(new THREE.Matrix4().makeRotationY(-1.4)) : new THREE.Matrix4().makeTranslation(-1, 0, 0); out.push({ mt, tipo: tipo === 'ferro' ? 'folha_ferro' : 'folha_madeira', v: 0, est, ...this.trecho(e, ha, hb, { g: abre }), ...som }); continue; }
      if (br.has(e.d + ':' + e.c)) { // trecho arrombado: cerca caída para fora, com pedras em volta
        if (tipo === 'muro') { const g = new THREE.Matrix4().makeScale(1, 0.32, 1); out.push({ mt: 'c2', tipo, v: 0, est: 2, ...this.trecho(e, ha, hb, { g }), ...som }); } else out.push({ mt: 'c2', tipo: tipo === 'tela' ? 'tela' : 'ferro', v: 1, est: 2, ...this.trecho(e, ha + 0.1, hb + 0.1, { g: new THREE.Matrix4().makeTranslation(0, 0.1, 0.3).multiply(new THREE.Matrix4().makeRotationX(1.42)) }), ...som });
        for (let i = 0; i < 2; i++) out.push({ mt: 'n', tipo: 'pedras', v: i, ...this.noChao(e.mx + e.nx * (0.5 + i * 0.4) + e.nz * (i - 0.5), Y(e.mx, e.mz), e.mz + e.nz * (0.5 + i * 0.4) - e.nx * (i - 0.5), i * 2, 0.9), som: 2 }); continue; }
      const v = tipo === 'muro' ? [0, 2, 1, 0, 2, 0][sd] : sd % 2; out.push({ mt, tipo, v, est, ...this.trecho(e, ha, hb), ...som });
      if (tipo === 'muro' && (sd === 3 || (est && sd === 5))) for (const lado of h.biome === 'floresta' || est ? [1, -1] : [1]) out.push({ mt: 'n', tipo: 'hera', v: sd === 3 ? hash(e.c, 5) > 0.5 ? 1 : 0 : 0, ...this.trecho(e, ha, hb, { g: new THREE.Matrix4().makeRotationY(lado < 0 ? Math.PI : 0) }), som: 0, fim: 60 });
    }
    let n = 0; if (tipo !== 'fosso') for (const v of verts.values()) { const y = Y(v.x, v.z), q = v.dirs.size > 1; if (v.g) continue; if (tipo === 'muro') { if (q || n++ % 3 === 0) { out.push({ mt, tipo: 'muro_pilar', v: 0, est, ...this.noChao(v.x, y, v.z), r: 2.2, ...som }); if (q) out.push({ mt, tipo: 'lanterna', v: 0, est, ...this.noChao(v.x, y, v.z), r: 2.4, som: 0 }); } } else out.push({ mt, tipo: tipo + '_poste', v: 0, est, ...this.noChao(v.x, y, v.z), ...som }); }
    if (tipo === 'muro' && F.plataforma) { // mirantes no mesmo lugar de sempre (lado de fora, na folga de 1 bloco)
      const picks = [], far = (e, l) => l.every(p => Math.hypot(p.mx - e.mx, p.mz - e.mz) > 7), good = E.filter(e => e !== ge && !br.has(e.d + ':' + e.c) && inMap(e.out[0], e.out[1]) && !s._occ.fac[idx(e.out[0], e.out[1])]), dG = e => Math.hypot(e.mx - (ge ? ge.mx : 0), e.mz - (ge ? ge.mz : 0)), path = good.filter(e => isPath(s, e.out[0], e.out[1]) && dG(e) > 3).sort((a, b) => dG(a) - dG(b)), max = Math.max(1, Math.min(3, Math.floor(E.length / 14)));
      for (const e of path) { if (picks.length >= max) break; if (far(e, picks)) picks.push(e); } if (!picks.length && ge) { const nb = good.filter(e => e.d === ge.d && dG(e) > 1 && dG(e) < 2.5)[0]; if (nb) picks.push(nb); }
      for (const e of picks) { const y = Math.max(Y(e.mx + e.nx, e.mz + e.nz), Y(e.mx, e.mz)); out.push({ mt, tipo: 'mirante', v: 0, est, ...this.trecho(e, y, y), r: 4, ...som }); }
    }
    if (tipo === 'fosso') this.pedrasDaIlha(s, h, out);
    const fp = tileToWorld(h.feed[0], h.feed[1]), wp = tileToWorld(h.water[0], h.water[1]); out.push({ mt: 'c0', tipo: 'cocho', v: 0, est: 0, ...this.noChao(fp.x, Y(fp.x, fp.z), fp.z), som: 1 }, { mt: 'n', tipo: 'bebedouro', v: 0, ...this.noChao(wp.x, Y(wp.x, wp.z), wp.z), som: 1 });
    return out;
  }
  // ponte de tábuas com corda e portãozinho na beira da ilha
  ponte(a0, a1, aberto) {
    const len = Math.hypot(a1.x - a0.x, a1.z - a0.z), M = new Malha(!this.w.leve), n = Math.round(len / 0.3), curva = t => 0.32 + Math.sin(t * Math.PI) * 0.12; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; M.cx(0, curva(t), -len / 2 + t * len, 1.8, 0.08, len / n * 0.9, { t: 'madeira', c: i % 3 ? MAD : mix(MAD, '#d9b98a', 0.3), seco: 1 }); }
    for (const s of [-1, 1]) { M.cx(s * 0.75, 0.24, 0, 0.12, 0.12, len, { t: 'madeira', c: ESC, seco: 1 }); const P = 4; for (let i = 0; i <= P; i++) { const z = -len / 2 + 0.15 + i * (len - 0.3) / P; M.cx(s * 0.9, 0.78, z, 0.11, 1.15, 0.11, { t: 'madeira', c: ESC, seco: 1, vert: 1 }); M.esf(s * 0.9, 1.4, z, 0.08, { c: '#d9b45a', seg: 6 }); if (i < P) { const z2 = z + (len - 0.3) / P; for (const y of [1.2, 0.8]) { M.viga([s * 0.9, y, z], [s * 0.9, y - 0.09, (z + z2) / 2], 0.045, { c: '#d9c08a', seco: 1 }); M.viga([s * 0.9, y - 0.09, (z + z2) / 2], [s * 0.9, y, z2], 0.045, { c: '#d9c08a', seco: 1 }); } } } }
    M.em([-0.85, 0, len / 2 - 0.9], [0, aberto ? -1.2 : 0, 0], 1, () => { M.cx(0.85, 0.95, 0, 1.6, 1.0, 0.07, { t: 'madeira', c: MAD, vert: 1, seco: 1 }); for (const y of [0.65, 1.3]) M.cx(0.85, y, 0, 1.64, 0.11, 0.12, { t: 'madeira', c: ESC, seco: 1 }); });
    const o = new THREE.Mesh(M.geometria(), this.mats.c0); o.position.set((a0.x + a1.x) / 2, 0, (a0.z + a1.z) / 2); o.rotation.y = Math.atan2(a1.x - a0.x, a1.z - a0.z); o.castShadow = o.receiveShadow = !this.w.leve; o.userData.merged = true; return o;
  }
  // tela do viveiro: paredes e teto em cúpula (sobe para o meio, com arcos de aço), só sobre os blocos do recinto
  rede(s, h) {
    const E = edges(h), H = ALT.tela, C = new Set(h.cells), g = new THREE.Group(), cw = MAP + 1, dist = new Map(), Y = (x, z) => heightAt(s, x, z); let top = -9; for (const e of E) top = Math.max(top, Y(e.ax, e.az));
    const cant = i => { const x = i % MAP, y = (i / MAP) | 0; return [y * cw + x, y * cw + x + 1, (y + 1) * cw + x, (y + 1) * cw + x + 1]; }, dentro = k => { const x = k % cw, y = (k / cw) | 0; return [[-1, -1], [0, -1], [-1, 0], [0, 0]].every(([a, b]) => inMap(x + a, y + b) && C.has(idx(x + a, y + b))); };
    let fila = []; for (const i of h.cells) for (const k of cant(i)) if (!dist.has(k) && !dentro(k)) { dist.set(k, 0); fila.push(k); } while (fila.length) { const nx = []; for (const k of fila) for (const d of [1, -1, cw, -cw]) { const j = k + d; if (!dist.has(j) && dentro(j)) { dist.set(j, dist.get(k) + 1); nx.push(j); } } fila = nx; }
    const SOBE = [0, 1.75, 2.75, 3.25, 3.5], alt = k => top + H + SOBE[Math.min(4, dist.get(k) || 0)], X = k => (k % cw) * TILE - HALF, Z = k => ((k / cw) | 0) * TILE - HALF, pos = [], uv = [], tri = (a, b, c) => { for (const [x, y, z, u, v] of [a, b, c]) { pos.push(x, y, z); uv.push(u, v); } };
    for (const i of h.cells) { const [a, b, c, d] = cant(i), P = k => [X(k), alt(k), Z(k), X(k) / 2.2, Z(k) / 2.2]; tri(P(a), P(c), P(b)); tri(P(b), P(c), P(d)); }
    const ge = E.find(e => e.out[0] === h.gateOut[0] && e.out[1] === h.gateOut[1]), br = new Set((h.breaches || []).map(b => b.side + ':' + b.k));
    for (const e of E) { if (br.has(e.d + ':' + e.c)) continue; const hor = e.d === 'N' || e.d === 'S', P = (x, z, y) => [x, y, z, (hor ? x : z) / 2.2, y / 2.2], y0 = e === ge ? 3.6 : 0, a = Y(e.ax, e.az), b = Y(e.bx, e.bz), t = top + H; if (y0 > H) continue; tri(P(e.ax, e.az, a + y0), P(e.bx, e.bz, b + y0), P(e.ax, e.az, t)); tri(P(e.bx, e.bz, b + y0), P(e.bx, e.bz, t), P(e.ax, e.az, t)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); const n = new THREE.Mesh(geo, this.telaMat()); n.userData.merged = true; n.raycast = () => {}; n.renderOrder = 4; g.add(n); // a rede não rouba o toque dos animais
    const M = new Malha(false), feito = new Set(), arco = (k, j) => { if (!dist.has(k) || !dist.has(j) || (!dist.get(k) && !dist.get(j))) return; M.viga([X(k), alt(k), Z(k)], [X(j), alt(j), Z(j)], 0.07, { c: ACO, seco: 1 }); }; for (const k of dist.keys()) { const x = k % cw, y = (k / cw) | 0; if (feito.has(k)) continue; feito.add(k); if (x % 3 === 0) arco(k, k + cw); if (y % 3 === 0) arco(k, k + 1); }
    if (M.n) { const a = new THREE.Mesh(M.geometria(), this.mats.c0); a.userData.merged = true; a.castShadow = false; a.raycast = () => {}; g.add(a); } return g;
  }
  telaMat() { if (this._tm) return this._tm; const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.lineCap = 'round'; for (const [cor, w, d] of [['rgba(40,54,46,0.55)', 2.6, 1], ['rgba(150,176,158,0.85)', 1.5, 0]]) { q.strokeStyle = cor; q.lineWidth = w; for (let i = -128; i <= 256; i += 32) { q.beginPath(); q.moveTo(i, d); q.lineTo(i + 128, 128 + d); q.moveTo(i + 128, d); q.lineTo(i, 128 + d); q.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.w.max ? 4 : this.w.leve ? 1 : 2; return (this._tm = new (this.w.leve ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: t, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false, opacity: 0.62 })); } // no Leve sem conta de luz (a cor escurece à noite em update)
  pedrasDaIlha(s, h, out) { const x0 = (h.x + 2) * TILE - HALF, x1 = (h.x + h.w - 2) * TILE - HALF, z0 = (h.y + 2) * TILE - HALF, z1 = (h.y + h.h - 2) * TILE - HALF, B = new Set(bridgeTiles(h).map(([x, y]) => idx(x, y))), poe = (x, z, nx, nz) => { const t = [Math.floor((x + nx + HALF) / TILE), Math.floor((z + nz + HALF) / TILE)]; if (B.has(idx(t[0], t[1]))) return; const i = this.noChao(x + nx * 0.15, heightAt(s, x, z) - 0.12, z + nz * 0.15, Math.atan2(nx, nz)); out.push({ mt: 'n', tipo: 'beira', v: Math.floor(hash(t[0], t[1]) * 3), ...i, som: 2 }); };
    for (let x = x0 + 1; x < x1; x += 2) { poe(x, z0, 0, -1); poe(x, z1, 0, 1); } for (let z = z0 + 1; z < z1; z += 2) { poe(x0, z, -1, 0); poe(x1, z, 1, 0); } }

  // ---------- enfeites automáticos: só desenho, no mesmo lugar sempre (sorteio pelo bloco), longe do portão, comida, água, toca e plantas ----------
  enfeites(s) {
    const out = [], T = s.terrain, O = s._occ, livre = new Set(); for (const h of s.habitats) for (const [x, y] of [h.feed, h.water, h.gateIn, h.gateOut]) if (x != null) livre.add(idx(x, y));
    const viz = (x, y, f) => [[0, -1], [0, 1], [-1, 0], [1, 0]].find(([a, b]) => inMap(x + a, y + b) && f(idx(x + a, y + b), a, b));
    const por = (tipo, v, x, z, y, ry, sc, fim) => out.push({ mt: 'n', tipo, v, ...this.noChao(x, y, z, ry, sc), r: 0.9, som: tipo === 'regia' ? 0 : 2, fim });
    for (const h of s.habitats) { if (h.obra) continue; const C = new Set(h.cells), frio = /artico|ártico|neve|gelo|polar/.test(h.biome), flor = !frio && !/savana|deserto/.test(h.biome); // biomas de DLC: frio só ganha pedras; seco segue a savana; os outros, a mata
      for (const i of h.cells) { const x = i % MAP, y = (i / MAP) | 0, p = tileToWorld(x, y), a = hash(i, 1), b = hash(i, 2), c = hash(i, 3), v = Math.floor(b * 3) % 3;
        if (frio && (T[i] === 'w' || a >= 0.2)) continue; if (T[i] === 'w') { const m = viz(x, y, (j, dx, dy) => T[j] !== 'w' && C.has(j)); // água: taboa na beira, vitória-régia no meio
          if (m && a < 0.34) { let d = 0.15, px, pz; for (; d < 1; d += 0.12) { px = p.x + m[0] * (1 - d) + (b - 0.5) * 1.1 * Math.abs(m[1]); pz = p.z + m[1] * (1 - d) + (b - 0.5) * 1.1 * Math.abs(m[0]); if (heightAt(s, px, pz) < WATER_Y - 0.1) break; } por('taboa', v, px, pz, Math.max(heightAt(s, px, pz), WATER_Y - 0.25) + 0.05, c * 6, 0.85 + b * 0.35, 80); }
          else if (a > 0.72 && !h.fosso) { const px = p.x + (b - 0.5) * 0.8, pz = p.z + (c - 0.5) * 0.8; if (heightAt(s, px, pz) < WATER_Y - 0.3) por('regia', v, px, pz, WATER_Y + 0.03, c * 6, 0.9 + b * 0.4, 80); } continue; }
        if (O.obj[i] || livre.has(i) || O.fac[i]) continue; const cerca = viz(x, y, j => !C.has(j)), agua = viz(x, y, j => T[j] === 'w'), planta = viz(x, y, j => O.obj[j] > 0 && !O.toca[j]), enc = cerca || agua || planta; if (!enc) { if (a < 0.10) por('flores', v, p.x + (b - 0.5), p.z + (c - 0.5), heightAt(s, p.x, p.z), c * 6, 0.9 + b * 0.4, 55); continue; }
        const px = p.x + enc[0] * 0.52 + (c - 0.5) * 0.7 * Math.abs(enc[1]), pz = p.z + enc[1] * 0.52 + (c - 0.5) * 0.7 * Math.abs(enc[0]), py = heightAt(s, px, pz), sc = 0.8 + b * 0.45;
        if (a < 0.2) por(flor ? 'pedras_musgo' : 'pedras', v, px, pz, py, c * 6, sc, 90); else if (a < 0.42) por('flores', v, px, pz, py, c * 6, sc, 55); else if (flor && a < 0.56) por('cogumelos', v, px, pz, py, c * 6, sc, 40); else if (cerca && a > (flor ? 0.9 : 0.96)) por('tronco', v, px, pz, py, Math.atan2(cerca[1], cerca[0]) + Math.PI / 2 + (c - 0.5) * 0.5, sc, 90); } }
    // fora dos recintos: só flores e pedras soltas na grama, bem espaçadas e longe de caminho e prédio
    for (let i = 0; i < MAP * MAP; i++) { if (T[i] !== 'g' || O.hab[i] || O.fac[i] || O.obj[i] || O.obra?.[i]) continue; const y = (i / MAP) | 0, x = i % MAP; if (y >= 51 && y <= 60) continue; const a = hash(i, 4); if (a > 0.045 || viz(x, y, j => isPathT(T[j]) || O.hab[j] || O.fac[j])) continue; const p = tileToWorld(x, y); por(a < 0.034 ? 'flores' : 'pedras', Math.floor(hash(i, 5) * 3) % 3, p.x, p.z, heightAt(s, p.x, p.z), a * 90, 1, a < 0.034 ? 50 : 80); }
    this.poe('enfeites', out);
  }

  // ---------- luz das lanternas no chão ----------
  lanternas() {
    if (!this.poca) { const src = this.w.predView.poca; this.poca = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), src.material.clone(), 260); this.poca.count = 0; this.poca.frustumCulled = false; this.poca.renderOrder = 1; this.poca.raycast = () => {}; this.scene.add(this.poca); }
    let n = 0; const m = new THREE.Matrix4(), i4 = new THREE.Quaternion(); for (const L of this.lotes.values()) { const P = L.perto.geometry.userData.pocas; if (!P?.length) continue; for (const it of L.itens) for (const [x, z, r] of P) { if (n >= 260) break; _p.set(x, it.tipo === 'poste_rua' || it.tipo === 'ponto' ? 0.24 : 0.09, z).applyMatrix4(it.m); m.compose(_p, i4, _s.set(r * 2, 1, r * 2)); this.poca.setMatrixAt(n++, m); } }
    for (const o of this.tocas || []) for (const [x, z, r] of o.userData.pocas || []) { if (n >= 260) break; _p.set(x, 0.09, z).applyMatrix4(o.matrixWorld); m.compose(_p, i4, _s.set(r * 2, 1, r * 2)); this.poca.setMatrixAt(n++, m); }
    this.poca.count = n; this.poca.instanceMatrix.needsUpdate = true;
  }

  // ---------- vida: borboletas, vaga-lumes e folhas caindo ----------
  vida() {
    if (this.w.leve) return; const quad = (uv, dx = 0) => { const g = new THREE.PlaneGeometry(1, 1); if (dx) g.translate(dx, 0, 0); g.rotateX(-Math.PI / 2); const U2 = g.attributes.uv, n = U2.count, cor = new Float32Array(n * 3).fill(1), aux = new Float32Array(n * 4); for (let i = 0; i < n; i++) { U2.setXY(i, uv[0] + U2.getX(i) * uv[2], uv[1] + (1 - U2.getY(i)) * uv[2]); aux[i * 4] = NAT.flores; aux[i * 4 + 1] = 1; } g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 4)); return g; };
    const mk = (g, mat, n) => { const o = new THREE.InstancedMesh(g, mat, n); o.count = 0; o.frustumCulled = false; o.raycast = () => {}; this.scene.add(o); return o; };
    this.NB = this.w.max ? 16 : 10; this.NF = this.w.max ? 48 : 28; this.NV = this.w.max ? 70 : 40; const cor = (o, n, cs) => { const c = new THREE.Color(); for (let i = 0; i < n; i++) o.setColorAt(i, c.set(cs[i % cs.length])); };
    this.bor = mk(quad([0.254, 0.254, 0.242], 0.5), this.nat.mat, this.NB * 2); { const cs = ['#ff9f2e', '#ff9f2e', '#4aa8ff', '#4aa8ff', '#ffe14a', '#ffe14a', '#ff7fb0', '#ff7fb0', '#ffffff', '#ffffff']; cor(this.bor, this.NB * 2, cs); }
    this.fol = mk(quad([0.004, 0.254, 0.242]), this.nat.mat, this.NF); cor(this.fol, this.NF, ['#c9b23a', '#8fae3e', '#d98f3a', '#a9b84e']);
    const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.18, 'rgba(230,255,120,0.9)'); gr.addColorStop(0.5, 'rgba(160,230,60,0.22)'); gr.addColorStop(1, 'rgba(120,200,40,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); this.vtex = new THREE.CanvasTexture(c);
    this.vag = mk(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.vtex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), this.NV); this.vag.renderOrder = 5;
  }
  anima(s, dt, hora) {
    if (!this.bor) return; const W = this.w, cam = W.camera, eco = W.eco, f = W.focus(), alt = cam.position.y, liga = !eco && alt < 34, dia = this.noite < 0.35, t = this.t, m = new THREE.Matrix4();
    if (!liga) { this.bor.count = this.fol.count = this.vag.count = 0; return; }
    if (!this.viv || Math.hypot(f.x - this.viv.x, f.z - this.viv.z) > 5 || this.viv.p !== this.pl) { const c = cam.position, ax = alt < 6 ? c.x + (f.x - c.x) * Math.min(1, 11 / Math.max(1, Math.hypot(f.x - c.x, f.z - c.z))) : f.x, az = alt < 6 ? c.z + (f.z - c.z) * Math.min(1, 11 / Math.max(1, Math.hypot(f.x - c.x, f.z - c.z))) : f.z, L = (this.pl || []).map(p => ({ p, d: Math.hypot(p.x - ax, p.z - az) })).filter(q => q.d < 24).sort((a, b) => a.d - b.d).map(q => q.p); this.viv = { x: f.x, z: f.z, p: this.pl, arv: L.filter(p => p.alta).slice(0, 8), bai: L.slice(0, 14) }; }
    const { arv, bai } = this.viv, k = alt < 6 ? 1 : 1.7; let n = 0;
    if (dia && bai.length) for (let i = 0; i < this.NB; i++) { const p = bai[i % bai.length], a = hash(i, 9) * 6.28, x = p.x + Math.sin(t * 0.31 + a) * 1.7 + Math.sin(t * 0.83 + a * 3) * 0.5, z = p.z + Math.cos(t * 0.27 + a * 2) * 1.7 + Math.cos(t * 0.71 + a) * 0.5, y = p.y + 1.15 + Math.sin(t * 0.9 + a * 5) * 0.45 + (i % 3) * 0.25, ry = t * 0.4 + a * 2, ab = 0.25 + 0.95 * Math.abs(Math.sin(t * 7.5 + a * 9)); for (const l of [1, -1]) { m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry + (l < 0 ? Math.PI : 0), ab, 'YXZ')), _s.set(0.11 * k, 0.11 * k, 0.125 * k * l)); this.bor.setMatrixAt(n++, m); } }
    this.bor.count = n; this.bor.instanceMatrix.needsUpdate = true; n = 0;
    if (arv.length) for (let i = 0; i < this.NF; i++) { const p = arv[i % arv.length], a = hash(i, 4), T2 = 7 + a * 5, c = (t / T2 + a * 7) % 1, g = hash(i, Math.floor(t / T2 + a * 7)) * 6.28, R = 0.6 + 1.4 * hash(i, 8), h = 4.1 * (1 - c); if (c > 0.97) continue; m.compose(_p.set(p.x + Math.cos(g) * R + Math.sin(t * 1.3 + a * 9) * 0.35 + c * 0.6, p.y + h + 0.04, p.z + Math.sin(g) * R + Math.cos(t * 1.1 + a * 5) * 0.3), _q.setFromEuler(_e.set(Math.sin(t * 2 + a * 9) * (h > 0.1 ? 0.9 : 0.05), t * 1.2 + a * 6, Math.cos(t * 1.7 + a * 4) * (h > 0.1 ? 0.8 : 0.05))), _s.setScalar(0.13 * k)); this.fol.setMatrixAt(n++, m); }
    this.fol.count = n; this.fol.instanceMatrix.needsUpdate = true; n = 0;
    if (!dia && bai.length) for (let i = 0; i < this.NV; i++) { const p = bai[i % bai.length], a = hash(i, 6) * 6.28, R = 0.5 + 2.2 * hash(i, 7), pis = Math.max(0, Math.sin(t * (0.9 + hash(i, 2) * 0.8) + a * 3)) ** 1.5; if (pis < 0.05) continue; m.compose(_p.set(p.x + Math.cos(a + t * 0.12) * R + Math.sin(t * 0.5 + a) * 0.4, p.y + 0.5 + 1.3 * hash(i, 3) + Math.sin(t * 0.7 + a * 2) * 0.25, p.z + Math.sin(a + t * 0.12) * R), cam.quaternion, _s.setScalar((0.1 + 0.16 * pis) * (alt < 6 ? 1 : 2.4))); this.vag.setMatrixAt(n++, m); }
    this.vag.count = n; this.vag.instanceMatrix.needsUpdate = true;
  }
  // toca: parte construída + pedras e mato, com troca perto/longe
  toca(modelo, H, porta, fechada, vidro) {
    const g = new THREE.Group(), md = modelo === 'madeira' ? 'madeira' : 'pedra', h = +H.toFixed(1), k = ['toca', md, h, porta, fechada ? 1 : 0].join('|'), mk = (det, vis) => { const q = new THREE.Group(), a = new THREE.Mesh(this.geo(k + det, () => malhaToca(md, h, porta, fechada, det)), this.mats.c0), b = new THREE.Mesh(this.geo(k + det + 'n', () => malhaTocaNat(md, h, porta, det)), this.mats.n); for (const o of [a, b]) { o.castShadow = !det; o.receiveShadow = true; q.add(o); } q.visible = vis; g.add(q); return q; };
    g.userData.perto = mk(true, false); g.userData.longe = mk(false, true); g.userData.pocas = this.geos.get(k + false).userData.pocas; const v = new THREE.Mesh(this.w.kit.box(3.36, h - 0.75, 0.06), vidro); v.position.set(0, 0.45 + (h - 0.75) / 2, 1.79); v.renderOrder = 3; g.add(v);
    if (!this.w.leve) { for (const o of g.userData.longe.children) { const so = new THREE.Mesh(o.geometry, SOMBRA); so.castShadow = true; so.raycast = () => {}; g.userData.perto.add(so); } }
    return g;
  }
  tocasLod(lista) { this.tocas = lista; const c = this.w.camera.position; for (const o of lista) { const d = o.position.distanceTo(c), p = d < this.R + (o.userData.perto.visible ? 3 : 0); if (p !== o.userData.perto.visible) { o.userData.perto.visible = p; o.userData.longe.visible = !p; this.w.dirty = true; } } }
  feno() { return this.geo('feno', () => malhaFeno(!this.w.leve)); }
  dispose() { for (const L of this.lotes.values()) this.solta(L); for (const g of this.geos.values()) { g.userData.sombra?.dispose(); g.dispose(); } for (const k of ['c0', 'c1', 'c2']) this.mats[k].dispose(); this.nat.dispose(); this._tm?.map.dispose(); this._tm?.dispose(); for (const o of [this.bor, this.fol, this.vag, this.poca]) if (o) { o.geometry.dispose(); o.dispose(); } this.vag?.material.dispose(); this.poca?.material.dispose(); this.vtex?.dispose(); }
}
const NATCERCA = new Set(['bebedouro', 'hera', 'beira']), ALTAS = new Set(['acacia', 'baoba', 'arvore_floresta', 'arvore_cipo']);
export { alturaDe };
