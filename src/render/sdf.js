// Construtor de modelos suaves a partir das especificações JSON (formas + esqueleto).
// Campo de distância com união suave -> malha por "surface nets" -> cores, oclusão e pesos de esqueleto.
// Não depende do three.js: pode rodar no navegador ou no node.

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const hex = h => { const n = parseInt(h.slice(1), 16); const f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)]; };
function rotInv(r) { // matriz inversa (transposta) de Euler XYZ
  const [a, b, c] = r || [0, 0, 0], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
  const m = [cb * cc, -cb * sc, sb, ca * sc + sa * sb * cc, ca * cc - sa * sb * sc, -sa * cb, sa * sc - ca * sb * cc, sa * cc + ca * sb * sc, ca * cb];
  return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
}

function prepare(spec, variant) {
  const tags = spec.tipo === 'humano' ? (spec.variantes[variant]?.tags || []) : [variant];
  const shapes = spec.formas.filter(s => !s.so || tags.includes(s.so)).map(s => {
    const o = { ...s };
    if (s.t === 'cap') { o.ba = [s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]]; o.bb = o.ba[0] ** 2 + o.ba[1] ** 2 + o.ba[2] ** 2 || 1e-9; o.len = Math.sqrt(o.bb); o.ax = o.ba.map(v => v / o.len); }
    else { o.m = rotInv(s.rot); }
    const R = s.t === 'cap' ? Math.max(...s.r) : Math.max(...s.r);
    const pts = s.t === 'cap' ? [s.a, s.b] : [s.c];
    o.min = [0, 1, 2].map(i => Math.min(...pts.map(p => p[i])) - R - (s.ruido || 0) - 0.02);
    o.max = [0, 1, 2].map(i => Math.max(...pts.map(p => p[i])) + R + (s.ruido || 0) + 0.02);
    return o;
  });
  shapes.sort((a, b) => (a.op === 'sub') - (b.op === 'sub')); // 1.8.2: vincos (subtração) depois das formas
  const cores = spec.tipo === 'humano' ? spec.variantes[variant].cores : spec.cores;
  return { shapes, cores };
}
function dShape(o, x, y, z) {
  let d;
  if (o.t === 'cap') {
    const px = x - o.a[0], py = y - o.a[1], pz = z - o.a[2];
    let t = (px * o.ba[0] + py * o.ba[1] + pz * o.ba[2]) / o.bb; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - o.ba[0] * t, qy = py - o.ba[1] * t, qz = pz - o.ba[2] * t;
    d = Math.sqrt(qx * qx + qy * qy + qz * qz) - (o.r[0] + (o.r[1] - o.r[0]) * t);
  } else {
    const px = x - o.c[0], py = y - o.c[1], pz = z - o.c[2], m = o.m;
    const lx = (m[0] * px + m[1] * py + m[2] * pz) / o.r[0], ly = (m[3] * px + m[4] * py + m[5] * pz) / o.r[1], lz = (m[6] * px + m[7] * py + m[8] * pz) / o.r[2];
    const k0 = Math.sqrt(lx * lx + ly * ly + lz * lz), k1 = Math.sqrt((lx / o.r[0]) ** 2 + (ly / o.r[1]) ** 2 + (lz / o.r[2]) ** 2) || 1e-9;
    d = (k0 * (k0 - 1)) / k1;
  }
  if (o.ruido) d += (noise3(x * 22, y * 22, z * 22) - 0.5) * 2 * o.ruido;
  return d;
}
function field(P, x, y, z) {
  let d = 1e9;
  for (const o of P.shapes) {
    if (x < o.min[0] - 0.1 || y < o.min[1] - 0.1 || z < o.min[2] - 0.1 || x > o.max[0] + 0.1 || y > o.max[1] + 0.1 || z > o.max[2] + 0.1) continue;
    d = o.op === 'sub' ? smax(d, -dShape(o, x, y, z), o.k) : smin(d, dShape(o, x, y, z), o.k);
  }
  return d;
}

function vor(x, y, z, c) { // Voronoi 3D: F1, F2 e id da célula
  const X = x / c, Y = y / c, Z = z / c, xi = Math.floor(X), yi = Math.floor(Y), zi = Math.floor(Z);
  let f1 = 9, f2 = 9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k;
    const px = cx + hash3(cx, cy, cz), py = cy + hash3(cy, cz, cx + 7), pz = cz + hash3(cz, cx, cy + 13);
    const d = Math.hypot(X - px, Y - py, Z - pz);
    if (d < f1) { f2 = f1; f1 = d; id = hash3(cx, cy, cz + 3); } else if (d < f2) f2 = d;
  }
  return [f1, f2, id];
}
function shapeColor(spec, P, o, x, y, z, nx, ny, nz) {
  const C = P.cores; let c = (C[o.cor] || C.base || [0.5, 0.5, 0.5]).slice();
  if (o.ventre && ny < -0.15 && C.ventre) { const t = Math.min(1, (-ny - 0.15) * 1.6); for (let i = 0; i < 3; i++) c[i] += (C.ventre[i] - c[i]) * t; }
  const pd = spec.padrao, pad = o.padrao;
  if (pad && pd?.tipo === 'listras' && C.listra) {
    let u, per = pd.periodo, w = pd.largura;
    if (pad === 'listrasCorpo') { u = z < -0.2 ? z * 0.8 - (y - 1.0) * 0.35 : z + (y - 1.0) * 0.1; }
    else if (pad === 'listrasPerna') { u = y; per *= y < 0.45 ? 0.5 : 0.75; }
    else if (pad === 'listrasCoxa') { u = z * 0.55 - y * 0.85; per *= 0.95; }
    else if (o.t === 'cap') { u = (x - o.a[0]) * o.ax[0] + (y - o.a[1]) * o.ax[1] + (z - o.a[2]) * o.ax[2]; per *= y < 0.45 ? 0.55 : 0.8; }
    else u = z;
    u += (noise3(x * 6, y * 6, z * 6) - 0.5) * pd.ondula * 4;
    const f = u / per - Math.floor(u / per);
    if (f < w && !(o.ventre && ny < -0.75)) c = C.listra.slice();
  }
  if (pad && pd?.tipo === 'manchas') {
    const pe = pad === 'manchasPerna', peU = pad === 'manchasPernaU'; // 1.8.2: no Ultra a mancha desce a perna toda (só a canela fica clara)
    const cell = pe ? pd.celula * 0.6 : peU ? pd.celula * 0.42 : pd.celula;
    const [f1, f2, id] = vor(x, y * 0.85, z, cell);
    const line = (f2 - f1) * cell < pd.linha * (pe ? 1.4 : peU ? 0.8 : 1);
    if (line || (pe && y < 0.75) || (peU && y < 0.2 + (noise3(x * 9, y * 9, z * 9) - 0.5) * 0.12) || (o.ventre && ny < -0.6)) c = C.claro.slice();
    else { const v = 0.8 + id * 0.4; c = c.map(k => k * v); }
  }
  if (o.aneis) { const u = (x - o.a[0]) * o.ax[0] + (y - o.a[1]) * o.ax[1] + (z - o.a[2]) * o.ax[2]; const r = 0.82 + 0.18 * Math.abs(Math.sin(u * 70)); c = c.map(k => k * r); }
  return c;
}

// 1.8.2: gráfico Ultra usa o bloco "ultra" do JSON (formas, ossos e cores próprios) e as camadas de cor.
// Sem o bloco, o Ultra usa as formas do Alto sem o ruído da pele e com camadas automáticas.
export function ultraSpec(spec) {
  const u = spec.ultra || {};
  let formas = (u.formas || spec.formas).map(f => (f.ruido && !f.tufo && !u.formas ? { ...f, ruido: 0 } : f));
  if (!u.formas && spec.tipo !== 'humano') formas = formas.concat(juntasAuto(spec, formas));
  return estilizar({ ...spec, celula: u.celula ?? spec.celula, formas, ossos: u.ossos || spec.ossos, extras: u.extras || spec.extras,
    cores: { ...spec.cores, ...(u.cores || {}) }, padrao: u.padrao || spec.padrao, camadas: u.camadas || autoCamadas(spec), variantes: u.variantes || spec.variantes, corNitida: u.corNitida, _ultra: true });
}
// 1.8.4b: gráfico único (realista + animação, estilo "Zoo Life"): cabeça um pouco maior, olhos maiores e pernas um pouco
// mais grossas. Valores padrão para todas as espécies (inclusive de DLC); o JSON pode trocar com o bloco "estilo".
export const ESTILO = { cabeca: 1.15, olho: 1.3, perna: 1.08, escala: 1 };
export const estilo = spec => ({ ...ESTILO, ...(spec?.tipo === 'humano' ? { perna: 1 } : {}), ...(spec?.estilo || {}) });
export function estilizar(sp) {
  const E = estilo(sp), ossos = sp.ossos, cab = ossos.find(b => b.nome === 'cabeca');
  if (sp._estilo || (E.cabeca === 1 && E.olho === 1 && E.perna === 1)) return sp;
  const sub = new Set(); if (cab) { const walk = n => { sub.add(n); for (const b of ossos) if (b.pai === n) walk(b.nome); }; walk('cabeca'); }
  const P = cab?.pos, k = E.cabeca, sc = p => !P ? p : p.map((v, i) => P[i] + (v - P[i]) * k);
  const formas = sp.formas.map(f => {
    if (sub.has(f.osso)) { const o = { ...f, r: f.r.map(v => v * k) }; if (f.k != null) o.k = f.k * k; if (f.ruido) o.ruido = f.ruido * k; if (f.c) o.c = sc(f.c); if (f.a) { o.a = sc(f.a); o.b = sc(f.b); } return o; }
    if (E.perna !== 1 && /^perna/.test(f.osso) && f.op !== 'sub') return { ...f, r: f.r.map(v => v * E.perna) };
    return f;
  });
  return { ...sp, ossos: ossos.map(b => sub.has(b.nome) && b !== cab ? { ...b, pos: sc(b.pos) } : b), formas,
    extras: (sp.extras || []).map(e => e.tipo === 'olho' && sub.has(e.osso) ? { ...e, pos: sc(e.pos), r: e.r * k * E.olho } : e), _estilo: true };
}
// espécie sem bloco "ultra" (DLC): marca joelho, jarrete e boleto nas juntas das pernas e alarga o casco embaixo
function juntasAuto(spec, formas) {
  const out = [];
  for (const b of spec.ossos) {
    if (!/^perna.*[23]$/.test(b.nome)) continue;
    const c = formas.find(f => f.t === 'cap' && f.osso === b.nome && Math.hypot(f.a[0] - b.pos[0], f.a[1] - b.pos[1], f.a[2] - b.pos[2]) < 0.02); if (!c) continue;
    const r = c.r[0]; out.push({ t: 'eli', osso: b.nome, c: b.pos, r: [r * 1.22, r * 1.12, r * 1.28], k: Math.max(0.01, r * 0.5), cor: c.cor || 'base', padrao: c.padrao });
  }
  for (const f of formas) if (f.cor === 'casco' && f.t === 'cap') out.push({ ...f, r: [f.r[0], f.r[1] * 1.3], b: [f.b[0], Math.min(f.b[1], 0), f.b[2]] });
  return out;
}
function autoCamadas(spec) {
  if (spec.tipo === 'humano') return { variacao: 0.04 };
  const top = Math.max(...spec.ossos.map(b => b.pos[1]));
  return { dorso: { forca: 0.18 }, sujeira: { altura: Math.min(0.45, top * 0.22), forca: spec.tipo === 'ave' ? 0.15 : 0.45 }, variacao: 0.07 };
}
// camadas de cor do Ultra: dorso mais escuro, sujeira subindo do chão e variação grande de tom
function camadas(CM, C, c, x, y, z, ny, ao) {
  c = c.slice();
  const mix = (to, t) => { if (t > 0) for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * Math.min(1, t); };
  if (CM.dorso) { const d = CM.dorso, to = C.dorso || c.map(k => k * 0.62); mix(to, sstep(0.15, 0.85, ny) * (d.forca ?? 0.3) * (d.min == null || y > d.min ? 1 : 0)); }
  if (CM.sujeira) { const s = CM.sujeira, h = s.altura ?? 0.3, n = noise3(x * 7, y * 7, z * 7) - 0.5, n2 = noise3(x * 23, y * 23, z * 23) - 0.5;
    const t = (1 - sstep(h * 0.25, h, y + (n * 0.6 + n2 * 0.25) * h)) * (s.forca ?? 0.5); mix(C.sujeira || [0.16, 0.11, 0.07], t); }
  if (CM.manchas) { const s = CM.manchas, n = noise3(x * s.escala, y * s.escala, z * s.escala); mix(C[s.cor] || C.sujeira || [0.2, 0.15, 0.1], sstep(s.limiar, s.limiar + 0.08, n) * s.forca * (y < (s.ate ?? 9) ? 1 : 0)); }
  const v = CM.variacao ?? 0.06, k = 1 + ((noise3(x * 1.7 + 3, y * 1.7, z * 1.7) - 0.5) * 1.6 + (noise3(x * 6, y * 6, z * 6 + 5) - 0.5) * 0.6) * v;
  const w = 1 + (noise3(x * 2.3, y * 2.3 + 9, z * 2.3) - 0.5) * v * 0.6; // leve troca de matiz (mais quente ou mais frio)
  return [c[0] * k * w, c[1] * k, c[2] * k / w, (0.3 + 0.7 * Math.pow(ao, 1.4))];
}
export function buildMesh(spec, variant = 'M', opts = {}) {
  if (opts.ultra && !spec._ultra) spec = ultraSpec(spec);
  if (opts.lod > 1) spec = { ...spec, celula: spec.celula * opts.lod }; // 1.8.4b: perfil Leve = mesma forma com célula maior (menos triângulos)
  const P = prepare(spec, variant), CM = spec._ultra ? spec.camadas : null;
  P.cores = Object.fromEntries(Object.entries(P.cores).map(([k, v]) => [k, hex(v)]));
  const cell = spec.celula;
  const mn = [0, 1, 2].map(i => Math.min(...P.shapes.map(s => s.min[i])) - cell * 2);
  const mx = [0, 1, 2].map(i => Math.max(...P.shapes.map(s => s.max[i])) + cell * 2);
  const n = mn.map((v, i) => Math.ceil((mx[i] - v) / cell));
  const [nx, ny, nz] = n, sx = nx + 1, sy = ny + 1, sxy = sx * sy;
  const vals = new Float32Array(sx * sy * (nz + 1));
  for (let k = 0; k <= nz; k++) { const z = mn[2] + k * cell; for (let j = 0; j <= ny; j++) { const y = mn[1] + j * cell; for (let i = 0; i <= nx; i++) vals[i + j * sx + k * sxy] = field(P, mn[0] + i * cell, y, z); } }
  // vértices: um por célula cortada pela superfície
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { const v = vals[(i + (c & 1)) + (j + ((c >> 1) & 1)) * sx + (k + (c >> 2)) * sxy]; cv[c] = v; if (v < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let ax = 0, ay = 0, az = 0, cnt = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      ax += (a & 1) + (((b & 1) - (a & 1)) * t); ay += ((a >> 1) & 1) + ((((b >> 1) & 1) - ((a >> 1) & 1)) * t); az += (a >> 2) + (((b >> 2) - (a >> 2)) * t); cnt++;
    }
    vid[i + j * nx + k * nx * ny] = pos.length / 3;
    pos.push(mn[0] + (i + ax / cnt) * cell, mn[1] + (j + ay / cnt) * cell, mn[2] + (k + az / cnt) * cell);
  }
  // faces: uma quad por aresta da grade que cruza a superfície
  const idx = [], cid = (i, j, k) => vid[i + j * nx + k * nx * ny];
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const p = [i, j, k], v0 = vals[i + j * sx + k * sxy];
    for (let d = 0; d < 3; d++) {
      const q = p.slice(); q[d]++; if (q[d] > n[d]) continue;
      const v1 = vals[q[0] + q[1] * sx + q[2] * sxy]; if ((v0 < 0) === (v1 < 0)) continue;
      const u = (d + 1) % 3, w = (d + 2) % 3;
      if (p[u] < 1 || p[w] < 1 || p[u] >= n[u] || p[w] >= n[w] || p[d] >= n[d]) continue;
      const c = (du, dw) => { const r = p.slice(); r[u] -= du; r[w] -= dw; return cid(r[0], r[1], r[2]); };
      const a = c(1, 1), b = c(0, 1), cc = c(0, 0), dd = c(1, 0);
      if (a < 0 || b < 0 || cc < 0 || dd < 0) continue;
      if (v0 < 0) idx.push(a, b, cc, a, cc, dd); else idx.push(a, cc, b, a, dd, cc);
    }
  }
  // normais pelo gradiente, cores, oclusão e pesos
  const V = pos.length / 3, nor = new Float32Array(V * 3), col = new Float32Array(V * 3), si = new Uint16Array(V * 4), sw = new Float32Array(V * 4), pel = CM ? new Float32Array(V) : null;
  const boneIx = Object.fromEntries(spec.ossos.map((b, i) => [b.nome, i]));
  const e = cell * 0.5, ao1 = cell * 3, ao2 = cell * 7, blend = cell * (spec.corNitida ?? 1.2), sig = Math.max(0.012, cell * 2.5);
  const dist = new Float32Array(P.shapes.length);
  for (let v = 0; v < V; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    let gx = field(P, x + e, y, z) - field(P, x - e, y, z), gy = field(P, x, y + e, z) - field(P, x, y - e, z), gz = field(P, x, y, z + e) - field(P, x, y, z - e);
    const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    nor[v * 3] = gx; nor[v * 3 + 1] = gy; nor[v * 3 + 2] = gz;
    let dmin = 1e9; for (let s = 0; s < P.shapes.length; s++) { const o = P.shapes[s]; if (o.op === 'sub') { dist[s] = 9; continue; } const d = (x < o.min[0] || y < o.min[1] || z < o.min[2] || x > o.max[0] || y > o.max[1] || z > o.max[2]) ? 9 : dShape(o, x, y, z); dist[s] = d; if (d < dmin) dmin = d; }
    let cr = 0, cg = 0, cb = 0, cw = 0, pw = 0; const bw = new Float32Array(spec.ossos.length);
    for (let s = 0; s < P.shapes.length; s++) {
      const o = P.shapes[s]; if (o.op === 'sub') continue; const dd = dist[s] - dmin; if (dd > sig * 6) continue;
      const wb = Math.exp(-dd / sig); bw[boneIx[o.osso]] += wb;
      if (dd < blend * 5) { const wc = Math.exp(-dd / blend); const c = shapeColor(spec, P, o, x, y, z, gx, gy, gz); cr += c[0] * wc; cg += c[1] * wc; cb += c[2] * wc; cw += wc; pw += (o.pelo ?? 1) * wc; }
    }
    const a1 = Math.min(1, Math.max(0, field(P, x + gx * ao1, y + gy * ao1, z + gz * ao1) / ao1)), a2 = Math.min(1, Math.max(0, field(P, x + gx * ao2, y + gy * ao2, z + gz * ao2) / ao2));
    const ao = 0.45 + 0.55 * Math.pow(a1 * 0.5 + a2 * 0.5, 0.8);
    const fur = 0.9 + 0.2 * noise3(x * 25, y * 25, z * 25), lift = 0.92 + 0.08 * Math.max(0, gy);
    let m = (ao * fur * lift) / (cw || 1);
    if (CM) { const c = camadas(CM, P.cores, [cr / (cw || 1), cg / (cw || 1), cb / (cw || 1)], x, y, z, gy, ao); cr = c[0]; cg = c[1]; cb = c[2]; m = c[3] * (0.95 + 0.1 * noise3(x * 25, y * 25, z * 25)) * lift; }
    col[v * 3] = cr * m; col[v * 3 + 1] = cg * m; col[v * 3 + 2] = cb * m; if (pel) pel[v] = pw / (cw || 1);
    const top = [...bw.keys()].sort((a, b) => bw[b] - bw[a]).slice(0, 4); const tot = top.reduce((t, b) => t + bw[b], 0) || 1;
    top.forEach((b, i) => { si[v * 4 + i] = b; sw[v * 4 + i] = bw[b] / tot; });
  }
  // corrige a orientação dos triângulos pela normal do campo
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
    if (fx * (nor[a * 3] + nor[b * 3] + nor[c * 3]) + fy * (nor[a * 3 + 1] + nor[b * 3 + 1] + nor[c * 3 + 1]) + fz * (nor[a * 3 + 2] + nor[b * 3 + 2] + nor[c * 3 + 2]) < 0) { idx[t + 1] = c; idx[t + 2] = b; }
  }
  return { position: new Float32Array(pos), normal: nor, color: col, skinIndex: si, skinWeight: sw, index: V > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), ossos: spec.ossos, extras: spec.extras || [], ...(pel && pel.some(p => p > 1.2) ? { pelo: pel } : {}), vertices: V, triangulos: idx.length / 3 };
}
