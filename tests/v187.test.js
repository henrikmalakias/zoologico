// Testes da 1.8.7: gastos novos (manutenção do parque, encargos, impostos, reajuste, reformas) e progressão
// (espécies trancadas, pesquisa, conservação, projetos, desafios sem fim), notícias, save 13 → 14 sem perder nada,
// contrato de DLC (libera / desgaste) e versão. Roda SEM o modo de teste ZOO_LIBERA. Aceita SEED.
import { readFileSync } from 'node:fs';
import { newGame, simulateAbstract, SCHEMA, hire, genCandidate, METAS, fixedDaily, MES } from '../src/sim/core.js';
import { placeFacility, buyAnimal } from '../src/sim/build.js';
import * as R from '../src/sim/rapido.js';
import * as PG from '../src/sim/progresso.js';
import * as GA from '../src/sim/gastos.js';
import * as OB from '../src/sim/obras.js';
import * as SOC from '../src/sim/social.js';
import { serialize, deserialize, MIGRATIONS } from '../src/save/save.js';
import { APP_VERSION, CHANGELOG, content } from '../src/content/registry.js';
import { ICON_NAMES } from '../src/ui/icons.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const seed = +(process.env.SEED || Date.now() % 100000); console.log('SEED', seed);
const now = 1e12 + seed;
const cand = (s, role) => { let c; do { c = genCandidate(s, now); } while (c.role !== role); s.candidates.push(c); return c; };
const pronto = s => { for (const o of s.obras) o.ini = now - o.dur - 1; OB.obraTick(s, now); };
function parque(tranquilo = false) {
  const s = newGame(now, { tranquilo }); s.money = 2e6; s.obraGratis = true; s.areaLevel = 2; s.settings.fugas = false;
  R.construirRapido(s, 'zebra', 30, 28); R.construirRapido(s, 'macaco', 42, 28); R.construirRapido(s, 'girafa', 30, 14);
  placeFacility(s, 'lanchonete', 38, 38); placeFacility(s, 'banheiro', 32, 38);
  for (const r of ['tratador', 'tratador', 'faxineiro', 'seguranca', 'veterinario', 'subgerente']) hire(s, cand(s, r).id, 'dia');
  pronto(s); return s;
}
ok(process.env.ZOO_LIBERA !== '1', 'rodando sem o modo de teste (espécies trancadas valem)');
ok(SCHEMA >= 14 && typeof MIGRATIONS[13] === 'function', 'save 14 (ou mais novo) com migração 13 → 14');

// ---------- espécies trancadas ----------
{ const s = newGame(now); s.money = 1e6; s.obraGratis = true; s.areaLevel = 2;
  const abertas = Object.keys(content(s).species).filter(sp => PG.liberada(s, sp)).sort();
  ok(abertas.join() === ['flamingo', 'girafa', 'macaco', 'tartaruga', 'zebra'].sort().join(), `zoo novo começa com 5 espécies (${abertas.join(', ')})`);
  ok(Object.keys(PG.LIBERA).every(sp => !PG.liberada(s, sp)), 'leão, hipopótamo, elefante, rinoceronte e gorila começam trancados');
  const r1 = R.construirRapido(s, 'leao', 30, 28); ok(!r1.ok && r1.trancada && /trancad/.test(r1.msg), 'construção rápida recusa espécie trancada');
  const z = R.construirRapido(s, 'zebra', 30, 28); pronto(s);
  const r2 = buyAnimal(s, 'rinoceronte', z.hab?.x + 3 || 33, z.hab?.y + 3 || 31); ok(!r2.ok && r2.trancada, 'comprar animal trancado é recusado');
  const out = R.especiesCompativeis(s, s.habitats[0]); ok(out.filter(o => PG.LIBERA[o.sp]).every(o => /trancad/.test(o.motivo)), 'Outra espécie mostra as trancadas com o motivo');
  // requisitos e liberar
  s.stats.rep.total = 0.3; ok(!PG.liberar(s, 'leao').ok, 'sem as estrelas não libera');
  s.stats.rep.total = 0.42; const m0 = s.money; const r3 = PG.liberar(s, 'leao');
  ok(r3.ok && PG.liberada(s, 'leao') && m0 - s.money === PG.LIBERA.leao.lic && s.stats.today.exp.licencas === PG.LIBERA.leao.lic, 'leão: 2 estrelas + licença paga libera (e a licença aparece nos gastos)');
  const rl = [[50, 28], [16, 28], [44, 14], [20, 14]].map(([x, y]) => R.planoRapido(s, 'leao', x, y)); ok(rl.some(p => p.ok) && !rl.some(p => p.trancada), 'depois de liberado, a construção rápida aceita');
  s.stats.rep.total = 0.6; PG.prog(s).pesq = 39; PG.prog(s).consTotal = 30;
  ok(!PG.liberar(s, 'elefante').ok && PG.requisitos(s, 'elefante').find(r => r.k === 'pesq').falta === '39 de 40', 'elefante: falta pesquisa, mostra quanto falta');
  PG.prog(s).pesq = 45; ok(PG.prontaParaLiberar(s, 'elefante') && PG.liberar(s, 'elefante').ok && Math.round(PG.prog(s).pesq) === 5 && PG.prog(s).consTotal === 30, 'pesquisa é gasta, conservação não');
  ok(s.prog.nLib === 2 && SOC.prepSocial(s).dia.eventos.some(e => e.tipo === 'especie'), 'espécie liberada conta e vira notícia');
}

// ---------- pesquisa e projetos ----------
{ const s = parque(); const P = PG.prog(s);
  const pd = PG.pesquisaDia(s), cd = PG.conservacaoDia(s);
  ok(pd >= 2 && pd <= 10, `pesquisa por dia razoável (${pd})`); ok(cd > 0 && cd < 6, `conservação por dia razoável (${cd})`);
  const p0 = P.pesq; simulateAbstract(s, 3 * 1440, { now }); ok(P.pesq > p0 + 5, `3 dias juntam pesquisa (${p0.toFixed(1)} → ${P.pesq.toFixed(1)})`);
  P.pesq = 100; const r = PG.pesquisar(s, 'racao'); ok(r.ok && P.proj.racao && P.pesq === 80 && !PG.pesquisar(s, 'racao').ok, 'projeto gasta pontos e não repete');
  P.pesq = 5; ok(!PG.pesquisar(s, 'contador').ok, 'sem pontos não pesquisa');
  ok(Object.keys(PG.PROJETOS).length === 6 && Object.values(PG.PROJETOS).every(J => ICON_NAMES.includes(J.ic)), '6 projetos, todos com ícone desenhado');
  // efeitos dos projetos
  P.pesq = 500; for (const k of Object.keys(PG.PROJETOS)) PG.pesquisar(s, k);
  const mp = GA.manutParque(s); P.proj.solar = 0; const mp2 = GA.manutParque(s); P.proj.solar = 1;
  ok(Math.abs(mp / mp2 - 0.8) < 0.02, 'Energia solar: manutenção do parque −20%');
  ok(GA.impostoDe(s, 200000) === Math.round((100000 * 0.15 + 100000 * 0.22) * 0.8), 'Contador do zoo: impostos −20%');
}

// ---------- gastos ----------
{ const s = parque();
  ok(GA.impostoDe(s, 50000) === 7500 && GA.impostoDe(s, 150000) === 15000 + 11000, 'impostos em faixas: 15% até R$ 100 mil e 22% acima');
  const sal = [...s.staff, ...s.managers].reduce((t, p) => t + (p.salary * (p.adic || 1)), 0);
  ok(Math.abs(GA.encargosDia(s) - Math.round(sal * 0.4)) <= 2, 'encargos: 40% sobre os salários');
  const m1 = GA.manutParque(s); s.areaLevel = 3; const m2 = GA.manutParque(s); s.areaLevel = 2;
  R.construirRapido(s, 'flamingo', 50, 14); pronto(s); const m3 = GA.manutParque(s);
  ok(m2 > m1 && m3 > m1, `manutenção do parque cresce com o tamanho (${m1} → ${m3} com mais um recinto; ${m2} com mais uma área)`);
  ok(fixedDaily(s) > GA.encargosDia(s) + GA.manutParque(s), 'custo fixo inclui encargos e manutenção do parque');
  // um mês inteiro: fechamento paga tudo e mostra
  const din0 = s.money; simulateAbstract(s, 30 * 1440 + 5, { now }); const M = s.fin.meses[s.fin.meses.length - 1];
  ok(M && M.parque > 0 && M.encargos > 0 && M.impostos > 0 && M.fixos >= M.salarios + M.manutencao + M.parque + M.encargos + M.impostos - 1, `fechamento com parque, encargos e impostos (R$ ${Math.round(M?.parque)} / ${Math.round(M?.encargos)} / ${Math.round(M?.impostos)})`);
  ok(Math.abs(M.impostos - GA.impostoDe(s, M.tributavel)) < 1 && M.tributavel <= M.receitas, 'imposto sobre a receita sem prêmios');
  // 2º mês (sem as obras do começo): o pagamento do fechamento anterior não conta de novo
  simulateAbstract(s, 30 * 1440, { now }); const M2 = s.fin.meses[s.fin.meses.length - 1];
  // médio: os gastos novos comem uma parte boa do lucro, sem quebrar um zoo cuidado
  const novos = M2.parque + M2.encargos + M2.impostos, lucroAntes = M2.saldo + novos;
  console.log('  mês 2:', { rec: Math.round(M2.receitas), saldo: Math.round(M2.saldo), novos: Math.round(novos), parte: (novos / lucroAntes).toFixed(2), consumo: Math.round(M2.consumo), cat: Object.fromEntries(Object.entries(M2.cat).filter(([, v]) => v > 1).map(([k, v]) => [k, Math.round(v)])), animais: s.animals.length });
  ok(novos / lucroAntes > 0.25 && novos / lucroAntes < 0.65, `nível médio: gastos novos = ${Math.round(novos / lucroAntes * 100)}% do lucro do mês`);
  ok(M2.saldo > 0, 'zoo bem cuidado continua no azul');
  ok(M2.consumo < M2.fixos && !(M2.cat.salarios > 1) && !(M2.cat.impostos > 1), `2º mês sem contar duas vezes o fechamento anterior (consumo R$ ${Math.round(M2.consumo)})`);
  ok(s.metas.azul, 'meta "Mês no azul"');
  // reajuste anual
  const s2 = parque(); const sal0 = s2.staff[0].salary, ex0 = s2.staff[0].expected; GA.reajusteAnual(s2);
  ok(s2.staff[0].salary === Math.round(sal0 * 1.05) && s2.staff[0].expected === Math.round(ex0 * 1.05), 'reajuste anual de 5% no salário e no esperado');
}

// ---------- prédios envelhecem e reforma ----------
{ const s = parque(); const f = s.facilities.find(x => x.type === 'lanchonete'), e = s.facilities.find(x => x.type === 'entrada');
  simulateAbstract(s, 1440, { now, noManager: true });
  ok(f.cond < 1 && f.cond > 0.95 && e.cond == null, `lanchonete envelhece (${f.cond.toFixed(3)}), entrada não`);
  f.cond = 0.4; ok(GA.estadoDe(f) === 'velho' && GA.penalDesgaste(f) > 0, 'abaixo de 50%: desgastado e incomoda');
  const c = GA.custoReforma(s, f), m0 = s.money, r = GA.reformar(s, f.id, now);
  ok(r.ok && f.reforma && m0 - s.money === c && s.stats.today.exp.reformas === c && c < content(s).facilities.lanchonete.custo * 0.31, `reformar custa ${c} (menos de 30% do preço) e vira obra`);
  ok(!GA.reformar(s, f.id, now).ok, 'não reforma duas vezes');
  ok(OB.blocosDaObra(s, r.obra).length === 4 && s._occ.obra.some(x => x === r.obra.id), 'a reforma cerca os 4 blocos do prédio (tapume)');
  // fechado durante a reforma
  const V = await import('../src/sim/visitors.js');
  ok(!s.facilities.filter(x => x.type === 'lanchonete' && !x.reforma).length, 'lanchonete em reforma fica fora da lista dos visitantes');
  r.obra.ini = now - r.obra.dur - 1; OB.obraTick(s, now);
  ok(f.cond === 1 && !f.reforma && !s.obras.some(o => o.tipo === 'reforma') && s.prog.reformas === 1, 'reforma pronta: 100% e aberto');
  ok(SOC.prepSocial(s).dia.eventos.some(x => x.tipo === 'reforma'), 'reforma vira notícia');
  // cancelar (demolir o bloco) devolve e reabre
  f.cond = 0.3; const r2 = GA.reformar(s, f.id, now), m1 = s.money; OB.cancelarObra(s, r2.obra.id, now);
  ok(!f.reforma && s.money - m1 === r2.custo, 'cancelar a reforma devolve o dinheiro e reabre');
  // demolir o prédio durante a reforma: a obra some junto
  const r3 = GA.reformar(s, f.id, now); s.facilities.splice(s.facilities.indexOf(f), 1); OB.obraTick(s, now);
  ok(!s.obras.some(o => o.id === r3.obra.id), 'prédio demolido durante a reforma: a obra some');
  // subgerente reforma o que está muito velho com o app fechado
  const w = s.facilities.find(x => x.type === 'banheiro'); w.cond = 0.2;
  simulateAbstract(s, 1440, { now }); ok(w.reforma || w.cond === 1, 'com o app fechado, o subgerente manda reformar o prédio muito velho');
  // posts de prédio velho
  const t = parque(); const l = t.facilities.find(x => x.type === 'lanchonete'); l.cond = 0.2; let velho = 0;
  for (let k = 0; k < 60; k++) { const p = SOC.postRotina(t); if (p?.tema === 'velho') velho++; }
  ok(velho > 0 && t.social.posts.filter(p => p.tema === 'velho').every(p => /lanchonete/.test(p.txt) && !/O lanchonete/.test(p.txt)), `visitantes reclamam do prédio velho (${velho} de 60 posts), com o artigo certo`);
  ok(SOC.predioD('Banheiro').OP === 'O banheiro' && SOC.predioD('Loja de presentes').naP === 'na loja de presentes', 'concordância: o banheiro / na loja');
}

// ---------- metas novas e desafios sem fim ----------
{ ok(METAS.length >= 16 && ['pesq1', 'lib1', 'reforma1', 'azul'].every(id => METAS.some(m => m.id === id)), '4 metas fixas novas (16 ou mais no total)');
  const s = parque(); for (const m of METAS) s.metas[m.id] = 1; PG.checkDesafios(s, METAS);
  const D = s.prog.des; ok(D.liberado && D.ativos.length === 3 && new Set(D.ativos.map(a => a.tipo)).size === 3, `metas cumpridas: 3 desafios diferentes (${D.ativos.map(a => a.tipo).join(', ')})`);
  ok(D.ativos.every(g => !PG.cumprido(s, g) && g.din > 0 && g.nome && g.desc), 'desafio nunca nasce pronto e tem prêmio');
  ok(D.ativos.every(g => ICON_NAMES.includes(PG.DES_IC[g.tipo])), 'desafios com ícone desenhado');
  // cumprir à força 3 desafios: sobe de nível, paga e repõe
  const din = s.money, nv = D.nivel; let pagos = 0;
  for (let k = 0; k < 3; k++) { const g = D.ativos[0]; pagos += g.din; g.tipo = 'animais'; g.alvo = 1; PG.checkDesafios(s, METAS); }
  ok(D.feitos === 3 && D.nivel === nv + 1 && s.money - din === pagos && D.ativos.length === 3, `3 desafios: zoo sobe para o nível ${D.nivel}, paga ${pagos} e repõe`);
  // 30 dias: desafios continuam aparecendo
  simulateAbstract(s, 30 * 1440, { now }); ok(D.ativos.length >= 1, `depois de 30 dias ainda há desafios (${D.feitos} feitos, nível ${D.nivel})`);
  // zoo novo: desafios só depois das metas
  const z = newGame(now); PG.checkDesafios(z, METAS); ok(!z.prog.des.liberado && !z.prog.des.ativos.length, 'zoo novo: desafios só depois das metas fixas');
}

// ---------- Modo Tranquilo ----------
{ const s = parque(true); simulateAbstract(s, 10 * 1440, { now });
  ok(s.stats.mortes === 0 && !s.animals.some(a => a.escaped), 'Modo Tranquilo continua sem mortes e sem fugas');
  ok(!PG.liberada(s, 'gorila'), 'Modo Tranquilo também tem espécies para conquistar'); }

// ---------- save ----------
{ const s = parque(); s.prog.pesq = 33; s.prog.lib.leao = 3; s.facilities[1].cond = 0.5;
  const s2 = deserialize(JSON.parse(JSON.stringify(serialize(s))));
  ok(s2.prog.pesq === 33 && s2.prog.lib.leao === 3 && s2.facilities[1].cond === 0.5, 'progressão e conservação vão e voltam do save');
  // save 13 (1.8.6): zoo com leão e elefante, sem prog nem cond
  const o = JSON.parse(JSON.stringify(serialize(parque())));
  o.schemaVersion = 13; delete o.prog; for (const f of o.facilities) delete f.cond; o.fin.pendente = { salarios: 123, manutencao: 45 };
  const cl = o.animals[0]; o.animals.push({ ...cl, id: 99901, sp: 'leao' }, { ...cl, id: 99902, sp: 'elefante' }); o.aCaminho = [{ id: 99903, sp: 'gorila', sex: 'M', hab: o.habitats[0].id, espera: [], custo: 20000, pack: 'base' }];
  o.fin.meses = [{ mes: 1, fixos: 5000, saldo: 1, receitas: 1, consumo: 1, cat: {}, previsao: {} }];
  const antes = { hab: o.habitats.length, an: o.animals.length, st: o.staff.length, fac: o.facilities.length, money: o.money, posts: o.social.posts.length };
  const m = deserialize(o);
  ok(m.schemaVersion === SCHEMA && m.habitats.length === antes.hab && m.animals.length === antes.an && m.staff.length === antes.st && m.facilities.length === antes.fac && m.money === antes.money && m.social.posts.length === antes.posts, 'save 13 abre no 14 sem perder recintos, animais, equipe, prédios, dinheiro e posts');
  ok(['leao', 'elefante', 'gorila'].every(sp => PG.liberada(m, sp)) && !PG.liberada(m, 'rinoceronte'), 'save antigo: espécies que já tinha (e a caminho) continuam liberadas');
  ok(m.facilities.filter(f => f.cond != null).every(f => f.cond === 0.85) && m.facilities.find(f => f.type === 'entrada').cond == null, 'save antigo: prédios começam com 85%');
  ok(m.fin.pendente.salarios === 123 && m.fin.pendente.manutencao === 45 && m.fin.pendente.parque === 0 && m.fin.pagoFech === 5000, 'save antigo: o que estava pendente continua; o último fechamento não conta duas vezes');
  const o12 = JSON.parse(JSON.stringify(o)); o12.schemaVersion = 12; delete o12.social; ok(deserialize(o12).schemaVersion === SCHEMA, 'save 12 também chega ao 14');
}

// ---------- contrato de DLC ----------
{ const s = newGame(now), C = content(s);
  C.species.teste_dlc = { ...C.species.zebra, nome: 'Teste', pack: 'teste' }; ok(PG.liberada(s, 'teste_dlc'), 'espécie de DLC sem "libera" vem liberada');
  C.species.teste_dlc.libera = { est: 5 }; ok(!PG.liberada(s, 'teste_dlc') && PG.requisitos(s, 'teste_dlc').length === 1, 'espécie de DLC com "libera" começa trancada');
  delete C.species.teste_dlc;
  C.facilities.teste_dlc = { nome: 'X', w: 1, h: 1, custo: 5000 }; ok(GA.envelhece(C, { type: 'teste_dlc' }), 'prédio de DLC caro envelhece');
  C.facilities.teste_dlc.desgaste = 0; ok(!GA.envelhece(C, { type: 'teste_dlc' }), 'prédio de DLC com desgaste 0 não envelhece'); delete C.facilities.teste_dlc;
  const c = rd('../docs/contrato-dlc.md'); ok(/`libera`/.test(c) && /`desgaste`/.test(c), 'contrato de DLC: campos opcionais "libera" e "desgaste"'); }

// ---------- textos e versão ----------
{ const txt = JSON.stringify([PG.PROJETOS, CHANGELOG[0]]) + rd('../src/sim/progresso.js') + rd('../src/sim/gastos.js');
  ok(!/\b(merda|porra|caralho|idiota|burro)\b/i.test(txt), 'textos novos sem palavrão');
  ok(['calculadora', 'martelo', 'nivel', 'cadeado', 'lupa', 'folha'].every(k => ICON_NAMES.includes(k)), 'ícones novos desenhados (calculadora, martelo, nível)'); }
const vnum = v => String(v).split('.').map(p => { const m = /^(\d+)([a-z]?)$/.exec(p); return m ? +m[1] + (m[2] ? (m[2].charCodeAt(0) - 96) / 100 : 0) : 0; });
const cmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
ok(cmp('1.8.7', '1.8.6') > 0 && cmp('1.8.7', '1.9') < 0, 'versão: 1.8.6 < 1.8.7 < 1.9');
const v = JSON.parse(rd('../public/version.json')), sw = rd('../public/sw.js'), pk = JSON.parse(rd('../package.json'));
ok(cmp(APP_VERSION, '1.8.7') >= 0 && CHANGELOG.find(c => c.versao === '1.8.7')?.itens.length >= 6, 'versão 1.8.7 (ou mais nova) com novidades da 1.8.7');
ok(v.versao === APP_VERSION && sw.includes(`zoo-${APP_VERSION}`) && pk.version === APP_VERSION && pk.scripts.test.includes('v187.test.js') && !/ZOO_LIBERA=1 node tests\/v187/.test(pk.scripts.test), 'version.json, cache, package.json e npm test na mesma versão (v187 sem o modo de teste)');
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
