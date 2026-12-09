// Testes da 1.8.6: comunicação e inteligência — rede social (posts por evento e por rotina), nota online (efeito médio:
// ±15% de visitantes e ±0,3 estrela no dia seguinte, Modo Tranquilo com reclamações pela metade), jornal diário,
// filas de verdade, cenas dos animais, conversa visitante–funcionário (satisfação e experiência), jeito dos animais,
// perfis dos visitantes, emojis (só na tela), save 12 → 13 sem perder nada. Aceita SEED.
import { readFileSync } from 'node:fs';
import { newGame, step, simulateAbstract, SCHEMA, hire, genCandidate, timeFactor, updateRep } from '../src/sim/core.js';
import { placeFacility } from '../src/sim/build.js';
import * as R from '../src/sim/rapido.js';
import { arrivalRate, PERFIS, ATENDE, cenaDe, conversar } from '../src/sim/visitors.js';
import * as SOC from '../src/sim/social.js';
import { serialize, deserialize, MIGRATIONS } from '../src/save/save.js';
import { APP_VERSION, CHANGELOG } from '../src/content/registry.js';
import { ICON_NAMES } from '../src/ui/icons.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const seed = +(process.env.SEED || Date.now() % 100000); console.log('SEED', seed);
const now = 1e12 + seed;
const hora = (s, h) => { s.clock.min = Math.floor(s.clock.min / 1440) * 1440 + h * 60; };
const cand = (s, role) => { let c; do { c = genCandidate(s, now); } while (c.role !== role); s.candidates.push(c); return c; };
function parque() {
  const s = newGame(now); s.money = 5e6; s.obraGratis = true; s.areaLevel = 2; s.settings.fugas = false;
  R.construirRapido(s, 'zebra', 30, 28); R.construirRapido(s, 'macaco', 42, 28); R.construirRapido(s, 'elefante', 30, 14);
  placeFacility(s, 'lanchonete', 38, 38); placeFacility(s, 'banheiro', 32, 38);
  for (const r of ['tratador', 'faxineiro', 'seguranca', 'veterinario', 'tratador']) hire(s, cand(s, r).id, 'dia');
  return s;
}
const aoVivo = (s, segs, dt = 0.1, vel = 3) => { for (let k = 0; k < segs / dt; k++) { const f = vel * timeFactor(s), ctx = { abstract: false, realDt: dt, moveMul: Math.min(3, Math.max(1, f / 24)), now }; step(s, (dt * f) / 60, ctx); } };

// 1) save
ok(SCHEMA >= 13 && typeof MIGRATIONS[12] === 'function', 'save 13 (ou mais novo) com migração 12 → 13');
{ const s = newGame(now); ok(!!s.social && Array.isArray(s.social.posts) && Array.isArray(s.social.jornal) && s.settings.emojis === true, 'jogo novo: rede social vazia e emojis ligados');
  const j = JSON.stringify(serialize(s)); ok(!/_emo|_papo|_brinca|_curioso/.test(j), 'emojis e conversas ficam fora do save'); }
{ // save 12 (feito como na 1.8.5): nada se perde
  const s = parque(); simulateAbstract(s, 600, { now }); const o = JSON.parse(JSON.stringify(serialize(s)));
  delete o.social; for (const a of o.animals) delete a.jeito; o.schemaVersion = 12; delete o.settings.emojis;
  const antes = { hab: o.habitats.length, an: o.animals.length, st: o.staff.length, fac: o.facilities.length, money: o.money, ids: o.animals.map(a => a.id).join() };
  const m = deserialize(JSON.parse(JSON.stringify(o)));
  ok(m.schemaVersion === SCHEMA && m.habitats.length === antes.hab && m.animals.length === antes.an && m.staff.length === antes.st && m.facilities.length === antes.fac && m.money === antes.money && m.animals.map(a => a.id).join() === antes.ids, 'save 12 abre no 13 sem perder recintos, animais, equipe, prédios e dinheiro');
  ok(m.social && m.social.posts.length === 0 && m.social.nota >= 1 && m.social.nota <= 5 && m.social.efeito.vis === 0 && m.settings.emojis === true, 'migração: rede social começa vazia, nota pela satisfação e sem efeito no primeiro dia');
  ok(m.animals.every(a => SOC.JEITOS[a.jeito]), 'migração: cada animal ganha um jeito');
  const m2 = deserialize(JSON.parse(JSON.stringify(serialize(m)))); ok(JSON.stringify(m2.social) === JSON.stringify(m.social), 'rede social vai e volta do save igual');
  const o11 = JSON.parse(JSON.stringify(o)); o11.schemaVersion = 11; delete o11.obras; delete o11.aCaminho; ok(deserialize(o11).schemaVersion === SCHEMA, 'save 11 também chega ao 13'); }

// 2) rotina: 3 a 6 posts por dia (mais os acontecimentos), nota e jornal todo dia
{ const s = parque(); hora(s, 0); const d0 = s.clock.day; simulateAbstract(s, 5 * 1440, { now });
  const H = s.social.hist, porDia = H.map(x => x.posts);
  ok(H.length >= 5 && s.social.jornal.length >= 5 && s.social.jornal.length <= SOC.MAX_EDICOES, `5 dias: uma nota e um jornal por dia (posts por dia: ${porDia.join(', ')})`);
  ok(porDia.slice(1).every(p => p >= 3 && p <= 14) && porDia.reduce((a, b) => a + b, 0) / porDia.length >= 2.5, 'posts por dia na faixa esperada (rotina + acontecimentos)');
  ok(s.social.posts.length <= SOC.MAX_POSTS && s.social.posts.every((p, i, L) => !i || L[i - 1].id > p.id), 'mais novos primeiro e no máximo 40 guardados');
  const ed = s.social.jornal[0]; ok(ed.man?.tit && ed.outras.length >= 1 && ed.num && typeof ed.num.nota === 'number', 'jornal: manchete, outras notícias e números do dia');
  ok(s.social.posts.every(p => p.e >= 1 && p.e <= 5 && p.a?.nome && p.txt.length > 10 && SOC.temaInfo(p.tema)), 'posts com autor, estrelas (1–5), texto e tema'); }
{ const s = newGame(now); hora(s, 10); for (let i = 0; i < 40; i++) SOC.socialTick(s, 15); ok(s.social.posts.length === 0, 'sem visitantes, ninguém posta'); }
{ const s = parque(); hora(s, 21); s.stats.visitorsIn = 50; s.stats.visitantesHoje = 50; for (let i = 0; i < 60; i++) SOC.socialTick(s, 15); ok(s.social.posts.length === 0, 'fora do horário de visita, ninguém posta'); }

// 3) acontecimentos viram post e notícia
{ const s = parque(); hora(s, 11); s.stats.visitorsIn = 30; s.stats.visitantesHoje = 30;
  const a = s.animals.find(a => a.sp === 'zebra'), h = s.habitats.find(h => h.id === a.hab);
  SOC.noticia(s, 'fuga', { nome: a.name, sp: a.sp, recinto: h.name }); const p = s.social.posts[0];
  ok(p && p.tema === 'fuga' && p.neg && p.e <= 2, 'fuga vira post negativo na hora');
  SOC.noticia(s, 'filhote', { sp: 'zebra', recinto: h.name }); ok(s.social.posts[0].tema === 'filhote' && s.social.posts[0].e === 5, 'filhote vira post de 5 estrelas');
  SOC.noticia(s, 'promocao', { nome: 'Ana Lima', nivel: 'Pleno', role: 'tratador', staff: 1 }); SOC.noticia(s, 'contratacao', { nome: 'Bruno Dias', role: 'seguranca', staff: 2 });
  const ed = SOC.socialDia(s); const tudo = [ed.man, ...ed.outras].map(x => x.tit).join(' | ');
  ok(/Fuga/.test(ed.man.tit), `manchete do jornal é o acontecimento mais importante (${ed.man.tit})`);
  ok(/Pleno|filhote/i.test(tudo), 'filhote ou promoção também saem no jornal'); }
{ // carreira na comunicação: promoção vira notícia; elogio cita o funcionário pelo nome
  const s = parque(); const st = s.staff[0]; const ev0 = s.social.dia.eventos.length; st.xp = 11.9; st.nivel = 0;
  const { ganhaXp } = await import('../src/sim/carreira.js'); ganhaXp(s, st, 1);
  ok(st.nivel === 1 && s.social.dia.eventos.length > ev0 && s.social.dia.eventos.some(e => e.tipo === 'promocao' && e.staff === st.id), 'promoção vai para o jornal');
  ok(st._emo?.k === 'orgulhoso', 'promovido fica orgulhoso (emoji)');
  hora(s, 11); for (let i = 0; i < 40; i++) SOC.papo(s, st, 'elogio', true);
  const pe = s.social.posts.filter(p => p.tema === 'equipe');
  ok(pe.length >= 1 && pe.length <= 2 && pe.every(p => p.staff === st.id && p.txt.includes(st.name.split(' ')[0])), 'elogio vira post com o nome do funcionário (no máximo 2 por dia)'); }

// 4) nota online: efeito médio no dia seguinte
{ ok(SOC.efeitoDe(5).vis === 0.15 && SOC.efeitoDe(1).vis === -0.15 && SOC.efeitoDe(3).vis === 0 && Math.abs(SOC.efeitoDe(5).rep - 0.06) < 1e-9, 'efeito: ±15% de visitantes e ±0,3 estrela (0,06) nos extremos');
  const s = parque(); hora(s, 11);
  for (let i = 0; i < 10; i++) SOC.postar(s, 'passeio', 5, 'Ótimo!'); SOC.socialDia(s);
  const base = arrivalRate({ ...s, social: { efeito: { vis: 0 } } }), alta = arrivalRate(s);
  ok(s.social.nota >= 4.2 && s.social.efeito.vis > 0.08 && Math.abs(alta / base - (1 + s.social.efeito.vis)) < 1e-9, `nota alta (${s.social.nota}) traz mais visitantes amanhã (+${Math.round(s.social.efeito.vis * 100)}%)`);
  const r0 = s.stats.rep.total; s.social.efeito.rep = 0.06; for (let i = 0; i < 40; i++) updateRep(s); const rA = s.stats.rep.total; s.social.efeito.rep = -0.06; for (let i = 0; i < 40; i++) updateRep(s); const rB = s.stats.rep.total;
  ok(rA - rB > 0.1 && rA - rB < 0.13, `reputação sobe com nota boa e desce com nota ruim (diferença ${(rA - rB).toFixed(3)} ≈ 0,12 = 0,6 estrela entre os extremos)`);
  // Modo Tranquilo: reclamações pesam a metade
  const a = parque(), b = parque(); b.settings.tranquilo = true; hora(a, 11); hora(b, 11);
  for (const x of [a, b]) { for (let i = 0; i < 4; i++) SOC.postar(x, 'passeio', 5, 'Bom'); for (let i = 0; i < 4; i++) SOC.postar(x, 'fila', 1, 'Fila'); }
  ok(SOC.notaHoje(b) > SOC.notaHoje(a) + 0.3, `Modo Tranquilo: mesma mistura de posts dá nota maior (${SOC.notaHoje(b)} > ${SOC.notaHoje(a)})`); }

// 5) textos amigáveis para criança
{ const src = rd('../src/sim/social.js'); const ruins = /\b(merda|porra|caralho|idiota|burro|droga|lixo de|morreu de fome|sangue|matou|mata|odeio|horr[ií]vel)\b/i;
  ok(!ruins.test(src), 'textos dos posts e do jornal sem palavrão nem conteúdo pesado');
  const s = parque(); hora(s, 0); simulateAbstract(s, 3 * 1440, { now }); ok(s.social.posts.every(p => !ruins.test(p.txt)), 'posts gerados sem palavrão'); }

// 6) filas de verdade, cenas e conversa (jogo aberto)
{ const s = parque(); hora(s, 9); s.stats.rep.total = 0.85; aoVivo(s, 120);
  ok(s.visitors.length >= 10 && s.visitors.every(v => PERFIS.includes(v.perfil)), `visitantes com perfil próprio (${new Set(s.visitors.map(v => v.perfil)).size} perfis)`);
  for (const v of s.visitors) { v.hunger = 0.95; v.goal = null; v.route = []; v.useT = 0; }
  let maxq = 0, maxsrv = 0; const L = s.facilities.find(f => f.type === 'lanchonete');
  for (let k = 0; k < 120; k++) { aoVivo(s, 1); maxq = Math.max(maxq, s.visitors.filter(v => v.fila === L.id).length); maxsrv = Math.max(maxsrv, s.visitors.filter(v => v.serv && v.servF === L.id).length); }
  ok(maxq >= 3, `todo mundo com fome: fila na lanchonete (${maxq} esperando)`);
  ok(maxsrv <= ATENDE.lanchonete[0], `lanchonete atende no máximo ${ATENDE.lanchonete[0]} por vez (${maxsrv})`);
  ok(s.social.dia.cenas > 0 || s.visitors.some(v => v._emo), 'visitantes param para ver as cenas dos animais');
  aoVivo(s, 240);
  ok(s.social.dia.elogios + s.social.dia.recl > 0, `conversas com a equipe (${s.social.dia.elogios} elogios, ${s.social.dia.recl} reclamações)`); }
{ // conversa forçada: reclamação mexe na satisfação dos dois e dá experiência
  const s = parque(); hora(s, 10);
  const st = s.staff[0]; for (const o of s.staff.slice(1)) { o.x += 40; o.z += 40; } st.task = null; st.inHab = 0; st.veh = null; st.fora = false; st.ferido = 0; st.attrs.habilidade = 5; st.attrs.dedicacao = 5; st.energy = 1; st.sat = 0.7;
  const v = { id: 99999, x: st.x + 1, z: st.z, route: [], goal: null, useT: 0, hunger: 0, bath: 0, energy: 1, sat: 0.4, stay: 300, col: 1, off: { x: 0, z: 0 }, loja: false, panic: false, rot: 0, kid: false, perfil: 'curioso' };
  s.visitors.push(v); const xp0 = st.xp || 0, r0 = s.social.dia.recl + s.social.dia.elogios; let falou = false;
  for (let k = 0; k < 80 && !falou; k++) { v.queixa = 'sujeira'; v.falou = false; st._papoAte = 0; st._papo = 0; falou = conversar(s, v, { abstract: false, realDt: 0.1, moveMul: 1 }); }
  ok(falou && s.social.dia.recl + s.social.dia.elogios > r0 && (st.xp || 0) > xp0 && st._papo > 0, 'conversa conta no dia, dá experiência na carreira e o funcionário para');
  ok(v.olha > 0 && v._emo && st._emo, 'visitante e funcionário param e mostram a reação (emoji)'); }

// 7) jeito dos animais e cenas
{ const s = parque(); const J = s.animals.map(a => a.jeito);
  ok(J.every(j => SOC.JEITOS[j]) && SOC.jeitoPorId(5) === SOC.jeitoPorId(5), 'todo animal tem um jeito (sorteio pelo id: não muda o resto da simulação)');
  const k = new Set(); for (let i = 1; i < 200; i++) k.add(SOC.jeitoPorId(i)); ok(k.size === 5, 'os 5 jeitos aparecem');
  const a = s.animals[0]; a.st = 'bath'; a.sp = 'elefante'; ok(cenaDe(s, a) === 'esguicho', 'elefante no banho é cena (esguicho)');
  a.st = 'tree_move'; ok(cenaDe(s, a) === 'arvore', 'pulando de galho é cena'); a.st = 'sleep'; a.asleep = true; ok(cenaDe(s, a) === null, 'dormindo não é cena'); }
{ // jeito muda o comportamento: preguiçoso descansa mais, brincalhão anda mais
  const conta = jeito => { const s = parque(); hora(s, 10); for (const a of s.animals) a.jeito = jeito; let idle = 0, walk = 0;
    for (let k = 0; k < 600; k++) { aoVivo(s, 0.5, 0.1, 1); for (const a of s.animals) { if (['idle', 'descanso', 'descanso_pe', 'sleep'].includes(a.st)) idle++; if (a.st === 'walk') walk++; } } return { idle, walk }; };
  const P = conta('preguicoso'), B = conta('brincalhao');
  const fp = P.idle / (P.idle + P.walk), fb = B.idle / (B.idle + B.walk);
  ok(fp > fb && B.walk > P.walk, `preguiçoso fica mais parado (${Math.round(fp * 100)}% × ${Math.round(fb * 100)}% do tempo) e brincalhão anda mais (${B.walk} × ${P.walk})`); }

// 8) emojis: só na tela, com opção e limites por perfil
{ const em = rd('../src/ui/emojis.js'), ui = rd('../src/ui/ui.js'), css = rd('../src/ui/style.css');
  ok(/baixo: 6, alto: 10, ultra: 16/.test(em) && /cam\.dist > 48/.test(em) && /live \? 26/.test(em), 'emojis: só de perto (sempre no AO VIVO) e no máximo 6/10/16 por perfil');
  ok(/settings\.emojis !== false/.test(em) && /tg\('emojis'/.test(ui), 'opção de desligar os emojis em Configurações');
  ok(/\.eco \.emo\.pop \.ic\{animation:none\}/.test(css) && /eco \? 0\.4 : 0\.22/.test(em), 'Economia: emojis sem animação e escolhidos menos vezes por segundo');
  ok(!/<img|https?:\/\//.test(em) && ['celular', 'coracao', 'wc', 'feliz', 'bravo'].every(k => ICON_NAMES.includes(k)), 'emojis e ícones novos desenhados no jogo (SVG, offline)'); }
{ const ui = rd('../src/ui/ui.js'), so = rd('../src/ui/social.js');
  ok(/btn\('celular', 'Social'/.test(ui) && /novosPosts\(s\) \+ \(jornalNovo\(s\) \? 1 : 0\)/.test(ui), 'botão Social no HUD com contador de posts novos (e do jornal)');
  ok(/\['jornal', 'Jornal', 'jornal'\]/.test(ui) && /jornalPapel\(this, false\)/.test(ui), 'jornal também na Gerência');
  ok(/class: 'cel'/.test(so) && /GAZETA DO ZOO/.test(so), 'rede social no celular e jornal de papel (proposta escolhida)'); }

// 9) DLC: instalação pode dizer quantos atende e quanto demora (opcional)
{ const c = rd('../docs/contrato-dlc.md'); ok(/vagas/.test(c) && /atende/.test(c), 'contrato de DLC: campos opcionais "vagas" e "atende" das instalações'); }

// 10) versão
const vnum = v => String(v).split('.').map(p => { const m = /^(\d+)([a-z]?)$/.exec(p); return m ? +m[1] + (m[2] ? (m[2].charCodeAt(0) - 96) / 100 : 0) : 0; });
const cmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
ok(cmp('1.8.6', '1.8.5') > 0 && cmp('1.8.6', '1.9') < 0, 'versão: 1.8.5 < 1.8.6 < 1.9');
const v = JSON.parse(rd('../public/version.json')), sw = rd('../public/sw.js'), pk = JSON.parse(rd('../package.json'));
ok(cmp(APP_VERSION, '1.8.6') >= 0 && CHANGELOG.some(c => c.versao === '1.8.6' && c.itens.length >= 6), 'versão 1.8.6 com novidades');
ok(v.versao === APP_VERSION && sw.includes(`zoo-${APP_VERSION}`) && pk.version === APP_VERSION && pk.scripts.test.includes('v186.test.js'), 'version.json, cache, package.json e npm test na 1.8.6');
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
