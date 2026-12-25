// 1.8.7: gastos novos (nível Médio): manutenção do parque que cresce com o tamanho do zoo, encargos sobre os
// salários e reajuste anual, impostos sobre a receita do mês e reformas dos prédios (que envelhecem).
// Tudo se acumula em s.fin.pendente (parque, encargos) e é pago no fechamento do mês, junto com salários e manutenção;
// os impostos são calculados no fechamento sobre a receita do mês (sem prêmios de metas e devoluções).
// Save (SCHEMA 14): f.cond (0..1, conservação do prédio), f.reforma (id da obra de reforma), s.fin.pendente.{parque, encargos}.
// Prédio de DLC: envelhece se custar R$ 1.000 ou mais (campo opcional `desgaste`: 0 = não envelhece; 1 = normal).
import { content, papel } from '../content/registry.js';
import { clamp, log } from './util.js';
import { MAP, isPathT } from './grid.js';
import { salarioDia } from './turnos.js';
import { temProjeto } from './progresso.js';
import { iniciarObra, duracaoFac, obraById } from './obras.js';
import { noticia } from './social.js';

export const GASTOS = {
  encargos: 0.4, // sobre os salários (INSS, FGTS, férias, 13º): pagos no fechamento
  reajuste: 0.05, // a cada 12 meses, salário e salário esperado da equipe
  imposto: [[100000, 0.15], [Infinity, 0.22]], // faixas sobre a receita do mês
  manut: { caminho: 0.7, recinto: 0.3, planta: 1.2, toca: 20, mobilia: 2, animal: 6, porte: 0.2 }, // R$ por dia; +20% por área aberta
  desgaste: 1 / 75, // conservação perde 1/75 por dia (de 100% a 0 em 75 dias)
  velho: 0.5, ruim: 0.25, // abaixo disso: "desgastado" (visitante reclama) e "precisa de reforma"
  reforma: 0.3, reformaMin: 2, reformaDur: 0.4, // custo = 30% do preço; obra = 40% do tempo de construir (mínimo 2 min)
};
const MIN = 60e3;

// ---------- manutenção do parque (cresce com o tamanho) ----------
export function manutParque(s) {
  const M = GASTOS.manut; let path = 0; for (let i = 0; i < MAP * MAP; i++) if (isPathT(s.terrain[i])) path++;
  const hab = s.habitats.reduce((t, h) => t + (h.cells?.length || h.w * h.h || 0), 0);
  const plantas = s.objects.filter(o => !o.deco).length, tocas = (s.tocas || []).length, mob = (s.furn || []).length, an = s.animals.length;
  const base = path * M.caminho + hab * M.recinto + plantas * M.planta + tocas * M.toca + mob * M.mobilia + an * M.animal;
  return Math.round(base * (1 + M.porte * (s.areaLevel || 0)) * (temProjeto(s, 'solar') ? 0.8 : 1));
}
export const encargosDia = s => Math.round([...s.staff, ...s.managers].reduce((t, p) => t + salarioDia(p), 0) * GASTOS.encargos);
// impostos sobre a receita do mês (faixas progressivas); o Contador do zoo tira 20%
export function impostoDe(s, receita) {
  let t = 0, ant = 0;
  for (const [ate, taxa] of GASTOS.imposto) { const base = Math.max(0, Math.min(receita, ate) - ant); t += base * taxa; ant = ate; if (receita <= ate) break; }
  return Math.round(t * (temProjeto(s, 'contador') ? 0.8 : 1));
}
export const taxaEfetiva = (s, receita) => (receita > 0 ? impostoDe(s, receita) / receita : GASTOS.imposto[0][1]);
// receita do mês que paga imposto: ingressos, lanches, loja e estacionamento (prêmios, vendas e devoluções ficam de fora)
export const receitaTributavel = dias => dias.reduce((t, d) => t + Object.entries(d.det?.inc || {}).reduce((u, [k, v]) => u + (k === 'metas' || k === 'premios' ? 0 : v), 0), 0);

// ---------- conservação dos prédios ----------
export function envelhece(C, f) { const D = C.facilities[f.type]; if (!D || D.fixo) return false; if (D.desgaste != null) return D.desgaste > 0; return (D.custo || 0) >= 1000; }
export function prepCond(s) { const C = content(s); for (const f of s.facilities) { if (envelhece(C, f)) { if (f.cond == null) f.cond = 1; } else delete f.cond; } }
export const estadoDe = f => (f.cond == null ? null : f.cond < GASTOS.ruim ? 'ruim' : f.cond < GASTOS.velho ? 'velho' : 'bom');
// visitante que usa um prédio desgastado gosta menos (até −0,1 na satisfação)
export const penalDesgaste = f => (f?.cond != null && f.cond < GASTOS.velho ? (GASTOS.velho - f.cond) * 0.2 : 0);
export const desgastados = s => s.facilities.filter(f => f.cond != null && f.cond < GASTOS.velho && !f.reforma);
export function custoReforma(s, f) { const D = content(s).facilities[f.type]; return Math.max(100, Math.round(((D?.custo || 0) * GASTOS.reforma * (1 - (f.cond ?? 1) * 0.5)) / 10) * 10); }
export const duracaoReforma = (s, f) => Math.max(GASTOS.reformaMin * MIN, Math.round(duracaoFac(s, f.type) * GASTOS.reformaDur));
export function reformar(s, fid, now = Date.now()) {
  const C = content(s), f = s.facilities.find(x => x.id === fid); if (!f || f.cond == null) return { ok: false, msg: 'Este prédio não precisa de reforma.' };
  const D = C.facilities[f.type];
  if (f.reforma && obraById(s, f.reforma)) return { ok: false, msg: 'A reforma já está em andamento.' };
  if (f.cond >= 0.95) return { ok: false, msg: 'O prédio está novinho.' };
  const custo = custoReforma(s, f); if (s.money < custo) return { ok: false, msg: `A reforma custa R$ ${custo.toLocaleString('pt-BR')}. Dinheiro insuficiente.` };
  s.money -= custo; s.stats.today.exp.reformas = (s.stats.today.exp.reformas || 0) + custo;
  const ob = iniciarObra(s, { tipo: 'reforma', fid: f.id, fac: { type: f.type, tx: f.tx, ty: f.ty }, custo, nome: `Reforma: ${D.nome}`, dur: duracaoReforma(s, f) }, now);
  f.reforma = ob.id;
  log(s, `🔨 Reforma começou: ${D.nome}. Fica fechado até terminar.`, 'info');
  return { ok: true, obra: ob, custo };
}
// fim da reforma (chamado por obras.js)
export function reformaPronta(s, o) {
  const f = s.facilities.find(x => x.id === o.fid); if (!f) return;
  f.cond = 1; delete f.reforma; delete f.avisoVelho;
  if (s.prog) s.prog.reformas = (s.prog.reformas || 0) + 1;
  const D = content(s).facilities[f.type];
  log(s, `🔨 Reforma pronta: ${D?.nome || 'prédio'} novinho em folha!`, 'bom');
  noticia(s, 'reforma', { nome: D?.nome || 'prédio' });
}
export const emReforma = f => !!f?.reforma;

// ---------- todo dia ----------
export function gastosDia(s, ctx) {
  const C = content(s), P = s.fin.pendente;
  P.parque = (P.parque || 0) + manutParque(s);
  P.encargos = (P.encargos || 0) + encargosDia(s);
  const ritmo = GASTOS.desgaste * (temProjeto(s, 'preventiva') ? 0.7 : 1);
  for (const f of s.facilities) {
    if (f.cond == null) { if (envelhece(C, f)) f.cond = 1; else continue; }
    if (f.reforma) continue;
    // prédio que atende visitantes envelhece um pouco mais rápido; os outros, mais devagar
    const uso = ['lanchonete', 'banheiro', 'loja'].includes(papel(C, f.type)) ? 1.15 : 0.8;
    f.cond = clamp(f.cond - ritmo * uso);
    if (f.cond < GASTOS.velho && !f.avisoVelho) { f.avisoVelho = 1; log(s, `🔨 ${C.facilities[f.type]?.nome || 'Prédio'} está ficando velho. Toque nele e use Reformar.`, 'ruim'); }
  }
  // com o app fechado (ou ao avançar o relógio sem você), o subgerente manda reformar o que está muito velho
  if (ctx?.abstract && !ctx.noManager && s.managers.length) {
    for (const f of s.facilities) if (f.cond != null && f.cond < GASTOS.ruim + 0.05 && !f.reforma && s.money > custoReforma(s, f) * 3) { const r = reformar(s, f.id, ctx.now || Date.now()); if (r.ok) log(s, `${s.managers[0].name} (subgerente) mandou reformar: ${C.facilities[f.type]?.nome}.`, 'info'); }
  }
}
// reajuste anual (dissídio): no fechamento dos meses 12, 24...
export function reajusteAnual(s) {
  const k = 1 + GASTOS.reajuste;
  for (const p of [...s.staff, ...s.managers]) { p.salary = Math.round(p.salary * k); p.expected = Math.round(p.expected * k); }
  if (s.staff.length + s.managers.length) { log(s, `Reajuste anual: salários da equipe +${Math.round(GASTOS.reajuste * 100)}%.`, 'info'); noticia(s, 'reajuste', { pct: Math.round(GASTOS.reajuste * 100) }); }
}
