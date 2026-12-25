// 1.8.7c: rádio da equipe — a comunicação interna do zoo. No lugar de pausar o jogo a cada alerta, alguém da equipe chama
// pelo rádio com uma frase curta e respostas prontas. Este arquivo só monta a lista de mensagens (a partir dos alertas, dos
// pedidos de doação/resgate e dos imprevistos) e executa a resposta escolhida; não guarda nada além do que já está no save.
// Mensagem: { key, tipo, id, sev (1 a 4), nasc, quem (funcionário ou null), txt, ic, indo (já resolvendo), acoes: [{ k, rot, ic, ... }] }
import { content } from '../content/registry.js';
import { ALERT_INFO, alertTargetName, eligibleStaff, dispatch, rolesDoAlerta, orderTask } from './staff.js';
import { tratamento } from './clinica.js';
import { emServico } from './turnos.js';
import * as PED from './pedidos.js';
import { impr, contagioso, podeQuarentena, quarentenar, MOTIVOS, PEDIDOS_VIP, banheirosSujos, ehVisita } from './imprevistos.js';

const ROLE = { veterinario: 'veterinário', tratador: 'tratador', seguranca: 'segurança', faxineiro: 'faxineiro' };
const p1 = n => String(n || '').split(' ')[0];
const oa = a => (a.sex === 'M' ? 'o' : 'a');
const esp = (s, a) => (content(s).species[a.sp]?.nome || 'animal').toLowerCase();
export const horaTxt = m => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

function msgAlerta(s, a) {
  const I = ALERT_INFO[a.type], an = s.animals.find(x => x.id === a.target), h = s.habitats.find(x => x.id === (an ? an.hab : a.target));
  const L = eligibleStaff(s, a), f = L[0]?.st || null, quem = s.staff.find(x => x.id === a.assigned) || f, M = { key: 'al:' + a.id, tipo: 'alerta', id: a.id, al: a.type, sev: I.sev, nasc: a.created, quem, ic: a.type, indo: !!a.assigned, sp: an?.sp, sex: an?.sex, acoes: [] };
  const roles = rolesDoAlerta(s, a), folga = f && (!emServico(s, f) || f.fora) && !f.extra;
  let rot = 'Pode ir', extra = null;
  if (a.type === 'doenca' && an) {
    const pega = contagioso(s, an) > 0, T = tratamento(s, an), Q = podeQuarentena(s, an); M.pega = pega;
    if (pega) { M.sev = 3; M.txt = `${an.name} (${esp(s, an)}) pegou uma gripe que passa para os outros! Levo para a quarentena?`; if (Q.ok) extra = { k: 'quarentena', rot: 'Quarentena', ic: 'clinica' }; else M.obs = Q.msg; rot = 'Só remédio'; }
    else if (T.modo === 'dardo') M.txt = `${an.name} (${esp(s, an)}) está doente. Posso ir cuidar?`;
    else { M.txt = `${an.name} (${esp(s, an)}) está bem mal e precisa ser internad${oa(an)}.`; rot = 'Pode internar'; }
    if (!T.ok) { M.obs ||= T.msg; if (f) { rot = null; } }
  } else if (a.type === 'inquieto' && an) {
    const X = MOTIVOS[an.inq?.m] || MOTIVOS.curioso, falta = Math.max(0, (an.inq?.ate || 0) - s.clock.min);
    M.txt = `${an.name} (${esp(s, an)}) está inquiet${oa(an)}: ${X.txt.replace(/estressado$/, 'estressad' + oa(an))}. Pode fugir em ${falta >= 60 ? `umas ${Math.max(1, Math.round(falta / 60))} h` : 'poucos minutos'}!`; rot = X.acao; M.ate = an.inq?.ate;
  } else if (a.type === 'fuga' && an) { M.txt = `${an.name} (${esp(s, an)}) fugiu do ${h?.name || 'recinto'}! Vou buscar?`; rot = 'Pode buscar'; }
  else if (a.type === 'fome') { M.txt = `Acabou a comida no ${h?.name}. Os bichos estão com fome!`; rot = 'Levar comida'; }
  else if (a.type === 'cerca') { M.txt = `A cerca do ${h?.name} está quase caindo.`; rot = 'Consertar'; }
  else if (a.type === 'brecha') { M.txt = `Tem um buraco na cerca do ${h?.name}! Os animais podem sair.`; rot = 'Consertar'; }
  else if (a.type === 'portao') { M.txt = `O portão do ${h?.name} ficou aberto!`; rot = 'Fechar'; }
  else if (a.type === 'ferido') { M.txt = `${alertTargetName(s, a)}: um animal deu um susto. Vou conferir o recinto?`; }
  else M.txt = `${I.nome}: ${alertTargetName(s, a)}.`;
  if (M.indo) { const st = quem; M.txt = `Deixa comigo, chefe! ${{ doenca: `Estou indo cuidar de ${an?.name}`, inquieto: `Vou resolver isso com ${an?.name}`, fuga: `Estou indo buscar ${an?.name}` }[a.type] || `Estou indo ao ${h?.name || 'recinto'}`}.`; M.indo = st?.name || true; }
  else if (!f) { M.obs = `Não há ${roles.map(x => ROLE[x] || x).join(' nem ')} para mandar.`; M.acoes.push({ k: 'contratar', rot: 'Ver currículos', ic: 'team' }); }
  else {
    if (extra) M.acoes.push(extra);
    if (rot) M.acoes.push({ k: 'enviar', staff: f.id, rot, ic: 'ok', sub: `${p1(f.name)}${folga ? ' (hora extra)' : ''}` });
    if (a.type === 'fuga') M.acoes.push({ k: 'ir', rot: 'Onde está?', ic: 'pin' });
  }
  M.acoes.push({ k: 'ver', rot: 'Ver', ic: 'lupa', leve: 1 });
  return M;
}
function msgPedido(s, p) {
  const S = content(s).species[p.sp], sx = p.sex === 'M' ? 'macho' : 'fêmea', imp = PED.impedimento(s, p), M = { key: 'pe:' + p.id, tipo: 'pedido', id: p.id, sev: 1, nasc: p.criado, quem: null, ic: p.tipo === 'resgate' ? 'clinica' : 'caixa', sp: p.sp, sex: p.sex, acoes: [] };
  M.txt = p.tipo === 'doacao' ? `O ${p.de} quer nos dar 1 ${S?.nome.toLowerCase()} (${sx}) de graça. Aceitamos?` : `${p.de.charAt(0).toUpperCase() + p.de.slice(1)} achou 1 ${S?.nome.toLowerCase()} (${sx}) machucad${p.sex === 'M' ? 'o' : 'a'}. Podemos cuidar?`;
  if (imp) M.obs = imp; else M.acoes.push({ k: 'aceitar', rot: 'Aceitar', ic: 'ok' });
  M.acoes.push({ k: 'recusar', rot: 'Recusar', ic: 'x', leve: 1 }, { k: 'ver', rot: 'Ver', ic: 'lupa', leve: 1 });
  return M;
}
const VTXT = { inspecao: A => `Chefe, tem inspeção hoje! ${A.nome} chega às ${horaTxt(A.chega)} para dar nota ao zoo.`, critico: A => `${A.nome}, do jornal, vem às ${horaTxt(A.chega)} e vai escrever sobre o nosso zoo!` };
function msgVisita(s, A) {
  const M = { key: 'im:' + A.id + (A.fase === 'visita' ? 'v' : 'a'), tipo: 'visita', id: A.id, sev: 2, nasc: A.fase === 'visita' ? A.chega : A.ini, quem: s.managers[0] || null, ic: { inspecao: 'prancheta', vip: 'vip', critico: 'critico' }[A.tipo], rosto: A.rosto, visita: A.tipo, lido: A.fase === 'visita' || !!A.lido, acoes: [] };
  M.txt = A.fase === 'visita' ? `${A.nome} está passeando pelo zoo agora.` : A.tipo === 'vip' ? `Visita VIP às ${horaTxt(A.chega)}: ${A.nome}. Pedido: ${PEDIDOS_VIP[A.pede.k].txt(s, A.pede)}.` : VTXT[A.tipo](A);
  if ((A.pede?.k === 'banheiro' || A.tipo !== 'vip') && banheirosSujos(s).length && s.staff.some(x => x.role === 'faxineiro' && !x.ferido)) M.acoes.push({ k: 'banheiros', rot: 'Limpar banheiros', ic: 'limpeza' });
  M.acoes.push(A.fase === 'visita' ? { k: 'irVisita', rot: 'Ver no mapa', ic: 'pin' } : { k: 'ok', rot: 'Combinado!', ic: 'ok' }, { k: 'ver', rot: 'Ver', ic: 'lupa', leve: 1 });
  return M;
}
const dinheiro = v => 'R$ ' + Math.abs(v).toLocaleString('pt-BR');
export function resumo(s, R) {
  const n1 = String(R.nome || '').split(',')[0];
  if (R.tipo === 'surto') return `A gripe do ${R.nome} acabou! ${R.casos === 1 ? 'Só 1 animal ficou doente' : `${R.casos} animais ficaram doentes`}.`;
  if (R.tipo === 'fuga') return R.ok ? `${n1} se acalmou: fuga evitada!` : R.fugiu ? `${n1} fugiu e já voltou para casa.` : `${n1} está em segurança.`;
  if (R.tipo === 'vip') return R.ok ? `${n1} amou o zoo e deixou ${dinheiro(R.valor)} de presente!` : `${n1} saiu sem ${PEDIDOS_VIP[R.pede.k].txt(s, R.pede)}.`;
  if (R.tipo === 'inspecao') return `Saiu a nota da inspeção: ${R.nota} de 5!${R.valor > 0 ? ` Prêmio de ${dinheiro(R.valor)}.` : R.valor < 0 ? ` Multa de ${dinheiro(R.valor)}.` : ''}`;
  return `${n1} deu nota ${R.nota} de 5. A matéria sai no jornal de amanhã.`;
}
function msgResultado(s, R) {
  const ruim = R.tipo === 'vip' ? !R.ok : R.nota != null && R.nota < 3;
  return { key: 're:' + R.id, tipo: 'resultado', id: R.id, sev: 1, nasc: R.t, quem: s.managers[0] || null, rosto: R.rosto, visita: ehVisita(R.tipo) ? R.tipo : null, ic: R.tipo === 'surto' ? 'saude' : { inspecao: 'prancheta', vip: 'vip', critico: 'critico', fuga: 'warn' }[R.tipo], nota: R.nota, bom: !ruim, txt: resumo(s, R),
    acoes: [{ k: 'ok', rot: ruim ? 'Vamos melhorar' : 'Oba!', ic: ruim ? 'ok' : 'feliz' }, ...(R.crit ? [{ k: 'ver', rot: 'Ver relatório', ic: 'lupa', leve: 1 }] : [])] };
}
// todas as mensagens abertas, da mais urgente para a menos (as que já têm alguém indo ficam por último)
export function mensagens(s) {
  const I = impr(s), L = s.alerts.map(a => msgAlerta(s, a)).filter(m => m.txt);
  for (const p of PED.pendentes(s)) L.push(msgPedido(s, p));
  if (I.ativo && ehVisita(I.ativo.tipo)) L.push(msgVisita(s, I.ativo));
  for (const R of I.hist) if (!R.lido && s.clock.min - R.t < 1440) L.push(msgResultado(s, R));
  return L.sort((a, b) => (a.indo ? 1 : 0) - (b.indo ? 1 : 0) || b.sev - a.sev || a.nasc - b.nasc);
}
// esperando uma resposta sua (o contador do botão Rádio)
export const esperando = L => L.filter(m => !m.indo && !m.lido);
// responde uma mensagem. Devolve { ok, msg, fazer } — "fazer" = o que a tela precisa abrir (ver, ir, contratar)
export function responder(s, key, k) {
  const M = mensagens(s).find(m => m.key === key); if (!M) return { ok: false, msg: 'Essa mensagem já foi resolvida.' };
  const A = M.acoes.find(x => x.k === k); if (!A) return { ok: false, msg: 'Essa resposta não vale mais.' };
  if (k === 'ver' || k === 'ir' || k === 'irVisita' || k === 'contratar') return { ok: true, fazer: k, m: M };
  if (k === 'enviar') { const st = s.staff.find(x => x.id === A.staff); return st && dispatch(s, M.id, st.id, 'você') ? { ok: true, msg: `${p1(st.name)} já está indo!` } : { ok: false, msg: 'Não deu para enviar agora. Toque em Ver para escolher outra pessoa.' }; }
  if (k === 'quarentena') { const al = s.alerts.find(a => a.id === M.id); return quarentenar(s, al.target); }
  if (k === 'aceitar') return PED.aceitar(s, M.id);
  if (k === 'recusar') return PED.recusar(s, M.id);
  if (k === 'banheiros') { let n = 0; const liv = s.staff.filter(x => x.role === 'faxineiro' && !x.ferido).sort((a, b) => (emServico(s, b) ? 1 : 0) - (emServico(s, a) ? 1 : 0)); for (const f of banheirosSujos(s).slice(0, liv.length)) if (orderTask(s, liv[n].id, 'wc', f.id).ok) n++; if (impr(s).ativo) impr(s).ativo.lido = 1; return n ? { ok: true, msg: n > 1 ? `${n} faxineiros foram limpar os banheiros.` : 'O faxineiro foi limpar o banheiro.' } : { ok: false, msg: 'Nenhum faxineiro livre agora.' }; }
  if (k === 'ok') { const I = impr(s); if (M.tipo === 'visita') { if (I.ativo) I.ativo.lido = 1; } else { const R = I.hist.find(x => x.id === M.id); if (R) R.lido = 1; } return { ok: true }; }
  return { ok: false };
}
