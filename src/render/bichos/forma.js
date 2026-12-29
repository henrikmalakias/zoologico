// 1.8.7f: montador das malhas novas de animais e funcionários (sem three.js: roda no worker e no node).
// Uma malha só por modelo, feita de grupos: corpo em campo de distância (união suave, sem emenda) e peças em polígonos
// (olhos, pálpebras, mechas, orelhas, chifres, chapéus, botões), cada uma presa ao seu osso. Cores nítidas entre grupos.
// Atributos por vértice, usados pelo material (pelagem.js):
//   bx = [fase do desenho (listras, em períodos), quanto do desenho aparece, detalhe (pelo/pele 0..1), grisalho (idoso) 0..1]
//   by = [juba, corte da orelha, nariz, brilho] de 0 a 1
export const TAU = Math.PI * 2;
export const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const { add, sub, mul, lerp, dot, cross, len, norm } = v3;
export const passo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const cor = h => { if (typeof h !== 'string') return h; const n = parseInt(h.slice(1), 16), f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)]; };
export const tinge = (c, k) => { c = cor(c); return Array.isArray(k) ? [c[0] * k[0], c[1] * k[1], c[2] * k[2]] : [c[0] * k, c[1] * k, c[2] * k]; };
export const mistura = (a, b, t) => lerp(cor(a), cor(b), t);
function h3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function ruido(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t, c = (i, j, k) => h3(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const rotInv = r => { const [a, b, c] = r || [0, 0, 0], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  return [cb * cc, ca * sc + sa * sb * cc, sa * sc - ca * sb * cc, -cb * sc, ca * cc - sa * sb * sc, sa * cc + ca * sb * sc, sb, -sa * cb, ca * cb]; };
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? (a < b ? a : b) : (a < b ? a : b) - h * h / (4 * k); };
const smax = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? (a > b ? a : b) : (a > b ? a : b) + h * h / (4 * k); };
function dist(o, x, y, z) {
  if (o.t === 1) {
    const px = x - o.a[0], py = y - o.a[1], pz = z - o.a[2]; let t = (px * o.ba[0] + py * o.ba[1] + pz * o.ba[2]) / o.bb; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - o.ba[0] * t, qy = py - o.ba[1] * t, qz = pz - o.ba[2] * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (o.r[0] + (o.r[1] - o.r[0]) * t);
  }
  const px = x - o.c[0], py = y - o.c[1], pz = z - o.c[2], m = o.m, r = o.r, lx = (m[0] * px + m[1] * py + m[2] * pz) / r[0], ly = (m[3] * px + m[4] * py + m[5] * pz) / r[1], lz = (m[6] * px + m[7] * py + m[8] * pz) / r[2];
  const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz), a = lx / r[0], b = ly / r[1], c = lz / r[2], k1 = Math.sqrt(a * a + b * b + c * c) || 1e-9; return k0 * (k0 - 1) / k1;
}
const campo = (S, x, y, z) => { let d = 1e3; for (let i = 0; i < S.length; i++) { const o = S[i], e = dist(o, x, y, z); d = o.sub ? smax(d, -e, o.k) : smin(d, e, o.k); } return d; };

export class Forma {
  // det: 1 = perto; 0 = longe (células maiores, sem peças miúdas). esc = tamanho da célula em relação ao padrão
  constructor(ossos, { longe = false, esc = 1 } = {}) {
    this.ossos = ossos.map(b => ({ ...b, pos: [...b.pos] })); this.ix = {}; this.ossos.forEach((b, i) => { this.ix[b.nome] = i; }); this.J = {}; for (const b of this.ossos) this.J[b.nome] = b.pos;
    this.longe = longe; this.esc = esc; this.grupos = []; this.P = { pos: [], nor: [], col: [], si: [], sw: [], bx: [], by: [], idx: [] }; this.olhos = []; this.sem = 7;
  }
  rnd() { return (this.sem = (this.sem * 16807) % 2147483647) / 2147483647; }
  osso(nome, pai, pos) { if (this.ix[nome] == null) { this.ix[nome] = this.ossos.length; this.ossos.push({ nome, pai, pos: [...pos] }); this.J[nome] = this.ossos[this.ix[nome]].pos; } return this.J[nome]; }
  // ---------- corpo em campo de distância ----------
  grupo(o = {}) { const g = { formas: [], cel: 0.02, sig: 0.04, borda: 0.012, det: 1, ...o }; this.grupos.push(g); this.G = g; return g; }
  eli(osso, c, r, o = {}) { this.G.formas.push({ t: 0, osso, c, r, m: rotInv(o.rot), k: 0.05, cor: 'base', ...o, R: Math.max(...r) }); }
  cap(osso, a, b, ra, rb, o = {}) { const ba = sub(b, a); this.G.formas.push({ t: 1, osso, a, b, ba, bb: dot(ba, ba) || 1e-9, r: [ra, rb ?? ra], k: 0.04, cor: 'base', ...o, R: Math.max(ra, rb ?? ra) }); }
  cava(osso, c, r, o = {}) { this.eli(osso, c, r, { k: 0.02, ...o, sub: true }); }
  risca(osso, a, b, ra, rb, o = {}) { this.cap(osso, a, b, ra, rb, { k: 0.015, ...o, sub: true }); }
  lados(f) { f(-1, 'E'); f(1, 'D'); }
  // g.zonas = [{ cel, min, max }]: caixa do mesmo corpo com célula menor (cabeça, patas); as duas malhas se cobrem numa faixa de uma célula
  _malha(g, todas, zona) {
    const S = g.formas.filter(s => !s.sub).concat(g.formas.filter(s => s.sub)); if (!S.length) return; const cel = (zona ? zona.cel : g.cel) * this.esc, P = this.P, ZN = zona || this.longe ? [] : g.zonas || [];
    const naZona = (x, y, z, f) => { for (const q of ZN) if (x > q.min[0] + f && x < q.max[0] - f && y > q.min[1] + f && y < q.max[1] - f && z > q.min[2] + f && z < q.max[2] - f) return true; return false; };
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const o of S) if (!o.sub) for (const p of o.t ? [o.a, o.b] : [o.c]) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i] - o.R); mx[i] = Math.max(mx[i], p[i] + o.R); }
    const kM = Math.max(...S.map(s => s.k)); for (let i = 0; i < 3; i++) { mn[i] -= cel * 2.5 + kM * 0.3; mx[i] += cel * 2.5 + kM * 0.3; if (zona) { mn[i] = Math.max(mn[i], zona.min[i]); mx[i] = Math.min(mx[i], zona.max[i]); } }
    const B = 6, nb = mn.map((v, i) => Math.ceil((mx[i] - v) / cel / B)), n = nb.map(v => v * B), sx = n[0] + 1, sxy = sx * (n[1] + 1), val = new Float32Array(sxy * (n[2] + 1)).fill(1e3), LI = new Array(nb[0] * nb[1] * nb[2]);
    const h = cel * B * 0.5 * 1.7321 + cel, ao1 = g.ao || Math.max(0.03, cel * 3), ao2 = ao1 * 2.6;
    for (let bk = 0; bk <= nb[2]; bk++) for (let bj = 0; bj <= nb[1]; bj++) for (let bi = 0; bi <= nb[0]; bi++) {
      const cx = mn[0] + (bi + 0.5) * B * cel, cy = mn[1] + (bj + 0.5) * B * cel, cz = mn[2] + (bk + 0.5) * B * cel; let dm = 1e3; const D = [];
      for (const o of S) { const d = dist(o, cx, cy, cz); D.push(d); if (!o.sub && d < dm) dm = d; }
      if (dm > h * 1.35 + kM * 0.8 || naZona(cx, cy, cz, h + cel * 4)) continue;
      const L = []; let corta = false; for (let i = 0; i < S.length; i++) { const o = S[i]; if (o.sub) { if (D[i] < h * 1.35 + o.k) { L.push(o); corta = true; } } else if (D[i] - h * 1.35 < dm + h * 1.35 + o.k && D[i] < h * 2.4 + kM) L.push(o); }
      if (!L.length) { for (let i = 0; i < S.length; i++) if (!S[i].sub && D[i] === dm) L.push(S[i]); }
      const dentro = dm < -h * 1.35 && !corta;
      const i1 = Math.min(n[0], bi * B + B - 1), j1 = Math.min(n[1], bj * B + B - 1), k1 = Math.min(n[2], bk * B + B - 1);
      for (let k = bk * B; k <= k1; k++) for (let j = bj * B; j <= j1; j++) for (let i = bi * B; i <= i1; i++) val[i + j * sx + k * sxy] = dentro ? -1e3 : campo(L, mn[0] + i * cel, mn[1] + j * cel, mn[2] + k * cel);
      if (!dentro && bi < nb[0] && bj < nb[1] && bk < nb[2]) LI[bi + (bj + bk * nb[1]) * nb[0]] = L;
    }
    const vid = new Int32Array(n[0] * n[1] * n[2]).fill(-1), base = P.pos.length / 3, blo = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], cv = new Float32Array(8); let V = 0; const pos = [];
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) {
      const o = i + j * sx + k * sxy; let mask = 0; for (let c = 0; c < 8; c++) { const v = val[o + (c & 1) + ((c >> 1) & 1) * sx + (c >> 2) * sxy]; cv[c] = v; if (v < 0) mask |= 1 << c; } if (mask === 0 || mask === 255 || (ZN.length && naZona(mn[0] + (i + 0.5) * cel, mn[1] + (j + 0.5) * cel, mn[2] + (k + 0.5) * cel, cel * 2.2))) continue;
      let ax = 0, ay = 0, az = 0, cnt = 0; for (const [a, b] of E) { if ((cv[a] < 0) === (cv[b] < 0)) continue; const t = Math.abs(cv[a]) > 100 || Math.abs(cv[b]) > 100 ? 0.5 : cv[a] / (cv[a] - cv[b]); ax += (a & 1) + ((b & 1) - (a & 1)) * t; ay += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; az += (a >> 2) + ((b >> 2) - (a >> 2)) * t; cnt++; }
      vid[i + (j + k * n[1]) * n[0]] = V++; pos.push(mn[0] + (i + ax / cnt) * cel, mn[1] + (j + ay / cnt) * cel, mn[2] + (k + az / cnt) * cel); blo.push(((i / B) | 0) + (((j / B) | 0) + ((k / B) | 0) * nb[1]) * nb[0]);
    }
    // vértices: encaixe na superfície, normal, cor, sombra própria e pesos dos ossos
    const e = cel * 0.4, viz = new Map(), C = this.cores || {}, nB = this.ossos.length, bw = new Float32Array(nB);
    for (let v = 0; v < V; v++) {
      const L = LI[blo[v]] || S; let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], gx, gy, gz;
      for (let it = 0; it < 2; it++) { gx = campo(L, x + e, y, z) - campo(L, x - e, y, z); gy = campo(L, x, y + e, z) - campo(L, x, y - e, z); gz = campo(L, x, y, z + e) - campo(L, x, y, z - e); const gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1, gg = gl / (2 * e); gx /= gl; gy /= gl; gz /= gl;
        if (!it) { let d = campo(L, x, y, z) / Math.max(0.5, gg); d = Math.max(-cel * 0.6, Math.min(cel * 0.6, d)); x -= gx * d; y -= gy * d; z -= gz * d; } }
      let O = viz.get(blo[v]); if (!O) { O = []; const b = blo[v], bi = b % nb[0], bj = ((b / nb[0]) | 0) % nb[1], bk = (b / nb[0] / nb[1]) | 0, cx = mn[0] + (bi + 0.5) * B * cel, cy = mn[1] + (bj + 0.5) * B * cel, cz = mn[2] + (bk + 0.5) * B * cel; for (const o of todas) if (!o.sub && !o.semAO && dist(o, cx, cy, cz) < h * 1.35 + ao2 * 2) O.push(o); viz.set(b, O); }
      const af = (d) => { let m = 1; const X = x + gx * d, Y = y + gy * d, Z = z + gz * d; for (const o of O) { const q = dist(o, X, Y, Z) / d; if (q < m) m = q; } return m < 0 ? 0 : m; }, ao = 0.42 + 0.58 * Math.pow(af(ao1) * 0.5 + af(ao2) * 0.5, 0.75);
      let dm = 1e3; const ds = L.map(o => { if (o.sub) return 9; const d = dist(o, x, y, z); if (d < dm) dm = d; return d; });
      let r = 0, gr = 0, b = 0, w = 0, u = 0, uw = 0, m = 0, dt = 0, gs = 0, ju = 0, na = 0; bw.fill(0);
      for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.sub) continue; const dd = ds[i] - dm; if (dd > g.sig * 5) continue; const wb = Math.exp(-dd / (o.sig || g.sig)); if (typeof o.osso === 'string') bw[this.ix[o.osso]] += wb; else for (const [nm, pw] of o.osso) bw[this.ix[nm]] += wb * pw;
        if (o.u) { u += o.u(x, y, z) * wb; uw += wb; }
        if (dd < g.borda * 6) { const wc = Math.exp(-dd / g.borda); let c = o.pinta ? o.pinta(x, y, z, gx, gy, gz) : C[o.cor] || C.base; r += c[0] * wc; gr += c[1] * wc; b += c[2] * wc; w += wc; { const mk = o.mask ?? g.mask ?? 0; m += (typeof mk === 'function' ? mk(x, y, z, gx, gy, gz) : mk) * wc; } dt += (o.det ?? g.det) * wc; gs += (typeof o.gris === 'function' ? o.gris(x, y, z) : o.gris || 0) * wc; ju += (o.juba || 0) * wc; na += (o.nariz || 0) * wc; } }
      let c = [r / w, gr / w, b / w]; if (g.pinta) c = g.pinta(c, x, y, z, gx, gy, gz, ao) || c;
      const ka = g.ao0 ? 1 : ao * (0.93 + 0.07 * Math.max(0, gy)); this._v([x, y, z], [gx, gy, gz], [c[0] * ka, c[1] * ka, c[2] * ka], null, [uw ? u / uw : 0, m / w, dt / w, gs / w], [ju / w, 0, na / w, g.brilho || 0]);
      const top = []; for (let i = 0; i < nB; i++) if (bw[i] > 1e-4) top.push(i); top.sort((p, q) => bw[q] - bw[p]); let tot = 0; for (let i = 0; i < 4 && i < top.length; i++) tot += bw[top[i]]; for (let i = 0; i < 4; i++) { P.si.push(top[i] ?? 0); P.sw.push(i < top.length ? bw[top[i]] / tot : 0); }
    }
    const cid = (i, j, k) => vid[i + (j + k * n[1]) * n[0]], q = [0, 0, 0];
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const o = i + j * sx + k * sxy, v0 = val[o];
      for (let d = 0; d < 3; d++) { const v1 = val[o + (d === 0 ? 1 : d === 1 ? sx : sxy)]; if ((v0 < 0) === (v1 < 0)) continue; const a1 = (d + 1) % 3, a2 = (d + 2) % 3; q[0] = i; q[1] = j; q[2] = k; if (q[a1] < 1 || q[a2] < 1) continue;
        const f = (p, r) => { const t = [i, j, k]; t[a1] -= p; t[a2] -= r; return cid(t[0], t[1], t[2]); }, a = f(1, 1), b = f(0, 1), c = f(0, 0), e2 = f(1, 0); if (a < 0 || b < 0 || c < 0 || e2 < 0) continue;
        this._quad(base + a, base + b, base + c, base + e2, v0 < 0); } }
  }
  _quad(a, b, c, d, frente) { const p = this.P.pos, D = (i, j) => (p[i * 3] - p[j * 3]) ** 2 + (p[i * 3 + 1] - p[j * 3 + 1]) ** 2 + (p[i * 3 + 2] - p[j * 3 + 2]) ** 2, I = this.P.idx; if (!frente) [b, d] = [d, b]; if (D(a, c) <= D(b, d)) I.push(a, b, c, a, c, d); else I.push(a, b, d, b, c, d); }
  _v(p, n, c, peso, bx, by) { const P = this.P; P.pos.push(p[0], p[1], p[2]); P.nor.push(n[0], n[1], n[2]); P.col.push(c[0], c[1], c[2]); P.bx.push(...(bx || [0, 0, 0, 0])); P.by.push(...(by || [0, 0, 0, 0]));
    if (peso) { const L = typeof peso === 'string' ? [[peso, 1]] : peso; let t = 0; for (const q of L) t += q[1]; for (let i = 0; i < 4; i++) { P.si.push(L[i] ? this.ix[L[i][0]] : 0); P.sw.push(L[i] ? L[i][1] / t : 0); } } }
  // ---------- peças em polígonos ----------
  // grade de pontos f(i/nu, j/nv) => p ou { p, c, w, bx, by }; fechada em v (tubo) com fecha = true; vira = inverte o lado de fora
  grade(osso, nu, nv, f, o = {}) {
    const c0 = o.cor ? cor((this.cores || {})[o.cor] || o.cor) : [0.5, 0.5, 0.5], W = o.fecha ? nv : nv + 1, base = this.P.pos.length / 3, pt = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j < W; j++) { const r = f(i / nu, j / nv, i, j); pt.push(Array.isArray(r) ? { p: r } : r); }
    const at = (i, j) => pt[i * W + (o.fecha ? (j + nv) % nv : Math.max(0, Math.min(nv, j)))].p, N = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j < W; j++) { const du = sub(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j)), dv = sub(at(i, j + 1), at(i, j - 1)); let q = cross(dv, du); if (len(q) < 1e-12) q = o.ponta && i > nu / 2 ? sub(at(nu, j), at(nu - 1, j)) : o.ponta ? sub(at(0, j), at(1, j)) : [0, 1, 0]; q = norm(q); N.push(o.vira ? mul(q, -1) : q); }
    let inv = !!o.vira;
    if (o.centro || o.fora) { let s = 0; pt.forEach((r, i) => { s += dot(N[i], o.fora ? o.fora : sub(r.p, o.centro)); }); if (s < 0) { for (let i = 0; i < N.length; i++) N[i] = mul(N[i], -1); inv = !inv; } }
    pt.forEach((r, i) => { const c = r.c ? cor(r.c) : c0; this._v(r.p, N[i], c, r.w || osso, r.bx || [o.u || 0, o.mask || 0, o.det ?? 0, o.gris || 0], r.by || [o.juba || 0, o.corte || 0, o.nariz || 0, o.brilho || 0]); });
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const J = j + 1 === W ? 0 : j + 1, a = base + i * W + j, b = base + i * W + J, c = base + (i + 1) * W + J, d = base + (i + 1) * W + j; this._quad(a, b, c, d, inv ? true : false); }
  }
  // esfera achatada; polo na direção rot(y)
  bola(osso, c, r, o = {}) { const n = o.n || (this.longe ? 6 : 10), m = rotInv(o.rot), nu = Math.max(3, Math.round(n * 0.6)); if (typeof r === 'number') r = [r, r, r];
    this.grade(osso, nu, n, (u, v) => { const a = u * Math.PI, b = v * TAU, l = [Math.sin(a) * Math.cos(b) * r[0], Math.cos(a) * r[1], Math.sin(a) * Math.sin(b) * r[2]]; return add(c, [m[0] * l[0] + m[3] * l[1] + m[6] * l[2], m[1] * l[0] + m[4] * l[1] + m[7] * l[2], m[2] * l[0] + m[5] * l[1] + m[8] * l[2]]); }, { fecha: true, centro: c, ponta: true, ...o }); }
  // tubo por uma lista de pontos [p, raio, cor?, osso?]; achata = [largura, espessura] em relação ao raio, com o lado largo em "lado"
  tubo(osso, pts, o = {}) {
    const n = o.n || (this.longe ? 4 : 7), K = pts.length - 1, [aw, ah] = o.achata || [1, 1], mid = pts[Math.round(K / 2)][0]; let L0 = o.lado || [1, 0, 0];
    const ang = o.giro || 0; const F = pts.map((q, i) => { const d = norm(sub(pts[Math.min(K, i + 1)][0], pts[Math.max(0, i - 1)][0])); let s = sub(L0, mul(d, dot(L0, d))); if (len(s) < 1e-4) s = cross(d, [0, 0, 1]); s = norm(s); L0 = s; return [s, cross(d, s)]; });
    this.grade(osso, K, n, (u, v, i) => { const [p, r, c, w] = pts[i], [s, t] = F[i], a = v * TAU + ang; return { p: add(p, add(mul(s, Math.cos(a) * r * aw), mul(t, Math.sin(a) * r * ah))), c, w }; }, { fecha: true, ponta: true, ...o, _m: mid });
  }
  // mecha de pelo: curva de a até b passando por m (ponta fina)
  mecha(osso, a, m, b, larg, esp, c0, c1, o = {}) { const K = o.k || (this.longe ? 2 : 4), p = []; for (let i = 0; i <= K; i++) { const t = i / K, q = add(add(mul(a, (1 - t) * (1 - t)), mul(m, 2 * t * (1 - t))), mul(b, t * t)); p.push([q, larg * Math.max(0.04, o.reta ? 1 - t * 0.5 : Math.pow(1 - t, 0.75) * (0.55 + 1.3 * Math.sqrt(t) * (1 - t * 0.35))), mistura(c0, c1, t)]); }
    const meio = sub(m, o.dentro || lerp(a, b, 0.5)), d = norm(sub(b, a)); let lado = norm(cross(d, len(meio) < 1e-4 ? [0, 1, 0] : meio)); this.tubo(osso, p, { n: this.longe ? 3 : 5, achata: [1, esp / larg], lado: o.lado || lado, det: 0.8, ...o }); }
  // orelha/folha: chapa curva com frente e verso. d = direção, l = lado, f = frente; w(t) = meia largura; conca = profundidade
  folha(osso, b, d, f, comp, w, o = {}) {
    d = norm(d); f = norm(sub(f, mul(d, dot(f, d)))); const l = norm(cross(d, f)), nu = o.nu || (this.longe ? 3 : 7), nv = o.nv || (this.longe ? 3 : 6), ca = o.conca || 0, cv = o.curva || 0, es = o.esp || comp * 0.05, c0 = (this.cores || {})[o.cor] || o.cor, c1 = (this.cores || {})[o.dentro] || o.dentro || c0;
    const P = (t, s, k) => { const W = w(t), x = s * W; return add(b, add(add(mul(d, t * comp), mul(l, x)), mul(f, ca * (s * s) * Math.min(1, W / (o.wm || W || 1)) - cv * t * t + k * es * (1 - Math.abs(s) ** 3) * Math.min(1, 1.15 - t)))); };
    for (const k of [1, -1]) this.grade(osso, nu, nv, (t, v) => { const s = v * 2 - 1, br = k > 0 ? passo(1, 0.45, Math.abs(s)) * passo(1.02, 0.75, t) : 0; return { p: P(t, s, k), c: k > 0 ? mistura(c0, c1, br) : c0, by: [0, o.corte ? passo(0.45, 0.85, s * (o.corte)) * passo(0.35, 0.6, t) * passo(1, 0.75, t) : 0, 0, 0], ...(o.w ? { w: o.w(t) } : {}) }; }, { det: 0.6, ...o, cor: c0, fora: mul(f, k) });
  }
  // olho com íris, pupila e brilho; pálpebra num osso próprio (gira em volta do eixo para fechar)
  olho(osso, lado, p, r, dir, o = {}) {
    dir = norm(dir); const up = norm(sub([0, 1, 0], mul(dir, dir[1]))), l = cross(up, dir), C = { pupila: '#0d0a08', iris: '#4a2d16', borda: '#1a110b', fora: '#241a14', palpebra: 'base', ...o }, D = (a, b) => add(mul(dir, Math.cos(a)), add(mul(l, Math.sin(a) * Math.cos(b)), mul(up, Math.sin(a) * Math.sin(b))));
    if (this.longe) { this.bola(osso, p, r * 1.02, { cor: C.pupila, brilho: 1, n: 6 }); if (o.branco) return; this.bola(osso, add(p, mul(norm(add(add(dir, mul(up, 0.5)), [lado * 0.2, 0, 0])), r * 0.8)), r * 0.34, { cor: '#ffffff', brilho: 0.4, n: 4 }); return; }
    const an = o.pupilaTam ?? 0.42, ir = o.irisTam ?? 0.86, A = [[0.001, C.pupila], [an * 0.92, C.pupila], [an * 1.05, C.iris], [ir * 0.86, mistura(C.iris, '#ffffff', 0.06)], [ir * 0.98, C.borda], [ir * 1.1, C.fora], [1.45, C.fora], [2.1, C.fora]];
    this.grade(osso, A.length - 1, 14, (u, v, i) => ({ p: add(p, mul(D(A[i][0], v * TAU), r)), c: A[i][1] }), { fecha: true, centro: p, ponta: true, brilho: 1 });
    const br = norm(add(add(dir, mul(up, 0.55)), [lado * 0.25 + 0.12, 0, 0])), b2 = norm(add(add(dir, mul(up, -0.45)), [lado * 0.2 - 0.2, 0, 0]));
    for (const [q, k, f] of [[br, 0.3, 0.77], [b2, 0.13, 0.93]]) this.bola(osso, add(p, mul(q, r * f)), r * k, { cor: '#ffffff', brilho: 0.4, n: 7 });
    if (o.semPalpebra) return; const nome = 'palp' + (lado < 0 ? 'E' : 'D'), R = r * (o.palpR || 1.12), aberto = o.aberto ?? 1.35; this.osso(nome, osso, p); this.olhos.push({ osso: nome, eixo: l, fecha: aberto });
    this.grade(nome, 6, 10, (u, v) => { const el = mix(-0.8, 1.35, u) + aberto, az = mix(-1.72, 1.72, v), k = 1 - 0.05 * passo(0.12, 0, u); return add(p, mul(add(add(mul(dir, Math.cos(az) * Math.cos(el)), mul(l, Math.sin(az))), mul(up, Math.cos(az) * Math.sin(el))), R * k)); }, { centro: p, cor: C.palpebra, det: 0.5, ...(o.palpX || {}) });
  }
  // escala por osso assada nos vértices e nas juntas: E = { cabeca: 1.3, pernaFE1: [1.2, 1, 1.2] ... } em volta da junta; os filhos acompanham
  _escalas(E) {
    const M = this.ossos.map(b => { const k = E[b.nome] ?? 1; return Array.isArray(k) ? k : [k, k, k]; }), novo = [], T = []; // T: p -> novo + acum*(p - pos)
    this.ossos.forEach((b, i) => { const pi = b.pai ? this.ix[b.pai] : -1; if (pi < 0) { novo[i] = [...b.pos]; T[i] = M[i]; } else { const pp = this.ossos[pi].pos, k = T[pi]; novo[i] = [0, 1, 2].map(j => novo[pi][j] + (b.pos[j] - pp[j]) * k[j]); T[i] = [0, 1, 2].map(j => k[j] * M[i][j]); if (E[b.nome + '!']) T[i] = M[i]; } });
    const P = this.P, V = P.pos.length / 3; for (let v = 0; v < V; v++) { const q = [0, 0, 0]; for (let s = 0; s < 4; s++) { const w = P.sw[v * 4 + s]; if (!w) continue; const b = P.si[v * 4 + s], o = this.ossos[b].pos; for (let j = 0; j < 3; j++) q[j] += w * (novo[b][j] + (P.pos[v * 3 + j] - o[j]) * T[b][j]); } P.pos[v * 3] = q[0]; P.pos[v * 3 + 1] = q[1]; P.pos[v * 3 + 2] = q[2]; }
    this.ossos.forEach((b, i) => { b.pos = novo[i]; });
  }
  fim(extra = {}) {
    const todas = this.grupos.flatMap(g => g.formas); for (const g of this.grupos) { this._malha(g, todas); if (!this.longe) for (const z of g.zonas || []) this._malha(g, todas, z); }
    if (this.escalas) this._escalas(this.escalas);
    { const p = this.P.pos, n = this.P.nor, I = this.P.idx; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      if ((uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; } } }
    const P = this.P, V = P.pos.length / 3, u8 = a => { const r = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) r[i] = Math.max(0, Math.min(255, Math.round(a[i] * 255))); return r; };
    return { position: new Float32Array(P.pos), normal: new Float32Array(P.nor), color: new Float32Array(P.col), skinIndex: new Uint8Array(P.si), skinWeight: new Float32Array(P.sw), bx: new Float32Array(P.bx), by: u8(P.by), index: V > 65535 ? new Uint32Array(P.idx) : new Uint16Array(P.idx), ossos: this.ossos, olhos: this.olhos, vertices: V, triangulos: P.idx.length / 3, ...extra };
  }
}
