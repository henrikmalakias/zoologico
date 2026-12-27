// Testes da 1.8.7e: plantas e cenários novos (malhas por código), mesmas medidas para a simulação, 3 formatos, perto/longe leves,
// desgaste da cerca, contrato de DLC, 30 quadros, save 16 e versão. Roda sem navegador (as texturas não são criadas aqui).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { malhaPlanta, ENFEITES, FORMATOS } from '../src/render/natureza.js';
import { malhaCerca, malhaNatCerca, malhaToca, malhaTocaNat, ALT } from '../src/render/cercas.js';
import { altoFundo } from '../src/render/fundo.js';
import { shDoCeu, jeitoGrama } from '../src/render/ultra.js';
import { estagioCerca, hash } from '../src/render/cenario.js';
import { BASE_PACK } from '../src/content/base.js';
import { newGame, SCHEMA } from '../src/sim/core.js';
import { serialize, deserialize } from '../src/save/save.js';
import { APP_VERSION, CHANGELOG } from '../src/content/registry.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8'), P = BASE_PACK.plants, tri = g => g.index.count / 3;
const valida = g => { const ps = g.attributes.position.count; return ['position', 'normal', 'uv', 'color', 'aux'].every(k => g.attributes[k].array.every(Number.isFinite) && g.attributes[k].count === ps) && g.index.array.every(i => i < ps) && g.index.count % 3 === 0; };
const caixa = g => { g.computeBoundingBox(); return g.boundingBox; };
// medidas que a simulação usa: têm de ser as da 1.8.7d
const MED = { acacia: [0.3, 2.7, 1.8], baoba: [0.95, 4.05, 1.1], arvore_floresta: [0.42, 3.35, 1.5], arvore_cipo: [0.4, 3.4, 1.7] };
ok(Object.entries(MED).every(([t, m]) => P[t].tronco === m[0] && P[t].galho === m[1] && P[t].copa === m[2]), 'tronco, altura do galho e raio da copa iguais aos da 1.8.7d');
// (a caixa conta o canto transparente dos cartões de folhas, por isso a folga)
const TETO = { acacia: [2.8, 4.3], baoba: [2.35, 6.2], arvore_floresta: [3.0, 7.5], arvore_cipo: [2.85, 6.6], capim_alto: [0.95, 1.4], arbusto_seco: [1.05, 1.25], samambaia: [1.15, 1.2], arbusto: [1.4, 1.6] };
for (const [t, D] of Object.entries(P)) { const gs = [0, 1, 2].map(v => [malhaPlanta(t, v, null, true), malhaPlanta(t, v, null, false)]);
  ok(gs.every(q => q.every(valida)), `${D.nome}: ${FORMATOS} formatos válidos, de perto e de longe`);
  ok(gs.every(([p, l]) => tri(p) <= 3400 && tri(l) <= 1100 && tri(l) < tri(p)), `${D.nome}: ${gs.map(q => tri(q[0])).join('/')} triângulos de perto, ${gs.map(q => tri(q[1])).join('/')} de longe`);
  const [R, H] = TETO[t]; ok(gs.every(q => q.every(g => { const b = caixa(g); return Math.max(b.max.x, b.max.z, -b.min.x, -b.min.z) <= R && b.max.y <= H && b.min.y > -0.4; })), `${D.nome}: cabe no tamanho de sempre (raio até ${R} m, altura até ${H} m)`);
  ok(new Set(gs.map(q => [...q[0].attributes.position.array.slice(0, 900)].reduce((s, x) => s + x, 0).toFixed(3))).size === 3, `${D.nome}: os 3 formatos são diferentes`);
  ok(gs.every(q => q[1].userData.sombra.index.count > 0), `${D.nome}: tem malha de sombra`);
  const c = malhaPlanta(t, 0, '#cc3388', true).attributes.color.array, o = gs[0][0].attributes.color.array; let dif = 0; for (let i = 0; i < c.length; i++) if (Math.abs(c[i] - o[i]) > 0.02) dif++; ok(dif > c.length * 0.1, `${D.nome}: a "cor" da DLC pinta a folhagem`); }
for (const t of Object.keys(MED)) { const g = malhaPlanta(t, 0, null, true), p = g.attributes.position, aux = g.attributes.aux; let r = 0; for (let i = 0; i < p.count; i++) if (aux.getY(i) === 0 && p.getY(i) > 0.9 && p.getY(i) < 1.4) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); ok(r <= P[t].tronco + 0.12, `${P[t].nome}: tronco desenhado (${r.toFixed(2)} m) dentro da colisão (${P[t].tronco} m)`); }
ok(valida(malhaPlanta('planta_de_dlc', 0, null, true)), 'planta de DLC sem "parecido" vira arbusto');
for (const t of ENFEITES) { const gs = [0, 1, 2].flatMap(v => [malhaPlanta(t, v, null, true), malhaPlanta(t, v, null, false)]); ok(gs.every(valida) && gs.every(g => tri(g) <= 900) && gs.every(g => caixa(g).max.y <= (t === 'taboa' ? 1.6 : 0.75)), `enfeite ${t}: leve e baixo (${caixa(gs[0]).max.y.toFixed(2)} m)`); }
for (const [t, vs, est3] of [['ferro', 2, 1], ['muro', 3, 1], ['tela', 2, 1], ['fosso', 2, 1], ['ferro_poste', 1], ['muro_pilar', 1], ['lanterna', 1], ['tela_poste', 1], ['portal', 1], ['portal_alto', 1], ['folha_ferro', 1], ['folha_madeira', 1], ['mirante', 1], ['cocho', 1], ['muro_rua', 3], ['muro_rua_pilar', 1], ['ponto', 1], ['poste_rua', 1], ['poste', 1], ['lixeira', 1]]) {
  let bom = true, mp = 0, ml = 0; for (let v = 0; v < vs; v++) for (const e of [0, 1, 2]) { const p = malhaCerca(t, v, e, true), l = malhaCerca(t, v, e, false); bom &&= valida(p) && valida(l) && tri(l) <= tri(p); mp = Math.max(mp, tri(p)); ml = Math.max(ml, tri(l)); }
  ok(bom && mp <= 4200 && ml <= 700, `peça ${t}: ${mp} triângulos de perto, ${ml} de longe`); if (est3) ok([...Array(vs).keys()].some(v => tri(malhaCerca(t, v, 2, true)) !== tri(malhaCerca(t, v, 0, true))), `peça ${t}: no estágio 2 o desenho muda (torta, rachada ou remendada)`); }
for (const t of ['ferro', 'muro', 'tela', 'fosso']) { const b = caixa(malhaCerca(t, 0, 0, true)); ok(Math.abs(b.max.x - b.min.x - 2) < 0.05 && Math.abs(b.max.y - ALT[t]) < 0.35 && b.max.z <= 0.45, `cerca ${t}: trecho de 2 m, ${b.max.y.toFixed(1)} m de altura, dentro da linha`); }
ok(['bebedouro', 'hera', 'beira'].every(t => valida(malhaNatCerca(t, 0, true)) && valida(malhaNatCerca(t, 1, false))), 'pedras do bebedouro e da ilha e a trepadeira do muro');
for (const md of ['pedra', 'madeira']) for (const porta of [1, 2, 3]) { const gs = [true, false].flatMap(d => [malhaToca(md, 2.6, porta, false, d), malhaTocaNat(md, 2.6, porta, d)]), f = malhaToca(md, 2.6, porta, true, true); ok(gs.every(valida) && valida(f) && tri(f) !== tri(gs[0]), `toca de ${md}, porta ${porta}: aberta e fechada`); }
ok(estagioCerca({ fenceHp: 1 }) === 0 && estagioCerca({ fenceHp: 0.7 }) === 0 && estagioCerca({ fenceHp: 0.69 }) === 1 && estagioCerca({ fenceHp: 0.35 }) === 1 && estagioCerca({ fenceHp: 0.34 }) === 2, 'cerca gasta: estágio 1 abaixo de 70%, estágio 2 abaixo de 35%');
ok(hash(123, 4) === hash(123, 4) && hash(123, 4) !== hash(124, 4) && Array.from({ length: 500 }, (_, i) => hash(i, 1)).every(x => x >= 0 && x < 1), 'enfeites: sorteio fixo pelo bloco (sempre no mesmo lugar)');
ok(jeitoGrama('savana') === 1 && jeitoGrama('deserto_vermelho') === 1 && jeitoGrama('floresta') === 2, 'grama: seca na savana, verde-escura na mata');
ok([[0, 0], [71, 71], [-72, 20], [200, 42], [-300, 40]].every(([x, z]) => altoFundo(x, z) < 0.6) && altoFundo(0, -230) > 5, 'fundo: plano no parque e na rua, morros longe');
{ const W = 32, H = 16, d = new Float32Array(W * H * 4); for (let i = 0; i < W * H; i++) { const ceu = i < W * H / 2; d.set(ceu ? [0.2, 0.4, 1, 1] : [0.3, 0.2, 0.1, 1], i * 4); } const c = shDoCeu({ image: { data: d, width: W, height: H } }), E = y => c[0].clone().multiplyScalar(0.886227).addScaledVector(c[1], 2 * 0.511664 * y).z; ok(E(1) > E(-1) * 2 && Math.abs(E(1) - Math.PI) < 0.5, 'luz do céu resumida: de cima vem o azul, de baixo o chão, na força certa'); }
const mn = rd('../src/main.js'), ui = rd('../src/ui/ui.js'); ok(/if \(t - this\.last < 28\)/.test(mn) && !/60 FPS|60 quadros/.test(ui), 'sempre 30 quadros por segundo, sem opção de 60');
{ const quadros = hz => { let last = 0, k = 0; for (let i = 1; i <= hz * 10; i++) { const t = i * 1000 / hz; if (t - last < 28) continue; last = t; k++; } return k / 10; }; ok([60, 90, 120].every(h => Math.abs(quadros(h) - 30) < 1.1) && quadros(144) <= 30.5, `telas de 60, 90, 120 e 144 Hz dão ${[60, 90, 120, 144].map(quadros).join(', ')} quadros`); }
const s = newGame(1e12, { seed: 7 }); s.objects.push({ id: 9001, type: 'acacia', tx: 20, ty: 40, rot: 1, sc: 1.1 }); const r = deserialize(JSON.parse(JSON.stringify(serialize(s)))); ok(SCHEMA === 16 && r.schemaVersion === 16 && JSON.stringify(r.objects) === JSON.stringify(s.objects), 'save continua no 16 e guarda as plantas igual');
ok(CHANGELOG.some(c => c.versao === '1.8.7e') && JSON.parse(rd('../public/version.json')).versao === APP_VERSION && rd('../public/sw.js').includes(`zoo-${APP_VERSION}`) && JSON.parse(rd('../package.json')).version === APP_VERSION, `versão ${APP_VERSION} em todos os lugares`);
console.log(`\n${n - fails}/${n} verificações`); process.exit(fails ? 1 : 0);
