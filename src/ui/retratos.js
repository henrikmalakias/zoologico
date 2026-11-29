// 1.8.5: retratos dos animais (foto do próprio modelo 3D no estilo da 1.8.4b) e avatares dos funcionários (desenho SVG).
// Retrato: tirado UMA vez por espécie/sexo num renderizador pequeno separado, guardado como imagem no aparelho
// (IndexedDB) e reaproveitado em todos os painéis. Espécie de DLC sem modelo próprio ganha foto do modelo simples;
// se nada der certo (sem WebGL), fica um desenho genérico. Nenhum campo do save muda.
import * as THREE from 'three';
import { spec } from '../render/library.js';
import { library } from '../render/world.js';
import { instance as sdfInstance } from '../render/sdfThree.js';
import { buildAnimal } from '../render/models.js';
import { gradeMaterial, RIM, SAT } from '../render/ultra.js';
import { cacheGet, cacheSet } from '../save/save.js';
import { content } from '../content/registry.js';
import { svg } from './icons.js';

const RET = 'r2';      // muda quando o enquadramento/luz mudar (refaz as fotos)
const PX = 224;        // tamanho da foto (px); mostrada com até ~84 px na tela
// cor do fundo do retrato pelo bioma (fundo do círculo; a foto é recortada sem fundo)
export const COR_BIOMA = { savana: ['#ffe39a', '#f2c14e'], floresta: ['#cdeaa8', '#7fb85a'] };
const corBioma = (C, S) => COR_BIOMA[S?.bioma] || ['#e8f1f3', '#9cc8cf'];
// ajustes finos de enquadramento: [peso da cabeça no centro, raio (x distância cabeça–peito), giro (rad), altura]
const ENQ = { zebra: { zoom: 1.25, desce: 0.12 }, girafa: { zoom: 1.5, desce: 0.12 }, flamingo: { zoom: 2.0, desce: 0.05, giro: 0.7 }, tartaruga: { zoom: 2.6, desce: 0.45, alto: 0.4 }, elefante: { zoom: 1.0, desce: 0.05, giro: 0.42 },
  hipopotamo: { zoom: 1.5 }, rinoceronte: { zoom: 1.25 }, gorila: { zoom: 1.6, exp: 1.9 }, macaco: { zoom: 1.7, exp: 1.2 }, leao: { zoom: 1.6 } };

const urls = new Map();     // chave -> dataURL (pronto)
const fila = [];            // retratos esperando foto
const pedidos = new Set();  // chaves já na fila ou carregando do cache
let rnd = null, world = null, rodando = false, ouvintes = new Set(), falhou = false;

export function init(w) { world = w; }
export function aoFicarPronto(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); }
export const pendentes = () => fila.length + (rodando ? 1 : 0) + [...pedidos].filter(k => !urls.has(k)).length;

function chaveDe(s, sp, sex) {
  const C = content(s), S = C.species[sp], sd = spec(sp);
  const sx = sp === 'leao' || sp === 'gorila' || S?.dimorfismo ? (sex === 'M' ? 'M' : 'F') : 'F';
  return { k: `retrato:${sp}:${sx}:${sd ? sd.versao : 'p'}:${RET}`, sx, S, sd };
}
// devolve a imagem pronta (ou null e pede a foto)
export function url(s, sp, sex) {
  const { k, sx, S, sd } = chaveDe(s, sp, sex);
  if (urls.has(k)) return urls.get(k);
  if (!pedidos.has(k) && !falhou) {
    pedidos.add(k);
    cacheGet(k).then(v => { if (typeof v === 'string' && v.startsWith('data:image')) { urls.set(k, v); avisa(); } else { fila.push({ k, sp, sx, S, sd }); proximo(); } })
      .catch(() => { fila.push({ k, sp, sx, S, sd }); proximo(); });
  }
  return null;
}
function avisa() { for (const f of ouvintes) { try { f(); } catch (e) { /* painel fechado */ } } }

// ---------- elemento pronto para os painéis ----------
// A "respiração" é uma animação de CSS com atraso negativo: o painel é redesenhado a cada segundo e o
// movimento continua do ponto onde estava (não recomeça). Parado na Economia e no perfil Leve (classe no app).
const fase = () => -((performance.now() % 3600) / 1000).toFixed(2) + 's';
export function elemento(s, sp, sex, size = 72, extra = '') {
  const C = content(s), S = C.species[sp], [c1, c2] = corBioma(C, S), u = url(s, sp, sex);
  const d = document.createElement('div'); d.className = 'retrato' + (extra ? ' ' + extra : ''); d.dataset.sp = sp;
  d.style.cssText = `width:${size}px;height:${size}px;background:radial-gradient(circle at 50% 38%, ${c1} 0 52%, ${c2} 100%)`;
  if (u) { const im = new Image(); im.src = u; im.alt = S?.nome || sp; im.draggable = false; im.style.animationDelay = fase(); d.append(im); }
  else d.innerHTML = `<span class="ret-vazio">${svg('pata', Math.round(size * 0.5))}</span>`;
  return d;
}

// ---------- foto ----------
function proximo() {
  if (rodando || !fila.length) return; rodando = true;
  const job = fila.shift();
  const tenta = (n) => {
    try {
      const obj = montar(job);
      if (obj === 'espera') { if (n < 600) return setTimeout(() => tenta(n + 1), 250); throw new Error('modelo demorou'); }
      const u = fotografar(obj, job.sp); urls.set(job.k, u); cacheSet(job.k, u).catch(() => {}); avisa();
    } catch (e) { console.warn('retrato', job.sp, e); falhou = falhou || !rnd; urls.set(job.k, null); }
    rodando = false;
    if (fila.length) setTimeout(proximo, 60); else setTimeout(liberar, 1500);
  };
  setTimeout(() => tenta(0), 30);
}
function liberar() { if (rodando || fila.length || !rnd) return; rnd.dispose(); rnd.forceContextLoss?.(); rnd = null; }

// modelo do estilo novo (o mesmo do mapa); enquanto gera, espera; DLC sem modelo próprio usa o modelo simples
function montar(job) {
  const { sp, sx, S, sd } = job;
  if (sd) {
    const L = library(), base = (sp === 'leao' || sp === 'gorila' || S?.dimorfismo ? sp + ':' + sx : sp + ':F');
    const k1 = base + (world?.leve ? ':l' : ':u'), k2 = base + (world?.leve ? ':u' : ':l');
    let tpl = L.get(k1) || L.get(k2); if (!tpl) { L.request(k1); return 'espera'; }
    const o = sdfInstance(tpl), mesh = o.children[0], U = tpl.userData;
    mesh.material = U.skinMat || U.baseMat || gradeMaterial(tpl.children[0].material.clone(), SAT.animal);
    for (const c of o.children) { if (c.userData.fur) c.visible = true; c.frustumCulled = false; }
    o.userData.tipo = 'sdf'; return o;
  }
  if (!world?.kit) throw new Error('sem kit');
  const g = buildAnimal(world.kit, sp, sx === 'M', S); g.userData.tipo = 'proc'; return g;
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// caixa dos vértices da cabeça (pose de repouso = posição da malha)
function caixaCabeca(o) {
  const B = o.userData.sdf.bones, mesh = o.userData.sdf.mesh; if (!B.cabeca) return null;
  const bones = mesh.skeleton.bones, alvo = new Set(); B.cabeca.traverse(b => { const i = bones.indexOf(b); if (i >= 0) alvo.add(i); });
  const g = mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, bx = new THREE.Box3(), v = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (alvo.has(SI.getComponent(i, j))) w += SW.getComponent(i, j); if (w > 0.5) bx.expandByPoint(v.fromBufferAttribute(P, i)); }
  if (bx.isEmpty()) return null; mesh.updateMatrixWorld(true); return bx.applyMatrix4(mesh.matrixWorld);
}
function fotografar(o, sp) {
  if (!rnd) {
    const cv = document.createElement('canvas'); cv.width = cv.height = PX;
    rnd = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    rnd.setPixelRatio(1); rnd.setSize(PX, PX, false); rnd.setClearColor(0x000000, 0);
    rnd.toneMapping = THREE.CustomToneMapping; rnd.toneMappingExposure = 1.0;
  }
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#eaf4ff', '#8a7a58', 1.45));
  const key = new THREE.DirectionalLight('#fff1d8', 2.3); sc.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe2ff', 0.6); sc.add(fill, fill.target);
  sc.add(o); o.updateMatrixWorld(true);
  // enquadramento: a cabeça (vértices presos ao osso da cabeça e aos filhos: orelhas, tromba, chifres) vista de 3/4
  // de frente, um pouco de cima, com um pedaço do pescoço e do peito
  const box = new THREE.Box3().setFromObject(o), size = box.getSize(V(0, 0, 0)), mid = box.getCenter(V(0, 0, 0));
  const E = ENQ[sp] || {};
  let alvo, raio, frente;
  const cab = o.userData.tipo === 'sdf' ? caixaCabeca(o) : null;
  if (cab) {
    const B = o.userData.sdf.bones, pe = (B.peito || B.coluna || B.quadril || B.raiz).getWorldPosition(V(0, 0, 0)), hc = cab.getCenter(V(0, 0, 0)), hs = cab.getSize(V(0, 0, 0));
    frente = V(hc.x - pe.x, 0, hc.z - pe.z); if (frente.lengthSq() < 1e-4) frente.set(0, 0, 1); frente.normalize();
    const rc = Math.max(hs.x, hs.y, hs.z) * 0.5;
    raio = rc * (E.zoom ?? 1.75);
    alvo = hc.clone().lerp(pe, E.desce ?? 0.18); alvo.y += rc * (E.sobe ?? 0);
  } else { // modelo simples: o corpo inteiro, de 3/4
    frente = V(0, 0, 1); alvo = mid; raio = Math.max(size.x, size.y, size.z) * 0.55;
  }
  const ang = E.giro ?? 0.5, dir = frente.clone().applyAxisAngle(V(0, 1, 0), ang).add(V(0, E.alto ?? 0.22, 0)).normalize();
  const fov = 30, cam = new THREE.PerspectiveCamera(fov, 1, 0.05, 200), dist = raio / Math.sin((fov / 2) * Math.PI / 180);
  cam.position.copy(alvo).addScaledVector(dir, dist); cam.lookAt(alvo);
  key.position.copy(alvo).add(frente.clone().applyAxisAngle(V(0, 1, 0), ang + 0.7).multiplyScalar(10)).add(V(0, 9, 0)); key.target.position.copy(alvo);
  fill.position.copy(alvo).add(frente.clone().applyAxisAngle(V(0, 1, 0), ang - 1.3).multiplyScalar(10)).add(V(0, 3, 0)); fill.target.position.copy(alvo);
  rnd.toneMappingExposure = E.exp ?? 1.05;
  const rim0 = RIM.value.clone(); RIM.value.set(0.34, 0.3, 0.22); // contorno claro na cor do sol, igual no retrato de todos
  rnd.render(sc, cam); RIM.value.copy(rim0);
  const u = rnd.domElement.toDataURL('image/png');
  sc.remove(o); return u;
}

// ---------- avatar do funcionário (desenho SVG, gerado na hora e guardado na memória) ----------
// Rosto com a pele e o cabelo do próprio modelo 3D (mesma variante do mapa), uniforme na cor da função,
// selo do nível e humor (anel colorido + carinha).
const UNIF = {
  tratador: { fundo: ['#d8ecc5', '#8fc06b'], roupa: '#5f7f3a', roupa2: '#4f6b2f', gola: '#4a5a2a', chapeu: '#cbb486', faixa: '#5a4630', tipo: 'safari' },
  veterinario: { fundo: ['#d3ecef', '#7fc0cb'], roupa: '#f3f3f0', roupa2: '#d9dad6', gola: '#3f8f8a', tipo: 'jaleco' },
  faxineiro: { fundo: ['#d6e4f7', '#7fa6dd'], roupa: '#2f62a8', roupa2: '#264f88', gola: '#e6e3da', chapeu: '#2f62a8', tipo: 'bone' },
  seguranca: { fundo: ['#dfe3ec', '#8d98b0'], roupa: '#2b3a55', roupa2: '#22304a', gola: '#d6b14a', chapeu: '#161b26', tipo: 'quepe' },
  subgerente: { fundo: ['#f3dcd6', '#c98a7c'], roupa: '#7b2d2d', roupa2: '#662424', gola: '#f2efe8', tipo: 'terno' },
};
const PELE = { tratador: ['#c99673', '#7a5038'], veterinario: ['#a8775a', '#5c3b28'], faxineiro: ['#e0b394', '#6b452f'], seguranca: ['#8a5a3e', '#d9a984'], subgerente: ['#c48f6a', '#9b6a4c'] };
const CABELO = { tratador: ['#2b1d14', '#1a1410'], veterinario: ['#1c1410', '#151010'], faxineiro: ['#5a3a22', '#151010'], seguranca: ['#111111', '#3a2416'], subgerente: ['#3a2a1e', '#1d1612'] };
const ESTILO = { tratador: ['curto', 'longo'], veterinario: ['longo', 'cacheado'], faxineiro: ['curto', 'curto'], seguranca: ['curto', 'longo'], subgerente: ['curto', 'longo'] };
export const NIVEL_COR = ['#c98a4b', '#9fb2c2', '#f2c14e', '#a46be0']; // Júnior bronze, Pleno prata, Sênior ouro, Especialista roxo
export const humorDe = sat => sat >= 0.7 ? { k: 'feliz', cor: '#4caf50', nome: 'Feliz' } : sat >= 0.45 ? { k: 'ok', cor: '#9ccc3c', nome: 'Tranquilo' } : sat >= 0.25 ? { k: 'chateado', cor: '#f2a531', nome: 'Chateado' } : { k: 'bravo', cor: '#e0533a', nome: 'Muito chateado' };
const cacheAv = new Map();
function hexEscuro(h, k) { const n = parseInt(h.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join(''); }
export function avatarSVG(p, opts = {}) {
  const role = p.role, alt = (p.id * 7 + 3) % 2 ? 1 : 0, U = UNIF[role] || { fundo: ['#eee', '#bbb'], roupa: opts.cor || '#888', roupa2: hexEscuro(opts.cor || '#888888', 0.8), gola: '#fff', tipo: 'terno' };
  const pele = (PELE[role] || ['#c99673', '#7a5038'])[alt], cab = (CABELO[role] || ['#2b1d14', '#151010'])[alt], est = (ESTILO[role] || ['curto', 'longo'])[alt];
  const H = humorDe(p.sat ?? 0.7), nv = Math.max(0, Math.min(3, opts.nivel ?? 0)), semHumor = opts.semHumor;
  const k = [role, alt, H.k, nv, semHumor ? 1 : 0, opts.cor || ''].join('|'); if (cacheAv.has(k)) return cacheAv.get(k);
  const ps = hexEscuro(pele, 0.82), id = 'av' + k.replace(/[^a-z0-9]/gi, '');
  const boca = { feliz: '<path d="M41 61q9 9 18 0" fill="#7a2e22" stroke="#3b2414" stroke-width="2.2" stroke-linejoin="round"/><path d="M44 63q6 3 12 0" fill="#fff" />', ok: '<path d="M42 61q8 6 16 0" fill="none" stroke="#3b2414" stroke-width="2.6" stroke-linecap="round"/>', chateado: '<path d="M43 63h14" stroke="#3b2414" stroke-width="2.6" stroke-linecap="round"/>', bravo: '<path d="M42 65q8-6 16 0" fill="none" stroke="#3b2414" stroke-width="2.6" stroke-linecap="round"/>' }[H.k];
  const sob = { feliz: 'M36 42q4-3 8 0M56 42q4-3 8 0', ok: 'M36 42.5h8M56 42.5h8', chateado: 'M36 41.5l8 1.5M56 43l8-1.5', bravo: 'M36 40l8 3M56 43l8-3' }[H.k];
  const cabeloAtras = est === 'longo' ? `<path d="M27 46c-2 14 1 24 6 28h34c5-4 8-14 6-28z" fill="${cab}"/>` : est === 'cacheado' ? `<g fill="${cab}">${[[28, 40], [26, 52], [30, 63], [72, 40], [74, 52], [70, 63], [35, 30], [65, 30], [50, 24], [42, 26], [58, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g>` : '';
  const cabeloFrente = est === 'cacheado' ? `<g fill="${cab}">${[[36, 32], [46, 29], [56, 29], [65, 33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>` : `<path d="M31 44c0-12 8-19 19-19s19 7 19 19c-5-6-11-8-19-8s-14 2-19 8z" fill="${cab}"/>`;
  const chapeu = U.tipo === 'safari' ? `<path d="M20 36c8-3 52-3 60 0-4 4-56 4-60 0z" fill="${U.chapeu}" stroke="#3b2414" stroke-width="2"/><path d="M33 34c0-11 7-16 17-16s17 5 17 16z" fill="${U.chapeu}" stroke="#3b2414" stroke-width="2"/><path d="M33.5 31h33v3.5h-33z" fill="${U.faixa}"/>`
    : U.tipo === 'bone' ? `<path d="M32 36c0-11 8-16 18-16s18 5 18 16z" fill="${U.chapeu}" stroke="#3b2414" stroke-width="2"/><path d="M50 34c10-1 20 0 26 3-6 2-18 2-26 0z" fill="${hexEscuro(U.chapeu, 0.8)}" stroke="#3b2414" stroke-width="2"/>`
    : U.tipo === 'quepe' ? `<path d="M31 35c0-10 8-15 19-15s19 5 19 15z" fill="${U.chapeu}" stroke="#3b2414" stroke-width="2"/><path d="M30 35h40c-3 4-37 4-40 0z" fill="#0f131a" stroke="#3b2414" stroke-width="2"/><circle cx="50" cy="28" r="3.2" fill="${U.gola}" stroke="#3b2414" stroke-width="1.2"/>` : '';
  const roupa = U.tipo === 'jaleco'
    ? `<path d="M16 100c0-16 14-24 34-24s34 8 34 24z" fill="${U.roupa}" stroke="#3b2414" stroke-width="2.5"/><path d="M42 77l8 12 8-12" fill="${U.gola}" stroke="#3b2414" stroke-width="2"/><path d="M38 80c-2 8 2 13 8 13" fill="none" stroke="#2b2d30" stroke-width="2.4"/><circle cx="46" cy="93" r="2.6" fill="#c8ccd0" stroke="#2b2d30" stroke-width="1.2"/><rect x="58" y="86" width="9" height="6" rx="1.5" fill="#3c6db0"/>`
    : U.tipo === 'terno' ? `<path d="M16 100c0-16 14-24 34-24s34 8 34 24z" fill="${U.roupa}" stroke="#3b2414" stroke-width="2.5"/><path d="M42 77l8 10 8-10z" fill="${U.gola}"/><path d="M48 84h4l1.5 12-3.5 3-3.5-3z" fill="#2f3238"/>`
    : `<path d="M16 100c0-16 14-24 34-24s34 8 34 24z" fill="${U.roupa}" stroke="#3b2414" stroke-width="2.5"/><path d="M41 77l9 8 9-8" fill="none" stroke="${U.gola}" stroke-width="3.5" stroke-linejoin="round"/>${U.tipo === 'quepe' ? `<path d="M60 86l5-1 1 5-3 2-3-2z" fill="${U.gola}"/>` : U.tipo === 'safari' ? '<rect x="58" y="85" width="9" height="7" rx="1.5" fill="#4f6b2f" stroke="#3b2414" stroke-width="1"/>' : ''}`;
  const humor = semHumor ? '' : `<circle cx="50" cy="50" r="46.5" fill="none" stroke="${H.cor}" stroke-width="5"/>`;
  const selo = opts.semNivel ? '' : `<g transform="translate(78 78)"><circle r="12" fill="${NIVEL_COR[nv]}" stroke="#3b2414" stroke-width="2.4"/>${Array.from({ length: nv + 1 }, (_, i) => { const n = nv + 1, x = (i - (n - 1) / 2) * 5.2; return `<path transform="translate(${x} 0) scale(.3)" d="M0-10l2.9 6 6.6.9-4.8 4.6 1.2 6.5L0 4.9-5.9 8l1.2-6.5L-9.5-3.1l6.6-.9z" fill="#fff" stroke="#3b2414" stroke-width="2"/>`; }).join('')}</g>`;
  const out = `<svg viewBox="0 0 100 100" class="av" aria-hidden="true"><defs><radialGradient id="${id}" cx=".5" cy=".38" r=".7"><stop offset=".5" stop-color="${U.fundo[0]}"/><stop offset="1" stop-color="${U.fundo[1]}"/></radialGradient><clipPath id="${id}c"><circle cx="50" cy="50" r="44"/></clipPath></defs>
<circle cx="50" cy="50" r="44" fill="url(#${id})"/><g clip-path="url(#${id}c)">${cabeloAtras}${roupa}<path d="M44 66h12v12c-3 3-9 3-12 0z" fill="${ps}"/>
<ellipse cx="50" cy="48" rx="18.5" ry="20.5" fill="${pele}" stroke="#3b2414" stroke-width="2.4"/><ellipse cx="31.5" cy="50" rx="3.4" ry="5" fill="${pele}" stroke="#3b2414" stroke-width="2"/><ellipse cx="68.5" cy="50" rx="3.4" ry="5" fill="${pele}" stroke="#3b2414" stroke-width="2"/>
${cabeloFrente}${chapeu}<path d="${sob}" stroke="${cab}" stroke-width="2.6" stroke-linecap="round" fill="none"/><ellipse cx="41.5" cy="49" rx="3.3" ry="4" fill="#2a1a10"/><ellipse cx="58.5" cy="49" rx="3.3" ry="4" fill="#2a1a10"/><circle cx="42.6" cy="47.6" r="1.2" fill="#fff"/><circle cx="59.6" cy="47.6" r="1.2" fill="#fff"/>
<path d="M50 52q-2 4 0 5.5" fill="none" stroke="${ps}" stroke-width="2.2" stroke-linecap="round"/>${H.k === 'feliz' ? `<ellipse cx="36.5" cy="57" rx="3.6" ry="2.2" fill="#ff8a7a" opacity=".45"/><ellipse cx="63.5" cy="57" rx="3.6" ry="2.2" fill="#ff8a7a" opacity=".45"/>` : ''}${boca}</g>
<circle cx="50" cy="50" r="44" fill="none" stroke="#3b2414" stroke-width="2.5"/>${humor}${selo}</svg>`;
  cacheAv.set(k, out); return out;
}
const cacheEl = new Map(); // avatar montado uma vez e depois só copiado (os painéis são redesenhados a cada segundo)
export function avatarEl(p, size = 56, opts = {}) {
  const sv = avatarSVG(p, { nivel: p.nivel, ...opts }); let n = cacheEl.get(sv);
  if (!n) { n = document.createElement('div'); n.className = 'avatar'; n.innerHTML = sv; if (cacheEl.size > 200) cacheEl.clear(); cacheEl.set(sv, n); }
  const d = n.cloneNode(true); d.style.width = d.style.height = size + 'px'; return d;
}
