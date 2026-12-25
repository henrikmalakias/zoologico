// 1.8.7b: doações e resgates.
// - Doar: o jogador doa um animal sobrando a outro zoo (sai de caminhão); ganha pontos de conservação (mais se a espécie
//   é ameaçada) e uma notícia boa, em vez do dinheiro da venda.
// - Pedidos (1 por semana de jogo, alternando): RECEBER DOAÇÃO (outro zoo oferece um animal de graça, se houver recinto
//   com a espécie e vaga) e RESGATE (animal ferido resgatado: vai para a Clínica e, na alta, para o recinto escolhido).
//   Aceitar ou recusar; o pedido some em 1 dia de jogo. Com o app fechado, o subgerente aceita o que couber.
// Save (SCHEMA 15): s.pedidos = { lista: [{ id, tipo, sp, sex, de, hab, criado, expira }], prox, seq, novo, feitos }.
// Não usa o sorteio do jogo (escolhas por contador).
import { content } from '../content/registry.js';
import { log } from './util.js';
import { newAnimal } from './animals.js';
import { noticia } from './social.js';
import { liberada, ganharPontos, pesoAmeaca } from './progresso.js';
import { vagasGrupo } from './filhotes.js';
import { encomendar } from './obras.js';
import { clinicas, vagasClinica, internar } from './clinica.js';

const DIA = 1440;
export const PEDIDOS = { intervalo: 7, validade: 1, consDoar: 4, consRecebe: 2, consResgate: 10 };
const ZOOS = ['Zoo da Serra Azul', 'Parque das Águas Claras', 'Zoo do Vale Verde', 'Bosque dos Bichos', 'Zoo Recanto do Sol', 'Parque Ecológico Três Lagoas', 'Zoo Morro Alto'];
const RESGATE = ['a equipe de resgate da região', 'uma ONG de proteção animal', 'os bombeiros', 'um santuário que fechou', 'a guarda florestal'];
const hash = n => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x ^ (x >>> 13)) >>> 0; };
const hoje = s => Math.floor(s.clock.min / DIA);

export function pedidos(s) {
  const P = (s.pedidos ||= { lista: [], prox: hoje(s) + PEDIDOS.intervalo, seq: 0, novo: null, feitos: 0 });
  P.lista ||= []; P.seq ??= 0; P.feitos ??= 0; P.prox ??= hoje(s) + PEDIDOS.intervalo;
  return P;
}
export const pendentes = s => pedidos(s).lista;
// recintos que recebem mais um animal desta espécie (já tem a espécie e há vaga no grupo)
export function recintosPara(s, sp) {
  if (!content(s).species[sp] || !liberada(s, sp)) return [];
  return s.habitats.filter(h => !h.obra && s.animals.some(a => a.hab === h.id && a.sp === sp) && vagasGrupo(s, h, sp) > 0);
}
export const clinicaLivre = s => clinicas(s).find(f => vagasClinica(s, f) > 0) || null;
// motivo para não poder aceitar agora ('' = pode)
export function impedimento(s, p) {
  const h = s.habitats.find(x => x.id === p.hab);
  if (!h || !recintosPara(s, p.sp).includes(h)) { const outro = recintosPara(s, p.sp)[0]; if (outro) { p.hab = outro.id; } else return 'Não há recinto com vaga para essa espécie.'; }
  if (p.tipo === 'resgate' && !clinicaLivre(s)) return clinicas(s).length ? 'A clínica está cheia: espere uma alta.' : 'Precisa de uma Clínica veterinária para cuidar do animal ferido.';
  return '';
}
function escolher(s, tipo, seq) {
  const C = content(s), sps = Object.keys(C.species).filter(sp => !C.species[sp].inativo && recintosPara(s, sp).length);
  if (!sps.length) return null; if (tipo === 'resgate' && !clinicaLivre(s)) return null;
  const sp = sps[hash(seq * 31 + 7) % sps.length], h = recintosPara(s, sp)[0];
  const iguais = s.animals.filter(a => a.hab === h.id && a.sp === sp);
  const sex = iguais.filter(a => a.sex === 'M').length > iguais.filter(a => a.sex === 'F').length ? 'F' : 'M';
  return { sp, hab: h.id, sex };
}
// gera um pedido (o tipo pedido primeiro; se não der, o outro)
export function novoPedido(s, tipo = null) {
  const P = pedidos(s), ordem = tipo ? [tipo, tipo === 'doacao' ? 'resgate' : 'doacao'] : P.seq % 2 ? ['resgate', 'doacao'] : ['doacao', 'resgate'];
  for (const t of ordem) {
    const e = escolher(s, t, P.seq + 1); if (!e) continue;
    P.seq++;
    const p = { id: P.seq, tipo: t, ...e, de: t === 'doacao' ? ZOOS[hash(P.seq) % ZOOS.length] : RESGATE[hash(P.seq) % RESGATE.length], criado: s.clock.min, expira: s.clock.min + PEDIDOS.validade * DIA };
    P.lista.push(p); P.novo = p.id;
    const S = content(s).species[p.sp];
    log(s, t === 'doacao' ? `📦 O ${p.de} quer doar 1 ${S.nome.toLowerCase()} (${p.sex === 'M' ? 'macho' : 'fêmea'}) para o seu zoo. Aceita?` : `🚑 ${p.de.charAt(0).toUpperCase() + p.de.slice(1)} resgatou 1 ${S.nome.toLowerCase()} (${p.sex === 'M' ? 'macho' : 'fêmea'}) que precisa de cuidados. Pode ajudar?`, 'bom', true);
    return p;
  }
  return null;
}
export function aceitar(s, id) {
  const P = pedidos(s), p = P.lista.find(x => x.id === id); if (!p) return { ok: false, msg: 'Esse pedido não existe mais.' };
  const imp = impedimento(s, p); if (imp) return { ok: false, msg: imp };
  const C = content(s), S = C.species[p.sp], h = s.habitats.find(x => x.id === p.hab);
  P.lista.splice(P.lista.indexOf(p), 1); P.feitos++; if (P.novo === id) P.novo = null;
  if (p.tipo === 'doacao') {
    const e = encomendar(s, p.sp, h, [], p.sex); e.custo = 0; e.doado = 1;
    const pts = Math.round(PEDIDOS.consRecebe * pesoAmeaca(s, p.sp)); ganharPontos(s, 0, pts);
    log(s, `📦 Doação aceita: o animal do ${p.de} (${S.nome.toLowerCase()}) vem de caminhão para o ${h.name} (+${pts} de conservação).`, 'bom');
    noticia(s, 'doacaoRecebida', { sp: p.sp, de: p.de, recinto: h.name });
    return { ok: true, msg: `${S.nome} a caminho do ${h.name}!` };
  }
  const f = clinicaLivre(s), a = newAnimal(s, p.sp, h, true); a.sex = p.sex; a.health = 0.22; a.welfare = 0.4; a.stress = 0.6; a.resgatado = 1;
  s.animals.push(a); internar(s, a, f);
  const pts = Math.round(PEDIDOS.consResgate * pesoAmeaca(s, p.sp)); ganharPontos(s, 0, pts);
  s.prog && (s.prog.resgates = (s.prog.resgates || 0) + 1);
  log(s, `🚑 ${a.name} (${S.nome}) chegou resgatad${a.sex === 'M' ? 'o' : 'a'} e está na clínica. Depois da alta vai para o ${h.name} (+${pts} de conservação).`, 'bom');
  noticia(s, 'resgate', { sp: p.sp, nome: a.name, recinto: h.name });
  return { ok: true, msg: `${a.name} está sendo cuidad${a.sex === 'M' ? 'o' : 'a'} na clínica!`, animal: a };
}
export function recusar(s, id) {
  const P = pedidos(s), p = P.lista.find(x => x.id === id); if (!p) return { ok: false };
  P.lista.splice(P.lista.indexOf(p), 1); if (P.novo === id) P.novo = null;
  return { ok: true, msg: 'Pedido recusado.' };
}
// doar um animal do zoo para outro zoo (em vez de vender)
export function doarAnimal(s, id) {
  const a = s.animals.find(x => x.id === id); if (!a) return { ok: false, msg: 'Animal não encontrado.' };
  if (a.escaped) return { ok: false, msg: 'Recapture o animal antes.' };
  if (a.internado) return { ok: false, msg: 'Espere a alta da clínica.' };
  const C = content(s), S = C.species[a.sp]; if (!S) return { ok: false, msg: 'Espécie indisponível.' };
  const dest = ZOOS[hash(a.id) % ZOOS.length], h = s.habitats.find(x => x.id === a.hab);
  s.animals.splice(s.animals.indexOf(a), 1);
  s.alerts = s.alerts.filter(al => !((al.type === 'doenca' || al.type === 'fuga') && al.target === id));
  for (const b of s.animals) if (b.mae === id) b.mae = 0;
  const pts = Math.round(PEDIDOS.consDoar * pesoAmeaca(s, a.sp)); ganharPontos(s, 0, pts);
  s.prog && (s.prog.doados = (s.prog.doados || 0) + 1);
  if (h?.avisoLotado?.[a.sp]) delete h.avisoLotado[a.sp];
  log(s, `🚚 ${a.name} (${S.nome}) foi doad${a.sex === 'M' ? 'o' : 'a'} ao ${dest} (+${pts} de conservação).`, 'bom');
  noticia(s, 'doacao', { sp: a.sp, nome: a.name, de: dest });
  return { ok: true, msg: `${a.name} vai morar no ${dest}. Obrigado!`, pts, dest };
}
// uma vez por dia de jogo
export function pedidosDia(s, ctx) {
  const P = pedidos(s), d = hoje(s);
  for (const p of [...P.lista]) if (s.clock.min >= p.expira) {
    // com o app fechado (ou avançando o relógio sem você), o subgerente decide
    if (ctx?.abstract && !ctx.noManager && s.managers.length && !impedimento(s, p)) { const r = aceitar(s, p.id); if (r.ok) { log(s, `${s.managers[0].name} (subgerente) aceitou o pedido.`, 'info'); continue; } }
    P.lista.splice(P.lista.indexOf(p), 1); if (P.novo === p.id) P.novo = null;
    log(s, `O pedido de ${p.tipo === 'doacao' ? 'doação' : 'resgate'} (${content(s).species[p.sp]?.nome || p.sp}) não foi respondido e passou para outro zoo.`, 'info');
  }
  if (d >= P.prox) { const p = novoPedido(s); P.prox = d + (p ? PEDIDOS.intervalo : 2); }
  // subgerente com o app fechado responde na hora
  if (ctx?.abstract && !ctx.noManager && s.managers.length) for (const p of [...P.lista]) if (!impedimento(s, p)) { const r = aceitar(s, p.id); if (r.ok) log(s, `${s.managers[0].name} (subgerente) aceitou o pedido.`, 'info'); }
}
export function migrarPedidos(s) { const P = pedidos(s); P.prox = Math.floor((s.clock?.min || 0) / DIA) + 2; return s; }
