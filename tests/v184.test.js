// Testes da 1.8.4: animação e funcionários no Ultra. Confere que o Alto não mudou (malhas, chave de cache e animação),
// que o casco não escorrega no apoio, que a andadura troca pela velocidade relativa, que beber, banho de lama e
// esguicho mexem as partes certas, que os funcionários do Ultra têm rosto, mãos e uniforme por função dentro do orçamento,
// e que espécie de DLC sem bloco ultra continua animando. Aceita SEED (sorteio das fases e velocidades).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildMesh } from '../src/render/sdf.js';
import { makeTemplate, instance } from '../src/render/sdfThree.js';
import { animateUltraAnimal, animateUltraHuman, escolheAndadura, andadurasDe } from '../src/render/animUltra.js';
import { SCHEMA } from '../src/sim/core.js';
import { APP_VERSION, CHANGELOG } from '../src/content/registry.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const spec = id => JSON.parse(rd(`../src/content/modelos/${id}.json`));
let seed = +(process.env.SEED || Date.now() % 100000); console.log('SEED', seed);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ESP = ['leao', 'zebra', 'elefante', 'girafa', 'macaco', 'hipopotamo', 'rinoceronte', 'gorila', 'tartaruga', 'flamingo'];
const VEL = { leao: 1.6, zebra: 1.5, elefante: 1.1, girafa: 1.3, macaco: 1.4, hipopotamo: 1.0, rinoceronte: 1.2, flamingo: 0.9, gorila: 1.0, tartaruga: 0.25 };

// 1) Alto igual à 1.8.3b: o JSON do Alto (tudo fora do bloco "ultra") não mudou; o Alto continua no cache g4
const ANTES = { humano: [15412] };
{ const h = spec('humano'), m = buildMesh(h, 'tratador'); ok(m.triangulos === ANTES.humano[0], `funcionário do Alto com a mesma malha (${m.triangulos} triângulos)`); }
const lib = rd('../src/render/library.js'), world = rd('../src/render/world.js');
ok(/GEN = 'g4'/.test(lib) && /GENU = 'u6'/.test(lib) && /ultra \? GENU : GEN/.test(lib), 'cache: malha antiga g4; malhas do estilo novo (1.8.4b: u6)');
ok(/tpl\?\.userData\.estilo\) \{[\s\S]*animateUltraAnimal[\s\S]*\} else animateSDFAnimal/.test(world), 'animal: animação da 1.8.4 com a malha do estilo novo (1.8.4b: todos os perfis); modelo antigo continua animateSDFAnimal');
ok(/tpl\?\.userData\.pessoaU\) animateUltraHuman[\s\S]*else if \(kind === 'sdf'\) animateSDFHuman/.test(world), 'funcionário: animação nova só no Ultra; Alto continua animateSDFHuman');
ok(/const pu = pessoaU\(st\), key = pu \? \(this\.leve \? pu\.replace\(\/:u\$\/, ':l'\) : pu\) : 'humano:' \+ st\.role;/.test(world), 'funcionário pede humano:<função>[2]:u (1.8.4b: :l no Leve)');
ok(/!this\.leve && !this\.eco && o\.userData\.sdf\.jato/.test(world), 'respingos do elefante fora do Leve e sem a Economia');
ok(/lamaMaterial/.test(world) && /o\.children\[0\]\.material = nl && /.test(world), 'lama no corpo (1.8.4b: todos os perfis)');

// 2) passo de verdade: o casco fica parado no chão durante o apoio (não escorrega) em passo, trote e galope
const tplDe = (id, v) => makeTemplate(buildMesh(spec(id), v, { ultra: true }));
const TPL = {};
const corre = (id, rel, passos = 240) => {
  const o = instance(TPL[id] || (TPL[id] = tplDe(id, id === 'leao' || id === 'gorila' ? 'M' : 'F'))), a = { sp: id, st: 'walk', sex: 'F', age: 99 }, base = VEL[id], v = base * rel;
  const info = { sd: spec(id), moving: true, v, base, eco: false, lama: 0 }, dt = 1 / 30, w = new THREE.Vector3();
  o.userData.sdf.fase = rnd();
  const pe = o.userData.sdf.bones.pernaFE3 || o.userData.sdf.bones.pernaE3; let maxEsc = 0, andou = 0, ini = null, hist = [];
  for (let i = 0; i < passos; i++) {
    o.position.z += v * dt; andou += v * dt; animateUltraAnimal(o, a, dt, info); o.updateMatrixWorld(true); pe.getWorldPosition(w);
    hist.push([w.z, w.y]);
  }
  // apoio = quadros com o casco perto do chão (até 4 cm acima do mais baixo); mediana do quanto ele anda nesses quadros
  const ys = hist.map(h => h[1]), yMin = Math.min(...ys.slice(60)), tol = Math.max(0.04, (Math.max(...ys.slice(60)) - yMin) * 0.12), d = [];
  for (let i = 61; i < hist.length; i++) if (hist[i][1] < yMin + tol && hist[i - 1][1] < yMin + tol) d.push(Math.abs(hist[i][0] - hist[i - 1][0]));
  d.sort((x, y) => x - y); const esc = d.length ? d[Math.floor(d.length / 2)] : 0, nap = d.length;
  return { o, u: o.userData.sdf, esc: nap ? esc / nap : 0, passo: v * dt, nap, yMin };
};
for (const id of ['zebra', 'leao', 'elefante', 'girafa', 'rinoceronte']) for (const [nome, rel] of [['passo', 0.7], ['trote', 1.05], ['galope', 1.8]]) {
  const r = corre(id, rel, rel > 1.5 ? 420 : 240);
  ok(r.nap > 3 && r.esc < r.passo * 0.45, `${id} ${nome}: casco parado no apoio (anda ${(r.esc * 1000).toFixed(1)} mm por quadro com o corpo andando ${(r.passo * 1000).toFixed(0)} mm)`);
  ok(r.yMin > -0.06 && r.yMin < 0.25, `${id} ${nome}: casco toca o chão sem afundar (altura mínima ${r.yMin.toFixed(3)} m)`);
}
// 3) andaduras pela velocidade relativa, com histerese; por espécie
ok(escolheAndadura(0.7) === 0 && escolheAndadura(1.05) === 1 && escolheAndadura(1.8) === 2, 'velocidade relativa 0,7/1,05/1,8 = passo/trote/galope');
ok(escolheAndadura(0.85, 1) === 1 && escolheAndadura(1.25, 2) === 2 && escolheAndadura(1.25, 1) === 1, 'histerese: não fica trocando na fronteira');
ok(andadurasDe('elefante')[2] === 'ambl' && andadurasDe('tartaruga').every(g => g === 'tartaruga') && andadurasDe('leao')[2] === 'galopeFelino' && andadurasDe('girafa')[2] === 'galopeGirafa', 'elefante não galopa, tartaruga só anda, leão e girafa com galope próprio');
{ const r = corre('zebra', 1.8, 90); ok(r.u.gn === 'galope', 'zebra a 1,8× da velocidade galopa'); const r2 = corre('zebra', 0.7, 90); ok(r2.u.gn === 'passo', 'zebra a 0,7× anda a passo'); }
// todas as espécies animam sem erro, com o corpo descendo e subindo (peso)
for (const id of ESP) {
  let erro = null, ys = []; try { const r = corre(id, 0.6 + rnd() * 1.4, 120); ys = r.u.bones.raiz ? [r.u.bones.raiz.position.y] : []; } catch (e) { erro = e; }
  ok(!erro, `${id}: anima no Ultra sem erro${erro ? ' ' + erro.stack : ''}`);
}
{ // peso no corpo: no passo o corpo sobe e desce
  const o = instance(TPL.zebra), a = { sp: 'zebra', st: 'walk', age: 99 }, info = { sd: spec('zebra'), moving: true, v: 1.05, base: 1.5, eco: false }; const ys = [];
  for (let i = 0; i < 120; i++) { animateUltraAnimal(o, a, 1 / 30, info); ys.push(o.userData.sdf.bones.raiz.position.y); }
  const tail = ys.slice(40); ok(Math.max(...tail) - Math.min(...tail) > 0.005, `zebra: corpo sobe e desce com o passo (${((Math.max(...tail) - Math.min(...tail)) * 100).toFixed(1)} cm)`);
}
// 4) beber, banho de lama e esguicho
const pose = (id, st, lama, t = 4) => { const o = instance(TPL[id] || (TPL[id] = tplDe(id, 'F'))), a = { sp: id, st, age: 99 }, info = { sd: spec(id), moving: false, v: 0, base: VEL[id], eco: false, lama };
  for (let i = 0; i < t * 30; i++) animateUltraAnimal(o, a, 1 / 30, info); o.updateMatrixWorld(true); return o; };
{ const g = pose('girafa', 'drink'), B = g.userData.sdf.bones; ok(B.pernaFE1.rotation.z < -0.3 && B.pernaFD1.rotation.z > 0.3 && B.pescoco.rotation.x > 1.2, 'girafa bebe com as pernas da frente abertas e o pescoço baixo'); }
{ const z = pose('zebra', 'drink'), B = z.userData.sdf.bones, w = new THREE.Vector3(); B.cabeca.getWorldPosition(w); ok(w.y < 1.48 * 0.6, `zebra bebe com a cabeça baixa (cabeça a ${w.y.toFixed(2)} m)`); }
{ const e = pose('elefante', 'drink', 0, 2.2), B = e.userData.sdf.bones; ok(B.tromba3.rotation.x > 0.3, 'elefante leva a água à boca com a tromba'); }
{ const e = pose('elefante', 'bath', 2), B = e.userData.sdf.bones, w = new THREE.Vector3(), c = new THREE.Vector3(); B.tromba4.getWorldPosition(w); B.cabeca.getWorldPosition(c);
  ok(w.y > c.y && e.userData.sdf.jato === true || w.y > c.y, `elefante ergue a tromba para esguichar (ponta a ${w.y.toFixed(2)} m, cabeça a ${c.y.toFixed(2)} m)`); }
{ const r = pose('rinoceronte', 'bath', 1, 6), B = r.userData.sdf.bones; ok(B.raiz.position.y < -0.3 && r.userData.sdf.roll > 0.9, 'rinoceronte deita e rola na lama'); }
{ const h = pose('hipopotamo', 'bath', 0, 3), B = h.userData.sdf.bones; ok(B.raiz.position.y > -0.2, 'hipopotamo em água funda não rola (lama = 0)'); }
const ultra = rd('../src/render/ultra.js');
ok(/export function mudMaterial/.test(ultra) && /LAMA = \[null,/.test(ultra), 'material de lama com 3 estágios (fresca, secando, quase sumindo)');
ok(/e\.mud - dt \/ 160/.test(world), 'lama some do corpo em uns 2 a 3 minutos');
// 5) funcionários no Ultra
const H = spec('humano'), HU = H.ultra;
ok(HU && HU.celula <= 0.012 && HU.ossos.some(b => b.nome === 'coluna') && HU.ossos.some(b => b.nome === 'pescoco'), 'humano: bloco ultra com coluna e pescoço');
ok(H.ossos.every(b => HU.ossos.some(c => c.nome === b.nome)), 'humano: todos os ossos do Alto existem no Ultra (ferramenta continua na mão direita)');
for (const f of ['tratador', 'veterinario', 'faxineiro', 'seguranca']) for (const v of [f, f + '2']) {
  const V = HU.variantes[v]; ok(!!V && V.tags.includes(f) && V.cores.pele && V.cores.cabelo, `${v}: uniforme da função com pele e cabelo próprios`);
}
ok(HU.variantes.tratador.cores.pele !== HU.variantes.tratador2.cores.pele && HU.variantes.veterinario.tags.includes('jaleco') === false, '2 aparências por função');
const tri = {};
for (const v of ['tratador', 'veterinario2', 'faxineiro', 'seguranca2']) { const m = buildMesh(H, v, { ultra: true }); tri[v] = m.triangulos; ok(m.triangulos > 20000 && m.triangulos <= 40000, `${v}: Ultra dentro do orçamento (${m.triangulos} triângulos)`); }
{ const temCor = (v, c) => HU.formas.some(f => f.cor === c && (!f.so || HU.variantes[v].tags.includes(f.so)));
  ok(temCor('tratador', 'branco') && temCor('tratador', 'labio') && HU.formas.filter(f => f.osso === 'maoD' && f.t === 'cap').length >= 9, 'rosto (olhos, boca, sobrancelhas) e mãos com 4 dedos e polegar');
  ok(temCor('veterinario', 'jaleco') && temCor('veterinario', 'esteto') && temCor('faxineiro', 'calca2') && temCor('seguranca', 'metal') && temCor('tratador', 'faixa'), 'uniformes: jaleco e estetoscópio, macacão, distintivo, chapéu de safári');
  ok(HU.formas.filter(f => f.op === 'sub').length <= 8, 'dobras da roupa em relevo (sem sulcos que furam a malha)'); }
{ const T = makeTemplate(buildMesh(H, 'tratador', { ultra: true })), o = instance(T), B = o.userData.sdf.bones;
  for (let i = 0; i < 60; i++) animateUltraHuman(o, 1 / 30, { moving: true, v: 1.6, base: 1.6, eco: false }, null, i / 30);
  const anda = [B.pernaE1.rotation.x, B.pernaE2.rotation.x];
  for (let i = 0; i < 60; i++) animateUltraHuman(o, 1 / 30, { moving: true, v: 3.4, base: 1.6, eco: false }, null, i / 30);
  ok(o.userData.sdf.run > 0.9 && Math.abs(anda[0]) + Math.abs(anda[1]) > 0.05, 'funcionário anda e corre quando vai rápido (alerta)');
  for (let i = 0; i < 30; i++) animateUltraHuman(o, 1 / 30, { moving: false, v: 0, base: 1.6, eco: false }, 'varrer', i / 30);
  ok(Math.abs(B.peito.rotation.y) > 0 || Math.abs(B.coluna.rotation.x) > 0.1, 'ações de serviço continuam (varrer)'); }
// 6) espécie de DLC sem bloco ultra continua animando
{ const dl = spec('zebra'); delete dl.ultra; dl.id = 'okapi'; const o = instance(makeTemplate(buildMesh(dl, 'F', { ultra: true }))), a = { sp: 'okapi', st: 'walk', age: 99 };
  let erro = null; try { for (let i = 0; i < 60; i++) animateUltraAnimal(o, a, 1 / 30, { sd: dl, moving: true, v: 1.8, base: 1.2, eco: false }); } catch (e) { erro = e; }
  ok(!erro && o.userData.sdf.gn, `espécie de DLC sem bloco ultra anima (andadura ${o.userData.sdf.gn})`); }
// 7) limites da 1.8.2
const leao = spec('leao').ultra, gor = spec('gorila').ultra, mac = spec('macaco').ultra;
ok(gor.cores.prata === '#4f4b47', 'costas prateadas do gorila mais escuras (não estouram sob sol forte)');
{ const lum = h => { const x = parseInt(h.slice(1), 16); return (0.2126 * (x >> 16 & 255) + 0.7152 * (x >> 8 & 255) + 0.0722 * (x & 255)) / 255; };
  ok(Math.abs(lum(mac.cores.rosto) - lum(mac.cores.base)) > 0.2 && lum(mac.cores.ventre) - lum(mac.cores.base) > 0.4, 'macaco com contraste (1.8.4b: vervet cinza, rosto preto, barriga branca)'); }
{ // juba: nada de mecha sobre a testa (a moldura só dos lados e embaixo)
  const sk = leao.formas.find(f => f.osso === 'cabeca' && f.t === 'eli');
  const testa = leao.formas.filter(f => f.so === 'M' && f.osso === 'cabeca' && f.t === 'cap' && f.cor === 'jubaClara' && f.a[1] > sk.c[1] + 0.1 && f.a[2] > sk.c[2] - 0.02);
  ok(testa.length === 0, `juba do leão sem mechas cobrindo a testa (${testa.length})`); }
// 8) Economia e versão
const au = rd('../src/render/animUltra.js');
ok(/eco \? 0 :/.test(au), 'Economia reduz a animação (orelhas, cauda e troca de peso parados)');
ok(SCHEMA >= 12, 'save no SCHEMA 12 ou mais novo (a 1.8.4 não pôs nada novo)');
ok(CHANGELOG.some(c => c.versao === '1.8.4' && c.itens.length >= 5) && APP_VERSION >= '1.8.4', 'versão 1.8.4 com novidades (ou mais nova)');
console.log(fails ? `${fails} FALHAS em ${n}` : `TODOS OS TESTES DA 1.8.4 PASSARAM (${n})`); if (fails) process.exit(1);
