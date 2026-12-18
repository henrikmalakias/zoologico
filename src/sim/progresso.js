// 1.8.7: progressão do zoo — pontos de PESQUISA e de CONSERVAÇÃO, espécies trancadas que abrem por estrelas,
// pesquisa, conservação e licença (dinheiro), projetos de pesquisa (melhorias) e DESAFIOS sem fim depois das metas fixas.
// Save (SCHEMA 14): s.prog = { pesq, cons, consTotal, lib: { sp: dia }, proj: { id: dia }, des: { nivel, feitos, ativos: [...], seq }, saldoMes }
// Pesquisa é moeda (gasta para liberar espécie ou projeto); conservação é marca acumulada (não gasta).
// Espécie de DLC: campo opcional `libera` { est, pesq, cons, lic } na espécie; sem ele, a espécie já vem liberada.
// Não usa o sorteio do jogo (escolhas por contador): ligar a progressão não muda o resto da simulação.
import { content, ZOOPEDIA } from '../content/registry.js';
import { clamp, log } from './util.js';
import { noticia } from './social.js';

const DIA = 1440;
// requisitos das espécies trancadas do jogo base (nível Médio). est = estrelas; pesq = pontos gastos; cons = pontos
// acumulados (não gastos); lic = licença paga uma vez
export const LIBERA = {
  leao: { est: 2, lic: 12000 },
  hipopotamo: { est: 2.5, pesq: 30 },
  elefante: { est: 3, pesq: 40, cons: 25 },
  rinoceronte: { est: 3.5, cons: 60, lic: 30000 },
  gorila: { est: 4, pesq: 80, cons: 100, lic: 40000 },
};
// projetos de pesquisa (melhorias permanentes)
export const PROJETOS = {
  racao: { nome: 'Ração balanceada', ic: 'comida', pesq: 20, desc: 'Comida dos animais 15% mais barata.' },
  vacinas: { nome: 'Vacinas', ic: 'seringa', pesq: 25, desc: 'Os animais ficam doentes 30% menos.' },
  preventiva: { nome: 'Manutenção preventiva', ic: 'chave', pesq: 25, desc: 'Os prédios desgastam 30% mais devagar.' },
  educativo: { nome: 'Programa educativo', ic: 'livro', pesq: 30, desc: '+1 ponto de conservação por dia e visitantes aprendem mais (educação +10%).' },
  solar: { nome: 'Energia solar', ic: 'sun', pesq: 35, desc: 'Manutenção do parque 20% mais barata.' },
  contador: { nome: 'Contador do zoo', ic: 'calculadora', pesq: 40, desc: 'Impostos 20% menores.' },
};
// pontos por dia de conservação por animal bem cuidado, pelo status da Lista Vermelha
const CONS_STATUS = { 'Pouco preocupante': 0.02, 'Quase ameaçada': 0.1, 'Quase ameaçado': 0.1, 'Vulnerável': 0.2, 'Em perigo': 0.35, 'Criticamente em perigo': 0.5 };
// 1.8.7b: peso da espécie pela Lista Vermelha (filhote, doação e resgate de espécie ameaçada valem mais)
const PESO = { 'Pouco preocupante': 1, 'Quase ameaçada': 1.2, 'Quase ameaçado': 1.2, 'Vulnerável': 1.5, 'Em perigo': 2, 'Criticamente em perigo': 3 };
export const pesoAmeaca = (s, sp) => PESO[ZOOPEDIA[sp]?.status] ?? 1;
// modo de teste (só no Node): os testes antigos usam qualquer espécie num zoo novo
const TUDO = typeof process !== 'undefined' && process?.env?.ZOO_LIBERA === '1';

// ---------- estado ----------
export function novoProg() { return { pesq: 0, cons: 0, consTotal: 0, lib: {}, proj: {}, des: { nivel: 1, feitos: 0, ativos: [], seq: 0 }, saldoMes: null }; }
export function prog(s) {
  const P = (s.prog ||= novoProg());
  P.lib ||= {}; P.proj ||= {}; P.des ||= { nivel: 1, feitos: 0, ativos: [], seq: 0 }; P.des.ativos ||= [];
  P.pesq ??= 0; P.cons ??= 0; P.consTotal ??= P.cons;
  return P;
}
export const temProjeto = (s, id) => !!s.prog?.proj?.[id];
export const reqDe = (s, sp) => { const S = content(s).species[sp]; return S?.libera !== undefined ? S.libera : S?.pack && S.pack !== 'base' ? null : LIBERA[sp] || null; };
export function liberada(s, sp) {
  if (TUDO || s.prog?.tudo) return true;
  const req = reqDe(s, sp); if (!req) return true;
  return !!prog(s).lib[sp];
}
// estado de cada requisito de uma espécie trancada
export function requisitos(s, sp) {
  const req = reqDe(s, sp) || {}, P = prog(s), est = Math.round(s.stats.rep.total * 50) / 10, L = [];
  if (req.est) L.push({ k: 'est', ic: 'star', txt: `${String(req.est).replace('.', ',')} estrelas`, ok: est >= req.est - 1e-9, falta: `${String(est).replace('.', ',')} de ${String(req.est).replace('.', ',')}` });
  if (req.cons) L.push({ k: 'cons', ic: 'folha', txt: `${req.cons} de conservação`, ok: P.consTotal >= req.cons, falta: `${Math.floor(P.consTotal)} de ${req.cons}` });
  if (req.pesq) L.push({ k: 'pesq', ic: 'lupa', txt: `${req.pesq} de pesquisa`, ok: P.pesq >= req.pesq, falta: `${Math.floor(P.pesq)} de ${req.pesq}`, gasta: true });
  if (req.lic) L.push({ k: 'lic', ic: 'coin', txt: `licença R$ ${req.lic.toLocaleString('pt-BR')}`, ok: s.money >= req.lic, falta: 'falta dinheiro', gasta: true });
  return L;
}
export const prontaParaLiberar = (s, sp) => !liberada(s, sp) && requisitos(s, sp).every(r => r.ok);
export function liberar(s, sp) {
  const C = content(s), S = C.species[sp]; if (!S) return { ok: false, msg: 'Espécie indisponível.' };
  if (liberada(s, sp)) return { ok: false, msg: `${S.nome} já está liberado.` };
  const L = requisitos(s, sp), f = L.find(r => !r.ok);
  if (f) return { ok: false, msg: f.k === 'lic' ? `A licença custa R$ ${reqDe(s, sp).lic.toLocaleString('pt-BR')}. Dinheiro insuficiente.` : `Ainda falta: ${f.txt} (${f.falta}).` };
  const req = reqDe(s, sp), P = prog(s);
  if (req.pesq) P.pesq -= req.pesq;
  if (req.lic) { s.money -= req.lic; s.stats.today.exp.licencas = (s.stats.today.exp.licencas || 0) + req.lic; }
  P.lib[sp] = s.clock.day + 1; P.nLib = (P.nLib || 0) + 1;
  log(s, `🔓 Espécie liberada: ${S.nome}! Já dá para construir o recinto.`, 'bom');
  noticia(s, 'especie', { sp });
  return { ok: true, msg: `${S.nome} liberado!` };
}
export function pesquisar(s, id) {
  const J = PROJETOS[id]; if (!J) return { ok: false, msg: 'Projeto desconhecido.' };
  const P = prog(s); if (P.proj[id]) return { ok: false, msg: 'Esse projeto já foi feito.' };
  if (P.pesq < J.pesq) return { ok: false, msg: `Faltam ${Math.ceil(J.pesq - P.pesq)} pontos de pesquisa.` };
  P.pesq -= J.pesq; P.proj[id] = s.clock.day + 1;
  log(s, `🔬 Pesquisa concluída: ${J.nome}. ${J.desc}`, 'bom');
  noticia(s, 'pesquisa', { nome: J.nome, desc: J.desc });
  return { ok: true, msg: `${J.nome} pronto!` };
}

// ---------- pontos por dia ----------
export function pesquisaDia(s) {
  let p = 1; // um pouquinho todo dia, sempre
  for (const st of s.staff) if (st.role === 'veterinario') p += 1 + 0.5 * (st.nivel || 0);
  if (s.facilities.some(f => content(s).facilities[f.type]?.comportamento === 'clinica' || f.type === 'clinica')) p += 2;
  if (s.facilities.some(f => f.type === 'centro')) p += 1;
  p += 0.25 * new Set(s.animals.map(a => a.sp)).size; // cada espécie diferente ensina algo novo
  return Math.round(p * 10) / 10;
}
export function conservacaoDia(s) {
  const C = content(s); let c = 0;
  for (const a of s.animals) { if (a.escaped || !C.species[a.sp] || (a.welfare ?? 0) < 0.6) continue; c += CONS_STATUS[ZOOPEDIA[a.sp]?.status] ?? (C.species[a.sp].conservacao || 0); }
  // placa educativa perto de recinto com animais
  const placas = s.facilities.filter(f => f.type === 'placa');
  for (const h of s.habitats) if (s.animals.some(a => a.hab === h.id) && placas.some(p => p.tx >= h.x - 3 && p.tx <= h.x + h.w + 2 && p.ty >= h.y - 3 && p.ty <= h.y + h.h + 2)) c += 0.5;
  if (temProjeto(s, 'educativo')) c += 1;
  return Math.round(c * 10) / 10;
}
export function ganharPontos(s, pesq = 0, cons = 0) { const P = prog(s); P.pesq += pesq; P.cons += cons; P.consTotal += cons; }
// chamado no começo de cada dia de jogo
export function progressoDia(s) {
  const P = prog(s);
  ganharPontos(s, pesquisaDia(s), conservacaoDia(s));
  // aviso quando uma espécie trancada fica pronta para liberar (uma vez)
  P.avisado ||= {};
  for (const sp of Object.keys(content(s).species)) if (!P.avisado[sp] && prontaParaLiberar(s, sp)) { P.avisado[sp] = 1; log(s, `🔓 ${content(s).species[sp].nome} pode ser liberado! Veja em Metas > Espécies.`, 'bom'); }
  checkDesafios(s);
}

// ---------- desafios sem fim (depois das metas fixas) ----------
const hash = n => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x ^ (x >>> 13)) >>> 0; };
const TIPOS = ['animais', 'visitantes', 'especies', 'estrelas', 'bemestar', 'satisfacao', 'conservacao', 'pesquisa', 'lucro', 'reforma'];
export const DES_IC = { animais: 'pata', visitantes: 'people', especies: 'livro', estrelas: 'star', bemestar: 'bemestar', satisfacao: 'feliz', conservacao: 'folha', pesquisa: 'lupa', lucro: 'coin', reforma: 'chave', nota: 'celular' };
const estrelasDe = s => Math.round(s.stats.rep.total * 50) / 10;
const maxVis = s => Math.max(0, ...(s.stats.history || []).slice(-7).map(d => d.visitantes || 0), s.stats.visitantesHoje || 0);
const prediosDe = s => s.facilities.filter(f => f.cond != null);
function gerar(s, tipo, n) {
  const C = content(s), P = prog(s), an = s.animals.length, sps = new Set(s.animals.map(a => a.sp)).size;
  const premio = { din: 3000 + 1500 * n, pesq: 4 + 2 * n, cons: 4 + 2 * n };
  switch (tipo) {
    case 'animais': { const a = Math.max(an + 3, 6 + 4 * n); return { tipo, alvo: a, nome: `${a} moradores`, desc: `Tenha ${a} animais no zoo.`, ...premio }; }
    case 'visitantes': { const v = Math.max(40, Math.round((maxVis(s) * 1.15 + 15) / 5) * 5); return { tipo, alvo: v, nome: 'Casa cheia', desc: `Receba ${v} visitantes num dia.`, ...premio }; }
    case 'especies': { const tot = Object.values(C.species).filter(x => !x.inativo).length; if (sps >= tot) return null; return { tipo, alvo: sps + 1, nome: 'Mais variedade', desc: `Tenha ${sps + 1} espécies diferentes.`, ...premio }; }
    case 'estrelas': { const e = estrelasDe(s); if (e >= 4.8) return { tipo: 'nota', alvo: 4.5, nome: 'Queridinho da internet', desc: 'Feche um dia com nota online 4,5 ou mais.', ...premio }; const x = Math.min(5, Math.round((e + 0.3) * 10) / 10); return { tipo, alvo: x, nome: `${String(x).replace('.', ',')} estrelas`, desc: `Alcance ${String(x).replace('.', ',')} estrelas de reputação.`, ...premio }; }
    case 'bemestar': { const a = Math.max(6, an); return { tipo, alvo: a, nome: 'Bichos felizes', desc: `Bem-estar médio acima de 85% com ${a} animais ou mais.`, ...premio }; }
    case 'satisfacao': { const v = Math.max(30, Math.round(maxVis(s) * 0.8 / 5) * 5); return { tipo, alvo: v, nome: 'Visita perfeita', desc: `Satisfação acima de 80% com ${v} visitantes no dia.`, ...premio }; }
    case 'conservacao': { const c = 15 + 10 * n; return { tipo, alvo: Math.floor(P.consTotal) + c, base: Math.floor(P.consTotal), nome: 'Guardião da natureza', desc: `Junte mais ${c} pontos de conservação.`, ...premio, cons: 0 }; }
    case 'pesquisa': { const falta = Object.keys(PROJETOS).filter(k => !P.proj[k]).length + Object.keys(C.species).filter(k => !liberada(s, k)).length; if (!falta) return null; const feitos = Object.keys(P.proj).length + Object.keys(P.lib).length; return { tipo, alvo: feitos + 1, nome: 'Cientista', desc: 'Conclua uma pesquisa ou libere uma espécie.', ...premio, pesq: 0 }; }
    case 'lucro': { const v = Math.max(10000, Math.round(((P.saldoMes || 0) * 1.1) / 1000) * 1000); return { tipo, alvo: v, nome: 'Mês no azul', desc: `Feche um mês com saldo de R$ ${v.toLocaleString('pt-BR')} ou mais (depois dos impostos).`, ...premio }; }
    case 'reforma': { if (prediosDe(s).length < 3) return null; return { tipo, alvo: 0.7, nome: 'Tudo novinho', desc: 'Deixe todos os prédios com conservação acima de 70%.', ...premio }; }
  }
  return null;
}
export const metasFixasFeitas = (s, METAS) => METAS.every(m => s.metas?.[m.id]);
function completar(s, D) {
  const P = prog(s);
  while (D.ativos.length < 3) {
    let made = null;
    for (let k = 0; k < TIPOS.length && !made; k++) {
      const tipo = TIPOS[hash(D.seq * 7 + k * 13 + 3) % TIPOS.length]; D.seq++;
      if (D.ativos.some(a => a.tipo === tipo || (tipo === 'estrelas' && a.tipo === 'nota'))) continue;
      const g = gerar(s, tipo, D.nivel); if (!g) continue;
      if (cumprido(s, g)) continue; // nada de desafio que já nasce pronto
      made = g;
    }
    if (!made) break;
    made.id = ++D.seq; made.desde = s.clock.day; D.ativos.push(made);
  }
  return P;
}
export function cumprido(s, g) {
  const P = prog(s), an = s.animals.filter(a => content(s).species[a.sp]);
  switch (g.tipo) {
    case 'animais': return an.length >= g.alvo;
    case 'visitantes': return (s.stats.visitantesHoje || 0) >= g.alvo;
    case 'especies': return new Set(an.map(a => a.sp)).size >= g.alvo;
    case 'estrelas': return estrelasDe(s) >= g.alvo - 1e-9;
    case 'nota': return (s.social?.nota || 0) >= g.alvo && (s.social?.hist?.length || 0) > 0 && g.desde < s.clock.day;
    case 'bemestar': return an.length >= g.alvo && s.stats.rep.animais > 0.85;
    case 'satisfacao': return s.stats.sat > 0.8 && (s.stats.visitantesHoje || 0) >= g.alvo;
    case 'conservacao': return P.consTotal >= g.alvo;
    case 'pesquisa': return Object.keys(P.proj).length + Object.keys(P.lib).length >= g.alvo;
    case 'lucro': return g.mesOk === true;
    case 'reforma': { const L = prediosDe(s); return L.length >= 3 && L.every(f => f.cond > g.alvo); }
  }
  return false;
}
// chamado a cada hora (com as metas fixas) e no começo do dia
export function checkDesafios(s, METAS = null) {
  const P = prog(s), D = P.des;
  if (METAS && !D.liberado && !metasFixasFeitas(s, METAS)) return; // depois de abertos, metas fixas novas não pausam os desafios
  if (METAS) D.liberado = true;
  if (!D.liberado) return;
  for (const g of [...D.ativos]) if (cumprido(s, g)) {
    D.ativos.splice(D.ativos.indexOf(g), 1); D.feitos++;
    if (g.din) { s.money += g.din; s.stats.today.inc.metas = (s.stats.today.inc.metas || 0) + g.din; }
    ganharPontos(s, g.pesq || 0, g.cons || 0);
    if (D.feitos % 3 === 0) { D.nivel++; log(s, `⭐ O zoo subiu para o nível ${D.nivel}! Desafios novos, prêmios maiores.`, 'bom'); }
    log(s, `Desafio concluído: ${g.nome} (+R$ ${g.din.toLocaleString('pt-BR')}${g.pesq ? `, +${g.pesq} pesquisa` : ''}${g.cons ? `, +${g.cons} conservação` : ''})`, 'bom');
    noticia(s, 'meta', { nome: g.nome });
  }
  completar(s, D);
}
// no fechamento do mês: guarda o saldo (para o desafio de lucro)
export function progressoMes(s, saldo) {
  const P = prog(s); P.saldoMes = saldo;
  for (const g of P.des.ativos) if (g.tipo === 'lucro' && saldo >= g.alvo) g.mesOk = true;
}

// ---------- save antigo (13 -> 14) ----------
// espécies que o zoo já tem (ou que estão a caminho) ficam liberadas; o resto abre pelas regras novas.
// Um pequeno bônus de boas-vindas em pontos para quem já jogava.
export function migrarProg(s) {
  const P = prog(s);
  for (const a of s.animals || []) P.lib[a.sp] ||= 1;
  for (const e of s.aCaminho || []) P.lib[e.sp] ||= 1;
  const dias = s.clock?.day || 0;
  ganharPontos(s, Math.min(40, Math.floor(dias / 2)), Math.min(40, Math.floor(dias / 2)));
  return s;
}
export { clamp };
