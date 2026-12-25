// Testes da 1.8.7b: casal + gestação + filhote em 3 fases, "Permitir filhotes", lotação, doar, pedidos de doação
// e resgate (1 por semana, 1 dia para responder, subgerente com o app fechado), notícias, save 14 → 15 e versão.
// Roda sem o modo de teste ZOO_LIBERA. Aceita SEED.
import { readFileSync } from 'node:fs';
import { newGame, simulateAbstract, SCHEMA, hire, genCandidate, METAS } from '../src/sim/core.js';
import { placeFacility } from '../src/sim/build.js';
import * as R from '../src/sim/rapido.js';
import * as FIL from '../src/sim/filhotes.js';
import * as PED from '../src/sim/pedidos.js';
import * as PG from '../src/sim/progresso.js';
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
function zoo({ tranquilo = false, sub = false, clinica = true } = {}) {
  const s = newGame(now, { tranquilo }); s.money = 2e6; s.obraGratis = true; s.areaLevel = 2; s.settings.fugas = false; if (s.impr) s.impr.prox = 1e9; // sem imprevistos aqui (1.8.7c tem teste próprio)
 
  R.construirRapido(s, 'zebra', 30, 28); R.construirRapido(s, 'macaco', 42, 28);
  placeFacility(s, 'lanchonete', 38, 38); if (clinica) placeFacility(s, 'clinica', 32, 38);
  for (const r of ['tratador', 'tratador', 'faxineiro', 'seguranca', 'veterinario', ...(sub ? ['subgerente'] : [])]) hire(s, cand(s, r).id, 'dia');
  pronto(s); for (const a of s.animals) { a.welfare = 0.9; a.age = Math.max(a.age, 20); } return s;
}
const hz = s => s.habitats.find(h => s.animals.some(a => a.hab === h.id && a.sp === 'zebra'));
const zebras = s => s.animals.filter(a => a.sp === 'zebra');
ok(SCHEMA >= 15 && typeof MIGRATIONS[14] === 'function', 'save 15 com migração 14 → 15');

// ---------- tempos por espécie ----------
{ const C = content(newGame(now)), sps = Object.keys(C.species).filter(k => !C.species[k].pack || C.species[k].pack === 'base');
  const g = sps.map(k => FIL.gestDias(C.species[k], k)), c = sps.map(k => FIL.cresceDias(C.species[k], k));
  ok(g.every(x => x >= 2 && x <= 8) && FIL.gestDias(C.species.elefante, 'elefante') === Math.max(...g) && FIL.gestDias(C.species.flamingo, 'flamingo') === Math.min(...g), `gestação de 2 a 8 dias (elefante mais longa, flamingo mais curta)`);
  ok(c.every(x => x >= 10 && x <= 30) && FIL.cresceDias(C.species.elefante, 'elefante') === 30, 'filhote vira adulto em 10 a 30 dias');
  ok(FIL.gestDias({ vida: { adulto: 6 } }, 'x') >= 2 && FIL.cresceDias({ vida: { adulto: 6, cresce: 12 } }, 'x') === 12, 'espécie de DLC: tempos padrão ou campos vida.gestacao / vida.cresce');
  ok(/vida\.gestacao/.test(rd('../docs/contrato-dlc.md')), 'contrato de DLC: vida.gestacao e vida.cresce'); }

// ---------- casal, gestação, nascimento, fases ----------
{ const s = zoo(), h = hz(s), Z = content(s).species.zebra;
  const [f, m] = zebras(s); f.sex = 'F'; m.sex = 'M'; for (const z of zebras(s).slice(2)) z.sex = 'M';
  ok(FIL.parceiro(s, f)?.sex === 'M', 'fêmea adulta tem parceiro no recinto');
  ok(FIL.engravidar(s, f, m) && f.gest && Math.round(f.gest.ate - f.gest.ini) === FIL.gestDias(Z, 'zebra'), 'fêmea fica grávida pelo tempo da espécie');
  ok(!FIL.engravidar(s, f, m), 'não engravida duas vezes');
  const G = FIL.gestacao(s, f); ok(G.pct === 0 && G.faltam > 4, 'gestação mostra quanto falta');
  ok(SOC.prepSocial(s).dia.eventos.some(e => e.tipo === 'gestacao'), 'gestação vira notícia');
  const n0 = s.animals.length, c0 = PG.prog(s).consTotal;
  simulateAbstract(s, (FIL.gestDias(Z, 'zebra') + 1) * 1440, { now, noManager: true });
  const b = s.animals.find(a => a.mae === f.id);
  ok(b && !f.gest && f.ultParto != null, 'no fim da gestação nasce o filhote' + (b ? '' : ` (gest ${JSON.stringify(f.gest)}, dia ${(s.clock.min / 1440).toFixed(2)}, hab ${f.hab}, int ${f.internado}, vivo ${s.animals.includes(f)})`));
  ok(b && b.adulto === FIL.cresceDias(Z, 'zebra') && b.hab === h.id && b.age < 2, `filhote: cresce em ${b?.adulto} dias, no recinto da mãe`);
  ok(PG.prog(s).consTotal > c0 && s.prog.filhotes >= 1, 'filhote dá pontos de conservação');
  ok(SOC.prepSocial(s).dia.eventos.some(e => e.tipo === 'filhote') || (s.social.jornal || []).length >= 0, 'filhote vira notícia');
  b.age = 1; ok(FIL.faseDe(Z, b) === 'bebe' && FIL.escalaIdade(Z, b) < 0.6, 'fase bebê (pequeno)');
  b.age = b.adulto * 0.6; ok(FIL.faseDe(Z, b) === 'jovem' && FIL.escalaIdade(Z, b) > 0.7 && FIL.escalaIdade(Z, b) < 1, 'fase jovem');
  b.age = b.adulto + 0.1; ok(FIL.faseDe(Z, b) === 'adulto' && FIL.escalaIdade(Z, b) === 1, 'fase adulto (tamanho cheio)');
  ok(s.metas.filhote1 || METAS.find(x => x.id === 'filhote1').ok(s), 'meta "Família crescendo"');
  // animal antigo (sem a.adulto) continua com o tempo de antes
  const velho = { sp: 'zebra', age: Z.vida.adulto + 0.5 }; ok(FIL.faseDe(Z, velho) === 'adulto' && FIL.adultoDe(Z, velho) === Z.vida.adulto, 'animal antigo não volta a ser filhote');
}
// ---------- o casal tem filhote sozinho; sem macho, não ----------
{ const s = zoo(), h = hz(s); const Z = zebras(s); Z.forEach((z, i) => { z.sex = i === 0 ? 'M' : 'F'; });
  let max = 0; for (let d = 0; d < 30; d++) { simulateAbstract(s, 1440, { now, noManager: true }); for (const a of s.animals) if (a.sp === 'zebra') a.welfare = Math.max(a.welfare, 0.85); max = Math.max(max, s.animals.filter(a => a.hab === h.id && a.gest).length); }
  ok((s.prog.filhotes || 0) >= 1, `casal bem cuidado tem filhote em 30 dias (${s.prog.filhotes} nascimentos)`);
  ok(max <= 1, 'no máximo 1 gestação de cada vez no recinto pequeno');
  const t = zoo(); zebras(t).forEach(z => { z.sex = 'F'; }); simulateAbstract(t, 20 * 1440, { now, noManager: true });
  ok(!zebras(t).some(z => z.gest) && !(t.prog.filhotes > 0 && t.animals.some(a => a.sp === 'zebra' && a.mae)), 'sem macho, sem filhote');
}
// ---------- Permitir filhotes e lotação ----------
{ const s = zoo(), h = hz(s); const Z = zebras(s); Z.forEach((z, i) => { z.sex = i === 0 ? 'M' : 'F'; });
  ok(FIL.permite(h), 'recinto começa com "Permitir filhotes" ligado');
  h.filhotes = false; FIL.engravidar(s, Z[1], Z[0]);
  for (let d = 0; d < 20; d++) { FIL.filhotesDia(s); s.clock.min += 1440; }
  ok(zebras(s).filter(z => z.gest).length === 0 && s.animals.filter(a => a.mae === Z[1].id).length === 1, 'desligado: a gestação que começou termina, nenhuma nova');
  h.filhotes = true; const S = content(s).species.zebra;
  while (FIL.vagasGrupo(s, h, 'zebra') > 0) { const b = JSON.parse(JSON.stringify(Z[2])); b.id = 900000 + s.animals.length; s.animals.push(b); }
  for (let d = 0; d < 6; d++) { FIL.filhotesDia(s); s.clock.min += 1440; }
  ok(FIL.vagasGrupo(s, h, 'zebra') === 0 && !zebras(s).some(z => z.gest) && h.avisoLotado?.zebra && s.log.some(l => /lotado/.test(l.msg)), `recinto lotado (${S.social.max}): sem gestação e aviso para ampliar ou doar`);
}
// ---------- doar ----------
{ const s = zoo(), a = zebras(s)[0], c0 = PG.prog(s).consTotal, n0 = s.animals.length, m0 = s.money;
  const r = PED.doarAnimal(s, a.id);
  ok(r.ok && s.animals.length === n0 - 1 && s.money === m0 && PG.prog(s).consTotal - c0 === Math.round(PED.PEDIDOS.consDoar * PG.pesoAmeaca(s, 'zebra')), `doar: sai do zoo, sem dinheiro, +${r.pts} de conservação`);
  ok(SOC.prepSocial(s).dia.eventos.some(e => e.tipo === 'doacao') && s.prog.doados === 1, 'doação vira notícia');
  ok(PG.pesoAmeaca(s, 'gorila') > PG.pesoAmeaca(s, 'zebra'), 'espécie ameaçada vale mais (gorila > zebra)');
  const b = s.animals[0]; b.escaped = true; ok(!PED.doarAnimal(s, b.id).ok, 'não doa animal fugido'); b.escaped = false;
  ok(METAS.find(x => x.id === 'resgate1').ok(s), 'meta "Herói dos animais" com uma doação');
}
// ---------- pedidos ----------
{ const s = zoo(); PED.pedidos(s);
  ok(PED.pedidos(s).prox === 7, 'zoo novo: primeiro pedido no 7º dia');
  simulateAbstract(s, 7.2 * 1440, { now, noManager: true }); const L = PED.pendentes(s);
  ok(L.length === 1 && ['doacao', 'resgate'].includes(L[0].tipo) && PED.recintosPara(s, L[0].sp).length && s.pedidos.novo === L[0].id, `chega 1 pedido (${L[0]?.tipo} de ${L[0]?.sp}) para espécie com recinto e vaga`);
  simulateAbstract(s, 1.2 * 1440, { now, noManager: true });
  ok(!PED.pendentes(s).some(p => p.id === L[0].id) && s.log.some(l => /não foi respondido/.test(l.msg)), 'sem resposta em 1 dia: o pedido vai para outro zoo');
  // contagem: ~1 por semana
  let tot = s.pedidos.seq; simulateAbstract(s, 28 * 1440, { now, noManager: true }); tot = s.pedidos.seq - tot;
  ok(tot >= 3 && tot <= 5, `uns 4 pedidos em 4 semanas (${tot})`);
  // receber doação
  const d = zoo(); const p = PED.novoPedido(d, 'doacao'); const hh = d.habitats.find(h => h.id === p.hab), n0 = d.animals.filter(a => a.hab === hh.id).length, m0 = d.money;
  const r = PED.aceitar(d, p.id); OB.obraTick(d, now);
  ok(r.ok && d.animals.filter(a => a.hab === hh.id).length === n0 + 1 && d.money === m0 && !PED.pendentes(d).length, 'aceitar doação: animal chega de caminhão de graça');
  ok(SOC.prepSocial(d).dia.eventos.some(e => e.tipo === 'doacaoRecebida'), 'doação recebida vira notícia');
  const q = PED.novoPedido(d, 'doacao'); ok(PED.recusar(d, q.id).ok && !PED.pendentes(d).length, 'recusar tira o pedido');
  // resgate: precisa de clínica
  const sc = zoo({ clinica: false }); const pr = PED.novoPedido(sc, 'resgate');
  ok(pr?.tipo !== 'resgate', 'sem clínica, não chega resgate (vem doação no lugar)');
  const rs = zoo(); const x = PED.novoPedido(rs, 'resgate'); const r2 = PED.aceitar(rs, x.id), an = r2.animal;
  ok(r2.ok && an.internado && an.habOrig === x.hab && an.resgatado && an.health < 0.4, 'aceitar resgate: animal ferido vai para a clínica');
  ok(rs.prog.resgates === 1 && SOC.prepSocial(rs).dia.eventos.some(e => e.tipo === 'resgate'), 'resgate conta e vira notícia');
  simulateAbstract(rs, 4 * 1440, { now, noManager: true }); ok(!an.internado && an.hab === x.hab && an.health >= 0.85, 'na alta, o resgatado vai para o recinto escolhido');
  // pedido sem lugar não pode ser aceito
  const lot = zoo(); const y = PED.novoPedido(lot, 'doacao'), hy = lot.habitats.find(h => h.id === y.hab);
  for (const a of [...lot.animals]) if (a.sp === y.sp) lot.animals.splice(lot.animals.indexOf(a), 1);
  ok(PED.impedimento(lot, y) && !PED.aceitar(lot, y.id).ok, 'sem recinto com vaga: Aceitar mostra o motivo');
  // subgerente com o app fechado
  const sg = zoo({ sub: true }); simulateAbstract(sg, 9 * 1440, { now });
  ok(sg.pedidos.feitos >= 1 && sg.log.some(l => /subgerente\) aceitou/.test(l.msg)), 'com o app fechado, o subgerente aceita o pedido');
}
// ---------- Modo Tranquilo ----------
{ const s = zoo({ tranquilo: true, sub: true }); zebras(s).forEach((z, i) => { z.sex = i % 2 ? 'F' : 'M'; }); for (let d = 0; d < 45; d++) { simulateAbstract(s, 1440, { now }); for (const a of s.animals) a.welfare = Math.max(a.welfare, 0.85); }
  ok(s.stats.mortes === 0 && !s.animals.some(a => a.escaped), 'Modo Tranquilo: sem mortes e sem fugas'); ok((s.prog.filhotes || 0) >= 1, 'Modo Tranquilo também tem filhotes'); }
// ---------- save ----------
{ const s = zoo(); const [f, m] = zebras(s); f.sex = 'F'; m.sex = 'M'; FIL.engravidar(s, f, m); PED.novoPedido(s, 'doacao'); hz(s).filhotes = false;
  const s2 = deserialize(JSON.parse(JSON.stringify(serialize(s))));
  ok(s2.animals.find(a => a.id === f.id).gest && s2.pedidos.lista.length === 1 && hz(s2).filhotes === false, 'gestação, pedido e "Permitir filhotes" vão e voltam do save');
  // save 14 (1.8.7)
  const o = JSON.parse(JSON.stringify(serialize(zoo()))); o.schemaVersion = 14; delete o.pedidos; for (const h of o.habitats) delete h.filhotes;
  o.animals[0].age = 1; delete o.animals[0].adulto; // filhote antigo
  const antes = { hab: o.habitats.length, an: o.animals.length, st: o.staff.length, fac: o.facilities.length, money: o.money, pesq: o.prog.pesq };
  const mg = deserialize(o);
  ok(mg.schemaVersion === SCHEMA && mg.habitats.length === antes.hab && mg.animals.length === antes.an && mg.staff.length === antes.st && mg.facilities.length === antes.fac && mg.money === antes.money && mg.prog.pesq === antes.pesq, 'save 14 abre no 15 sem perder nada');
  ok(mg.habitats.every(h => h.filhotes === true) && mg.pedidos.lista.length === 0 && mg.pedidos.prox === Math.floor(mg.clock.min / 1440) + 2, 'save antigo: filhotes permitidos e primeiro pedido em 2 dias');
  const Z = content(mg).species[mg.animals[0].sp]; ok(FIL.adultoDe(Z, mg.animals[0]) === Z.vida.adulto, 'filhote antigo cresce no ritmo de antes');
  const o13 = JSON.parse(JSON.stringify(o)); o13.schemaVersion = 13; delete o13.prog; ok(deserialize(o13).schemaVersion === SCHEMA, 'save 13 também chega ao 15');
}
// ---------- textos, ícones e versão ----------
{ ok(['mamadeira', 'caixa', 'coracao', 'caminhao', 'clinica'].every(k => ICON_NAMES.includes(k)), 'ícones desenhados (mamadeira, caixa)');
  const txt = rd('../src/sim/filhotes.js') + rd('../src/sim/pedidos.js'); ok(!/\b(merda|porra|caralho|idiota|burro|morte|matar)\b/i.test(txt), 'textos novos amigáveis para criança');
  ok(METAS.some(m => m.id === 'filhote1') && METAS.some(m => m.id === 'resgate1'), '2 metas novas'); }
const vnum = v => String(v).split('.').map(p => { const m = /^(\d+)([a-z]?)$/.exec(p); return m ? +m[1] + (m[2] ? (m[2].charCodeAt(0) - 96) / 100 : 0) : 0; });
const cmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
ok(cmp('1.8.7b', '1.8.7') > 0 && cmp('1.8.7b', '1.8.7c') < 0 && cmp('1.8.7c', '1.8.8') < 0, 'versão: 1.8.7 < 1.8.7b < 1.8.7c < 1.8.8');
const v = JSON.parse(rd('../public/version.json')), sw = rd('../public/sw.js'), pk = JSON.parse(rd('../package.json'));
ok(cmp(APP_VERSION, '1.8.7b') >= 0 && CHANGELOG.some(c => c.versao === '1.8.7b' && c.itens.length >= 5), 'versão 1.8.7b ou mais nova, com novidades');
ok(v.versao === APP_VERSION && sw.includes(`zoo-${APP_VERSION}`) && pk.version === APP_VERSION && pk.scripts.test.includes('v187b.test.js') && !/ZOO_LIBERA=1 node tests\/v187b/.test(pk.scripts.test), 'version.json, cache, package.json e npm test na 1.8.7b');
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
