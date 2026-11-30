// Testes da 1.8.4b: gráfico único (realista + animação) com perfis Leve/Equilibrado/Máximo.
// Confere o estilo novo gerado pelo JSON (cabeça, olhos, pernas, escala), o macaco-vervet, a malha leve do perfil Leve,
// o brilho nos olhos, o tom e a luz de borda nos materiais, a animação da 1.8.4 em cima das malhas novas, espécie de DLC
// sem bloco ultra nem estilo, o save (Baixo/Alto/Ultra -> Leve/Equilibrado/Máximo sem campo novo) e a versão. Aceita SEED.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildMesh, ultraSpec, estilo, estilizar, ESTILO } from '../src/render/sdf.js';
import { makeTemplate, instance } from '../src/render/sdfThree.js';
import { animateUltraAnimal, animateUltraHuman } from '../src/render/animUltra.js';
import { gradeMaterial, estiloShader, SAT, RIM } from '../src/render/ultra.js';
import { SCHEMA, newGame } from '../src/sim/core.js';
import { serialize, deserialize } from '../src/save/save.js';
import { APP_VERSION, CHANGELOG } from '../src/content/registry.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const spec = id => JSON.parse(rd(`../src/content/modelos/${id}.json`));
let seed = +(process.env.SEED || Date.now() % 100000); console.log('SEED', seed);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ESP = ['leao', 'zebra', 'elefante', 'girafa', 'macaco', 'hipopotamo', 'rinoceronte', 'gorila', 'tartaruga', 'flamingo'];
const VEL = { leao: 1.6, zebra: 1.5, elefante: 1.1, girafa: 1.3, macaco: 1.4, hipopotamo: 1.0, rinoceronte: 1.2, flamingo: 0.9, gorila: 1.0, tartaruga: 0.25 };
const lib = rd('../src/render/library.js'), world = rd('../src/render/world.js'), ui = rd('../src/ui/ui.js'), main = rd('../src/main.js');

// 1) estilo gerado pelo JSON: cabeça 1,15, olhos 1,3 (sobre a cabeça), pernas 1,08; padrão para qualquer espécie
ok(ESTILO.cabeca === 1.15 && ESTILO.olho === 1.3 && ESTILO.perna === 1.08 && ESTILO.escala === 1, 'estilo padrão: cabeça 1,15, olhos 1,3, pernas 1,08');
const bbox = (fs, osso) => { const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const f of fs) if (osso(f.osso) && f.op !== 'sub') { const pts = f.c ? [f.c] : [f.a, f.b], R = Math.max(...f.r); for (const p of pts) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i] - R); mx[i] = Math.max(mx[i], p[i] + R); } } return mx.map((v, i) => v - mn[i]); };
for (const id of ESP) {
  const sp = spec(id), u = ultraSpec(sp), cru = { ...sp, ...sp.ultra, formas: sp.ultra.formas, ossos: sp.ultra.ossos, extras: sp.ultra.extras };
  const cab = new Set(['cabeca']); for (const b of cru.ossos) if (cab.has(b.pai)) cab.add(b.nome); for (const b of cru.ossos) if (cab.has(b.pai)) cab.add(b.nome);
  const h0 = bbox(cru.formas, o => cab.has(o)), h1 = bbox(u.formas, o => cab.has(o)), k = h1[0] / h0[0];
  const e0 = cru.extras.find(e => e.tipo === 'olho'), e1 = u.extras.find(e => e.tipo === 'olho');
  const p0 = cru.formas.filter(f => /^perna/.test(f.osso) && f.op !== 'sub'), p1 = u.formas.filter(f => /^perna/.test(f.osso) && f.op !== 'sub');
  ok(Math.abs(k - 1.15) < 0.02 && Math.abs(e1.r / e0.r - 1.15 * 1.3) < 0.01 && Math.abs(p1[0].r[0] / p0[0].r[0] - 1.08) < 0.001 && u.ossos.length === cru.ossos.length,
    `${id}: cabeça ${k.toFixed(2)}x, olho ${(e1.r / e0.r).toFixed(2)}x, pernas 1,08x, mesmos ${u.ossos.length} ossos`);
  const pc = u.ossos.find(b => b.nome === 'cabeca').pos, pc0 = cru.ossos.find(b => b.nome === 'cabeca').pos;
  ok(pc.every((v, i) => v === pc0[i]) && u.formas.filter(f => !cab.has(f.osso) && !/^perna/.test(f.osso)).every(f => cru.formas.some(g => g === f || JSON.stringify(g) === JSON.stringify(f))), `${id}: corpo e pescoço iguais; cabeça cresce a partir da junta do pescoço`);
}
{ const h = spec('humano'), E = estilo(h); ok(E.perna === 1 && E.cabeca === 1.15, 'funcionários: cabeça e olhos maiores, pernas iguais');
  const u = ultraSpec(h), cru = h.ultra; ok(u.formas.filter(f => /^perna/.test(f.osso)).every((f, i) => JSON.stringify(f.r) === JSON.stringify(cru.formas.filter(g => /^perna/.test(g.osso))[i].r)), 'funcionários: pernas com a mesma grossura');
  ok(u.extras.filter(e => e.tipo === 'olho').every((e, i) => Math.abs(e.r / cru.extras.filter(x => x.tipo === 'olho')[i].r - 1.495) < 0.01), 'funcionários: olhos 1,5x (cabeça 1,15 x olho 1,3)'); }
ok(estilizar(estilizar(ultraSpec(spec('zebra')))) === estilizar(ultraSpec(spec('zebra'))) || ultraSpec(spec('zebra'))._estilo, 'estilo não é aplicado duas vezes');
{ const sp = spec('zebra'); sp.estilo = { cabeca: 1, olho: 1, perna: 1 }; const u = ultraSpec(sp); ok(JSON.stringify(u.formas) === JSON.stringify(sp.ultra.formas), 'JSON com estilo { 1, 1, 1 } fica igual ao modelo realista'); }

// 2) macaco: macaco-vervet (cinza, barriga branca, rosto preto, faixa branca) e 1,4x maior no desenho
{ const m = spec('macaco'), C = m.ultra.cores; const L = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; };
  ok(estilo(m).escala === 1.4, 'macaco 1,4x maior (estilo.escala no JSON)');
  ok(L(C.base) > 0.4 && L(C.ventre) > 0.85 && L(C.rosto) < 0.2 && L(C.testa) > 0.85, `macaco-vervet: corpo cinza (${C.base}), barriga e faixa brancas, rosto preto`);
  ok(m.ultra.formas.filter(f => f.cor === 'testa').length >= 3, 'macaco: faixa da testa e costeletas brancas');
  ok(m.cores.base === '#6e5038', 'macaco: modelo antigo (reserva) sem mudança'); }
ok(ESP.filter(id => id !== 'macaco').every(id => !spec(id).estilo), 'as outras espécies usam o estilo padrão');

// 3) malhas: Equilibrado/Máximo (:u) e Leve (:l, célula 1,6x) dentro do orçamento, com os mesmos ossos; DLC sem bloco ultra
const TRI = {};
for (const id of ESP) {
  const v = id === 'leao' || id === 'gorila' ? 'M' : 'F', sp = spec(id), mu = buildMesh(sp, v, { ultra: true }), ml = buildMesh(sp, v, { ultra: true, lod: 1.6 });
  TRI[id] = [mu.triangulos, ml.triangulos];
  ok(mu.triangulos < 48000 && ml.triangulos < mu.triangulos * 0.5 && ml.triangulos > 2500 && ml.ossos.length === mu.ossos.length, `${id}: ${mu.triangulos} triângulos (Equilibrado/Máximo), ${ml.triangulos} no Leve`);
}
{ const H = spec('humano'); for (const v of ['tratador', 'veterinario2', 'faxineiro', 'seguranca2']) { const mu = buildMesh(H, v, { ultra: true }), ml = buildMesh(H, v, { ultra: true, lod: 1.6 }); TRI[v] = [mu.triangulos, ml.triangulos];
  ok(mu.triangulos < 45000 && ml.triangulos < mu.triangulos * 0.5, `funcionário ${v}: ${mu.triangulos} / Leve ${ml.triangulos} triângulos`); } }
{ const sp = spec('zebra'); delete sp.ultra; sp.id = 'okapi'; const u = ultraSpec(sp); ok(u._estilo && u.extras.some(e => e.tipo === 'olho'), 'DLC sem bloco ultra: estilo aplicado sozinho');
  const m = buildMesh(sp, 'F', { ultra: true, lod: 1.6 }); ok(m.triangulos > 2000, 'DLC sem bloco ultra: malha do Leve gerada');
  const t = makeTemplate(buildMesh(sp, 'F', { ultra: true }), { brilho: true }), o = instance(t), a = { sp: 'okapi', st: 'walk', sex: 'F', age: 99 };
  let nan = false; for (let i = 0; i < 60; i++) { animateUltraAnimal(o, a, 1 / 30, { sd: sp, moving: true, v: 1.2, base: 1.2, eco: false, lama: 0 }); }
  for (const b of Object.values(o.userData.sdf.bones)) if ([b.rotation.x, b.rotation.y, b.rotation.z, b.position.y].some(Number.isNaN)) nan = true;
  ok(!nan, 'DLC sem bloco ultra: anda com a animação padrão em cima da malha nova'); }

// 4) brilho nos olhos e animação da 1.8.4 nas malhas novas (Leve e Máximo)
for (const id of ESP) {
  const v = id === 'leao' || id === 'gorila' ? 'M' : 'F', sp = spec(id);
  for (const lod of [1, 1.6]) {
    const t = makeTemplate(buildMesh(sp, v, { ultra: true, lod }), { brilho: true }), o = instance(t), a = { sp: id, st: rnd() < 0.5 ? 'walk' : 'drink', sex: v, age: 99 };
    let brilho = 0; t.traverse(c => { if (c.userData.brilho) brilho++; });
    const info = { sd: sp, moving: a.st === 'walk', v: VEL[id] * (0.5 + rnd() * 1.5), base: VEL[id], eco: rnd() < 0.3, lama: 0 }; let nan = false, mexeu = 0;
    const r0 = o.userData.sdf.bones.pescoco.rotation.x;
    for (let i = 0; i < 90; i++) { o.position.z += info.v / 30 * (info.moving ? 1 : 0); animateUltraAnimal(o, a, 1 / 30, info); }
    for (const b of Object.values(o.userData.sdf.bones)) { if ([b.rotation.x, b.rotation.y, b.rotation.z, b.position.y].some(Number.isNaN)) nan = true; mexeu += Math.abs(b.rotation.x) + Math.abs(b.rotation.z); }
    ok(brilho === 2 && !nan && mexeu > 0.05, `${id} ${lod > 1 ? 'Leve' : 'Máximo'}: 2 brilhos nos olhos, ${a.st === 'walk' ? 'andando' : 'bebendo'} sem erro`);
  }
}
{ const H = spec('humano'), t = makeTemplate(buildMesh(H, 'tratador', { ultra: true, lod: 1.6 }), { brilho: true }), o = instance(t); let nan = false;
  for (let i = 0; i < 60; i++) animateUltraHuman(o, 1 / 30, { moving: true, v: 3.2, base: 1.5, eco: false }, null, i / 30);
  for (const b of Object.values(o.userData.sdf.bones)) if ([b.rotation.x, b.position.y].some(Number.isNaN)) nan = true; ok(!nan, 'funcionário no Leve corre com a animação da 1.8.4'); }
{ const t = makeTemplate(buildMesh(spec('zebra'), 'F', { ultra: true })); let b = 0; t.traverse(c => { if (c.userData.brilho) b++; }); ok(b === 0, 'sem a opção, o modelo não ganha brilho (modelo antigo de reserva)'); }

// 5) material: cor viva e luz de borda em todos os materiais do estilo
{ const sh = { uniforms: {}, fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n', vertexShader: '' };
  estiloShader(sh, SAT.animal); ok(sh.uniforms.uRim === RIM && sh.uniforms.uSat.value === SAT.animal && /uSat/.test(sh.fragmentShader) && /totalEmissiveRadiance \+= uRim/.test(sh.fragmentShader), 'material: saturação e luz de borda (cor do sol)');
  const m = gradeMaterial(new THREE.MeshStandardMaterial(), SAT.humano), s2 = { uniforms: {}, fragmentShader: '#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n' }; m.onBeforeCompile(s2); ok(s2.uniforms.uSat.value === SAT.humano && SAT.humano < SAT.animal, 'funcionários: cor menos puxada (roupa já é colorida)'); }
ok(/CustomToneMapping/.test(world) && /NeutralToneMapping\( color \)/.test(world), 'tom do estilo novo: curva neutra com cor um pouco mais viva, dentro do material (sem passada extra)');
ok(/Math\.sin\(az\) \* Math\.cos\(elev\)\);/.test(rd('../src/render/ultra.js')) && /rot = uS - 0\.5 - az/.test(rd('../src/render/ultra.js')), 'sol passa pelo sul: a câmera (que olha para o norte) vê os animais iluminados de frente');
ok(/sombraContato/.test(world) && /BL\.push\(st\.x/.test(world) && /BL\.push\(v\.x/.test(world), 'sombra macia embaixo de animais, funcionários e visitantes');

// 6) perfis: Leve (:l, sem sombra do sol), Equilibrado (:u, pelo mais perto, capim menor), Máximo (tudo)
ok(/GENU = 'u6'/.test(lib) && /u === 'l' \? LOD_LEVE : 1/.test(lib) && /LOD_LEVE = 1\.6/.test(lib), 'cache novo u6 (malhas do estilo) e chave :l com célula 1,6x');
ok(/PERFIL = \{ baixo: 'leve', alto: 'equilibrado', ultra: 'maximo' \}/.test(world), 'save baixo/alto/ultra = perfis Leve/Equilibrado/Máximo');
ok(/\(this\.leve \? ':l' : ':u'\)/.test(world) && /this\.leve \? pu\.replace/.test(world), 'animais e funcionários do estilo novo em todos os perfis (Leve com a malha leve)');
ok(/if \(!this\.leve\) \{ r\.shadowMap\.enabled = true/.test(world) && /castShadow = !this\.leve/.test(world), 'Leve sem sombra do sol (economia), só a sombra macia');
ok(/new Grass\(sc, this\.max \? 28000 : 9000, this\.max \? 21 : 14\)/.test(world) && /\(this\.max \? 1 : 0\.6\)/.test(world), 'Equilibrado: capim menor e pelo/juba só mais de perto');
ok(/!this\.leve && !this\.eco && o\.userData\.sdf\.jato/.test(world), 'gotas do elefante fora do Leve e sem a Economia');
ok(/PERFIS = \{ baixo: 'Leve', alto: 'Equilibrado', ultra: 'Máximo' \}/.test(ui) && /PERFIS\[q\]/.test(ui), 'Configurações: botões Leve / Equilibrado / Máximo');
ok(/Máximo para Equilibrado/.test(main) && /mudado para Leve/.test(main), 'ajuste automático desce de perfil (Máximo → Equilibrado → Leve)');

// 7) save: sem campo novo; quem estava em Baixo/Alto/Ultra continua com o mesmo valor (vira o perfil equivalente)
ok(SCHEMA >= 12, 'save no SCHEMA 12 ou mais novo (a 1.8.4b não pôs campo novo)');
for (const q of ['baixo', 'alto', 'ultra']) { const s = newGame(1e12); s.settings.quality = q; s.settings.autoQualidade = rnd() < 0.5; const s2 = deserialize(JSON.parse(JSON.stringify(serialize(s))));
  ok(s2.settings.quality === q && s2.settings.autoQualidade === s.settings.autoQualidade, `save com gráfico "${q}" carrega no perfil ${{ baixo: 'Leve', alto: 'Equilibrado', ultra: 'Máximo' }[q]}`); }

// 8) versão
const vnum = v => String(v).split('.').map(p => { const m = /^(\d+)([a-z]?)$/.exec(p); return m ? +m[1] + (m[2] ? (m[2].charCodeAt(0) - 96) / 100 : 0) : 0; });
const cmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
ok(cmp('1.8.4b', '1.8.4') > 0 && cmp('1.8.4b', '1.8.5') < 0, 'versão: 1.8.4 < 1.8.4b < 1.8.5');
ok(cmp(APP_VERSION, '1.8.4b') >= 0 && CHANGELOG.some(c => c.versao === '1.8.4b' && c.itens.length >= 5), 'versão 1.8.4b com novidades');
console.log('triângulos [Equilibrado/Máximo, Leve]:', JSON.stringify(TRI));
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
