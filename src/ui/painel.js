// 1.8.5: peças do visual "álbum de figurinhas" (proposta B da 1.8.5, cores safári da 1.8.1):
// placa de madeira com ícone e cor por assunto, fita colorida, quadradinhos de número com ícone,
// figurinhas (cartões com contorno e sombra), botões redondos, "saiba mais", estrelas desenhadas,
// estados vazios com desenho e troca de emojis de textos do jogo por ícones desenhados.
import { svg, icon } from './icons.js';
import { VAZIO } from './ilustras.js';

export const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  const wrap = attrs && attrs.class === 'kv';
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : wrap ? Object.assign(document.createElement('span'), { textContent: String(c) }) : document.createTextNode(String(c)));
  return e;
};
// cor de cada assunto (cabeçalho, fita)
export const COR = { animal: '#5c9a3f', recinto: '#8d5b2c', equipe: '#d9971f', gerencia: '#3d8f9e', metas: '#c8432b', menu: '#6b4320', alerta: '#c8432b', relatorio: '#3d8f9e', obra: '#d9971f', predio: '#7b5cd6', zoo: '#7b5cd6' };
export const COR_FUNCAO = { tratador: '#5f7f3a', veterinario: '#3f8f8a', faxineiro: '#2f62a8', seguranca: '#2b3a55', subgerente: '#7b2d2d' };

// placa de título (madeira pintada na cor do assunto)
export const placa = (txt, ic, assunto = 'menu', cls = '') => h('div', { class: 'placa ' + cls + (cls.includes('nome') && txt.length > 13 ? ' longo' : ''), style: `--pc:${COR[assunto] || assunto}` }, ic ? icon(ic, 26) : null, h('span', {}, txt));
export const topoModal = (txt, ic, assunto) => h('div', { class: 'mtopo' }, placa(txt, ic, assunto, txt.length > 17 ? 'longo' : ''));
// fita (faixa com ponta recortada)
export const fita = (cor, ...kids) => h('span', { class: 'fita', style: `background:${cor}` }, ...kids);
// subtítulo de seção com ícone
export const secao = (ic, txt, extra) => h('div', { class: 'secao' }, ic ? icon(ic, 22) : null, h('span', {}, txt), extra || null);
// cor da barra: verde (bom), amarelo (atenção), vermelho (ruim); "inverso" para fome, sede e estresse
export const corBarra = (v, inverso) => { const x = inverso ? 1 - v : v; return x < 0.3 ? '#e0533a' : x < 0.55 ? '#f2b33a' : '#6bb04a'; };
const pct = v => Math.round(v * 100) + '%';
// quadradinho de número: ícone em cima, valor grande, rótulo e barrinha
export const tile = (ic, valor, rotulo, frac, cor) => h('div', { class: 'tile' }, h('div', { class: 'tc' }, icon(ic, 24)), h('b', {}, valor), h('small', {}, rotulo),
  frac == null ? null : h('div', { class: 'tm' }, h('i', { style: `width:${Math.max(0, Math.min(1, frac)) * 100}%;background:${cor}` })));
export const tiles = (lista, cols = 3) => h('div', { class: 'tiles', style: `grid-template-columns:repeat(${cols},1fr)` }, ...lista);
// barra com ícone na frente (linhas de progresso)
export const barraIc = (ic, rotulo, v, cor, txt) => h('div', { class: 'baric' }, icon(ic, 20), h('span', { class: 'bl' }, rotulo), h('div', { class: 'tm' }, h('i', { style: `width:${Math.max(0, Math.min(1, v)) * 100}%;background:${cor}` })), h('b', {}, txt ?? pct(v)));
// figurinha (cartão com contorno e sombra) e cartão de dica (tracejado)
export const fig = (cls, ...kids) => h('div', { class: 'fig ' + (cls || '') }, ...kids);
export const dica = (ic, titulo, ...kids) => h('div', { class: 'dica' }, titulo ? h('b', {}, ic ? icon(ic, 20) : null, titulo) : null, ...kids);
// botão redondo com rótulo embaixo
export const rb = (ic, rot, fn, cls = '', dis) => h('button', { class: 'rb ' + cls, onclick: fn, disabled: dis || null }, h('i', {}, icon(ic, 26)), h('span', {}, rot));
export const barraRb = (...bts) => h('div', { class: 'rbar' }, ...bts);
// botão comum com ícone desenhado
export const bt = (ic, rot, fn, cls = '', dis, extra = {}) => h('button', { class: 'btn ' + cls, onclick: fn, disabled: dis ? true : null, ...extra }, ic ? icon(ic, cls.includes('sm') ? 18 : 20) : null, rot);
// estrelas desenhadas (cheias e vazias)
export const estrelas = (n, total = 5, size = 14) => { const e = h('span', { class: 'estrelas' }); e.innerHTML = Array.from({ length: total }, (_, i) => svg(i < n ? 'star' : 'starOff', size)).join(''); return e; };
// polaroid (foto tipo figurinha, inclinada)
export const polaroid = (foto, legenda, giro = -4) => h('div', { class: 'polaroid', style: `transform:rotate(${giro}deg)` }, foto, legenda ? h('span', {}, legenda) : null);
// pílula com ícone
export const pill = (ic, txt, cls = '') => h('span', { class: 'pill ' + cls }, ic ? icon(ic, 16) : null, txt);
// quadradinhos de cobertura (manhã/dia, noite até 22h, madrugada): verde = 2 ou mais, amarelo = 1, vermelho = ninguém
export const quadradinhos = ns => h('span', { class: 'cobq' }, ...ns.map(n => h('i', { class: n == null ? 'na' : n >= 2 ? 'ok' : n === 1 ? 'meio' : 'zero', title: n == null ? 'não trabalha nesse horário' : `${n} trabalhando` })));
// "saiba mais": mostra só o começo; o estado aberto fica guardado (o painel é redesenhado a cada segundo)
export function saibaMais(ui, chave, resumo, longo, cls = '') {
  ui._sm ||= new Set(); const aberto = ui._sm.has(chave);
  const b = h('button', { class: 'smb', onclick: e => { e.stopPropagation(); if (aberto) ui._sm.delete(chave); else ui._sm.add(chave); ui.refresh(); } }, aberto ? 'Menos ▴' : 'Saiba mais ▾');
  return h('div', { class: 'saiba ' + cls }, h('span', {}, resumo, aberto && longo ? ' ' : '', aberto ? longo : ''), ' ', longo ? b : null);
}
// estado vazio com desenho
export const vazio = (ilu, titulo, texto, botao) => { const d = h('div', { class: 'vazio' }); d.innerHTML = (VAZIO[ilu] || VAZIO.caderno)(110); d.append(h('b', {}, titulo)); if (texto) d.append(h('div', { class: 'muted' }, texto)); if (botao) d.append(botao); return d; };

// ---------- emojis de textos do jogo -> ícones desenhados ----------
const EMO = { '🚧': 'obra', '🏗': 'obra', '💧': 'agua', '🌊': 'agua', '🏊': 'agua', '🚚': 'caminhao', '🚜': 'caminhao', '📦': 'caminhao', '🐾': 'pata', '🦁': 'pata', '🦓': 'pata', '🐘': 'pata', '🦒': 'pata', '🐒': 'pata', '🦛': 'pata', '🦏': 'pata', '🦩': 'pata', '🦍': 'pata', '🐢': 'pata',
  '🚪': 'porta', '⏩': 'terminar', '🧱': 'cercaC', '🏥': 'clinica', '✏': 'lapis', '⚠': 'warn', '☁': 'nuvem', '🩺': 'saude', '🧨': 'dinamite', '📖': 'livro', '📚': 'livro', '👥': 'team', '🎯': 'target', '🎓': 'capelo', '🧹': 'limpeza', '🧽': 'limpeza', '💡': 'lampada', '⭐': 'star', '➕': 'mais',
  '✅': 'ok', '✔': 'ok', '✓': 'ok', '⏱': 'relogio', '🕒': 'relogio', '📰': 'jornal', '💬': 'balao', '🏪': 'loja', '🏠': 'casa', '🛋': 'casa', '🍖': 'comida', '🌿': 'folha', '🌱': 'folha', '⚡': 'energia', '🧪': 'frasco', '🤕': 'saude', '📍': 'pin', '📋': 'clip', '💉': 'seringa', '👻': 'fantasma',
  '🏃': 'warn', '🎨': 'pincel', '🎉': 'brilho', '🌳': 'arvore', '🪑': 'banco', '🛤': 'caminho', '😊': 'bemestar', '🗑': 'lixeira', '🔧': 'chave', '🔓': 'cadeado', '🔒': 'cadeado', '🔎': 'lupa', '🔊': 'som', '🔄': 'reciclar', '📥': 'baixar', '📏': 'regua', '📊': 'grafico', '💾': 'disquete', '💰': 'coin', '🔬': 'lupa', '🔨': 'martelo',
  '👮': 'escudo', '🏔': 'montanha', '🌍': 'globo', '✂': 'tesoura', '✋': 'mao', '⚙': 'gear', '⏸': 'pause', '👁': 'eye', '🆕': 'novo', '✖': 'x', '✗': 'x', '🔥': 'warn', '📱': 'balao',
  '🤒': 'virus', '💚': 'saude', '👀': 'warn', '😌': 'feliz', '🌟': 'vip', '📻': 'radio', '💕': 'coracao', '🍼': 'mamadeira', '🚑': 'clinica' };
export { EMO };
const RE = new RegExp('(' + Object.keys(EMO).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'gu');
const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// devolve um <span> com o texto e os emojis trocados por ícones (o texto do jogo não muda)
export function rico(txt, size = 18, tag = 'span') { const e = document.createElement(tag); e.className = 'rico'; e.innerHTML = esc(String(txt ?? '')).replace(RE, m => svg(EMO[m.replace('️', '')] || 'info', size)); return e; }
export const semEmoji = txt => String(txt ?? '').replace(RE, '').replace(/^\s+/, '');
