// Testes da 1.8.7c: imprevistos (gripe que passa + Quarentena, fuga com sinal, inspeção, VIP, crítico), frequência,
// Modo Tranquilo, app fechado com subgerente, notícias, rádio da equipe no lugar da pausa, save 15 → 16 e versão.
// Roda sem ZOO_LIBERA. Aceita SEED.
import { readFileSync } from 'node:fs';
import { newGame, step, simulateAbstract, advanceTo, SCHEMA, hire, genCandidate } from '../src/sim/core.js';
import { placeFacility } from '../src/sim/build.js';
import * as R from '../src/sim/rapido.js';
import * as OB from '../src/sim/obras.js';
import * as IMP from '../src/sim/imprevistos.js';
import * as RAD from '../src/sim/radio.js';
import * as PED from '../src/sim/pedidos.js';
import * as SOC from '../src/sim/social.js';
import { refreshAlerts, dispatch, eligibleStaff } from '../src/sim/staff.js';
import { startEscape } from '../src/sim/animals.js';
import { receitaTributavel } from '../src/sim/gastos.js';
import { serialize, deserialize, MIGRATIONS } from '../src/save/save.js';
import { APP_VERSION, CHANGELOG, content } from '../src/content/registry.js';
import { ICON_NAMES } from '../src/ui/icons.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const seed = +(process.env.SEED || Date.now() % 100000); console.log('SEED', seed);
const now = 1e12 + seed, DIA = 1440;
const cand = (s, role) => { let c; do { c = genCandidate(s, now); } while (c.role !== role); s.candidates.push(c); return c; };
function zoo({ tranquilo = false, sub = 0, clinica = 1, equipe = true, k = 0 } = {}) {
  const s = newGame(now + k * 7919, { tranquilo }); s.money = 1e6; s.obraGratis = true; s.areaLevel = 2;
  R.construirRapido(s, 'zebra', 30, 28); R.construirRapido(s, 'macaco', 42, 28); placeFacility(s, 'lanchonete', 38, 38); placeFacility(s, 'banheiro', 32, 38);
  for (let i = 0; i < clinica; i++) placeFacility(s, 'clinica', [44, 27][i], 38);
  if (equipe) for (const r of ['tratador', 'tratador', 'faxineiro', 'seguranca', 'veterinario']) { const c = cand(s, r); c.hidden = []; hire(s, c.id, 'dia'); }
  if (sub) { const c = cand(s, 'subgerente'); c.attrs = { decisao: sub, rapidez: sub, economia: 3 }; c.hidden = []; hire(s, c.id); }
  for (const o of s.obras) o.ini = now - o.dur - 1; OB.obraTick(s, now);
  for (const a of s.animals) { a.welfare = 0.85; a.age = Math.max(a.age, 20); } s.clock.min = 5 * DIA + 9 * 60; s.clock.day = 5; s.impr.prox = 1e9; return s;
}
const vivo = { abstract: false, realDt: 1.2, moveMul: 3, now }; // ~velocidade 1x do jogo com passos de 1 minuto
const roda = (s, min, dt = 1, ctx = vivo) => { for (let t = 0; t < min; t += dt) step(s, dt, { ...ctx }); };
const hz = s => s.habitats.find(h => s.animals.some(a => a.hab === h.id && a.sp === 'zebra'));
const zs = s => s.animals.filter(a => a.sp === 'zebra');

// ---------- frequência ----------
{ let tot = 0, dias = 0; const tipos = new Set();
  for (let k = 0; k < 8; k++) { const s = zoo({ sub: 3, k }); s.impr.prox = s.clock.min + 4 * DIA; const d0 = s.impr.seq; for (let i = 0; i < 40; i++) simulateAbstract(s, DIA, { now }); tot += s.impr.seq - d0; dias += 40; for (const h of s.impr.hist) tipos.add(h.tipo); }
  const m = dias / tot; ok(m > 4 && m < 8, `raro: 1 imprevisto a cada ~5 dias de jogo (${m.toFixed(1)})`); ok(['surto', 'inspecao', 'vip', 'critico'].every(t => tipos.has(t)), `todos os tipos aparecem (${[...tipos].join(', ')})`);
  const s = newGame(now); simulateAbstract(s, 6 * DIA, { now }); ok(!s.impr.hist.length && !s.impr.ativo, 'zoo vazio não tem imprevisto'); }
{ const a = newGame(now), b = newGame(now); b.impr.rng = 99; b.impr.seq = 5; for (const s of [a, b]) simulateAbstract(s, DIA, { now }); ok(a.rng === b.rng, 'sorteio próprio: não mexe no resto da simulação'); }

// ---------- gripe que passa ----------
{ const s = zoo(), A = IMP.comecar(s, 'surto'), a = s.animals.find(x => x.surto); ok(A?.tipo === 'surto' && a.sick && s.alerts.some(x => x.type === 'doenca' && x.target === a.id), 'surto: um animal fica doente e o alerta aparece');
  ok(s.social.dia.eventos.some(e => e.tipo === 'surto'), 'surto vira notícia'); ok(!IMP.comecar(s, 'vip'), 'um imprevisto de cada vez'); }
{ // só no recinto; sujo e cheio passam mais rápido; vacinas e Modo Tranquilo reduzem
  const conta = (f, op = {}) => { let c = 0, fora = 0; for (let k = 0; k < 30; k++) { const s = zoo({ equipe: false, k, ...op }), h = hz(s); f(s, h); s.animals.find(a => a.hab === h.id).sick = true; const d = s.animals.find(a => a.hab === h.id); d.surto = s.clock.min; for (let t = 0; t < 48; t++) { h.clean = h._c ?? 1; IMP.imprevistosTick(s, 30, { abstract: true }); s.clock.min += 30; } c += s.animals.filter(a => a.hab === h.id && (a.surto || a.imune)).length - 1; fora += s.animals.filter(a => a.hab !== h.id && a.surto).length; } return [c, fora]; };
  const [limpo, f1] = conta(() => {}), [sujo, f2] = conta((s, h) => { h._c = 0.1; }), [vac] = conta((s, h) => { h._c = 0.1; s.prog.proj.vacinas = 1; }), [tr] = conta((s, h) => { h._c = 0.1; }, { tranquilo: true });
  ok(limpo > 0 && sujo > limpo, `recinto sujo passa mais (limpo ${limpo}, sujo ${sujo} em 30 zoos)`); ok(f1 + f2 === 0, 'a gripe não sai do recinto'); ok(vac < sujo && tr < sujo, `Vacinas (${vac}) e Modo Tranquilo (${tr}) reduzem`);
  const s = zoo(), h = hz(s), p1 = IMP.riscoContagio(s, h).p; const mod = zs(s)[0]; for (let i = 0; i < 8; i++) s.animals.push({ ...mod, id: 90000 + i }); ok(IMP.riscoContagio(s, h).p > p1, 'recinto cheio passa mais rápido'); }
{ // sem ninguém: não mata, sara sozinha em ~2,5 dias e o surto termina
  const s = zoo({ equipe: false }); IMP.comecar(s, 'surto'); let min = 1; for (let i = 0; i < 3000 && s.impr.ativo; i++) { for (const a of s.animals) { a.hunger = 0.1; a.thirst = 0.1; if (a.sick && !a.surto) a.sick = false; } for (const h of s.habitats) { h.clean = 0.9; h.dirt = []; h.food = 1; h.waterLvl = 1; } step(s, 10, { abstract: true, realDt: 0, moveMul: 0, now }); min = Math.min(min, ...s.animals.map(a => a.health)); }
  ok(min > 0.2 && !s.impr.ativo && s.impr.hist[0]?.tipo === 'surto', `gripe sozinha não mata e termina (saúde mínima ${min.toFixed(2)}, ${s.impr.hist[0]?.casos} casos)`); ok(s.impr.prox > s.clock.min + 3.5 * DIA, 'o próximo só vem dias depois'); }
{ // Quarentena x remédio
  const s = zoo(); IMP.comecar(s, 'surto'); const a = s.animals.find(x => x.surto), q = IMP.quarentenar(s, a.id); ok(q.ok && q.staff.task.quar && q.staff.task.modo === 'internar', 'Quarentena manda o veterinário levar o doente (mesmo caso leve)');
  roda(s, 400); ok(a.internado && a.quar && !IMP.contagioso(s, a) && !a.sick, 'na clínica em quarentena: não passa mais a gripe'); ok(s.social.dia.eventos.some(e => e.tipo === 'quarentena') || s.social.jornal.length, 'quarentena vira notícia');
  roda(s, 40, 1); ok(!s.animals.some(x => IMP.contagioso(s, x)) ? s.impr.hist[0]?.tipo === 'surto' && s.impr.hist[0].ok : true, 'sem doente no recinto: gripe controlada'); roda(s, 1600, 4); ok(!a.internado && !a.quar && a.hab && a.imune > s.clock.min, 'alta depois de ~1 dia, de volta ao recinto e imune');
  const s2 = zoo(); IMP.comecar(s2, 'surto'); const b = s2.animals.find(x => x.surto), al = s2.alerts.find(x => x.target === b.id); dispatch(s2, al.id, eligibleStaff(s2, al)[0].st.id); for (let i = 0; i < 300 && b.sick; i++) step(s2, 1, { ...vivo }); ok(!b.sick && IMP.contagioso(s2, b) === 0.5, 'remédio por dardo cura, mas ainda passa por umas horas');
  const s3 = zoo({ clinica: 0 }); IMP.comecar(s3, 'surto'); const r = IMP.quarentenar(s3, s3.animals.find(x => x.surto).id); ok(!r.ok && r.semClinica && /Clínica/.test(r.msg), 'sem clínica: explica o que construir'); }

// ---------- fuga com sinal ----------
{ const s = zoo(), h = hz(s), a = zs(s)[0]; h.fenceHp = 0.5; const A = IMP.comecar(s, 'fuga'); const x = s.animals.find(b => b.inq); ok(A && x && x.inq.m === 'cerca' && !x.escaped && s.alerts.some(l => l.type === 'inquieto' && l.target === x.id), 'antes de fugir o animal fica inquieto, com o motivo');
  const al = s.alerts.find(l => l.type === 'inquieto'), e = eligibleStaff(s, al); ok(e.length && e.every(q => q.st.role === 'seguranca') && dispatch(s, al.id, e[0].st.id) && e[0].st.task.type === 'repair', 'cerca gasta: o segurança conserta'); roda(s, 200); ok(!x.inq && !x.escaped && s.impr.hist[0]?.ok, 'resolvido a tempo: não foge'); void a; }
{ const s = zoo({ equipe: false }), h = hz(s); h.fenceHp = 0.5; IMP.comecar(s, 'fuga'); const x = s.animals.find(b => b.inq); let t = 0; while (!x.escaped && t < 600) { h.fenceHp = 0.5; step(s, 5, { ...vivo }); t += 5; } ok(x.escaped && t >= 250, `sem resolver, foge depois de ~5 h (${t} min)`); ok(s.social.dia.eventos.some(e => e.tipo === 'fuga') || s.social.jornal.length, 'fuga vira notícia'); }
{ const s = zoo({ equipe: false }), h = hz(s); for (const [m, f] of [['fome', x => { x.hunger = 0.9; }], ['sede', x => { x.thirst = 0.9; }], ['sujo', () => { h.clean = 0.1; }], ['estresse', x => { x.stress = 0.9; }]]) { const x = zs(s)[0]; Object.assign(x, { hunger: 0.1, thirst: 0.1, stress: 0.1 }); h.clean = 1; f(x); ok(IMP.motivoInquieto(s, x, h)?.m === m, `motivo reconhecido: ${m}`); } }
{ const s = zoo({ tranquilo: true }); hz(s).fenceHp = 0.3; ok(!IMP.possivel(s, 'fuga') && !IMP.inquietar(s, s.animals[0], hz(s)), 'Modo Tranquilo: sem fuga e sem animal inquieto'); }
{ // fuga "de sempre": também avisa antes, menos com portão aberto
  let semSinal = 0, sinal = 0; for (let k = 0; k < 5; k++) { const s = zoo({ equipe: false, k }), antes = new Set(); for (let i = 0; i < 1200; i++) { for (const h of s.habitats) h.fenceHp = 0.3; for (const a of s.animals) a.stress = 1; step(s, 10, { abstract: true, realDt: 0, moveMul: 0, now }); for (const a of s.animals) { a.health = 1; a.hunger = 0.1; a.thirst = 0.1; if (a.inq && !antes.has(a.id)) { sinal++; antes.add(a.id); } if (a.escaped && !antes.has(a.id)) { antes.add(a.id); const h = s.habitats.find(x => x.id === a.hab); if (!h.gateOpen && !h.breaches?.length) semSinal++; } } } }
  ok(sinal > 0 && semSinal === 0, `nenhuma fuga sem sinal (${sinal} sinais)`); }

// ---------- visitas ----------
function visita(s, tipo, max = 420) { const A = IMP.comecar(s, tipo); const id = A.id; let viu = 0; for (let t = 0; t < max && s.impr.ativo?.id === id; t++) { step(s, 1, { ...vivo }); if (s.visitors.some(v => v.esp === id)) viu++; } return { A, viu, R: s.impr.hist.find(h => h.id === id) }; }
{ const s = zoo(); roda(s, 5); const m0 = s.money, { A, viu, R: r } = visita(s, 'inspecao'); ok(viu > 5 && A.vis.length >= 2, `o fiscal anda pelo zoo (${A.vis.length} paradas)`); ok(r && r.nota >= 1 && r.nota <= 5 && r.crit.length === 5, `inspeção termina com nota (${r?.nota}) e 5 critérios`); void m0;
  ok(r.valor === IMP.premioDe(s, r.nota) || r.valor === 0 || Math.abs(r.valor - IMP.premioDe(s, r.nota)) <= 1000, 'prêmio/multa conforme a nota'); ok(s.social.dia.eventos.some(e => e.tipo === 'inspecao'), 'inspeção vira notícia'); roda(s, 120); ok(!s.visitors.some(v => v.esp), 'depois da visita o fiscal vai embora'); }
{ // zoo impecável x zoo largado
  const s = zoo(); for (const a of s.animals) a.welfare = 0.95; const A = { tipo: 'inspecao', vis: [] }; const alto = IMP.criterios(s, A), ma = alto.reduce((t, c) => t + c.v, 0) / 5;
  const p = zoo({ equipe: false }); for (const a of p.animals) { a.welfare = 0.2; a.sick = true; } for (const h of p.habitats) { h.clean = 0.1; h.fenceHp = 0.2; } for (const f of p.facilities) { if (f.cond != null) f.cond = 0.1; f.dirty = 1; } const mb = IMP.criterios(p, A).reduce((t, c) => t + c.v, 0) / 5;
  ok(IMP.notaDe(ma) === 5 && IMP.notaDe(mb) === 1, `zoo impecável tira 5 (${ma.toFixed(2)}), zoo largado tira 1 (${mb.toFixed(2)})`);
  ok(IMP.premioDe(s, 5) === 3000 && IMP.premioDe(s, 1) === -2000 && IMP.premioDe(s, 3) === 0 && IMP.premioVip(s) === 1500, 'valores: 1,5 dia, −1 dia, nada; VIP = metade da nota 5');
  s.stats.history = Array.from({ length: 7 }, () => ({ inc: 30000, exp: 0, visitantes: 1, det: { inc: { ingressos: 20000, metas: 10000 }, exp: {} } })); ok(IMP.premioDe(s, 5) === 30000 && IMP.premioDe(s, 2) === -10000, 'prêmio acompanha a receita do zoo (sem contar metas)');
  const multa = (tr, money) => { const z = zoo({ equipe: false, tranquilo: tr }); z.money = money; for (const a of z.animals) { a.welfare = 0.1; a.sick = true; } for (const h of z.habitats) { h.clean = 0; h.fenceHp = 0.1; } for (const f of z.facilities) { if (f.cond != null) f.cond = 0; f.dirty = 1; } IMP.comecar(z, 'inspecao'); z.impr.ativo.fase = 'visita'; z.money = money; const rep0 = z.impr.rep; const x = IMP.concluirVisita(z, { abstract: true }); return { x, z, rep0 }; };
  const a = multa(false, 1e5), b = multa(true, 1e5), c = multa(false, 300); ok(a.x.valor < 0 && a.z.money < 1e5 && a.z.stats.today.exp.multas > 0 && IMP.repImpr(a.z) < 0, `nota ${a.x.nota}: multa e reputação menor`); ok(b.x.valor === 0 && b.z.money === 1e5 && IMP.repImpr(b.z) === 0, 'Modo Tranquilo: sem multa e sem perder reputação'); ok(c.z.money >= 0, 'a multa nunca deixa o caixa negativo'); }
{ const s = zoo(); roda(s, 5); for (const a of s.animals) a.welfare = 0.9; const m0 = s.stats.today.inc.premios || 0, A = IMP.comecar(s, 'vip'); A.pede = { k: 'especie', sp: 'zebra' }; const id = A.id; for (let t = 0; t < 420 && s.impr.ativo?.id === id; t++) step(s, 1, { ...vivo }); const r = s.impr.hist.find(h => h.id === id); ok(r?.ok && r.valor > 0 && s.stats.today.inc.premios > m0, 'VIP vê a espécie pedida: presente'); ok(s.social.posts.some(p => p.tema === 'vip' && p.e === 5), 'VIP contente: post bom'); ok(receitaTributavel([{ det: { inc: { premios: 5000, ingressos: 100 } } }]) === 100, 'prêmio não paga imposto'); }
{ const res = tr => { const s = zoo({ tranquilo: tr, equipe: false }); roda(s, 5); const A = IMP.comecar(s, 'vip'); A.pede = { k: 'banheiro' }; for (let t = 0; t < 420 && s.impr.ativo; t++) { for (const f of s.facilities) if (f.type === 'banheiro') f.dirty = 0.7; step(s, 1, { ...vivo }); } return { r: s.impr.hist[0], p: s.social.posts.find(p => p.tema === 'vip'), s }; };
  const a = res(false), b = res(true); ok(a.r.ok === false && a.r.valor === 0 && a.p.e <= 2, 'banheiro sujo: pedido não atendido e post ruim'); ok(b.r.ok === true, 'Modo Tranquilo: VIP bem menos exigente'); }
{ const s = zoo(); roda(s, 5); const peso0 = s.social.dia.peso, { R: r } = visita(s, 'critico'); ok(r?.nota >= 1 && s.social.dia.peso >= peso0 + 4, `crítico dá nota (${r?.nota}) que pesa na nota online`); s.clock.day++; const ed = SOC.socialDia(s); ok([ed.man, ...ed.outras].some(m => /^Crítica/.test(m.tit)), `a matéria sai no jornal ("${ed.man.tit}")`);
  const z = zoo({ equipe: false, tranquilo: true }); for (const a of z.animals) a.welfare = 0.1; for (const h of z.habitats) h.clean = 0; IMP.comecar(z, 'critico'); z.impr.ativo.fase = 'visita'; ok(IMP.concluirVisita(z, { abstract: true }).nota >= 3, 'Modo Tranquilo: crítico bonzinho'); }

// ---------- app fechado ----------
{ const taxa = dec => { let q = 0, casos = 0, vip = 0, nota = 0; for (let k = 0; k < 24; k++) { const s = zoo({ sub: dec, k }); IMP.comecar(s, 'surto'); simulateAbstract(s, 2 * DIA, { now }); q += s.log.some(l => /quarentena na clínica/.test(l.msg)) ? 1 : 0; casos += s.impr.hist[0]?.casos || s.impr.ativo?.casos || 0;
    const v = zoo({ sub: dec, k }); IMP.comecar(v, 'vip'); v.impr.ativo.pede = { k: 'banheiro' }; for (const f of v.facilities) if (f.type === 'banheiro') f.dirty = 1; v.impr.ativo.fase = 'visita'; vip += IMP.concluirVisita(v, { abstract: true }).ok ? 1 : 0;
    const i = zoo({ sub: dec, k }); for (const a of i.animals) a.welfare = 0.6; IMP.comecar(i, 'inspecao'); i.impr.ativo.fase = 'visita'; nota += IMP.concluirVisita(i, { abstract: true }).nota; } return { q, casos, vip, nota }; };
  const f = taxa(1), b = taxa(5); ok(b.q > f.q && b.casos <= f.casos && b.vip > f.vip && b.nota >= f.nota, `subgerente bom resolve melhor (quarentenas ${f.q}→${b.q}, doentes ${f.casos}→${b.casos}, VIP ${f.vip}→${b.vip}, notas ${f.nota}→${b.nota})`); }
{ const s = zoo({ sub: 5 }); s.impr.prox = s.clock.min; s.impr.vem = 'inspecao'; const rep = advanceTo(s, 18, now); ok(rep.parou && /Inspeção/.test(rep.parou), 'avançar o relógio termina quando chega uma mensagem'); }

// ---------- rádio ----------
{ const s = zoo(); IMP.comecar(s, 'surto'); let L = RAD.mensagens(s); const m = L.find(x => x.al === 'doenca'); ok(m && m.quem?.role === 'veterinario' && /gripe que passa/.test(m.txt) && m.acoes.some(a => a.k === 'quarentena') && m.acoes.some(a => a.k === 'enviar'), 'rádio: veterinário chama, com Quarentena e remédio');
  const r = RAD.responder(s, m.key, 'quarentena'); L = RAD.mensagens(s); ok(r.ok && L.find(x => x.key === m.key).indo && !RAD.esperando(L).some(x => x.key === m.key), 'respondeu: "deixa comigo" e sai da espera'); ok(!RAD.responder(s, 'al:999', 'enviar').ok, 'mensagem antiga não vale mais'); }
{ const s = zoo(), h = hz(s), a = zs(s)[0]; startEscape(s, a, h, content(s).species.zebra, content(s).fences[h.fence]); refreshAlerts(s); const m = RAD.mensagens(s)[0]; ok(m.al === 'fuga' && m.sev === 4 && m.acoes.some(x => x.k === 'ir') && RAD.responder(s, m.key, 'ir').fazer === 'ir', 'fuga: a mais urgente, com "Onde está?" e envio direto'); ok(RAD.responder(s, m.key, 'enviar').ok && s.staff.some(x => x.task?.type === 'recapture'), 'fuga: enviar pelo rádio'); }
{ const s = zoo(); for (const t of ['fome', 'cerca', 'portao']) { const h = s.habitats[0]; if (t === 'fome') { h.food = 0; for (const a of s.animals) a.hunger = 0.9; } if (t === 'cerca') h.fenceHp = 0.2; if (t === 'portao') h.gateOpen = true; } refreshAlerts(s); PED.novoPedido(s, 'doacao'); IMP.comecar(s, 'critico'); const L = RAD.mensagens(s);
  ok(['fome', 'cerca', 'portao'].every(t => L.some(m => m.al === t)) && L.some(m => m.tipo === 'pedido') && L.some(m => m.tipo === 'visita'), 'rádio junta alertas, pedidos e visitas'); ok(L.every(m => m.txt && m.txt.length < 150 && m.acoes.length <= 4 && !/undefined|null|NaN/.test(m.txt + (m.obs || ''))), 'mensagens curtas e completas');
  const p = L.find(m => m.tipo === 'pedido'); ok(RAD.responder(s, p.key, 'aceitar').ok && !RAD.mensagens(s).some(m => m.key === p.key), 'aceitar doação pelo rádio'); const v = L.find(m => m.tipo === 'visita'); RAD.responder(s, v.key, 'ok'); ok(!RAD.esperando(RAD.mensagens(s)).some(m => m.key === v.key), '"Combinado!" tira o aviso da espera'); }
{ const s = zoo({ equipe: false }); s.animals[0].sick = true; refreshAlerts(s); const m = RAD.mensagens(s)[0]; ok(!m.quem && /Não há veterinário/.test(m.obs) && m.acoes.some(a => a.k === 'contratar'), 'sem veterinário: Central avisa e leva aos currículos'); }
{ const s = zoo(); s.facilities.find(f => f.type === 'banheiro').dirty = 0.8; IMP.comecar(s, 'inspecao'); const m = RAD.mensagens(s).find(x => x.tipo === 'visita'); ok(m.acoes.some(a => a.k === 'banheiros') && RAD.responder(s, m.key, 'banheiros').ok && s.staff.some(x => x.task?.type === 'wc'), 'antes da visita: mandar limpar os banheiros pelo rádio'); }
{ const main = rd('../src/main.js'), ui = rd('../src/ui/ui.js'); ok(!/Jogo pausado/.test(main) && /this\.ui\.parado \? 0/.test(main) && /get parado\(\)/.test(ui), 'alerta não pausa mais; o tempo só para com a mensagem aberta'); const s = zoo(); s._events = []; s.animals[0].sick = true; refreshAlerts(s); ok(s._events.length && s._events.every(e => e.radio), 'alerta não vira aviso duplicado na tela'); }

// ---------- save ----------
{ const s = zoo(); IMP.comecar(s, 'inspecao'); roda(s, 124); const s2 = deserialize(JSON.parse(JSON.stringify(serialize(s)))); ok(s2.impr.ativo?.fase === 'visita' && s2.impr.ativo.roteiro.length && !s2.visitors.length, 'visita em andamento vai no save'); s2._events = []; roda(s2, 20); ok(s2.visitors.some(v => v.esp) || s2.impr.hist.length, 'ao reabrir, a visita continua');
  const o = JSON.parse(JSON.stringify(serialize(zoo()))); o.schemaVersion = 15; delete o.impr; o.settings.pausaAlerta = false; const antes = [o.habitats.length, o.animals.length, o.staff.length, o.facilities.length, o.money, o.prog.pesq, o.social.posts.length, o.pedidos.prox];
  const mg = deserialize(JSON.parse(JSON.stringify(o))); ok(SCHEMA === 16 && typeof MIGRATIONS[15] === 'function' && mg.schemaVersion === 16, 'save 16 com migração 15 → 16'); ok(JSON.stringify([mg.habitats.length, mg.animals.length, mg.staff.length, mg.facilities.length, mg.money, mg.prog.pesq, mg.social.posts.length, mg.pedidos.prox]) === JSON.stringify(antes), 'save 15 abre no 16 sem perder nada');
  ok(!mg.impr.ativo && Math.abs(mg.impr.prox - mg.clock.min - 3 * DIA) < 2 && mg.settings.pausaAlerta === true, 'primeiro imprevisto em ~3 dias'); simulateAbstract(mg, 3 * DIA, { now }); ok(mg.animals.length > 0, 'save migrado roda 3 dias com o app fechado'); }

// ---------- textos, ícones, DLC e versão ----------
{ ok(['radio', 'virus', 'prancheta', 'vip', 'critico', 'inquieto', ...Object.values(IMP.TIPOS).map(t => t.ic)].every(k => ICON_NAMES.includes(k)), 'ícones desenhados no jogo'); const txt = rd('../src/sim/imprevistos.js') + rd('../src/sim/radio.js') + rd('../src/ui/radio.js'); ok(!/\b(merda|porra|caralho|idiota|burro|matar|sangue)\b/i.test(txt), 'textos amigáveis para criança'); ok(!/https?:\/\//.test(txt), 'nada vem de fora (offline)');
  const css = rd('../src/ui/style.css'); ok(/\.eco \.radio\.entra/.test(css), 'Economia reduz a animação do rádio'); ok(/`contagio` \(opcional/.test(rd('../docs/contrato-dlc.md')), 'contrato de DLC com o campo opcional contagio'); }
const vnum = v => String(v).split('.').map(p => { const m = /^(\d+)([a-z]?)$/.exec(p); return m ? +m[1] + (m[2] ? (m[2].charCodeAt(0) - 96) / 100 : 0) : 0; });
const cmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
ok(cmp(APP_VERSION, '1.8.7c') >= 0 && cmp('1.8.7c', '1.8.7b') > 0 && CHANGELOG.some(c => c.versao === '1.8.7c' && c.itens.length >= 5), 'versão 1.8.7c com novidades');
const v = JSON.parse(rd('../public/version.json')), pk = JSON.parse(rd('../package.json')); ok(v.versao === APP_VERSION && rd('../public/sw.js').includes(`zoo-${APP_VERSION}`) && pk.version === APP_VERSION && pk.scripts.test.includes('v187c.test.js'), 'version.json, cache, package.json e npm test');
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
