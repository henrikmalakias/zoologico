// 1.8.7c: telas do rádio da equipe (cartão que aparece no mapa, botão "Rádio" e lista de mensagens), da visita em andamento
// (fiscal, VIP, crítico) e do relatório. O jogo não pausa sozinho: o tempo só para com uma mensagem ABERTA e volta sozinho
// quando você responde ou fecha (ui.parado; opção em Configurações).
import { h, topoModal, placa, fig, dica, secao, bt, pill, estrelas, vazio, corBarra, polaroid } from './painel.js';
import { icon, svg } from './icons.js';
import * as RET from './retratos.js';
import { rostoSVG } from './social.js';
import * as sound from '../audio/sound.js';
import { content } from '../content/registry.js';
import { alertPos } from '../sim/staff.js';
import { mensagens, esperando, responder, resumo, horaTxt } from '../sim/radio.js';
import { impr, TIPOS, PEDIDOS_VIP, premioDe, premioVip } from '../sim/imprevistos.js';

const FN = { tratador: 'tratador(a)', veterinario: 'veterinário(a)', faxineiro: 'faxineiro(a)', seguranca: 'segurança', subgerente: 'subgerente' };
const money = v => (v < 0 ? '−' : '') + 'R$ ' + Math.abs(Math.round(v)).toLocaleString('pt-BR');
const BRANCO = new Set(['doenca', 'fome', 'cerca', 'brecha', 'portao', 'fuga', 'ferido', 'inquieto']); // ícones brancos: vão num círculo vermelho
function rosto(s, m, size = 50) {
  const d = h('div', { class: 'rd-face' });
  if (m.rosto && m.visita) d.innerHTML = rostoSVG(m.rosto, m.bom === false ? -1 : 1, size);
  else if (m.tipo === 'pedido' && content(s).species[m.sp]) d.append(RET.elemento(s, m.sp, m.sex, size, 'sm'));
  else if (m.quem) d.append(RET.avatarEl(m.quem, size, { semNivel: true }));
  else d.append(h('div', { class: 'rd-central', style: `width:${size}px;height:${size}px` }, icon('radio', Math.round(size * 0.62))));
  d.append(h('i', { class: 'rd-sel' + (BRANCO.has(m.ic) ? ' b' : '') }, icon(m.ic, 17)));
  return d;
}
const quemTxt = m => (m.quem ? [m.quem.name.split(' ')[0], FN[m.quem.role] || 'equipe'] : ['Central do zoo', 'rádio']);
// conteúdo de uma mensagem (igual no cartão do mapa e na lista)
function corpo(ui, m, aoResponder, semVer) {
  const [n, f] = quemTxt(m), acts = m.acoes.filter(a => !(semVer && ['ver', 'ir', 'irVisita', 'contratar'].includes(a.k))); // no AO VIVO só respostas na hora (nada que abra janela ou mova a câmera)
  return [rosto(ui.s, m), h('div', { class: 'rd-c' }, h('div', { class: 'rd-n' }, h('b', {}, n), h('small', {}, f)), h('p', {}, m.txt), m.obs ? h('small', { class: 'rd-obs' }, icon('warn', 14), m.obs) : null,
    acts.length && !m.indo ? h('div', { class: 'rd-b' }, ...acts.map(a => h('button', { class: 'btn sm' + (a.leve ? ' sec' : ''), 'data-k': a.k, onclick: e => { e.stopPropagation(); aoResponder(a.k); } }, icon(a.ic, 16), h('span', {}, a.rot, a.sub ? h('em', {}, a.sub) : null)))) : null)];
}

export class Radio {
  constructor(ui) { this.ui = ui; this.vistos = new Set(); this.fila = []; this.atual = null; this.t = 0; this.el = h('div', { class: 'radio hidden', role: 'status' }); ui.root.append(this.el); }
  zera() { const s = this.ui.s; this.st = s; this.vistos = new Set(mensagens(s).map(m => m.key)); this.fila = []; this.esconde(); }
  esconde() { this.atual = null; this.sig = ''; this.el.classList.add('hidden'); }
  age(key, k) { // resposta dada (cartão ou lista)
    const ui = this.ui, s = ui.s, r = responder(s, key, k), naLista = ui.modalName === 'radio';
    if (r.fazer) return this.abre(r.m, r.fazer);
    if (r.msg) ui.toast(r.msg, r.ok ? 'bom' : 'ruim'); if (!r.ok) return;
    if (this.atual?.key === key) { if (k === 'ok' || k === 'recusar') this.esconde(); else this.atual.ate = performance.now() + 2600; }
    if (naLista) { if (!esperando(mensagens(s)).length) ui.closeModal(); else ui.renderModal(); } // decidiu tudo: fecha e o tempo volta
    this.t = 0;
  }
  abre(m, k) {
    const ui = this.ui, s = ui.s, ir = p => { ui.closeModal(); if (p && !ui.g.live) { ui.g.controls.centerOn(p.x, p.z, Math.min(ui.g.controls.cam.dist, 26)); } };
    if (k === 'contratar') { ui.closeModal(); ui.openModal('equipe', 'cv'); return; }
    if (k === 'ir') { const a = s.alerts.find(x => x.id === m.id); return ir(a && alertPos(s, a)); }
    if (k === 'irVisita') { const v = s.visitors.find(x => x.esp === m.id); return ir(v); }
    if (this.atual?.key === m.key) this.esconde();
    if (m.tipo === 'alerta') ui.openAlert(m.id); else if (m.tipo === 'pedido') ui.openModal('pedido'); else if (m.tipo === 'visita') ui.openModal('visita'); else { ui._rel = m.id; ui.openModal('relatorio'); }
  }
  tick() {
    const now = performance.now(); if (now < this.t) return; this.t = now + 250;
    const ui = this.ui, s = ui.s; if (this.st !== s) return this.zera();
    const L = mensagens(s), abertas = esperando(L), porChave = new Map(L.map(m => [m.key, m]));
    for (const m of abertas) if (!this.vistos.has(m.key)) { this.vistos.add(m.key); this.fila.push(m.key); }
    if (this.vistos.size > 200) this.vistos = new Set(L.map(m => m.key));
    this.botao(L, abertas.length);
    this.fila = this.fila.filter(k => { const m = porChave.get(k); return m && !m.indo && !m.lido; });
    // mensagem mais urgente passa na frente da que está na tela
    this.fila.sort((a, b) => porChave.get(b).sev - porChave.get(a).sev);
    if (this.atual && this.fila.length && porChave.get(this.fila[0]).sev >= 4 && (porChave.get(this.atual.key)?.sev || 0) < 4) { this.fila.push(this.atual.key); this.atual = null; }
    if (this.atual) { const m = porChave.get(this.atual.key); if (!m || (m.lido && !m.indo) || now > this.atual.ate) this.esconde(); else if (m.indo && !this.atual.indo) { this.atual.indo = 1; this.atual.ate = now + 2600; } }
    if (!this.atual && this.fila.length && !ui.modal) { const m = porChave.get(this.fila.shift()); this.atual = { key: m.key, ate: now + (m.sev >= 4 ? 26000 : m.sev >= 3 ? 20000 : 14000), novo: 1 }; }
    if (!this.atual) { if (!this.el.classList.contains('hidden')) this.esconde(); return; }
    this.desenha(porChave.get(this.atual.key));
  }
  desenha(m) {
    const ui = this.ui, e = this.el, live = ui.g.live, vis = x => !x.classList.contains('hidden');
    if (ui.modal) { e.classList.add('hidden'); return; } e.classList.remove('hidden');
    const alto = live || vis(ui.el.sheet) || vis(ui.el.drawer) || vis(ui.el.updBar);
    e.classList.toggle('alto', alto); e.classList.toggle('sem-pad', live); e.classList.toggle('urgente', m.sev >= 4 && !m.indo); e.classList.toggle('indo', !!m.indo);
    const sig = m.key + m.txt + (m.obs || '') + m.acoes.map(a => a.k + a.rot + (a.sub || '')).join() + (m.indo ? 1 : 0) + (live ? 1 : 0) + (m.quem?.id || '');
    if (sig !== this.sig) { this.sig = sig; e.replaceChildren(h('span', { class: 'rd-ant' }, icon('radio', 22)), ...corpo(ui, m, k => this.age(m.key, k), live), h('button', { class: 'rd-x', title: 'Depois', onclick: () => this.esconde() }, icon('x', 13))); }
    if (this.atual.novo) { this.atual.novo = 0; e.classList.remove('entra'); void e.offsetWidth; e.classList.add('entra'); if (m.sev >= 4) { navigator.vibrate?.([200, 80, 200]); } else { sound.radio(); if (m.sev >= 3) navigator.vibrate?.(60); } }
  }
  botao(L, n) {
    const ui = this.ui, b = ui.el.nextAlert, on = L.length > 0 && !ui.g.live && ui.el.drawer.classList.contains('hidden') && ui.el.sheet.classList.contains('hidden'); b.classList.toggle('hidden', !on); if (!on) return;
    const sev = Math.max(0, ...esperando(L).map(m => m.sev)), txt = n ? `Rádio ${n}` : 'Rádio'; if (b._t !== txt) { b._t = txt; b.innerHTML = svg('radio', 24) + txt; }
    b.classList.toggle('calm', !n); b.classList.toggle('leve', n > 0 && sev < 3);
  }
}
const tempoParado = ui => (ui.parado ? h('div', { class: 'rd-tempo' }, icon('relogio', 16), 'O tempo parou e volta sozinho quando você responder.') : null);

// ---------- lista de mensagens ----------
export function mRadio(ui) {
  const s = ui.s, I = impr(s), L = mensagens(s), ab = esperando(L), indo = L.filter(m => m.indo), vis = L.filter(m => m.lido && !m.indo);
  const item = m => h('div', { class: 'rd-item' + (m.sev >= 4 && !m.indo ? ' urgente' : '') + (m.indo ? ' indo' : '') }, ...corpo(ui, m, k => ui.radio.age(m.key, k)));
  return h('div', {}, topoModal('Rádio da equipe', 'radio', 'equipe'), tempoParado(ui),
    ab.length ? [secao('balao', ab.length > 1 ? `${ab.length} esperando você` : 'Esperando você'), ...ab.map(item)] : vazio('tranquilo', 'Tudo tranquilo no rádio', 'Quando alguém da equipe precisar de você, a mensagem aparece no mapa e aqui.'),
    vis.length ? [secao('people', 'No zoo hoje'), ...vis.map(item)] : null, indo.length ? [secao('caminhao', 'Já estão resolvendo'), ...indo.map(item)] : null,
    I.hist.length ? [secao('calendario', 'Últimos acontecimentos'), ...I.hist.slice(0, 6).map(R => h('div', { class: 'lrow', onclick: R.crit ? () => { ui._rel = R.id; ui.openModal('relatorio'); } : null }, icon(TIPOS[R.tipo]?.ic || 'info', 28), h('div', { class: 'nm' }, TIPOS[R.tipo]?.nome || '', h('small', {}, resumo(s, R))), R.nota ? estrelas(R.nota, 5, 14) : R.ok != null && R.tipo !== 'surto' ? icon(R.ok ? 'feliz' : 'bravo', 24) : null))] : null);
}

// ---------- visita em andamento ----------
const DICA_V = { inspecao: 'O fiscal olha animais, limpeza, segurança, prédios e equipe.', critico: 'O crítico repara nos animais, na limpeza, no lanche, no preço e no passeio.' };
export function mVisita(ui) {
  const s = ui.s, A = impr(s).ativo; if (!A?.fase) return h('div', {}, topoModal('Visita', 'people', 'gerencia'), vazio('tranquilo', 'A visita já acabou', 'Veja o resultado no rádio.'));
  const T = TIPOS[A.tipo], tr = s.settings.tranquilo, nome = String(A.nome).split(','), foto = h('div', { class: 'rd-foto', html: rostoSVG(A.rosto, 1, 84) }), m = mensagens(s).find(x => x.key.startsWith('im:')), ban = m?.acoes.find(a => a.k === 'banheiros');
  const nomeP = p => (p.k === 'hab' ? s.habitats.find(x => x.id === p.id)?.name : content(s).facilities[s.facilities.find(x => x.id === p.id)?.type]?.nome) || '—';
  const premio = A.tipo === 'vip' ? pill('coin', `presente de ${money(premioVip(s))}`, 'bom') : A.tipo === 'inspecao' ? pill('coin', `nota 5: ${money(premioDe(s, 5))}`, 'bom') : pill('jornal', 'matéria no jornal de amanhã', 'sol');
  return h('div', {}, topoModal(T.nome, T.ic, 'gerencia'), tempoParado(ui),
    h('div', { class: 'ftopo' }, polaroid(foto, nome[0], -3), h('div', { class: 'info' }, placa(nome[0], null, 'gerencia', 'nome'), nome[1] ? h('div', { class: 'muted' }, nome[1].trim()) : null,
      h('div', { class: 'humor' }, icon('relogio', 22), h('span', {}, A.fase === 'aviso' ? `Chega às ${horaTxt(A.chega)}.` : 'Está passeando pelo zoo agora.')))),
    h('div', { class: 'pills' }, premio, tr ? pill('folha', 'Modo Tranquilo: visita boazinha', 'sol') : A.tipo === 'inspecao' ? pill('warn', `nota 1: multa de ${money(-premioDe(s, 1))}`, 'ruim') : null),
    A.pede ? fig('', h('b', { class: 'conf-ic' }, icon(PEDIDOS_VIP[A.pede.k].ic, 22), `Pedido: ${PEDIDOS_VIP[A.pede.k].txt(s, A.pede)}`), h('div', { class: 'muted' }, PEDIDOS_VIP[A.pede.k].dica)) : dica('lampada', 'Dica', h('div', { class: 'muted' }, DICA_V[A.tipo])),
    A.fase === 'visita' && A.roteiro.length ? [secao('caminho', 'O passeio'), h('div', { class: 'pills' }, ...A.roteiro.map((p, i) => pill(i < A.i ? 'ok' : i === A.i ? 'pessoa' : 'relogio', nomeP(p), i < A.i ? 'bom' : i === A.i ? 'sol' : '')))] : null,
    h('div', { class: 'rd-b', style: 'margin-top:10px' }, ban ? bt('limpeza', 'Limpar banheiros', () => { ui.radio.age(m.key, 'banheiros'); ui.renderModal(); }) : null, A.fase === 'visita' ? bt('pin', 'Ver no mapa', () => ui.radio.abre(m, 'irVisita'), 'sol') : bt('ok', 'Combinado!', () => { A.lido = 1; ui.closeModal(); })));
}
// ---------- relatório da inspeção ou da crítica ----------
export function mRelatorio(ui) {
  const s = ui.s, R = impr(s).hist.find(x => x.id === ui._rel) || impr(s).hist.find(x => x.crit); if (!R) return h('div', {}, topoModal('Relatório', 'prancheta', 'gerencia'), vazio('caderno', 'Nada por aqui ainda', 'O relatório aparece depois da primeira inspeção.'));
  R.lido = 1; const T = TIPOS[R.tipo], piores = (R.crit || []).slice().sort((a, b) => a.v - b.v).filter(c => c.v < 0.7).slice(0, 2);
  return h('div', {}, topoModal(R.tipo === 'inspecao' ? 'Relatório da inspeção' : 'O que o crítico achou', T.ic, 'gerencia'), tempoParado(ui),
    h('div', { class: 'rel-nota' }, h('div', { html: rostoSVG(R.rosto, R.nota >= 4 ? 1 : R.nota <= 2 ? -1 : 0, 64) }), h('div', {}, h('b', {}, `Nota ${R.nota}`), estrelas(R.nota, 5, 24), h('small', {}, R.nome)), R.valor ? h('div', { class: 'rel-val ' + (R.valor > 0 ? 'pos' : 'neg') }, h('small', {}, R.valor > 0 ? 'prêmio' : 'multa'), h('b', {}, money(Math.abs(R.valor)))) : null),
    ...(R.crit || []).map(c => h('div', { class: 'baric' }, icon(c.ic, 20), h('span', { class: 'bl largo' }, c.nome), h('div', { class: 'tm' }, h('i', { style: `width:${c.v * 100}%;background:${corBarra(c.v)}` })), h('b', {}, `${Math.round(c.v * 100)}%`))),
    piores.length ? dica('lampada', 'Para a próxima', ...piores.map(c => h('div', { class: 'muted', style: 'margin-top:3px' }, `${c.nome}: ${c.dica}`))) : dica('feliz', 'Parabéns!', h('div', { class: 'muted' }, 'O zoo está muito bem cuidado. Continue assim!')),
    R.sub ? h('div', { class: 'muted conf-ic', style: 'margin-top:6px' }, icon('escudo', 16), `${R.sub} (subgerente) recebeu a visita.`) : null,
    h('button', { class: 'btn', style: 'width:100%;margin-top:10px', onclick: () => ui.closeModal() }, 'Continuar'));
}
