// Testes da 1.8.7d: prédios novos (malhas por código), tamanho e porta iguais, perto/longe leves, luz, vento, desgaste,
// contrato de DLC ("parecido"), save 16 e versão. Roda sem navegador (as texturas não são criadas aqui).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { malhaPredio, temPredio, corDe, CAM } from '../src/render/predios.js';
import { BASE_PACK } from '../src/content/base.js';
import { newGame, SCHEMA } from '../src/sim/core.js';
import { serialize, deserialize } from '../src/save/save.js';
import { estadoDe } from '../src/sim/gastos.js';
import { APP_VERSION, CHANGELOG } from '../src/content/registry.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const FAC = BASE_PACK.facilities, tri = m => m.idx.length / 3;
const caixa = m => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < m.pos.length; i += 3) b.expandByPoint(v.set(m.pos[i], m.pos[i + 1], m.pos[i + 2])); return b; };
const valida = m => m.pos.every(Number.isFinite) && m.nor.every(Number.isFinite) && m.uv.every(Number.isFinite) && m.cor.every(c => c >= 0 && c <= 1) && Math.max(...new Set(m.idx)) < m.n && m.aux.length === m.n * 4;
const viradas = m => { let ruins = 0; const P = i => new THREE.Vector3(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]), N = i => new THREE.Vector3(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]); for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [m.idx[t], m.idx[t + 1], m.idx[t + 2]], A = P(a), nn = P(b).sub(A).cross(P(c).sub(A)); if (nn.length() < 1e-7) continue; if (nn.dot(N(a).add(N(b)).add(N(c))) < -1e-9) ruins++; } return ruins / tri(m); };
for (const [t, D] of Object.entries(FAC)) {
  const w = D.w * 2, d = D.h * 2, cor = corDe(t, D, true), p = malhaPredio(t, w, d, cor, 0, true), l = malhaPredio(t, w, d, cor, 0, false), b = caixa(p);
  ok(temPredio(t) && valida(p) && valida(l), `${D.nome}: desenho próprio, malhas de perto e de longe válidas`);
  ok(tri(p) <= 11000 && tri(l) <= 1500 && tri(l) < tri(p) * 0.35, `${D.nome}: ${tri(p)} triângulos de perto, ${tri(l)} de longe`);
  ok(viradas(p) < 0.01 && viradas(l) < 0.01, `${D.nome}: faces viradas para fora`);
  const fx = t === 'entrada' ? 2.6 : t === 'estacionamento' ? 1.3 : 0.25, fz = t === 'entrada' ? 0.7 : 0.35; // a bilheteria e a placa P sempre ficaram ao lado
  ok(b.max.x <= w / 2 + fx && b.min.x >= -w / 2 - 0.3 && b.max.z <= d / 2 + fz && b.min.z >= -d / 2 - 0.35 && b.min.y > -0.15, `${D.nome}: cabe no mesmo espaço (${(b.max.x - b.min.x).toFixed(1)} x ${(b.max.z - b.min.z).toFixed(1)} m)`);
  const e1 = malhaPredio(t, w, d, cor, 1, true), e2 = malhaPredio(t, w, d, cor, 2, true); ok(valida(e1) && valida(e2) && (t === 'entrada' || t === 'banco' || t === 'placa' || tri(e2) !== tri(p)), `${D.nome}: 2 estágios de desgaste`);
}
const cmpr = (m, f) => { for (let i = 0; i < m.n; i++) if (f(m, i)) return true; return false; };
const luz = (m, i) => m.aux[i * 4 + 1], vento = (m, i) => m.aux[i * 4 + 2], cam = (m, i) => m.aux[i * 4];
for (const t of ['lanchonete', 'loja', 'clinica', 'banheiro', 'banheiro_familiar', 'centro', 'entrada']) { const D = FAC[t], m = malhaPredio(t, D.w * 2, D.h * 2, '#e0602a', 0, true), l = malhaPredio(t, D.w * 2, D.h * 2, '#e0602a', 0, false);
  ok([m, l].every(x => cmpr(x, (q, i) => cam(q, i) === CAM.vidro && luz(q, i) > 0) && cmpr(x, (q, i) => cam(q, i) >= CAM.placas && cam(q, i) <= CAM.placas3 && luz(q, i) > 0)) && m.pocas.length > 0, `${D.nome}: janelas e letreiro acendem, de perto e de longe, e iluminam o chão`); }
{ const L = malhaPredio('lanchonete', 4, 4, '#e0602a', 0, true), P = malhaPredio('playground', 6, 6, '#f2c230', 0, true), Pl = malhaPredio('playground', 6, 6, '#f2c230', 0, false), J = malhaPredio('loja', 4, 4, '#a8428f', 0, true);
  ok(L.fumaca.length === 1 && cmpr(L, (m, i) => vento(m, i) > 0.5), 'lanchonete: chaminé com fumaça e toldo ao vento'); ok(cmpr(J, (m, i) => vento(m, i) > 2), 'loja: balões ao vento'); ok(cmpr(P, (m, i) => vento(m, i) < 0) && !cmpr(Pl, (m, i) => vento(m, i) < 0), 'playground: balanço mexe só de perto');
  const L2 = malhaPredio('lanchonete', 4, 4, '#e0602a', 2, true); ok(cmpr(L2, (m, i) => luz(m, i) < 0), 'muito velho: letreiro com a luz falhando'); }
// portas no mesmo lugar: adesivos e catracas nas posições de sempre
{ const B = malhaPredio('banheiro', 4, 4, '#3f86c0', 0, true), xs = []; for (let i = 0; i < B.n; i++) if (cam(B, i) === CAM.adesivos && B.pos[i * 3 + 2] > 1 && B.pos[i * 3 + 1] < 1.8) xs.push(B.pos[i * 3]); ok(Math.abs(Math.min(...xs) + 0.7) < 0.3 && Math.abs(Math.max(...xs) - 0.7) < 0.3, 'banheiro: portas em -0,7 e 0,7, como antes');
  const E = malhaPredio('entrada', 4, 2, '#2e7a5a', 0, true); let livre = true; for (let i = 0; i < E.n; i++) { const x = Math.abs(E.pos[i * 3]), y = E.pos[i * 3 + 1], z = E.pos[i * 3 + 2]; if (y > 0.1 && y < 0.6 && z < 1 && x > 0.35 && x < 1.4) livre = false; } ok(livre, 'entrada: passagem livre entre as catracas');
  const G = malhaPredio('portao', 4, 2, '#2e7a5a', 0, true); let vao = true; for (let i = 0; i < G.n; i++) if (Math.abs(G.pos[i * 3]) < 1.2 && G.pos[i * 3 + 1] < 2.75) vao = false; ok(valida(G) && vao, 'portão da rua: vão livre para passar'); }
// contrato de DLC
{ const D = { nome: 'Sorveteria', w: 3, h: 2, cor: '#4aa5d8', parecido: 'lanchonete' }; ok(corDe('lanchonete', D, false) === '#4aa5d8' && corDe('lanchonete', FAC.lanchonete, true) !== FAC.banheiro.cor, 'parecido: usa a cor da DLC');
  for (const t of ['lanchonete', 'banheiro', 'banheiro_familiar', 'loja', 'mesas', 'playground', 'banco', 'placa', 'centro', 'clinica', 'estacionamento']) { let bom = true; for (const [w, h] of [[1, 1], [2, 2], [3, 2], [2, 3], [3, 3], [4, 4]]) { const m = malhaPredio(t, w * 2, h * 2, D.cor, 0, true), b = caixa(m); bom &&= valida(m) && b.max.z <= h + 0.75 && b.min.z >= -h - 0.6 && b.min.x >= -w - 0.5 && b.max.x <= w + (t === 'estacionamento' ? 1.5 : 0.5); } ok(bom, `parecido "${t}": se ajusta a qualquer tamanho`); }
  const g = malhaPredio('inexistente', 4, 4, '#4aa5d8', 0, true); ok(!temPredio('inexistente') && valida(g), 'sem parecido: quiosque simples na cor da DLC'); }
// save e regras iguais
{ const s = newGame(Date.now()); ok(SCHEMA === 16, 'save continua no 16'); const a = JSON.stringify(serialize(s)), b = JSON.stringify(serialize(deserialize(JSON.parse(a)))); ok(JSON.parse(a).facilities.length === JSON.parse(b).facilities.length, 'save abre igual'); ok(estadoDe({ cond: 0.6 }) === 'bom' && estadoDe({ cond: 0.4 }) === 'velho' && estadoDe({ cond: 0.1 }) === 'ruim', 'estágios do desenho seguem a conservação do prédio (50% e 25%)');
  const P = Object.entries(FAC).map(([k, D]) => [k, D.w, D.h, D.custo].join()).join('|'); ok(P === 'entrada,2,1,0|lanchonete,2,2,3000|banheiro,2,2,2000|loja,2,2,4000|playground,3,3,3500|banco,1,1,150|mesas,3,3,2800|placa,1,1,300|centro,3,3,12000|banheiro_familiar,3,2,3500|estacionamento,6,5,6000|clinica,3,3,15000', 'tamanhos e preços iguais'); }
{ const w = rd('../src/render/world.js'), p = rd('../src/render/predios.js'); ok(/if \(!eco\) U\.tempo\.value/.test(p) && /eco \? 0 : R \+ 12/.test(p), 'Economia para o vento e tira a fumaça'); ok(/EST\[estadoDe\(f\)\]/.test(w) && /D\.parecido \|\| f\.type/.test(w), 'mundo: estágio e parecido'); ok(!/https?:\/\//.test(p), 'offline: nada vem da internet'); }
const v = JSON.parse(rd('../public/version.json')), pk = JSON.parse(rd('../package.json')); ok(v.versao === APP_VERSION && rd('../public/sw.js').includes(`zoo-${APP_VERSION}`) && pk.version === APP_VERSION && pk.scripts.test.includes('v187d.test.js') && CHANGELOG.some(c => c.versao === '1.8.7d'), `versão ${APP_VERSION} em todos os lugares`);
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
