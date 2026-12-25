// 1.8.7c: imprevistos do zoo, raros (1 a cada ~5 dias de jogo): doença que se espalha no recinto (surto), fuga com sinal
// antes (animal inquieto, com o motivo), inspeção (fiscal anda pelo zoo e dá nota de 1 a 5), VIP com um pedido e crítico do jornal.
// - Surto: um animal com doença contagiosa (a.surto) passa para os vizinhos do MESMO recinto; recinto sujo ou cheio passa
//   mais rápido, as Vacinas (pesquisa) e o Modo Tranquilo reduzem. Sozinha a gripe não mata e sara em ~2,5 dias. Remédio por dardo cura, mas o animal ainda passa a doença
//   por umas horas (a.passa); a Quarentena leva o doente para a Clínica e para o contágio na hora. Quem sarou fica imune uns dias.
// - Inquieto: a.inq = { ate, m, calmo } (m = motivo). Resolvido o motivo a tempo, o animal se acalma; senão, foge.
//   Vale também para as fugas "de sempre" (hourlyAnimals): só portão aberto e cerca rompida dispensam o sinal (já têm alerta).
// - Visitas (inspeção, VIP, crítico): avisam ~2 h de jogo antes, andam pelo zoo como visitantes de verdade (v.esp) e, com o
//   app fechado, são resolvidas pelo estado do parque e pela habilidade do subgerente.
// Save (SCHEMA 16): s.impr = { rng, seq, prox, ult, ativo, hist, rep }; animais: a.surto, a.passa, a.imune, a.inq, a.quar.
// Usa um sorteio próprio (s.impr.rng): nada muda no resto da simulação enquanto não há imprevisto.
// Espécie de DLC: campo opcional `contagio` (1 = normal; 0 = não pega).
import { content, papel } from '../content/registry.js';
import { clamp, log, hourOf } from './util.js';
import { viewTiles, accessTile, tileToWorld } from './grid.js';
import { habById, startEscape, dentro } from './animals.js';
import { spend, earn, eligibleStaff, dispatch, refreshAlerts } from './staff.js';
import { clinicas, clinicaPara } from './clinica.js';
import { noticia, prepSocial, pressaoFila, PELES, ROUPAS } from './social.js';
import { ganharPontos } from './progresso.js';

const DIA = 1440, H = 60;
export const IMPR = {
  intervalo: [4, 6], // dias de jogo entre um imprevisto e outro (média 5)
  primeiroDia: 5, // zoo novo: nada antes do 5º dia
  aviso: 2 * H, visita: 4 * H, // aviso antes da chegada; duração máxima da visita
  contagio: 0.025, vacina: 0.5, calmo: 0.4, // chance por hora; × Vacinas; × Modo Tranquilo
  sara: 2.5 * DIA, // sem tratamento a gripe passa sozinha (não mata), mas até lá pega nos outros
  passa: 10 * H, imune: 5 * DIA, // depois do remédio ainda passa a doença por 10 h (metade da força); imune por 5 dias
  sinal: 5 * H, // tempo entre o animal ficar inquieto e fugir
  // inspeção: prêmio (+) ou multa (−) em dias de receita; o VIP vale metade da nota 5
  nota: { 5: 1.5, 4: 0.5, 3: 0, 2: -0.5, 1: -1 }, vip: 0.75, minReceita: 2000,
  rep: { inspecao: { 5: 0.05, 4: 0.025, 3: 0, 2: -0.02, 1: -0.04 }, critico: { 5: 0.03, 4: 0.015, 3: 0, 2: -0.015, 1: -0.03 }, vip: { 1: 0.02, 0: -0.01 } }, repDias: 3, // reputação: 0,05 = um quarto de estrela
};
export const TIPOS = {
  surto: { nome: 'Doença que passa', ic: 'virus', peso: 3 }, fuga: { nome: 'Animal inquieto', ic: 'warn', peso: 2 },
  inspecao: { nome: 'Inspeção', ic: 'prancheta', peso: 2 }, vip: { nome: 'Visita VIP', ic: 'vip', peso: 2 }, critico: { nome: 'Crítico do jornal', ic: 'critico', peso: 1.6 },
};
export const ehVisita = t => t === 'inspecao' || t === 'vip' || t === 'critico';

// ---------- estado ----------
export function novoImpr(seed = 777, prox = IMPR.primeiroDia * DIA) { return { rng: seed | 0, seq: 0, prox, ult: null, ativo: null, hist: [], rep: null }; }
export function impr(s) {
  const I = (s.impr ||= novoImpr((s.rng ^ 0x3c6ef372) | 0, (s.clock?.min || 0) + 3 * DIA));
  I.hist ||= []; I.seq ||= 0; if (I.prox == null) I.prox = (s.clock?.min || 0) + 3 * DIA;
  return I;
}
function r(s) { const I = impr(s); let t = (I.rng = (I.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
const pk = (s, a) => a[Math.floor(r(s) * a.length)];
const oa = a => (a.sex === 'M' ? 'o' : 'a');
const soltos = (s, h) => s.animals.filter(a => a.hab === h.id && !a.escaped && !a.internado && !a.carriedBy && content(s).species[a.sp]);
const habsVivos = s => s.habitats.filter(h => !h.obra && soltos(s, h).length);
// guarda o resultado (aparece no rádio e no painel) e marca o próximo imprevisto
function encerrar(s, A, res = {}) {
  const I = impr(s); I.ativo = null; I.ult = A.tipo; I.prox = s.clock.min + (IMPR.intervalo[0] + r(s) * (IMPR.intervalo[1] - IMPR.intervalo[0])) * DIA;
  const R = { id: A.id, tipo: A.tipo, t: Math.floor(s.clock.min), nome: A.nome, rosto: A.rosto, ...res };
  I.hist.unshift(R); if (I.hist.length > 10) I.hist.length = 10;
  return R;
}
// quanto o zoo recebe por dia (média da última semana, sem prêmios e vendas): base do prêmio e da multa
export function receitaDia(s) {
  const L = (s.stats.history || []).slice(-7); if (!L.length) return IMPR.minReceita;
  const m = L.reduce((t, d) => t + d.inc - (d.det?.inc?.metas || 0) - (d.det?.inc?.premios || 0), 0) / L.length;
  return Math.max(IMPR.minReceita, m);
}
const redondo = v => Math.round(v / 100) * 100;
export const premioDe = (s, nota) => redondo(receitaDia(s) * (IMPR.nota[nota] || 0));
export const premioVip = s => redondo(receitaDia(s) * IMPR.vip);
// reputação extra (ou perdida) por alguns dias
export const repImpr = s => { const R = s.impr?.rep; return R && s.clock.min < R.ate ? R.v : 0; };
function mexeRep(s, v) { if (v < 0 && s.settings.tranquilo) v = 0; if (v) impr(s).rep = { v, ate: s.clock.min + IMPR.repDias * DIA }; return v; }
// com o relógio avançando, um aviso novo para o avanço (igual aos alertas)
const paraAvanco = (s, msg) => { if (s._ctx?.stopOnAlert && !s._ctx.critical) s._ctx.critical = msg; };

// ---------- sorteio ----------
const podeFugir = s => s.settings.fugas && !s.settings.tranquilo;
function candidatosFuga(s) {
  if (!podeFugir(s)) return [];
  const L = []; for (const h of habsVivos(s)) if (!h.gateOpen && !h.breaches?.length) for (const a of soltos(s, h)) { if (a.inq || a.sedated || dentro(a)) continue; const m = motivoInquieto(s, a, h); if (m) L.push({ a, h, ...m }); }
  return L.sort((x, y) => y.peso - x.peso);
}
const candidatosSurto = s => habsVivos(s).filter(h => soltos(s, h).filter(podePegar(s)).length >= 2);
const podePegar = s => a => !a.sick && !(a.imune > s.clock.min) && (content(s).species[a.sp]?.contagio ?? 1) > 0;
// hora de cada um: visitas avisam de manhã; gripe e animal inquieto, de dia
const HORA = { surto: [7, 17], fuga: [8, 16], inspecao: [7, 12], vip: [7, 12], critico: [7, 12] };
export const naHora = (s, tipo) => { const h = hourOf(s.clock.min); return h >= HORA[tipo][0] && h < HORA[tipo][1]; };
export function possivel(s, tipo) {
  if (tipo === 'surto') return candidatosSurto(s).length > 0;
  if (tipo === 'fuga') return candidatosFuga(s).length > 0;
  return habsVivos(s).length > 0 && s.facilities.some(f => f.type === 'entrada');
}
function sortear(s) {
  const I = impr(s), L = Object.keys(TIPOS).filter(t => possivel(s, t)).map(t => [t, TIPOS[t].peso * (t === I.ult ? 0.2 : 1)]);
  if (!L.length) return null; let x = r(s) * L.reduce((t, a) => t + a[1], 0); for (const [t, w] of L) { x -= w; if (x <= 0) return t; } return L[0][0];
}
// começa um imprevisto (tipo opcional: sem ele, sorteia entre os possíveis agora)
export function comecar(s, tipo = null) {
  const I = impr(s); if (I.ativo) return null;
  tipo ||= sortear(s); if (!tipo) return null;
  return tipo === 'surto' ? comecarSurto(s) : tipo === 'fuga' ? comecarFuga(s) : comecarVisita(s, tipo);
}

// ---------- doença que se espalha ----------
export const contagioso = (s, a) => (a.surto && a.sick ? 1 : (a.passa || 0) > s.clock.min ? 0.5 : 0);
// risco do recinto: sujeira, lotação, vacinas; p = chance por hora de cada vizinho pegar (com 1 doente)
export function riscoContagio(s, h) {
  const C = content(s), an = soltos(s, h), usa = an.reduce((t, a) => t + (C.species[a.sp]?.espaco || 10), 0) / Math.max(1, h.cells?.length || h.w * h.h);
  const sujo = 1 + 1.5 * (1 - (h.clean ?? 1)), cheio = 0.6 + 0.8 * clamp(usa, 0, 1.5), vac = s.prog?.proj?.vacinas ? IMPR.vacina : 1, tr = s.settings.tranquilo ? IMPR.calmo : 1;
  const p = IMPR.contagio * sujo * cheio * vac * tr;
  return { p, sujo: (h.clean ?? 1) < 0.6, cheio: usa > 0.85, vac: vac < 1, nivel: p > 0.05 ? 'alto' : p > 0.022 ? 'médio' : 'baixo' };
}
function adoecer(s, a) { a.sick = true; a.surto = Math.max(1, Math.round(s.clock.min)); a.passa = 0; } // a.surto = minuto em que pegou
function comecarSurto(s) {
  const L = candidatosSurto(s); if (!L.length) return null;
  const h = L.slice().sort((x, y) => riscoContagio(s, y).p - riscoContagio(s, x).p)[r(s) < 0.6 ? 0 : Math.floor(r(s) * L.length)];
  const a = pk(s, soltos(s, h).filter(podePegar(s))), S = content(s).species[a.sp], I = impr(s);
  adoecer(s, a); I.ativo = { id: ++I.seq, tipo: 'surto', ini: s.clock.min, hab: h.id, sp: a.sp, casos: 1, nome: h.name };
  log(s, `🤒 ${a.name} (${S.nome}) pegou uma gripe que passa para os outros do ${h.name}. Use a Quarentena!`, 'ruim', true);
  noticia(s, 'surto', { sp: a.sp, nome: a.name, recinto: h.name }); refreshAlerts(s);
  return I.ativo;
}
function espalhar(s, q) {
  const C = content(s), forca = new Map();
  for (const a of s.animals) {
    if (a.surto && !a.sick) curou(s, a, false); // tratado por outro caminho
    else if (a.surto && !a.internado && !a.carriedBy && s.clock.min - a.surto > IMPR.sara) { a.sick = false; curou(s, a, true); log(s, `💚 ${a.name} (${C.species[a.sp]?.nome || 'animal'}) sarou da gripe.`, 'info'); }
    if (a.internado || a.escaped || a.carriedBy) continue;
    const k = contagioso(s, a); if (k) forca.set(a.hab, (forca.get(a.hab) || 0) + k);
  }
  for (const [hid, f] of forca) {
    const h = habById(s, hid); if (!h) continue; const p = riscoContagio(s, h).p * Math.min(2.5, f), P = 1 - Math.pow(1 - clamp(p, 0, 0.9), q / H);
    for (const a of soltos(s, h)) if (podePegar(s)(a) && !contagioso(s, a) && r(s) < P * (C.species[a.sp].contagio ?? 1)) {
      adoecer(s, a); const A = impr(s).ativo; if (A?.tipo === 'surto') A.casos++;
      log(s, `🤒 A gripe passou para ${a.name} (${C.species[a.sp].nome}) no ${h.name}.`, 'ruim', true);
    }
  }
  const A = impr(s).ativo;
  if (A?.tipo === 'surto' && !s.animals.some(a => contagioso(s, a) && !a.internado)) {
    encerrar(s, A, { casos: A.casos, ok: true, sp: A.sp });
    log(s, `💚 Gripe controlada no ${A.nome}! ${A.casos === 1 ? 'Só 1 animal ficou doente' : `${A.casos} animais ficaram doentes`}.`, 'bom', true);
    noticia(s, 'surtoFim', { recinto: A.nome, casos: A.casos, sp: A.sp });
  }
}
// chamado ao terminar o tratamento: remédio por dardo (ainda passa um pouco por algumas horas) ou clínica (não passa mais)
export function curou(s, a, naClinica) {
  if (!a?.surto) return; a.surto = 0; a.imune = s.clock.min + IMPR.imune; a.passa = naClinica ? 0 : s.clock.min + IMPR.passa;
}
// Quarentena: o veterinário leva o doente para a Clínica (1 dia), mesmo em caso leve
export function podeQuarentena(s, a) {
  if (!a || !a.sick) return { ok: false, msg: 'Este animal não está doente.' };
  if (a.internado) return { ok: false, msg: `${a.name} já está na clínica.` };
  if (a.escaped) return { ok: false, msg: 'O animal está solto. Recapture-o primeiro.' };
  if (!clinicas(s).length) return { ok: false, semClinica: true, msg: 'A Quarentena precisa de uma Clínica veterinária (Construir > Instalações).' };
  if (!clinicaPara(s, a)) return { ok: false, semVaga: true, msg: 'A clínica está cheia: espere uma alta ou construa outra.' };
  if (!s.staff.some(x => x.role === 'veterinario' && !x.ferido)) return { ok: false, msg: 'Falta um veterinário. Contrate em Equipe > Currículos.' };
  return { ok: true };
}
export function quarentenar(s, animalId, staffId = null, by = 'você') {
  const a = s.animals.find(x => x.id === animalId), P = podeQuarentena(s, a); if (!P.ok) return P;
  let al = s.alerts.find(x => x.type === 'doenca' && x.target === a.id); if (!al) { refreshAlerts(s); al = s.alerts.find(x => x.type === 'doenca' && x.target === a.id); }
  const st = staffId ? s.staff.find(x => x.id === staffId) : al && eligibleStaff(s, al)[0]?.st;
  if (!al || !st || !dispatch(s, al.id, st.id, by, { quarentena: true })) return { ok: false, msg: 'Não deu para começar a quarentena agora. Tente de novo daqui a pouco.' };
  return { ok: true, staff: st, msg: `${st.name} vai levar ${a.name} para a quarentena.` };
}

// ---------- fuga com sinal antes ----------
// motivo → frase, serviço que resolve e quem faz
export const MOTIVOS = {
  cerca: { txt: 'a cerca está gasta', tarefa: 'repair', roles: ['seguranca'], acao: 'Consertar a cerca' },
  fome: { txt: 'está com fome', tarefa: 'feed', roles: ['tratador'], acao: 'Levar comida' },
  sede: { txt: 'está com sede', tarefa: 'water', roles: ['tratador'], acao: 'Levar água' },
  sujo: { txt: 'o recinto está sujo', tarefa: 'clean', roles: ['tratador'], acao: 'Limpar o recinto' },
  fraca: { txt: 'a cerca é fraca para esta espécie', tarefa: 'patrol', roles: ['seguranca'], acao: 'Vigiar de perto' },
  estresse: { txt: 'está estressado', tarefa: 'checkup', roles: ['veterinario'], acao: 'Acalmar o animal' },
  curioso: { txt: 'está rondando a cerca', tarefa: 'patrol', roles: ['seguranca'], acao: 'Vigiar de perto' },
};
const cercaFraca = (S, F) => !!F && !F.fosso && (F.altura < S.barreira.altura || F.resistencia < S.barreira.resistencia);
export function motivoInquieto(s, a, h) {
  const C = content(s), S = C.species[a.sp], F = C.fences[h.fence], L = [];
  if (h.fenceHp < 0.7) L.push(['cerca', 1.3 - h.fenceHp]);
  if (a.hunger > 0.6) L.push(['fome', a.hunger]);
  if (a.thirst > 0.6) L.push(['sede', a.thirst]);
  if ((h.clean ?? 1) < 0.45) L.push(['sujo', 1 - h.clean]);
  if (cercaFraca(S, F)) L.push(['fraca', 0.55]);
  if (a.stress > 0.5) L.push(['estresse', a.stress]);
  if (!L.length) return null; L.sort((x, y) => y[1] - x[1]);
  return { m: L[0][0], peso: L[0][1] };
}
const resolvido = (s, a, h) => a.inq.calmo || ({
  cerca: h.fenceHp > 0.85, fome: a.hunger < 0.45 || h.food > 0.8, sede: a.thirst < 0.45 || h.waterLvl > 0.8, sujo: (h.clean ?? 1) > 0.7, estresse: a.stress < 0.38,
}[a.inq.m] || false);
export function inquietar(s, a, h, m = null) {
  if (a.inq || !podeFugir(s)) return false;
  m ||= motivoInquieto(s, a, h)?.m || 'curioso'; a.inq = { ate: s.clock.min + IMPR.sinal, m };
  log(s, `👀 ${a.name} (${content(s).species[a.sp].nome}) está inquiet${oa(a)} no ${h.name}: ${MOTIVOS[m].txt}. Se nada mudar, pode fugir em umas ${Math.round(IMPR.sinal / H)} h.`, 'ruim', true);
  refreshAlerts(s); return true;
}
function comecarFuga(s) {
  const L = candidatosFuga(s); if (!L.length) return null; const x = L[Math.floor(r(s) * Math.min(3, L.length))], I = impr(s);
  if (!inquietar(s, x.a, x.h, x.m)) return null;
  return (I.ativo = { id: ++I.seq, tipo: 'fuga', ini: s.clock.min, a: x.a.id, hab: x.h.id, sp: x.a.sp, nome: x.a.name });
}
// serviço no recinto: vigiar (segurança) e checagem (veterinário) acalmam os inquietos
export function acalmar(s, h, tarefa) {
  if (!h) return; for (const a of s.animals) if (a.inq && a.hab === h.id && MOTIVOS[a.inq.m]?.tarefa === tarefa) { a.inq.calmo = 1; a.stress = clamp(a.stress - 0.2); }
}
function inquietos(s) {
  const C = content(s);
  for (const a of s.animals) {
    if (!a.inq) continue; const h = habById(s, a.hab), S = C.species[a.sp];
    if (!S || !h || a.escaped || a.internado || !podeFugir(s)) { a.inq = null; continue; }
    if (resolvido(s, a, h)) { a.inq = null; a.stress = clamp(a.stress - 0.1); log(s, `😌 ${a.name} (${S.nome}) se acalmou. Fuga evitada!`, 'bom'); const A = impr(s).ativo; if (A?.tipo === 'fuga' && A.a === a.id) encerrar(s, A, { ok: true, sp: a.sp, lido: 1 }); continue; }
    if (s.clock.min < a.inq.ate) continue;
    if (a.sedated || a.carriedBy || dentro(a)) { a.inq.ate = s.clock.min + 30; continue; } // na toca ou sedado: espera sair
    a.inq = null; startEscape(s, a, h, S, C.fences[h.fence]);
  }
  const A = impr(s).ativo;
  if (A?.tipo === 'fuga') { const a = s.animals.find(x => x.id === A.a); if (!a) encerrar(s, A, { ok: false, sp: A.sp, lido: 1 }); else if (a.escaped) A.fugiu = 1; else if (!a.inq) encerrar(s, A, { ok: false, fugiu: !!A.fugiu, sp: a.sp, lido: 1 }); }
}

// ---------- visitas: inspeção, VIP e crítico ----------
const NOMES = {
  inspecao: ['Fiscal Marta', 'Fiscal Osvaldo', 'Fiscal Regina', 'Fiscal Tadeu', 'Fiscal Lúcia'],
  vip: ['Luma Sol, cantora', 'Zeca Gol, jogador', 'Nina Sabor, chef', 'Téo Céu, astronauta', 'Bela Luz, atriz', 'Caco Riso, palhaço'],
  critico: ['Iara Pena', 'Otto Linhas', 'Dona Crespa', 'Seu Rigoberto', 'Duda Prosa'],
};
const facs = (s, t) => { const C = content(s); return s.facilities.filter(f => papel(C, f.type) === t && !f.reforma); };
const plural = (s, sp) => content(s).species[sp]?.nome || 'animal';
export const PEDIDOS_VIP = {
  especie: { ic: 'pata', txt: (s, p) => `ver de perto: ${plural(s, p.sp).toLowerCase()}`, dica: 'Deixe esse recinto limpo e os animais bem alimentados.' },
  lanche: { ic: 'lanche', txt: () => 'comer um lanche sem fila', dica: 'Mais uma lanchonete acaba com a fila. Prédio velho também atrapalha.' },
  banheiro: { ic: 'wc', txt: () => 'usar um banheiro limpo', dica: 'Mande um faxineiro limpar os banheiros agora.' },
};
function comecarVisita(s, tipo) {
  const habs = habsVivos(s); if (!habs.length) return null; const I = impr(s), nomes = NOMES[tipo], nome = pk(s, nomes);
  const A = { id: ++I.seq, tipo, fase: 'aviso', ini: s.clock.min, chega: s.clock.min + IMPR.aviso, nome, rosto: { pele: Math.floor(r(s) * PELES.length), cabelo: Math.floor(r(s) * 4), roupa: Math.floor(r(s) * ROUPAS.length) }, roteiro: [], i: 0, vis: [] };
  A.ate = A.chega + IMPR.visita;
  if (tipo === 'vip') {
    const op = ['especie']; if (facs(s, 'lanchonete').length) op.push('lanche'); if (facs(s, 'banheiro').length) op.push('banheiro');
    const k = pk(s, op); A.pede = { k }; if (k === 'especie') { const h = pk(s, habs); A.pede.sp = pk(s, soltos(s, h)).sp; }
  }
  I.ativo = A;
  const hora = `${String(Math.floor(hourOf(A.chega))).padStart(2, '0')}:${String(Math.floor(A.chega % 60)).padStart(2, '0')}`;
  const msg = tipo === 'inspecao' ? `📋 Inspeção hoje! ${nome} chega às ${hora} para dar uma nota ao zoo.` : tipo === 'vip' ? `🌟 Visita VIP às ${hora}: ${nome}. Pedido: ${PEDIDOS_VIP[A.pede.k].txt(s, A.pede)}.` : `📰 ${nome}, crítico(a) do jornal, vem às ${hora} e vai escrever sobre o zoo.`;
  log(s, msg, 'info', true); paraAvanco(s, msg);
  return A;
}
// caminho da visita: recintos e prédios, sempre o mais perto do anterior
function montarRoteiro(s, A) {
  const ent = s.facilities.find(f => f.type === 'entrada'), P = [];
  const habs = habsVivos(s).map(h => ({ k: 'hab', id: h.id, x: h.x + h.w / 2, y: h.y + h.h / 2 })), fac = t => facs(s, t).map(f => ({ k: t, id: f.id, x: f.tx, y: f.ty }));
  const alguns = (L, n) => { const c = L.slice(), o = []; while (c.length && o.length < n) o.push(c.splice(Math.floor(r(s) * c.length), 1)[0]); return o; };
  if (A.tipo === 'inspecao') P.push(...alguns(habs, 5), ...fac('banheiro').slice(0, 1), ...fac('lanchonete').slice(0, 1), ...fac('clinica').slice(0, 1));
  else if (A.tipo === 'critico') P.push(...alguns(habs, 3), ...alguns(fac('lanchonete'), 1), ...alguns(fac('banheiro'), 1));
  else {
    P.push(...alguns(habs, 1));
    if (A.pede.k === 'especie') { const L = habs.filter(h => s.animals.some(a => a.hab === h.id && a.sp === A.pede.sp && !a.escaped && !a.internado)); if (L.length) P.push({ ...pk(s, L), pedido: 1 }); }
    else { const L = fac(A.pede.k === 'lanche' ? 'lanchonete' : 'banheiro'); if (L.length) P.push({ ...pk(s, L), pedido: 1 }); }
  }
  let x = ent?.tx || 35, y = ent?.ty || 50; const out = [], fim = P.filter(p => p.pedido), L = P.filter(p => !p.pedido);
  while (L.length) { L.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)); const p = L.shift(); x = p.x; y = p.y; out.push(p); }
  A.roteiro = [...out, ...fim].map(({ k, id, pedido }) => ({ k, id, ...(pedido ? { pedido } : {}) })); A.i = 0;
}
const chegaMsg = A => (A.tipo === 'inspecao' ? `${A.nome} chegou e começou a inspeção.` : A.tipo === 'vip' ? `${A.nome} chegou ao zoo!` : `${A.nome} chegou, com o caderninho na mão.`);
function visitas(s, ctx) {
  const A = impr(s).ativo; if (!A || !ehVisita(A.tipo)) return;
  if (A.fase === 'aviso') { if (s.clock.min < A.chega) return; A.fase = 'visita'; montarRoteiro(s, A); log(s, chegaMsg(A), 'info'); }
  if (ctx?.abstract) { if (s.clock.min >= A.chega + IMPR.aviso) concluirVisita(s, ctx); return; } // app fechado: resolvida pelo estado do parque
  if (A.i >= A.roteiro.length || s.clock.min >= A.ate) return concluirVisita(s, ctx);
  if (!s.visitors.some(v => v.esp === A.id)) porNoMapa(s, A);
}
function porNoMapa(s, A) {
  const e = s.facilities.find(f => f.type === 'entrada'), t = e && accessTile(s, e); if (!t) return; const p = A.pos || tileToWorld(t[0], t[1]);
  s.visitors.push({ id: 9e6 + A.id, esp: A.id, espTipo: A.tipo, x: p.x, z: p.z, route: [], goal: null, useT: 0.5, hunger: 0, bath: 0, energy: 1, sat: 0.7, stay: 1e6, col: A.rosto.roupa, off: { x: 0, z: 0 }, loja: true, panic: false, rot: 0, kid: false, origem: null, perfil: 'curioso' });
}
// próximo lugar do passeio (chamado por visitors.js no lugar da escolha normal); rota(tx, ty) devolve se há caminho
export function objetivoEspecial(s, v, rota) {
  const A = s.impr?.ativo;
  if (!A || A.id !== v.esp || v.leaving || v.panic || A.i >= A.roteiro.length) { v.leaving = true; const e = s.facilities.find(f => f.type === 'entrada'), t = e && accessTile(s, e); if (!t || !rota(t[0], t[1])) v.route = []; v.goal = { type: 'exit' }; return; }
  A.pos = { x: v.x, z: v.z };
  const p = A.roteiro[A.i]; let ts = [];
  if (p.k === 'hab') { const h = habById(s, p.id); if (h) ts = viewTiles(s, h).slice().sort((a, b) => { const d = q => { const w = tileToWorld(q[0], q[1]); return Math.hypot(w.x - v.x, w.z - v.z); }; return d(a) - d(b); }).slice(0, 3); }
  else { const f = s.facilities.find(x => x.id === p.id), t = f && accessTile(s, f); if (t) ts = [t]; }
  for (const t of ts) if (rota(t[0], t[1])) { v.goal = { type: 'esp' }; return; }
  A.i++; v.goal = { type: 'wander' }; v.useT = 0.5; // sem caminho até lá: pula
}
export function chegouEspecial(s, v) {
  const A = s.impr?.ativo; if (!A || A.id !== v.esp) return; const p = A.roteiro[A.i]; if (!p) return; A.i++;
  const m = medirParada(s, p); if (!m) return; A.vis.push(m);
  if (p.pedido) A.atendido = atendeu(s, A, p);
  const bom = p.pedido ? A.atendido : m.v >= 0.6, alvo = p.k === 'hab' ? habById(s, p.id) : s.facilities.find(x => x.id === p.id);
  if (alvo) { const c = p.k === 'hab' ? tileToWorld(alvo.x + alvo.w / 2 - 0.5, alvo.y + alvo.h / 2 - 0.5) : tileToWorld(alvo.tx, alvo.ty); v.rot = Math.atan2(c.x - v.x, c.z - v.z); }
  v._emo = { k: bom ? 'encantado' : 'triste', t: 4 }; v.sat = clamp(v.sat + (bom ? 0.08 : -0.08));
}
export function especialSaiu(s, v) { const A = s.impr?.ativo; if (A && A.id === v.esp && A.fase === 'visita') { if (v.panic) A.susto = 1; concluirVisita(s, s._ctx); } }
const media = L => (L.length ? L.reduce((t, x) => t + x, 0) / L.length : null);
const filaEm = (s, f) => s.visitors.filter(v => v.fila === f.id).length;
function medirParada(s, p) {
  if (p.k === 'hab') { const h = habById(s, p.id); if (!h) return null; const an = soltos(s, h);
    const w = media(an.map(a => a.welfare)) ?? 0.4, doentes = an.filter(a => a.sick).length;
    return { k: 'hab', id: h.id, w, limpo: h.clean ?? 1, cerca: h.gateOpen || h.breaches?.length ? 0 : h.fenceHp, doentes, v: clamp(0.5 * clamp((w - 0.35) / 0.45) + 0.3 * (h.clean ?? 1) + 0.2 * h.fenceHp - (doentes ? 0.15 : 0)) }; }
  const f = s.facilities.find(x => x.id === p.id); if (!f) return null;
  const cond = f.cond ?? 1, limpo = p.k === 'banheiro' ? 1 - (f.dirty || 0) : 1, fila = filaEm(s, f);
  return { k: p.k, id: f.id, cond, limpo, fila, v: clamp(0.4 * cond + 0.6 * limpo - Math.min(0.4, fila * 0.05)) };
}
// o pedido do VIP foi atendido? (Modo Tranquilo: bem menos exigente)
function atendeu(s, A, p) {
  const tr = s.settings.tranquilo, k = A.pede.k, ab = s._ctx?.abstract;
  if (k === 'especie') {
    const an = s.animals.filter(a => a.sp === A.pede.sp && !a.escaped && !a.internado && (!p || a.hab === p.id)); if (!an.length) return false; const h = habById(s, an[0].hab);
    if (tr) return true;
    return (ab || an.some(a => !dentro(a))) && media(an.map(a => a.welfare)) >= 0.5 && (h?.clean ?? 1) >= 0.4;
  }
  const L = facs(s, k === 'lanche' ? 'lanchonete' : 'banheiro'), f = (p && L.find(x => x.id === p.id)) || L[0]; if (!f) return false;
  if (k === 'lanche') return (ab ? pressaoFila(s) < 1 : filaEm(s, f) <= (tr ? 5 : 1)) && (f.cond ?? 1) >= (tr ? 0 : 0.25);
  return (f.dirty || 0) <= (tr ? 0.85 : 0.45);
}
// critérios da nota (0 a 1), com o que a visita viu; sem visita (app fechado), olha o zoo inteiro
export function criterios(s, A) {
  const C = content(s), vis = A.vis.some(m => m.k === 'hab') ? A.vis : habsVivos(s).map(h => medirParada(s, { k: 'hab', id: h.id })).filter(Boolean);
  const H2 = vis.filter(m => m.k === 'hab'), WC = facs(s, 'banheiro'), LA = facs(s, 'lanchonete'), lixo = Object.values(s.litter || {}).reduce((t, n) => t + n, 0);
  const wc = A.vis.find(m => m.k === 'banheiro')?.limpo ?? (WC.length ? 1 - media(WC.map(f => f.dirty || 0)) : 0.4), la = A.vis.find(m => m.k === 'lanchonete');
  const fugidos = s.animals.filter(a => a.escaped).length, tem = role => s.staff.some(x => x.role === role);
  const pred = s.facilities.filter(f => f.cond != null && C.facilities[f.type]).map(f => f.cond), valor = 12 + 30 * (s.stats.rep?.total ?? 0.4);
  const K = {
    animais: ['pata', 'Animais bem cuidados', clamp((media(H2.map(m => m.w)) ?? 0.4) / 0.8 * 1.02 - 0.12 * Math.min(3, H2.reduce((t, m) => t + m.doentes, 0))), 'Comida, água, espaço e grupo certos deixam os animais felizes. Doente? Chame o veterinário.'],
    limpeza: ['limpeza', 'Limpeza', clamp(0.45 * (media(H2.map(m => m.limpo)) ?? 0.5) + 0.3 * wc + 0.25 * clamp(1 - lixo / 40)), 'Mais um faxineiro e lixeiras pelo caminho resolvem.'],
    seguranca: ['escudo', 'Segurança', clamp((media(H2.map(m => m.cerca)) ?? 0.5) - 0.5 * Math.min(1, fugidos) - (A.susto ? 0.4 : 0)), 'Cercas em dia e portões fechados. Um segurança de plantão ajuda.'],
    predios: ['casa', 'Prédios', clamp((media(pred) ?? 0.8) - (WC.length ? 0 : 0.3) - (LA.length ? 0 : 0.2)), 'Reforme os prédios velhos. Faltam banheiro ou lanchonete? Construa.'],
    equipe: ['team', 'Equipe', ['tratador', 'veterinario', 'faxineiro', 'seguranca'].reduce((t, x) => t + (tem(x) ? 0.25 : 0), 0), 'Tenha pelo menos um de cada: tratador, veterinário, faxineiro e segurança.'],
    comida: ['lanche', 'Lanche e filas', LA.length ? clamp((la ? la.v : 1 - 0.35 * Math.max(0, pressaoFila(s) - 0.6)) + 0.05) : 0.2, 'Mais uma lanchonete acaba com as filas.'],
    preco: ['ingresso', 'Preço do ingresso', clamp(1.25 - 0.45 * (s.ticket / valor)), 'Um ingresso mais em conta agrada mais.'],
    passeio: ['arvore', 'Passeio', clamp((s.stats.sat ?? 0.6) * 1.15), 'Bancos, plantas e playground deixam o passeio gostoso.'],
  };
  return (A.tipo === 'inspecao' ? ['animais', 'limpeza', 'seguranca', 'predios', 'equipe'] : ['animais', 'limpeza', 'comida', 'preco', 'passeio']).map(k => ({ k, ic: K[k][0], nome: K[k][1], v: Math.round(K[k][2] * 100) / 100, dica: K[k][3] }));
}
export const notaDe = m => (m >= 0.84 ? 5 : m >= 0.68 ? 4 : m >= 0.5 ? 3 : m >= 0.32 ? 2 : 1);
// habilidade do subgerente com o app fechado (0 sem ele): decisão 3 = neutro
const gerente = (s, ctx) => (ctx?.abstract && !ctx.noManager && s.managers.length ? s.managers[0] : null);
export function concluirVisita(s, ctx = s._ctx) {
  const I = impr(s), A = I.ativo; if (!A || !ehVisita(A.tipo)) return null;
  const G = gerente(s, ctx), d = G?.attrs?.decisao ?? 3, tr = s.settings.tranquilo;
  if (A.tipo === 'vip') {
    let ok = A.atendido; if (ok == null) ok = atendeu(s, A, null);
    if (G) ok = ok ? !(d < 3 && r(s) < (3 - d) * 0.15) : r(s) < d * 0.13; // subgerente bom salva o pedido; fraco às vezes atrapalha
    const v = ok ? premioVip(s) : 0; if (v) { earn(s, 'premios', v); ganharPontos(s, 0, 1); }
    mexeRep(s, IMPR.rep.vip[ok ? 1 : 0]);
    const R = encerrar(s, A, { ok, pede: A.pede, valor: v, sub: G?.name });
    log(s, ok ? `🌟 ${A.nome} amou a visita! Presente de R$ ${v.toLocaleString('pt-BR')} para o zoo.` : `🌟 ${A.nome} não conseguiu ${PEDIDOS_VIP[A.pede.k].txt(s, A.pede)}.`, ok ? 'bom' : 'ruim', true);
    noticia(s, 'vip', { nome: A.nome, ok, sp: A.pede.sp, pede: A.pede.k }); return R;
  }
  const K = criterios(s, A); let m = media(K.map(x => x.v)); if (G) m = clamp(m + (d - 3) * 0.04);
  let nota = notaDe(m); if (tr && A.tipo === 'critico') nota = Math.max(3, nota);
  if (A.tipo === 'inspecao') {
    let v = premioDe(s, nota); if (v < 0) { v = tr ? 0 : -Math.min(-v, redondo(Math.max(0, s.money))); } // a multa nunca deixa o caixa negativo
    if (v > 0) earn(s, 'premios', v); else if (v < 0) spend(s, 'multas', -v);
    mexeRep(s, IMPR.rep.inspecao[nota]);
    const R = encerrar(s, A, { nota, crit: K, valor: v, sub: G?.name });
    log(s, `📋 Inspeção: nota ${nota} de 5.${v > 0 ? ` Prêmio de R$ ${v.toLocaleString('pt-BR')}!` : v < 0 ? ` Multa de R$ ${(-v).toLocaleString('pt-BR')}.` : ''}`, nota >= 3 ? 'bom' : 'ruim', true);
    noticia(s, 'inspecao', { nome: A.nome, nota, valor: v }); return R;
  }
  const ord = K.slice().sort((a, b) => b.v - a.v), S = prepSocial(s); S.dia.soma += nota * 4; S.dia.peso += 4; // a matéria pesa como 4 posts na nota online de hoje
  mexeRep(s, IMPR.rep.critico[nota]);
  const R = encerrar(s, A, { nota, crit: K, valor: 0, sub: G?.name });
  log(s, `📰 ${A.nome} deu nota ${nota} de 5 para o zoo. A matéria sai no jornal de amanhã.`, nota >= 3 ? 'bom' : 'ruim', true);
  noticia(s, 'critico', { nome: A.nome, nota, bom: ord[0].nome, ruim: ord[ord.length - 1].nome }); return R;
}
// ajuda rápida antes/durante a visita: manda faxineiros para os banheiros mais sujos
export const banheirosSujos = s => facs(s, 'banheiro').filter(f => (f.dirty || 0) > 0.25).sort((a, b) => b.dirty - a.dirty);

// ---------- a cada ~15 minutos de jogo ----------
export function imprevistosTick(s, q, ctx) {
  const I = impr(s);
  if (!I.ativo && s.clock.min >= I.prox) { // chegou a vez: sorteia o tipo e espera a hora certa do dia
    if (!I.vem || !possivel(s, I.vem)) I.vem = sortear(s);
    if (I.vem && naHora(s, I.vem)) { comecar(s, I.vem); I.vem = null; }
  }
  espalhar(s, q); inquietos(s); visitas(s, ctx);
}
// save antigo (15 → 16): primeiro imprevisto em ~3 dias; "Pausar em alerta" vira "Parar o tempo ao responder"
export function migrarImpr(s) { s.impr = novoImpr((s.rng ^ 0x3c6ef372) | 0, (s.clock?.min || 0) + 3 * DIA); s.settings = { ...(s.settings || {}), pausaAlerta: true }; return s; }
