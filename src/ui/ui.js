import { content, APP_VERSION, DLC_CATALOG, CHANGELOG, ZOOPEDIA } from '../content/registry.js';
import { TRACOS_EQUIPE, TRACOS_GERENTE } from '../content/base.js';
import * as sound from '../audio/sound.js';
import { Tutorial } from './tutorial.js';
import { icon, svg } from './icons.js';
import * as RET from './retratos.js';
import * as ILU from './ilustras.js';
import { h, COR, COR_FUNCAO, placa, topoModal, fita, secao, corBarra, tile, tiles, barraIc, fig, dica, rb, barraRb, bt, estrelas, polaroid, pill, quadradinhos, saibaMais, vazio, rico, semEmoji } from './painel.js';
import { money, fmtClock, clamp, hourOf } from '../sim/util.js';
import { worldToTile, tileToWorld, idx, inMap, AREAS, TILE } from '../sim/grid.js';
import { stars, hire, fireById, expandArea, METAS, VAGAS, SPEEDS, H2, MES, fixedDaily } from '../sim/core.js';
import * as PG from '../sim/progresso.js';
import * as GA from '../sim/gastos.js';
import * as FIL from '../sim/filhotes.js';
import * as PED from '../sim/pedidos.js';
import * as IMP from '../sim/imprevistos.js';
import { Radio, mRadio, mVisita, mRelatorio } from './radio.js';
import { checkToca, placeToca, checkExpand, expandHabitat, checkShrink, shrinkHabitat, movableAt, moveObject, checkHabitat, placeHabitat, paintTerrain, placePlant, checkFacility, placeFacility, buyAnimal, sellAnimal, demolish, setTicket, setSalary, renameHabitat, habitatCost, sculpt, SCULPT_COST } from '../sim/build.js';
import { heightAt } from '../sim/grid.js';
import { distributeFurniture, levelSpacing } from '../sim/furn.js';
import { suitability, habById, habInfo, climber } from '../sim/animals.js';
import { tratamento, clinicas, vagasClinica, internados, capClinica, isClinica, modoTratamento } from '../sim/clinica.js';
import { tocasDe, tocaById, ocupantes, modeloDoBioma } from '../sim/tocas.js';
import * as V from '../sim/visita.js';
import { ALERT_INFO, alertPos, alertTargetName, eligibleStaff, rolesDoAlerta, dispatch, taskName, orderTransfer, TRANSFER_ROLES, orderTask, ORDER_ROLES } from '../sim/staff.js';
import { arrivalRate } from '../sim/visitors.js';
import { mSocial, jornalPapel } from './social.js';
import { novosPosts, jornalNovo, notaHoje, JEITOS } from '../sim/social.js';
import { Emojis } from './emojis.js';
import { TURNOS, NOITE_ROLES, salarioDia, situacao, trocarTurno, horarioTxt, pausasTxt, cobertura, turnoSugerido, emServico, ocupacaoCentro, CAP_CENTRO, turnoDe, EXTRA_MULT, VOLTA_EXTRA } from '../sim/turnos.js';
import { vagasTotal } from '../sim/rua.js';
import { planoRapido, construirRapido, lotacao, maisUm, custoMaisUm, planoAmpliar, ampliarRapido, blocosParaMais, especiesCompativeis, planoOutraEspecie, outraEspecie, necessidade, nomePlural, podeTerLago, planoLago, lagoNoRecinto } from '../sim/rapido.js';
import { planoDemolir, executarDemolir, resumoPlano } from '../sim/demolir.js';
import * as OB from '../sim/obras.js';
import { NIVEIS, nivelDe, progresso, emExperiencia, rescisao, demitir, entrevistar, ENTREVISTA, cursosPara, matricular, CURSOS, pedidos, aceitarPedido, negociarPedido, recusarPedido, ajustaSalario, EXP_DIAS, RESCISAO_DIAS, PEDIDO_ESPERA } from '../sim/carreira.js';
// 1.8.4b: gráfico único; o save continua guardando baixo/alto/ultra, que viram os perfis Leve/Equilibrado/Máximo
export const PERFIS = { baixo: 'Leve', alto: 'Equilibrado', ultra: 'Máximo' };

const pct = v => Math.round(v * 100) + '%';
const minObra = ms => { const m = Math.round(ms / 60e3); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`; };
const meter = (v, invert) => { const x = invert ? 1 - v : v; return h('div', { class: 'meter' + (x < 0.3 ? ' bad' : x < 0.55 ? ' warn' : '') }, h('i', { style: `width:${clamp(v) * 100}%` })); };
// 1.8.5: ícones desenhados no lugar dos emojis dentro dos painéis
const ICON_AL = { doenca: 'saude', fome: 'comida', cerca: 'cercaC', brecha: 'cercaC', portao: 'porta', fuga: 'warn', ferido: 'saude', inquieto: 'warn' };
const ret = (s, sp, sex, size, cls) => RET.elemento(s, sp, sex, size, cls);
// "Tartaruga-gigante" vira "Tartaruga"; os dois pandas ficam com o nome inteiro
const nomeCurto = (C, S) => { const n = S.nome.split('-')[0]; return Object.values(C.species).some(x => x !== S && x.nome.split('-')[0] === n) ? S.nome : n; };
const mini = (s, sp, size = 26) => RET.elemento(s, sp, 'F', size, 'sm');
const av = (p, size, o) => RET.avatarEl(p, size, o);
const FAC_IC = { entrada: 'ingresso', lanchonete: 'lanche', banheiro: 'limpeza', banheiro_familiar: 'limpeza', loja: 'loja', playground: 'brilho', banco: 'banco', mesas: 'banco', placa: 'livro', centro: 'casa', estacionamento: 'carro', clinica: 'clinica' };
// 1.8.5: frases mais leves nos avisos (o texto do jogo não muda; só a forma de mostrar)
const LEVE = [[/^Dinheiro insuficiente\.?$/, 'Opa, falta dinheiro para isso. Que tal esperar a bilheteria encher?'], [/Dinheiro insuficiente\.?$/, 'Ainda falta dinheiro.'], [/^Fora da área do parque\.?$/, 'Ali ainda não é do parque. Abra novas áreas em Gerência > Áreas.'],
  [/^Toque dentro de um habitat\.?$/, 'Toque dentro de um recinto.'], [/^Nada para demolir aqui\.?$/, 'Aqui não tem nada para tirar.'], [/^Já há algo aqui\.?$/, 'Esse lugar já está ocupado. Tente ao lado!'], [/^Indisponível\.?$/, 'Isso não está disponível agora.'],
  [/^Animal indisponível\.?$/, 'Esse animal não está disponível agora.'], [/^Não foi possível iniciar\.?$/, 'Não deu para começar agora. Tente de novo daqui a pouco.']];
function leve(m) { m = String(m ?? ''); for (const [re, r] of LEVE) if (re.test(m)) return m.replace(re, r); return m; }
// frase de humor do animal (a = terminação: o/a)
function humorAnimal(a, g) {
  if (a.escaped) return { ic: 'warn', txt: 'Fugiu! Chame a segurança.' };
  if (a.internado) return { ic: 'clinica', txt: `Internad${g} na clínica, melhorando.` };
  if (a.sick) return { ic: 'saude', txt: 'Doente: precisa do veterinário.' };
  if (a.sedAte) return { ic: 'sono', txt: `Sedad${g}, cochilando um pouco.` };
  const pr = []; if (a.hunger > 0.6) pr.push('com fome'); if (a.thirst > 0.6) pr.push('com sede'); if (a.stress > 0.55) pr.push(`estressad${g}`); if (a.energy < 0.25) pr.push(`cansad${g}`);
  const w = a.welfare, base = w >= 0.75 ? 'Feliz da vida' : w >= 0.5 ? `Tranquil${g}` : w >= 0.3 ? `Meio chatead${g}` : 'Triste';
  return { ic: w >= 0.5 ? 'bemestar' : 'estresse', txt: pr.length ? `${base}, mas ${pr.slice(0, 2).join(' e ')}.` : base + (w >= 0.75 ? '!' : '.') };
}
const ST_NOME = { idle: 'Parado', walk: 'Andando', eat_go: 'Indo comer', eat: 'Comendo', drink_go: 'Indo beber', drink: 'Bebendo', sleep: 'Dormindo', roam: 'Solto pelo parque', sedado: 'Sedado', bath_go: 'Indo se banhar', bath: 'Tomando banho', filtrar_go: 'Indo para a água rasa', filtrar: 'Filtrando comida na água', tree_go: 'Indo para uma árvore', climb_up: 'Subindo na árvore', tree: 'Na árvore', tree_move: 'Andando nos galhos', salto: 'Pulando de galho em galho', tree_sleep: 'Dormindo na árvore', climb_down: 'Descendo da árvore', fugindo: 'Fugindo!', empurrar: 'Forçando a cerca!', pulando: 'Pulando a cerca!',
  vigia: 'De sentinela', pastar_go: 'Procurando pasto', pastar: 'Pastando', descanso: 'Descansando deitado', descanso_pe: 'Descansando em pé', umaperna: 'Descansando numa perna só', poeira: 'Banho de poeira', sono_go: 'Indo dormir na água', toca_go: 'Indo para a toca', toca_in: 'Entrando na toca', in_toca: 'Na toca', toca_out: 'Saindo da toca', ameaca: 'Encarando um funcionário!', investida: 'Avançando!', medo: 'Afastando-se da equipe' };
const TOOL_NOME = { caminho: 'caminho', terreno: 'terreno', planta: 'plantas', relevo: 'relevo' };
const STATUS_COR = { 'Pouco preocupante': '#2e8b57', 'Quase ameaçada': '#7cb342', 'Quase ameaçado': '#7cb342', 'Vulnerável': '#f2c230', 'Em perigo': '#f29c30', 'Criticamente em perigo': '#e53935' };
const ATTR_NOME = { habilidade: 'Habilidade', rapidez: 'Rapidez', dedicacao: 'Dedicação', decisao: 'Decisão', economia: 'Economia' };

export class UI {
  constructor(root, game) {
    this.root = root; this.g = game; this.tool = null; this.cat = 'habitat'; this.opts = { biome: 'savana', fence: 'ferro', terrain: 'g', plant: 'acacia', fac: 'lanchonete', sp: 'zebra', qsp: 'zebra', habMode: 'rapido', pathType: 'k', furn: { poste: 5, lixeira: 5, banco: 5 } };
    this.sel = null; this.modal = null; this.alertEls = new Map(); this.sound = sound;
    this.buildHud();
    this.tut = new Tutorial(this);
    sound.configure(game.state.settings);
    // som: destrava o áudio no primeiro toque e faz "clique" nos botões
    root.addEventListener('pointerdown', () => sound.unlock(), true);
    root.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b || b.closest('.campad')) return; if (b.closest('.tabs')) sound.tab(); else sound.click(); if (this.s.settings.som !== false && (b.closest('.bar') || b.closest('.speed'))) navigator.vibrate?.(8); }, true);
    this.logSeen = game.state.log.length; this.voiceT = 3;
    // 1.8.5: quando um retrato fica pronto, redesenha o que estiver aberto (uma vez por retrato)
    RET.aoFicarPronto(() => { clearTimeout(this._retT); this._retT = setTimeout(() => { this.refresh(); if (!this.el.drawer.classList.contains('hidden')) this.renderDrawer(); }, 120); });
  }
  gesture(k) { this.tut?.gesto(k); }
  get s() { return this.g.state; }

  // ---------- HUD ----------
  buildHud() {
    const R = this.root;
    this.el = {};
    // 1.8.1: fichas com ícone desenhado; o texto fica num <span> que só é trocado quando muda
    const chip = (cls, ic) => { const t = h('span'); const e = h('div', { class: 'chip ' + cls }, ic ? icon(ic, 24) : null, t); e._t = t; return e; };
    this.el.money = chip('money', 'coin'); this.el.stars = chip('stars', 'star'); this.el.vis = chip('vis', 'people'); this.el.fps = chip('fps hidden');
    this.el.sunIc = icon('sun', 24); this.el.moonIc = icon('moon', 24); this.el.moonIc.classList.add('hidden');
    this.el.clockTxt = h('span'); this.el.dayFill = h('i'); this.el.dayBar = h('div', { class: 'daybar' }, this.el.dayFill);
    this.el.clock = h('div', { class: 'chip clock' }, this.el.sunIc, this.el.moonIc, h('div', { class: 'clk' }, this.el.clockTxt, this.el.dayBar));
    this.speedBtns = [0, 1, 2, 3].map(i => h('button', { title: ['Pausar', 'Normal', '2x', '3x'][i], onclick: () => { this.s.clock.speed = i; } }, icon(['pause', 'play', 'ff', 'fff'][i], 18)));
    this.el.adv = h('button', { title: 'Avançar relógio', onclick: () => this.advanceMenu() }, icon('skip', 18));
    this.el.live = h('button', { class: 'live', title: 'AO VIVO', onclick: () => this.g.toggleLive(), html: svg('eye', 18) + 'AO VIVO' });
    R.append(h('div', { class: 'hud' }, h('div', { class: 'chips' }, this.el.money, this.el.clock, this.el.stars, this.el.vis, this.el.fps), h('div', { class: 'speed' }, h('div', { class: 'spd' }, ...this.speedBtns, this.el.adv), this.el.live)));
    const btn = (ic, label, fn) => { const b = h('button', { onclick: fn }, icon(ic, 32), label); return b; };
    this.el.bBuild = btn('build', 'Construir', () => this.toggleBuild());
    this.el.bGer = btn('clip', 'Gerência', () => this.openModal('gerencia'));
    this.el.bSocial = btn('celular', 'Social', () => this.openSocial()); // 1.8.6: rede social e jornal
    this.el.bEq = btn('team', 'Equipe', () => this.openModal('equipe'));
    this.el.bMetas = btn('target', 'Metas', () => this.openModal('metas'));
    this.el.bMenu = btn('gear', 'Menu', () => this.openModal('menu'));
    this.el.bar = h('div', { class: 'bar' }, this.el.bBuild, this.el.bGer, this.el.bSocial, this.el.bEq, this.el.bMetas, this.el.bMenu);
    this.el.drawer = h('div', { class: 'drawer hidden' });
    this.el.sheet = h('div', { class: 'sheet hidden' });
    this.el.confirm = h('div', { class: 'confirm hidden' });
    this.el.toasts = h('div', { class: 'toasts' });
    this.el.alerts = h('div', {});
    this.el.joy = h('div', { class: 'joy hidden' }, h('i')); this.el.cross = h('div', { class: 'cross hidden' });
    // botões da câmera (segurar = repetir) e bússola
    const hb = (ic, kind, title, step) => { const b = h('button', { title }, icon(ic, 20));
      const stop = () => { this.g.controls.setHold(null); };
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); const c = this.g.controls; step(c); c.setHold(kind); this.tut?.gesto('botao'); sound.click(); });
      b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('lostpointercapture', stop); return b; };
    this.el.needle = h('i');
    this.el.camPad = h('div', { class: 'campad' },
      h('button', { class: 'compass', title: 'Bússola: toque para voltar ao norte', onclick: () => { this.g.controls.resetView(); this.tut?.gesto('botao'); } }, h('b', {}, 'N'), this.el.needle),
      hb('rotl', 'esq', 'Girar para a esquerda', c => { c.cam.yaw += 0.06; }), hb('rotr', 'dir', 'Girar para a direita', c => { c.cam.yaw -= 0.06; }),
      hb('up', 'cima', 'Inclinar para cima (visão de cima)', c => c.tilt(0.04)), hb('down', 'baixo', 'Inclinar para baixo (visão de lado)', c => c.tilt(-0.04)),
      hb('plus', 'mais', 'Aproximar', c => c.zoom(0.94)), hb('minus', 'menos', 'Afastar', c => c.zoom(1.06)));
    this.el.undo = h('button', { class: 'undo hidden', onclick: () => this.g.undoLast() }, '↶ Desfazer');
    // 1.8.7c: botão do rádio da equipe (alertas, pedidos e visitas), no lugar de "N alertas" e "N pedidos"
    this.el.nextAlert = h('button', { class: 'nextalert hidden', title: 'Rádio da equipe', onclick: () => this.openModal('radio') });
    // faixa de atualização: fica na tela até a pessoa escolher
    this.el.updBar = h('div', { class: 'updbar hidden' });
    // visita aos recintos (1.7.2b): botão Entrar/Sair perto do portão, faixa com o nome do recinto e o aviso de perigo, e clarão do ataque
    this.el.visitBtn = h('button', { class: 'btn visitbtn hidden', onclick: () => { const g = this.g; if (g.habVisita()) g.sairVisita(); else { const hb = g.portaoPerto(); if (hb) g.entrarVisita(hb); } } }, rico('🚪 Entrar', 20));
    this.el.visitMsg = h('div', { class: 'visitmsg hidden' }); this.el.flash = h('div', { class: 'flash' });
    this.el.liveBar = h('div', { class: 'livebar hidden' }, this.el.visitBtn, h('button', { class: 'btn red', onclick: () => this.g.toggleLive() }, 'Sair do AO VIVO'));
    R.append(this.el.alerts, this.el.camPad, this.el.undo, this.el.nextAlert, this.el.updBar, this.el.bar, this.el.drawer, this.el.sheet, this.el.confirm, this.el.toasts, this.el.joy, this.el.cross, this.el.liveBar, this.el.visitMsg, this.el.flash);
    this.setupJoystick(); this.radio = new Radio(this);
  }
  // 1.8.7c: o tempo do jogo fica parado enquanto uma mensagem do rádio está aberta (e volta sozinho ao responder ou fechar)
  get parado() { return !!this.modal && !!this._para && this.s.settings.pausaAlerta !== false; }
  showUpdateBar(v) {
    if (this.updHidden) return;
    const b = this.el.updBar; b.classList.remove('hidden');
    b.replaceChildren(h('span', { class: 'conf-ic' }, icon('novo', 20), `Versão ${v.versao} disponível${v.novidades?.[0] ? ': ' + v.novidades[0] : ''}`),
      h('button', { class: 'btn sm', onclick: () => this.g.applyUpdate() }, 'Atualizar agora'),
      h('button', { class: 'btn sec sm', onclick: () => { this.updHidden = true; b.classList.add('hidden'); this.toast('Tudo bem. A atualização fica em Menu > Novidades.', 'info'); } }, 'Depois'));
  }
  setupJoystick() {
    const j = this.el.joy, knob = j.firstChild; let id = null;
    const set = (e) => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - 65) / 50, y = (e.clientY - r.top - 65) / 50; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } this.g.controls.live.jx = x; this.g.controls.live.jy = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
    j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); set(e); e.stopPropagation(); });
    j.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); });
    const end = e => { if (e.pointerId !== id) return; id = null; this.g.controls.live.jx = this.g.controls.live.jy = 0; knob.style.transform = ''; };
    j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
  }
  setLive(on) {
    if (on) { this.toggleBuild(false); this.closeSheet(); this.hideConfirm(); this.closeModal(); }
    this.el.bar.classList.toggle('hidden', on); this.el.camPad.classList.toggle('hidden', on); if (on) this.el.undo.classList.add('hidden');
    this.el.joy.classList.toggle('hidden', !on); this.el.cross.classList.toggle('hidden', !on); this.el.liveBar.classList.toggle('hidden', !on);
    this.el.live.innerHTML = on ? svg('map', 18) + 'Gerente' : svg('eye', 18) + 'AO VIVO';
    if (!on) { this.el.visitMsg.classList.add('hidden'); this.el.visitBtn.classList.add('hidden'); this._vm = this._vb = null; }
  }
  updateHud() {
    const s = this.s;
    // Economia de calor e bateria: animações reduzidas (classe no app inteiro)
    const eco = s.settings.economia !== false; if (eco !== this._eco) { this._eco = eco; this.root.classList.toggle('eco', eco); }
    const leve = s.settings.quality === 'baixo'; if (leve !== this._leve) { this._leve = leve; this.root.classList.toggle('p-leve', leve); } // 1.8.5: retratos parados no perfil Leve
    // dinheiro: o número "conta" até o valor novo e a ficha pulsa nas mudanças grandes (compra, venda, salários)
    const now = performance.now(), dt = Math.min(0.1, ((now - (this._hudT || now)) / 1000)); this._hudT = now;
    if (this._mv == null || eco || !isFinite(this._mv)) this._mv = s.money;
    else { const d = s.money - this._mv; this._mv = Math.abs(d) < 1 ? s.money : this._mv + d * Math.min(1, dt * 9); }
    if (this._mLast != null && Math.abs(s.money - this._mLast) >= 500 && !eco) this.pulse(this.el.money, s.money > this._mLast ? 'up' : 'down');
    this._mLast = s.money;
    this.setTxt(this.el.money._t, money(Math.round(this._mv))); this.el.money.classList.toggle('neg', s.money < 0);
    const mi = s.clock.min % 1440, noite = mi < 360 || mi >= 1080;
    this.setTxt(this.el.clockTxt, fmtClock(s.clock.min) + (this.g.live ? ' · 1:1' : '') + ` · mês ${Math.floor(s.clock.day / MES) + 1}`);
    if (noite !== this._noite) { this._noite = noite; this.el.sunIc.classList.toggle('hidden', noite); this.el.moonIc.classList.toggle('hidden', !noite); this.el.dayBar.classList.toggle('noite', noite); }
    const w = Math.round(mi / 14.4) + '%'; if (this.el.dayFill.style.width !== w) this.el.dayFill.style.width = w;
    const st = stars(s); this.setTxt(this.el.stars._t, st.toFixed(1).replace('.', ','));
    this.setTxt(this.el.vis._t, String(s.stats.visitorsIn));
    const vel = this.parado ? 0 : s.clock.speed; this.speedBtns.forEach((b, i) => b.classList.toggle('on', !this.g.live && vel === i));
    const nc = s.candidates.length, np = pedidos(s).length; this.badge(this.el.bEq, np ? 'p' + np : nc);
    this.badge(this.el.bMenu, this.g.updateInfo?.available ? '!' : 0);
    this.badge(this.el.bMetas, this._metasBadge(s));
    this.badge(this.el.bSocial, Math.min(99, novosPosts(s) + (jornalNovo(s) ? 1 : 0)));
    if (this.g.controls) this.el.needle.style.transform = `rotate(${this.g.controls.cam.yaw}rad)`;
    // botões da câmera logo abaixo dos botões de velocidade (que quebram em várias linhas no celular)
    const sb = this.el.live.parentElement.getBoundingClientRect().bottom, top = Math.round(sb + 8) + 'px';
    if (this.el.camPad.style.top !== top) { this.el.camPad.style.top = top; this.el.undo.style.top = top; }
    this.el.fps.classList.toggle('hidden', !s.settings.mostrarFps);
    if (s.settings.mostrarFps) this.setTxt(this.el.fps._t, `${Math.round(this.g.fps || 0)} FPS`);
    const u = this.g.undoInfo, ok = u && Date.now() - u.at < 60000 && !this.g.live;
    this.el.undo.classList.toggle('hidden', !ok);
    if (ok) { const t = `↶ Desfazer: ${u.label} (${Math.ceil((60000 - (Date.now() - u.at)) / 1000)} s)`; if (this.el.undo.textContent !== t) this.el.undo.textContent = t; }
  }
  badge(b, n) { let x = b.querySelector('.badge'); if (!n) { x?.remove(); return; } if (!x) { x = h('span', { class: 'badge' }); b.append(x); } const t = String(n); if (x._t !== t) { x._t = t; if (t[0] === 'p') x.innerHTML = svg('balao', 14) + t.slice(1); else x.textContent = t; this.pulse(x, 'bump'); } } // 1.8.5: 'p3' = 3 pedidos de aumento (balão desenhado)
  setTxt(el, t) { if (el.textContent !== t) el.textContent = t; }
  // reinicia uma animação curta de CSS (quique, pulso) sem ficar repetindo
  pulse(el, cls) { if (this._eco) return; el.classList.remove('up', 'down', 'bump'); void el.offsetWidth; el.classList.add(cls); clearTimeout(el._pt); el._pt = setTimeout(() => el.classList.remove(cls), 600); }

  // ---------- alertas no mapa ----------
  updateAlerts() {
    const s = this.s, W = this.g.world, seen = new Set();
    for (const a of s.alerts) {
      seen.add(a.id); const p = alertPos(s, a); if (!p) continue;
      let el = this.alertEls.get(a.id);
      if (!el) { el = h('button', { class: 'alert', onclick: () => this.openAlert(a.id) }); this.el.alerts.append(el); this.alertEls.set(a.id, el); }
      const as = !!a.assigned; el.className = 'alert' + (as ? ' as' : '');
      const html = svg(a.type, 24) + (as ? '<small>a caminho</small>' : ''); if (el._h !== html) { el.innerHTML = html; el._h = html; }
      const sp = W.project(p.x, a.type === 'fuga' || a.type === 'doenca' || a.type === 'inquieto' ? 3.2 : 4.2, p.z);
      // 1.8.7c: animal solto fora da tela: o balão fica na borda, com uma seta apontando para ele
      if (a.type === 'fuga') { const w = innerWidth, hh = innerHeight, fora = !sp.vis || sp.x < 34 || sp.x > w - 34 || sp.y < 150 || sp.y > hh - 110; el.classList.toggle('borda', fora);
        if (fora) { const k = sp.vis ? 1 : -1, dx = (sp.x - w / 2) * k, dy = (sp.y - hh / 2) * k, f = Math.min((w / 2 - 36) / Math.max(1, Math.abs(dx)), (hh / 2 - 150) / Math.max(1, Math.abs(dy))); sp.x = w / 2 + dx * f; sp.y = hh / 2 + dy * f + 20; sp.vis = !this.g.live; el.style.setProperty('--ang', Math.round(Math.atan2(dy, dx) * 57.3) + 'deg'); } }
      el.style.display = sp.vis ? '' : 'none'; el.style.left = sp.x + 'px'; el.style.top = sp.y + 'px';
    }
    // 1.8.7c: quem está visitando (fiscal, VIP, crítico)
    const V9 = s.impr?.ativo?.fase === 'visita' ? s.visitors.find(v => v.esp === s.impr.ativo.id) : null;
    if (V9) { const id = 'v' + V9.esp; seen.add(id); let el = this.alertEls.get(id); if (!el) { el = h('button', { class: 'alert visita', onclick: () => { if (!this.g.live) this.openModal('visita'); } }, icon(IMP.TIPOS[V9.espTipo].ic, 24)); this.el.alerts.append(el); this.alertEls.set(id, el); }
      const sp = W.project(V9.x, 2.5, V9.z); el.style.display = sp.vis ? '' : 'none'; el.style.left = sp.x + 'px'; el.style.top = sp.y + 'px'; }
    for (const [id, el] of this.alertEls) if (!seen.has(id)) { el.remove(); this.alertEls.delete(id); }
  }
  openAlert(id) {
    const s = this.s, a = s.alerts.find(a => a.id === id); if (!a) return;
    const I = ALERT_INFO[a.type], el = eligibleStaff(s, a);
    const roles = rolesDoAlerta(s, a).map(x => content(s).roles[x].nome.toLowerCase()).join(' ou ');
    const assigned = s.staff.find(x => x.id === a.assigned);
    // doença: remédio por dardo (leve) ou internação (grave); com mais de uma clínica, o jogador escolhe o destino
    this._clin ||= {}; const an = a.type === 'doenca' || a.type === 'inquieto' || a.type === 'fuga' ? s.animals.find(x => x.id === a.target) : null, dz = an && a.type === 'doenca';
    // 1.8.7c: gripe que passa: Quarentena (padrão, se der) ou só remédio
    const pega = dz && IMP.contagioso(s, an) > 0, Q = pega ? IMP.podeQuarentena(s, an) : null; this._quar ||= {}; const quar = !!(pega && Q.ok && this._quar[a.id] !== false);
    const T = dz ? tratamento(s, an, this._clin[a.id], quar) : null, opts = { ...(T?.clinica ? { clinica: T.clinica.id } : {}), ...(quar ? { quarentena: true } : {}) };
    const mt = a.type === 'inquieto' && an?.inq ? IMP.MOTIVOS[an.inq.m] : null;
    const gripe = !pega ? null : fig('aviso', h('b', {}, icon('virus', 20), 'Gripe que passa para os outros'), h('div', { class: 'muted' }, quar ? 'Quarentena: o veterinário leva o doente para a clínica por 1 dia e a gripe para de passar.' : Q.ok ? 'Só remédio: sara, mas ainda passa a gripe por umas 10 horas.' : Q.msg),
      Q.ok ? h('div', { style: 'margin-top:6px' }, ...[[true, 'Quarentena', 'clinica'], [false, 'Só remédio', 'seringa']].map(([v, n, ic]) => h('button', { class: 'btn sm ' + (quar === v ? '' : 'sec'), style: 'margin:2px', onclick: () => { this._quar[a.id] = v; this.openAlert(a.id); } }, icon(ic, 16), n))) : Q.semClinica ? bt('clinica', 'Construir clínica', () => { this.closeModal(); this.opts.fac = 'clinica'; this.cat = 'inst'; this.toggleBuild(true); }, 'sm', false, { style: 'margin-top:6px' }) : null);
    const trat = !dz ? null : quar ? null : T.modo === 'dardo' ? dica('seringa', 'Caso leve', h('div', { class: 'muted' }, `Saúde ${pct(an.health)}: o veterinário aplica o remédio por dardo, de fora da cerca.`))
      : fig(T.ok ? 'aviso' : 'perigo', h('b', {}, icon('clinica', 20), T.ok ? 'Caso grave' : 'Sem vaga para internar'), h('div', { class: 'muted' }, T.ok ? `Saúde ${pct(an.health)}: sedação e internação na clínica.` : T.msg),
        clinicas(s).length > 1 ? h('div', { style: 'margin-top:6px' }, h('span', { class: 'muted' }, 'Internar em: '), ...clinicas(s).map((f, i) => { const v = vagasClinica(s, f); return h('button', { class: 'btn sm ' + (T.clinica?.id === f.id ? '' : 'sec'), disabled: !v, style: 'margin:2px', onclick: () => { this._clin[a.id] = f.id; this.renderModal(); } }, `Clínica ${i + 1} (${v} vaga${v === 1 ? '' : 's'})`); })) : null,
        !T.ok && T.semClinica ? bt('clinica', 'Construir clínica', () => { this.closeModal(); this.opts.fac = 'clinica'; this.cat = 'inst'; this.toggleBuild(true); }, 'sm', false, { style: 'margin-top:6px' }) : null);
    const quem = an ? h('div', { class: 'ftopo', style: 'padding-right:0' }, polaroid(ret(s, an.sp, an.sex, 92), an.name, -3), h('div', { class: 'info' }, fita(COR.alerta, icon(ICON_AL[a.type], 16), I.nome), h('div', { class: 'humor' }, h('span', {}, alertTargetName(s, a))), h('div', { class: 'muted' }, 'há ' + Math.max(0, Math.round((s.clock.min - a.created) / 60)) + ' h de jogo')))
      : h('div', { class: 'humor', style: 'margin:4px 2px 2px' }, icon(ICON_AL[a.type], 30), h('div', {}, h('b', { style: 'font:600 15px var(--fh)' }, alertTargetName(s, a)), h('div', { class: 'muted' }, 'há ' + Math.max(0, Math.round((s.clock.min - a.created) / 60)) + ' h de jogo')));
    this.showModal(() => h('div', {}, topoModal(I.nome, ICON_AL[a.type], 'alerta'), quem,
      h('p', { style: 'margin:6px 2px' }, mt ? `Motivo: ${mt.txt}. Se isso não mudar, pode fugir em umas ${Math.max(1, Math.round((an.inq.ate - s.clock.min) / 60))} h.` : I.desc), mt ? dica('lampada', mt.acao, h('div', { class: 'muted' }, 'Resolva o motivo e o animal se acalma.')) : null, gripe, trat,
      assigned ? fig('', h('div', { class: 'top' }, h('b', {}, icon('caminhao', 20), `A caminho: ${assigned.name}`), h('span', { class: 'muted' }, `por ${a.by || 'você'}`))) : null,
      secao('team', 'Quem enviar?'),
      el.length ? el.map(({ st, d, busyAlert, folga }) => fig(folga ? 'aviso' : '', h('div', { class: 'top' },
        h('div', { style: 'display:flex;gap:9px;align-items:center;min-width:0' }, av(st, 46), h('div', { style: 'min-width:0' }, h('b', {}, st.name), h('div', { class: 'muted' }, content(s).roles[st.role].nome), h('div', { class: 'muted' }, folga ? `De folga${st.fora ? ` (em casa: chega em ~${VOLTA_EXTRA} min de jogo)` : ''} · hora extra ${Math.round((EXTRA_MULT - 1) * 100)}% a mais` : `${Math.round(d)} m · energia ${pct(st.energy)} · ${situacao(s, st, taskName)}${busyAlert ? ' (em outra emergência)' : ''}`))),
        h('button', { class: 'btn sm', onclick: () => { if (!dispatch(s, a.id, st.id, 'você', opts)) return this.toast(T && !T.ok ? T.msg : `Não deu para enviar ${st.name} agora (sem destino para este alerta).`, 'ruim'); this.closeModal(); this.toast(`${st.name} já está indo!`, 'bom'); } }, a.assigned === st.id ? 'Enviado' : 'Enviar'))))
        : vazio('equipe', 'Ninguém para mandar', `Contrate um ${roles} em Equipe > Currículos.`),
      h('div', { class: 'muted', style: 'margin-top:4px' }, s.managers.length ? `Seu subgerente ${s.managers[0].name} despacha sozinho se você não agir.` : 'Sem subgerente, ninguém atende este alerta até você enviar alguém.'),
      barraRb(rb('pin', 'Ir até lá', () => { const p = alertPos(s, a); if (p) this.g.controls.centerOn(p.x, p.z, 40); this.closeModal(); }, 'sol')), this.parado ? h('div', { class: 'rd-tempo' }, icon('relogio', 16), 'O tempo volta sozinho quando você decidir.') : null), true);
  }

  // ---------- construção ----------
  toggleBuild(force) {
    const on = force ?? this.el.drawer.classList.contains('hidden');
    this.el.drawer.classList.toggle('hidden', !on); this.el.bBuild.classList.toggle('on', on);
    this.g.world.setGrid(on);
    if (on) { this.closeSheet(); this.tool = this.cat; this.renderDrawer(); this.enter(this.el.drawer); } else { this.tool = null; this.hideConfirm(); this.g.world.hidePreview(); }
  }
  renderDrawer() {
    const s = this.s, C = content(s), o = this.opts;
    const cats = [['habitat', 'cercaC', 'Habitat'], ['caminho', 'caminho', 'Caminho'], ['relevo', 'montanha', 'Relevo'], ['terreno', 'pincel', 'Terreno'], ['planta', 'arvore', 'Plantas'], ['inst', 'loja', 'Instalações'], ['animal', 'pata', 'Animais'], ['demolir', 'dinamite', 'Demolir']];
    // 1.8.5: ícone desenhado ou retrato na frente do nome
    const item = (on, title, sub, fn, pre) => h('button', { class: 'item' + (on ? ' on' : ''), onclick: fn }, pre ? (typeof pre === 'string' ? icon(pre, 22) : pre) : null, h('span', {}, title, sub ? h('small', {}, sub) : null));
    const set = (k, v) => () => { o[k] = v; this.renderDrawer(); };
    let body = [], hint = '';
    if (this.cat === 'habitat') {
      const mode = o.habMode || 'novo';
      const modes = h('div', { class: 'items' }, ...[['rapido', 'energia', 'Construção rápida'], ['novo', 'lapis', 'Desenho livre'], ['ampliar', 'ampliar', 'Ampliar'], ['recortar', 'tesoura', 'Recortar'], ['toca', 'casa', 'Toca com vidro'], ['mover', 'mao', 'Mover objetos']].map(([k, ic, n]) => item(mode === k, n, null, () => { o.habMode = k; this.moveSel = null; this.g.world.hidePreview(); this.renderDrawer(); }, ic)));
      if (mode === 'rapido') {
        const sps = Object.entries(C.species).filter(([, a]) => !a.inativo && C.biomes[a.bioma]);
        if (!C.species[o.qsp]) o.qsp = sps[0]?.[0];
        body = [modes, h('div', { class: 'items row1' }, ...sps.map(([k, a]) => { const N = necessidade(s, k), lk = !PG.liberada(s, k); return item(o.qsp === k, nomeCurto(C, a), lk ? (PG.prontaParaLiberar(s, k) ? 'pronto para liberar!' : 'trancado') : `${N.min} ${N.min === 1 ? 'animal' : 'animais'}${a.tracos?.perigoso ? ' · perigoso' : ''}`, () => { o.qsp = k; this.quick = null; this.hideConfirm(); this.g.world.hidePreview(); this.renderDrawer(); }, this.retLock(k, 34)); }))];
        if (!PG.liberada(s, o.qsp)) body.push(this.lockBox(o.qsp));
        hint = !PG.liberada(s, o.qsp) ? `${C.species[o.qsp].nome} ainda está trancado. Libere em Metas > Espécies e depois toque no mapa para construir.` : `Escolha o animal e toque no mapa. O jogo monta o recinto inteiro (cerca, plantas, toca${C.species[o.qsp]?.agua ? ', lago' : ''} e caminho em volta), já com os animais e espaço para mais.`;
      } else {
      body = mode !== 'novo' ? [modes] : [modes, h('div', { class: 'items' }, ...Object.entries(C.biomes).filter(([, b]) => !b.inativo).map(([k, b]) => item(o.biome === k, b.nome, 'Bioma', set('biome', k))),
        ...Object.entries(C.fences).filter(([, f]) => !f.inativo).map(([k, f]) => item(o.fence === k, f.nome, `R$ ${f.custo}/bloco · alt ${f.altura} m · res ${f.resistencia}`, set('fence', k))))];
      hint = mode === 'ampliar' ? 'Arraste um retângulo encostado no habitat: os blocos livres ligados a ele entram (verde). Instalações, caminhos e a folga de 1 bloco de outros habitats ficam de fora. A cerca é refeita no novo contorno.' : mode === 'recortar' ? 'Arraste sobre a parte do habitat que quer tirar (laranja). Portão, comedouro e bebedouro ficam; o habitat não pode ficar dividido. Sem reembolso.' : mode === 'toca' ? `Toque dentro de um habitat para pôr a toca (2 x 2 blocos, R$ ${(C.estruturas?.toca?.custo || 0).toLocaleString('pt-BR')}). O vidro fica virado para onde os visitantes olham e a entrada do animal fica em outro lado; os animais descansam e dormem lá dentro, e é nas tocas que a equipe recolhe os perigosos antes de cada serviço (sem toca, o veterinário precisa sedá-los). Cada toca abriga 2 animais (1 dos bem grandes); até 6 por habitat.` : mode === 'mover' ? (this.moveSel ? `Toque no novo lugar do(a) ${this.moveSel.nome.toLowerCase()} dentro do mesmo habitat.` : 'Toque em uma planta, no comedouro, no bebedouro ou em uma toca de um habitat e depois no novo lugar.') : o.fence === 'fosso' ? 'Ilha pronta: arraste para desenhar (mín. 8 x 8, retângulo inteiro livre). Um fosso de água funda de 2 blocos vira a barreira, com ponte e portão. Ótima para macacos e leões; elefantes nadam, então ainda podem fugir.' : 'Arraste para desenhar (mín. 4 x 4). O habitat contorna sozinho o que já está construído (instalações, caminhos e a folga de 1 bloco de outros habitats) e a cerca segue o formato.' + (o.fence === 'tela' ? ' Viveiro: rede por cima, ideal para macacos, que escalam; fraco contra animais fortes.' : ''); }
    } else if (this.cat === 'caminho') {
      const PRE = { p: { poste: 3, lixeira: 3, banco: 3 }, q: { poste: 0, lixeira: 0, banco: 0 }, c: { poste: 5, lixeira: 5, banco: 5 }, k: { poste: 5, lixeira: 5, banco: 5 } };
      const types = Object.entries(C.terrains).filter(([, t]) => t.caminho);
      const sl = (type, ic) => {
        const F = C.furniture[type], lab = h('span', { class: 'sl-val' });
        const upd = () => { const v = o.furn[type]; lab.textContent = v ? `a cada ~${Math.round(levelSpacing(C, type, v))} m · R$ ${F.custo}` : 'nenhum'; };
        const inp = h('input', { type: 'range', min: 0, max: 10, step: 1, value: o.furn[type], oninput: e => { o.furn[type] = +e.target.value; upd(); } }); upd();
        return h('div', { class: 'slrow' }, h('span', { class: 'sl-n conf-ic' }, icon(ic, 18), F.nome), inp, lab);
      };
      body = [h('div', { class: 'items' }, ...types.map(([k, t]) => item(o.pathType === k, t.nome, `R$ ${t.custo}/bloco`, () => { o.pathType = k; o.furn = { ...PRE[k] }; this.renderDrawer(); }))),
        h('div', { class: 'slbox' }, sl('poste', 'lampada'), sl('lixeira', 'lixeira'), sl('banco', 'banco'))];
      hint = 'Arraste para pintar o caminho. Postes, lixeiras e bancos são espalhados sozinhos ao longo do trecho novo, nas bordas ou na calçada. Arraste de novo sobre um caminho existente para acrescentar mobiliário. Lanchonetes e mesas ganham uma lixeira de brinde.';
    }
    else if (this.cat === 'relevo') { body = [h('div', { class: 'items' }, ...[['subir', '▲ Subir'], ['baixar', '▼ Baixar'], ['suavizar', '≈ Suavizar'], ['nivelar', '▬ Nivelar']].map(([k, n]) => item((o.relevo || 'subir') === k, n, `R$ ${SCULPT_COST} por pincelada`, set('relevo', k))))]; hint = 'Arraste para moldar colinas e vales. Baixar dentro da água deixa o lago mais fundo (elefantes gostam de água funda para o banho). Nivelar usa a altura de onde você começou. Caminhos só aceitam rampas suaves.'; }
    else if (this.cat === 'terreno') { body = [h('div', { class: 'items' }, ...Object.entries(C.terrains).filter(([, t]) => !t.caminho).map(([k, t]) => item(o.terrain === k, t.nome, `R$ ${t.custo}/bloco`, set('terrain', k))))]; hint = 'Arraste para pintar o terreno. Dentro dos habitats, siga o terreno do bioma.'; }
    else if (this.cat === 'planta') { body = [h('div', { class: 'items' }, ...Object.entries(C.plants).map(([k, p]) => item(o.plant === k, p.nome, `${C.biomes[p.bioma].nome} · R$ ${p.custo}${p.alta ? ' · alta' : ''}`, set('plant', k))))]; hint = 'Toque ou arraste para plantar. Cada espécie precisa de plantas do seu bioma.'; }
    else if (this.cat === 'inst') { body = [h('div', { class: 'items' }, ...Object.entries(C.facilities).filter(([, d]) => !d.fixo).map(([k, d]) => item(o.fac === k, d.nome, `R$ ${d.custo.toLocaleString('pt-BR')} · ${d.w}x${d.h}`, set('fac', k))))]; hint = (C.facilities[o.fac]?.zona === 'lote' ? 'Toque nos lotes do outro lado da rua da frente (abaixo do portão).' : 'Toque no mapa para posicionar. Precisa ficar ao lado de um caminho (exceto o centro de cuidados); a entrada vira sozinha para o caminho. A área de mesas precisa ficar perto de uma lanchonete.') + (C.facilities[o.fac]?.desc ? ' ' + C.facilities[o.fac].desc : ''); }
    else if (this.cat === 'animal') { body = [h('div', { class: 'items' }, ...Object.entries(C.species).map(([k, a]) => item(o.sp === k, a.nome, PG.liberada(s, k) ? `R$ ${a.custo.toLocaleString('pt-BR')} · ${C.biomes[a.bioma].nome}` : 'trancado', set('sp', k), this.retLock(k, 30))))];
      if (!PG.liberada(s, o.sp)) body.push(this.lockBox(o.sp));
      body.push(bt('livro', `Ver ${C.species[o.sp].nome} na Zoopédia`, () => this.openZoopedia(o.sp), 'sec sm', false, { style: 'margin-top:6px' }));
      const S = C.species[o.sp]; hint = `Toque dentro de um habitat para comprar. ${S.nome}: ${S.dieta}, grupo de ${S.social.min} a ${S.social.max}, ${S.espaco} blocos por animal, barreira mín. ${S.barreira.altura} m / res. ${S.barreira.resistencia}${S.agua ? `, ${S.agua} blocos de água` : ''}.`; }
    else if (this.cat === 'demolir') {
      const dm = o.demMode || 'bloco';
      body = [h('div', { class: 'items' }, ...[['bloco', 'dinamite', 'Bloco', '1 coisa por toque'], ['recinto', 'cercaC', 'Recinto', 'o recinto inteiro'], ['predio', 'loja', 'Prédio', 'o prédio inteiro'], ['area', 'ampliar', 'Área', 'arraste um retângulo']].map(([k, ic, n, sub]) => item(dm === k, n, sub, () => { o.demMode = k; this.hideConfirm(); this.g.world.hidePreview(); this.renderDrawer(); }, ic)))];
      hint = dm === 'bloco' ? 'Toque no que quer remover (um bloco por vez). Prédios e enfeites devolvem 50%, recintos 30%, obras 100%.'
        : dm === 'recinto' ? 'Toque em um recinto: sai inteiro (cerca, tocas e plantas de dentro). Os animais mudam de caminhão para outro recinto que combine; quem não couber é vendido. O caminho em volta fica.'
        : dm === 'predio' ? 'Toque em um prédio (lanchonete, banheiro, loja, clínica…): sai inteiro e devolve 50%. Prédio em obra é cancelado e devolve tudo.'
        : 'Arraste um retângulo: saem plantas, caminho, enfeites e prédios dentro dele (em vermelho). Recinto só sai se estiver inteiro dentro.';
    }
    this.el.drawer.replaceChildren(
      h('div', { class: 'tabs tabs-cat' }, ...cats.map(([k, ic, n]) => h('button', { class: this.cat === k ? 'on' : '', onclick: () => { this.cat = k; this.tool = k; this.hideConfirm(); this.g.world.hidePreview(); this.renderDrawer(); } }, icon(ic, 18), n)),
        h('button', { onclick: () => this.toggleBuild(false) }, icon('ok', 18), 'Concluir')),
      ...body, h('div', { class: 'hint' }, hint));
  }
  // 1.8.3: construção rápida: prévia fixa no lugar do toque, com Girar e Construir
  showQuick() {
    const s = this.s, C = content(s), q = this.quick; if (!q) return;
    const p = planoRapido(s, q.sp, q.tx, q.ty, { dims: q.dims, folga: q.folga, lago: q.lago });
    this.g.world.hidePreview();
    const r = p.rect;
    if (r) {
      const cells = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (inMap(x, y)) cells.push(idx(x, y));
      this.g.world.showCells(cells, p.ok ? '#4caf50' : '#e53935', 0.6);
      if (p.anel) this.g.world.showCells2([...p.anel, ...(p.ligacao?.tiles || [])].filter(([x, y]) => inMap(x, y)).map(([x, y]) => idx(x, y)), '#f3e3b5', 0.3);
    }
    if (!p.ok && !p.semDinheiro) { this.toast(p.msg, 'ruim'); if (!r) this.hideConfirm(); if (q.dims) { q.dims = null; } return; }
    q.dims = p.dims; this.quickPlan = p;
    const S = C.species[q.sp], N = p.nec, cap = Math.min(N.max, Math.floor(((r.w * r.h - N.agua) + 0.5 * N.agua) / (S.espaco || 10)));
    const nomeN = n => n === 1 ? S.nome.toLowerCase() : nomePlural(s, q.sp).toLowerCase();
    const txt = h('span', { style: 'display:flex;gap:8px;align-items:center' }, mini(s, q.sp, 40), h('span', {}, h('b', {}, `${N.min} ${nomeN(N.min)}`), ` · cabe até ${Math.max(N.min, cap)} · `, h('b', {}, money(p.total)),
      h('small', { style: 'display:block;opacity:.75' }, `Recinto ${money(p.custos.recinto)} + animais ${money(p.custos.animais)} + caminho e enfeites ${money(p.custos.caminho)}${p.semLigacao ? ' · caminho sem ligação com a entrada' : ''}`),
      h('small', { class: 'conf-ic', style: 'opacity:.75' }, icon('obra', 15), `Obra de ${minObra(p.dur || OB.duracaoHab(r.w * r.h))}${p.lago ? ' (com lago)' : ''}: os animais chegam de caminhão quando ficar pronta.`)));
    const btn = (lab, cls, fn, ic) => h('button', { class: 'btn sm ' + cls, onclick: fn }, ic ? icon(ic, 18) : null, lab);
    const fim = () => { this.quick = null; this.quickPlan = null; this.hideConfirm(); this.g.world.hidePreview(); };
    const construir = folga => () => {
      this.g.snapshot('recinto rápido');
      const b = construirRapido(s, q.sp, q.tx, q.ty, { dims: folga ? q.dims : null, folga, obra: true, lago: q.lago });
      fim();
      if (!b.ok) return this.toast(b.msg, 'ruim');
      const n = b.animais.length + (b.aCaminho?.length || 0);
      sound.cash(); this.toast(b.obra ? `🚧 Mãos à obra! ${b.hab.name} fica pronto em ${minObra(b.obra.dur)} e ${n} ${nomeN(n)} já ${n === 1 ? 'está' : 'estão'} a caminho.` : `${b.hab.name} pronto! ${n} ${nomeN(n)} ${n === 1 ? 'chegou' : 'chegaram'}.`, 'bom');
      if (b.obra) this.select('hab', b.hab.id);
    };
    // 1.8.3b: lago de enfeite para quem não precisa de água (raso, um pouco mais caro e com mais tempo de obra)
    const lagoBt = p.podeLago ? btn(q.lago ? 'Com lago ✓' : 'Com lago', q.lago ? '' : 'sec', () => { q.lago = !q.lago; q.dims = null; this.showQuick(); }, 'agua') : null;
    const bts = p.ok ? [lagoBt, q.dims[0] !== q.dims[1] ? btn('Girar', 'sec', () => { q.dims = [q.dims[1], q.dims[0]]; this.showQuick(); }, 'reciclar') : null, btn('Construir', '', construir(true), 'ok')]
      : [lagoBt, p.menor ? btn(`Só ${N.min}: ${money(p.menor.total)}`, '', construir(false)) : h('span', { class: 'neg' }, 'Falta dinheiro')];
    this.el.confirm.replaceChildren(txt, ...bts.filter(Boolean), btn('', 'sec', fim, 'x'));
    this.el.confirm.classList.remove('hidden');
  }
  toolWantsDrag() { return ['caminho', 'terreno', 'planta', 'relevo'].includes(this.tool) || (this.tool === 'habitat' && !['mover', 'toca', 'rapido'].includes(this.opts.habMode || 'novo')) || (this.tool === 'demolir' && this.opts.demMode === 'area'); }
  tileAt(cx, cy) { const p = this.g.world.groundAt(cx, cy); if (!p) return null; const t = worldToTile(p.x, p.z); return inMap(t.tx, t.ty) ? t : null; }
  finishPath() {
    const tiles = this.strokeTiles || []; this.strokeTiles = [];
    if (this.tool !== 'caminho' || !tiles.length) return;
    const r = distributeFurniture(this.s, tiles, this.opts.furn), n = r.placed, tot = n.poste + n.lixeira + n.banco;
    if (tot) { sound.cash(); this.toast(`Mobiliário colocado: ${n.poste} poste(s), ${n.lixeira} lixeira(s), ${n.banco} banco(s) · R$ ${r.cost.toLocaleString('pt-BR')}.`, 'bom'); }
    if (r.semDinheiro) this.toast('O dinheiro acabou antes de colocar todo o mobiliário.', 'ruim');
  }
  toolDragStart(cx, cy) { this.strokeTiles = []; this.hideConfirm(); this.demArea = null; if (this.tool !== 'habitat' && this.tool !== 'demolir') this.g.snapshot(TOOL_NOME[this.tool]); this.dragA = this.tileAt(cx, cy); this.painted = new Set(); this.toolDrag(cx, cy); }
  toolDrag(cx, cy) {
    const t = this.tileAt(cx, cy); if (!t || !this.dragA) return; const s = this.s;
    if (this.tool === 'demolir') { // 1.8.3b: área: prévia vermelha do que sai
      const A = this.dragA; if (this.demArea && this.demArea.x1 === t.tx && this.demArea.y1 === t.ty) return;
      this.demArea = { modo: 'area', x0: A.tx, y0: A.ty, x1: t.tx, y1: t.ty };
      const P = planoDemolir(s, this.demArea); this.mostraDemolir(P, true); return;
    }
    if (this.tool === 'habitat') {
      const mode = this.opts.habMode || 'novo', A = this.dragA; this.dragB = t;
      const c = mode === 'ampliar' ? checkExpand(s, A.tx, A.ty, t.tx, t.ty) : mode === 'recortar' ? checkShrink(s, A.tx, A.ty, t.tx, t.ty) : checkHabitat(s, A.tx, A.ty, t.tx, t.ty, this.opts.fence);
      this.g.world.hidePreview();
      if (c.cells?.length) this.g.world.showCells(c.cells, !c.ok ? '#e53935' : mode === 'recortar' ? '#ff9800' : '#4caf50', 0.6);
      else { const r = c.rect; this.g.world.showPreview(r.x, r.y, r.w, r.h, false, 0.3); }
      this.dragMsg = c; return;
    }
    const k = t.tx + ',' + t.ty; if (this.painted.has(k)) return; this.painted.add(k);
    let r;
    if (this.tool === 'caminho') { r = paintTerrain(s, t.tx, t.ty, this.opts.pathType || 'p'); if (r.ok) (this.strokeTiles ||= []).push([t.tx, t.ty]); }
    else if (this.tool === 'terreno') r = paintTerrain(s, t.tx, t.ty, this.opts.terrain);
    else if (this.tool === 'planta') r = placePlant(s, t.tx, t.ty, this.opts.plant);
    else if (this.tool === 'relevo') { if (this.painted.size === 1) { const w = tileToWorld(t.tx, t.ty); this.levelBase = heightAt(s, w.x, w.z); } r = sculpt(s, t.tx, t.ty, this.opts.relevo || 'subir', this.levelBase); setTimeout(() => this.painted.delete(k), 120); }
    this.g.world.showPreview(t.tx, t.ty, 1, 1, r?.ok, 0.15);
    if (r && !r.ok && r.msg && this.lastMsg !== r.msg) { this.lastMsg = r.msg; this.toast(r.msg, 'ruim'); }
  }
  toolDragEnd() {
    this.lastMsg = null;
    if (this.tool === 'demolir') { const a = this.demArea; this.demArea = null; if (a) this.confirmaDemolir(a); return; }
    if (this.tool === 'habitat' && this.dragMsg) {
      const c = this.dragMsg, A = this.dragA, B = this.dragB; this.dragMsg = null;
      if (!c.ok) { this.toast(c.msg, 'ruim'); this.g.world.hidePreview(); return; }
      const C = content(this.s), mode = this.opts.habMode || 'novo';
      if (mode !== 'novo') {
        this.askConfirm(c.msg, () => {
          this.g.snapshot(mode === 'ampliar' ? 'ampliação' : 'recorte');
          const r = mode === 'ampliar' ? expandHabitat(this.s, A.tx, A.ty, B.tx, B.ty, { obra: true }) : shrinkHabitat(this.s, A.tx, A.ty, B.tx, B.ty);
          if (!r.ok) this.toast(r.msg, 'ruim'); else { if (mode === 'ampliar') sound.cash(); this.toast(mode === 'ampliar' ? (r.obra ? `🚧 Ampliação em obra: fica pronta em ${minObra(r.obra.dur)}. Os animais continuam no recinto e ganham o espaço no fim.` : 'Habitat ampliado! A cerca foi refeita no novo contorno.') : 'Habitat recortado.', 'bom'); }
          this.g.world.hidePreview();
        }, () => this.g.world.hidePreview());
        return;
      }
      this.askConfirm(`${C.biomes[this.opts.biome].nome} · ${c.cells.length} blocos · ${C.fences[this.opts.fence].nome} · ${c.msg} · 🚧 obra de ${minObra(OB.duracaoHab(c.cells.length))}`, () => {
        this.g.snapshot('habitat');
        const r = placeHabitat(this.s, A.tx, A.ty, B.tx, B.ty, this.opts.biome, this.opts.fence, { obra: true });
        if (!r.ok) this.toast(r.msg, 'ruim'); else { sound.cash(); this.cat = 'planta'; this.tool = 'planta'; this.opts.plant = C.biomes[this.opts.biome].plantas[0]; this.renderDrawer(); this.toast(r.obra ? `🚧 Obra começou: fica pronta em ${minObra(r.obra.dur)}. Já dá para pôr plantas e comprar animais (eles esperam a caminho).` : 'Habitat pronto! Agora coloque plantas do bioma e depois compre animais.', 'bom'); }
        this.g.world.hidePreview();
      }, () => this.g.world.hidePreview());
      return;
    }
    this.finishPath();
    setTimeout(() => this.g.world.hidePreview(), 300);
  }
  toolCancel() { this.dragMsg = null; this.g.world.hidePreview(); }
  tap(cx, cy) {
    const s = this.s, C = content(s);
    if (this.tool) {
      const t = this.tileAt(cx, cy); if (!t) return;
      if (['caminho', 'terreno', 'planta', 'relevo'].includes(this.tool)) { this.g.snapshot(TOOL_NOME[this.tool]); this.dragA = t; this.painted = new Set(); this.strokeTiles = []; this.toolDrag(cx, cy); this.finishPath(); setTimeout(() => this.g.world.hidePreview(), 300); return; }
      if (this.tool === 'habitat' && this.opts.habMode === 'rapido') { this.quick = { sp: this.opts.qsp, tx: t.tx, ty: t.ty, dims: null, folga: true, lago: !!(this.quick?.lago && this.quick.sp === this.opts.qsp) }; this.showQuick(); return; }
      if (this.tool === 'habitat' && this.opts.habMode === 'mover') {
        if (!this.moveSel) {
          const m = movableAt(s, t.tx, t.ty);
          if (!m) { this.toast('Toque em uma planta, no comedouro, no bebedouro ou em uma toca.', 'ruim'); return; }
          this.moveSel = m; if (m.kind === 'toca') this.g.world.showPreview(m.toca.tx, m.toca.ty, 2, 2, true, 3.8); else this.g.world.showPreview(t.tx, t.ty, 1, 1, true, 1.2); this.renderDrawer(); return;
        }
        this.g.snapshot('mudança de lugar'); const r = moveObject(s, this.moveSel, t.tx, t.ty);
        this.toast(r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) { this.moveSel = null; this.g.world.hidePreview(); this.renderDrawer(); }
        return;
      }
      if (this.tool === 'habitat' && this.opts.habMode === 'toca') {
        const c = checkToca(s, t.tx, t.ty), r = c.rect || { x: t.tx, y: t.ty, w: 2, h: 2 };
        this.g.world.showPreview(r.x, r.y, 2, 2, c.ok, 3.6);
        if (!c.ok) { this.toast(c.msg, 'ruim'); return; }
        const E = C.estruturas.toca, nome = E.modelos[modeloDoBioma(s, c.hab.biome)]?.nome || E.nome;
        this.askConfirm(`${nome} no ${c.hab.name} · ${c.msg}`, () => { this.g.snapshot('toca'); const p = placeToca(s, t.tx, t.ty, null, { obra: true }); this.toast(p.msg, p.ok ? 'bom' : 'ruim'); if (p.ok) sound.cash(); this.g.world.hidePreview(); }, () => this.g.world.hidePreview());
        return;
      }
      if (this.tool === 'habitat') { this.toast('Arraste para desenhar o habitat.', 'ruim'); return; }
      if (this.tool === 'inst') {
        const D = C.facilities[this.opts.fac], c = checkFacility(s, this.opts.fac, t.tx, t.ty);
        this.g.world.showPreview(t.tx, t.ty, D.w, D.h, c.ok, 1.5);
        if (!c.ok) { this.toast(c.msg, 'ruim'); return; }
        const dur = OB.duracaoFac(s, this.opts.fac);
        this.askConfirm(`${D.nome} · R$ ${D.custo.toLocaleString('pt-BR')}${dur ? ` · 🚧 obra de ${minObra(dur)}` : ''}`, () => { this.g.snapshot(D.nome.toLowerCase()); const r = placeFacility(s, this.opts.fac, t.tx, t.ty, { obra: true }); if (!r.ok) this.toast(r.msg, 'ruim'); else { sound.cash(); if (r.obra) this.toast(`🚧 Obra começou: ${D.nome} fica pronta em ${minObra(r.obra.dur)}.`, 'bom'); } this.g.world.hidePreview(); }, () => this.g.world.hidePreview());
        return;
      }
      if (this.tool === 'animal') { this.g.snapshot('compra de ' + C.species[this.opts.sp].nome.toLowerCase()); const r = buyAnimal(s, this.opts.sp, t.tx, t.ty); if (!r.ok) this.toast(r.msg, 'ruim'); else { sound.cash(); if (r.aCaminho) this.toast(`🚚 ${C.species[this.opts.sp].nome} a caminho: chega de caminhão quando a obra terminar.`, 'bom'); } return; }
      if (this.tool === 'demolir') {
        const dm = this.opts.demMode || 'bloco';
        if (dm === 'area') { this.toast('Arraste o dedo para marcar a área.', 'ruim'); return; }
        this.confirmaDemolir({ modo: dm, tx: t.tx, ty: t.ty });
        return;
      }
    }
    if (this.moving) {
      const t = this.tileAt(cx, cy), hid = t && s._occ.hab[idx(t.tx, t.ty)];
      if (!hid) { this.toast('Toque dentro do habitat de destino (ou em Cancelar).', 'ruim'); return; }
      this.chooseTransfer(this.moving, hid); return;
    }
    const e = this.g.world.pickEntity(cx, cy);
    if (e?.kind === 'toca') { const tc = tocaById(s, e.id), in1 = tc && ocupantes(s, tc).find(a => a.st === 'in_toca'); if (in1) this.select('animal', in1.id); else if (tc) this.select('hab', tc.hab); return; } // toca: mostra quem está dentro (ou o habitat)
    if (e?.kind === 'obra') { const o = OB.obraById(s, e.id); if (!o) return; if (o.hab && o.tipo !== 'fac') this.select('hab', o.hab); else this.select('obra', o.id); return; }
    if (e) { this.select(e.kind, e.id); return; }
    const t = this.tileAt(cx, cy);
    if (t && s._occ.hab[idx(t.tx, t.ty)]) { this.select('hab', s._occ.hab[idx(t.tx, t.ty)]); return; }
    this.closeSheet();
  }
  // 1.8.3b: prévia vermelha do que vai sair (água em azul) e confirmação com o que acontece com os animais e o lago
  mostraDemolir(P, area) {
    const w = this.g.world; w.hidePreview();
    if (P.rect && area) w.showPreview(P.rect.x, P.rect.y, P.rect.w, P.rect.h, false, 0.12);
    if (P.cells?.length) w.showCells(P.cells, '#e53935', 0.7);
    if (P.agua?.length) w.showCells2(P.agua, '#5ab4e8', 0.35);
  }
  confirmaDemolir(alvo) {
    const s = this.s, C = content(s), P = planoDemolir(s, alvo);
    this.mostraDemolir(P, alvo.modo === 'area');
    const fim = () => { this.hideConfirm(); this.g.world.hidePreview(); };
    if (!P.ok) { this.toast(P.msg, 'ruim'); setTimeout(fim, alvo.modo === 'area' ? 900 : 400); return; }
    const vai = (op, rot) => { this.closeModal(); this.hideConfirm(); this.g.snapshot(rot || 'demolição'); const r = executarDemolir(s, alvo, op); this.g.world.hidePreview();
      this.toast(r.msg || (r.ok ? 'Removido.' : 'Nada aqui.'), r.ok ? 'bom' : 'ruim'); if (r.ok && (r.volta || r.obra)) sound.cash(); this.renderSheet(); };
    const n = P.agua.length, aterro = `Aterrar e nivelar · ${money(P.custoAterro)} · ${minObra(P.durAterro)}`;
    // bloco de água solto
    if (P.soAgua) {
      const um = `Aterrar este bloco · ${money(OB.custoAterro(1))} · ${minObra(OB.duracaoAterro(1))}`;
      this.showModal(() => h('div', {}, topoModal('Lago', 'agua', 'gerencia'), h('p', {}, n > 1 ? `Este lago tem ${n} blocos de água. O que fazer?` : 'Um bloco de água. O que fazer?'),
        h('div', { class: 'muted' }, 'Aterrar vira chão plano e liso (terraplanagem, com tapume por alguns minutos).'),
        h('button', { class: 'btn sec', style: 'display:flex;width:100%;margin:8px 0', onclick: () => { this.closeModal(); fim(); } }, icon('agua', 20), 'Manter o lago (grátis)'),
        h('button', { class: 'btn', style: 'display:flex;width:100%;margin:8px 0', disabled: s.money < OB.custoAterro(1) || null, onclick: () => vai({ aterrar: true }, 'aterro') }, icon('caminhao', 20), um),
        n > 1 ? h('button', { class: 'btn', style: 'display:flex;width:100%;margin:8px 0', disabled: s.money < P.custoAterro || null, onclick: () => vai({ aterrar: true, lagoTodo: true }, 'aterro') }, icon('caminhao', 20), `Aterrar o lago todo (${n} blocos) · ${money(P.custoAterro)} · ${minObra(P.durAterro)}`) : null));
      this._demPrev = true;
      return;
    }
    const R = resumoPlano(s, P);
    if (P.simples) { this.askConfirm(`Demolir: ${P.simples.nome || 'o que está aqui'}${P.simples.volta ? ` · volta ${money(P.simples.volta)}` : ''}`, () => vai({}), fim); return; }
    const precisaModal = P.mudar.length || P.vender.length || n || P.recintos.some(r => r.aCaminho);
    if (!precisaModal) { this.askConfirm(`🧨 Sai: ${R.sai.join(', ')} · volta ${money(P.volta)}${P.avisos.length ? ' · ' + P.avisos.join(' ') : ''}`, () => vai({}), fim); return; }
    const linha = (ic, txt, cls) => h('div', { class: 'row' }, h('span', { class: cls || '' }, ic + ' ' + txt));
    this.showModal(() => h('div', {}, topoModal('Demolir', 'dinamite', 'alerta'),
      fig('', h('b', {}, icon('dinamite', 20), 'Vai sair'), ...R.sai.map(x => linha('•', x))),
      R.mudar.length ? fig('', h('b', {}, icon('caminhao', 20), 'Mudam de recinto (na hora, de caminhão)'), ...R.mudar.map(x => linha('•', x))) : null,
      R.vender.length ? fig('aviso', h('b', {}, icon('coin', 20), 'Sem vaga em outro recinto: vendidos (40%)'), ...R.vender.map(x => linha('•', x))) : null,
      P.recintos.some(r => r.aCaminho) ? h('div', { class: 'muted conf-ic' }, icon('caminhao', 18), 'Os animais que estavam a caminho voltam e o dinheiro é devolvido.') : null,
      P.avisos.length ? h('div', { class: 'muted' }, P.avisos.join(' ')) : null,
      h('div', { class: 'row' }, h('b', {}, 'Volta para o caixa'), h('b', { class: 'pos' }, money(P.volta))),
      n ? dica('agua', `E o lago (${n} ${n === 1 ? 'bloco' : 'blocos'} de água)?`, h('div', { class: 'muted' }, 'Manter deixa a água como está. Aterrar faz a terraplanagem: vira chão plano e liso, com tapume por alguns minutos.')) : null,
      ...(n ? [h('button', { class: 'btn sec', style: 'display:flex;width:100%;margin:8px 0', onclick: () => vai({ aterrar: false }) }, icon('agua', 20), 'Manter o lago (grátis)'),
        h('button', { class: 'btn', style: 'display:flex;width:100%;margin:8px 0', disabled: s.money + P.volta < P.custoAterro || null, onclick: () => vai({ aterrar: true }) }, icon('caminhao', 20), aterro)]
        : [h('button', { class: 'btn red', style: 'display:flex;width:100%;margin:8px 0', onclick: () => vai({}) }, icon('dinamite', 20), 'Demolir')]),
      h('button', { class: 'btn sec', style: 'display:flex;width:100%;margin:4px 0', onclick: () => { this.closeModal(); fim(); } }, 'Cancelar')));
    this._demPrev = true;
  }
  habSuggestions(hb) {
    const s = this.s, C = content(s), out = [], an = s.animals.filter(a => a.hab === hb.id && !a.escaped && C.species[a.sp]);
    const send = (type, target, titulo) => () => this.chooseStaff(titulo, type, target);
    const tool = (cat, o) => () => { Object.assign(this.opts, o || {}); this.cat = cat; this.toggleBuild(true); const c = tileToWorld(hb.x + (hb.w >> 1), hb.y + (hb.h >> 1)); this.g.controls.centerOn(c.x, c.z, Math.max(30, this.g.controls.cam.dist * 0.6)); };
    const move = sp => () => { const a = an.find(x => x.sp === sp) || an[0]; if (a) this.startMove(a.id); };
    if (hb.breaches?.length) out.push([`🧱 Cerca rompida em ${hb.breaches.length} ponto(s). Animais podem fugir!`, 'Enviar segurança', send('repair', hb.id, 'Consertar a cerca'), 1]);
    else if (hb.fenceHp < 0.7) out.push([`🚧 Cerca com ${pct(hb.fenceHp)} de condição.`, 'Enviar segurança', send('repair', hb.id, 'Consertar a cerca'), hb.fenceHp < 0.35]);
    if (hb.gateOpen) out.push(['🚪 Portão aberto!', 'Enviar alguém', send('close', hb.id, 'Fechar o portão'), 1]);
    for (const a of an.filter(x => x.sick)) { const T = tratamento(s, a); out.push(T.ok || T.modo === 'dardo' ? [`🩺 ${a.name} está doente${T.modo === 'internar' ? ' (grave: internação)' : ''}.`, 'Enviar veterinário', send('treat', a.id, `Tratar ${a.name}`), 1] : [`🏥 ${a.name} está em estado grave e ${T.semClinica ? 'não há Clínica veterinária' : 'as clínicas estão cheias'}.`, 'Construir clínica', () => { this.closeSheet(); this.opts.fac = 'clinica'; this.cat = 'inst'; this.toggleBuild(true); }, 1]); }
    if (an.length && hb.food < 0.5) out.push([`🍖 Comedouro com ${pct(hb.food)}.`, 'Enviar tratador', send('feed', hb.id, 'Alimentar'), hb.food < 0.15]);
    if (an.length && hb.waterLvl < 0.5) out.push([`💧 Bebedouro com ${pct(hb.waterLvl)}.`, 'Enviar tratador', send('water', hb.id, 'Repor água'), hb.waterLvl < 0.15]);
    if ((hb.dirt || []).length >= 3) out.push([`🧹 ${hb.dirt.length} itens de sujeira (fezes e restos de comida).`, 'Enviar tratador', send('clean', hb.id, 'Limpar o habitat'), hb.clean < 0.4]);
    if (!an.length) out.push(['🐾 Habitat vazio.', 'Comprar animais', tool('animal'), 0]);
    const I = habInfo(s, hb);
    for (const sp of [...new Set(an.map(a => a.sp))]) {
      const S = C.species[sp], P = suitability(s, hb, sp).parts, n = an.filter(a => a.sp === sp).length, nome = S.nome;
      if (P.bioma < 0.95) out.push([`🌍 ${nome} vive em ${C.biomes[S.bioma].nome.toLowerCase()}, não em ${C.biomes[hb.biome].nome.toLowerCase()}.`, 'Transferir', move(sp), 1]);
      if (P.espaco < 0.95) { let need = 0; for (const [k, c] of Object.entries(I.count)) need += c * (C.species[k]?.espaco || 10); out.push([`📏 Pouco espaço: precisa de ~${need} blocos de chão, tem ${Math.round(I.land + 0.5 * I.water)}.`, 'Transferir um', move(sp), P.espaco < 0.6]); }
      if (P.terreno < 0.95) { const pref = C.biomes[S.bioma].terreno; let best = null, gap = 0; for (const [t, p] of Object.entries(pref)) { const g = p - (I.terr[t] || 0) / Math.max(1, I.land); if (g > gap) { gap = g; best = t; } }
        if (best) out.push([`🎨 Falta ${C.terrains[best].nome.toLowerCase()} (ideal ${pct(pref[best])} do chão).`, 'Pintar terreno', tool('terreno', { terrain: best }), 0]); }
      if (P.plantas < 0.95) { const have = S.plantasAltas ? (I.tall[S.bioma] || 0) : (I.plants[S.bioma] || 0), plant = Object.entries(C.plants).find(([, v]) => v.bioma === S.bioma && (!S.plantasAltas || v.alta))?.[0];
        if (plant) out.push([`🌳 Faltam ${S.plantas - have} planta(s) ${S.plantasAltas ? 'altas ' : ''}de ${C.biomes[S.bioma].nome.toLowerCase()}.`, 'Plantar', tool('planta', { plant }), 0]); }
      if (P.agua < 0.95) { if (S.agua && I.water < S.agua) out.push([`💧 ${nome} precisa de pelo menos ${S.agua} blocos de água.`, 'Criar lago', tool('terreno', { terrain: 'w' }), 0]);
        if (S.aguaFunda && I.deep < S.aguaFunda) out.push([`🌊 ${nome} quer ${S.aguaFunda} blocos de água funda para o banho.`, 'Aprofundar lago', tool('relevo', { relevo: 'baixar' }), 0]); }
      if (climber(S, an.find(a => a.sp === sp)) && !Object.values(I.tall).reduce((x, y) => x + y, 0)) out.push([`🐒 Sem árvore alta: ${nome.toLowerCase()} não tem onde subir nem dormir no alto.`, 'Plantar árvore', tool('planta', { plant: Object.entries(C.plants).find(([, v]) => v.bioma === hb.biome && v.alta)?.[0] || Object.entries(C.plants).find(([, v]) => v.alta)?.[0] }), 0]);
      if (S.rotina?.dormeEm === 'toca' && !tocasDe(s, hb.id).length && !out.some(o => o[4] === 'toca')) out.push([`🏠 Sem toca: ${nome.toLowerCase()} não tem abrigo para descansar e dormir (e, sem toca, o veterinário precisa sedá-los antes de cada serviço).`, 'Construir toca', tool('habitat', { habMode: 'toca' }), 0, 'toca']);
      if (P.cerca < 0.95) { const F = C.fences[hb.fence]; out.push([F.fosso ? `🏊 ${nome} sabe nadar: a ilha não segura 100%.` : `🧱 Barreira fraca para ${nome.toLowerCase()} (precisa ${S.barreira.altura} m de altura e resistência ${S.barreira.resistencia}; tem ${F.altura} m e ${F.resistencia}).`, 'Transferir', move(sp), 1]); }
      if (P.grupo < 0.95) out.push(n < S.social.min ? [`👥 Grupo pequeno: ${nome.toLowerCase()} vive em grupos de ${S.social.min} a ${S.social.max} (tem ${n}).`, 'Comprar mais', tool('animal', { sp }), 0] : [`👥 Grupo grande demais (máx. ${S.social.max}).`, 'Transferir um', move(sp), 0]);
      if (P.convivencia < 0.95) out.push([`⚠ Há um predador junto: ${nome.toLowerCase()} fica estressado.`, 'Transferir', move(sp), 1]);
    }
    return out;
  }
  chooseStaff(titulo, type, target) {
    const s = this.s, C = content(s), roles = ORDER_ROLES[type];
    const ref = type === 'treat' ? s.animals.find(a => a.id === target) : (() => { const hb = habById(s, target); return hb ? tileToWorld(hb.gateOut[0], hb.gateOut[1]) : { x: 0, z: 0 }; })();
    const list = s.staff.filter(x => roles.includes(x.role)).map(x => ({ x, d: Math.hypot(x.x - ref.x, x.z - ref.z) })).sort((a, b) => (a.x.task?.alertId ? 1 : 0) - (b.x.task?.alertId ? 1 : 0) || a.d - b.d);
    const nomes = roles.map(r => C.roles[r].nome.toLowerCase()).join(' ou ');
    const IC = { repair: 'chave', close: 'porta', treat: 'saude', feed: 'comida', water: 'agua', clean: 'limpeza' };
    this.showModal(() => h('div', {}, topoModal(titulo, IC[type] || 'team', 'equipe'), secao('team', 'Quem enviar?'),
      list.length ? list.map(({ x, d }) => fig('', h('div', { class: 'top' }, h('div', { style: 'display:flex;gap:9px;align-items:center;min-width:0' }, av(x, 46), h('div', { style: 'min-width:0' }, h('b', {}, x.name), h('div', { class: 'muted' }, C.roles[x.role].nome), h('div', { class: 'muted' }, `${x.fora ? 'em casa' : Math.round(d) + ' m'} · energia ${pct(x.energy)} · ${situacao(s, x, taskName)}${!emServico(s, x) || x.fora ? ' · hora extra' : ''}`))),
        h('button', { class: 'btn sm', onclick: () => { const r = orderTask(s, x.id, type, target); this.closeModal(); this.toast(r.ok ? `${x.name} já está indo!` : r.msg, r.ok ? 'bom' : 'ruim'); } }, 'Enviar'))))
        : vazio('equipe', 'Ninguém para isso', `Contrate um ${nomes} em Equipe > Currículos.`)));
  }
  showMonth(r) {
    if (!r) return; const L = { multas: ['prancheta', 'Multas'], comida: ['comida', 'Comida e remédios'], construcao: ['obra', 'Construção'], animais: ['pata', 'Compra de animais'], manutencao: ['chave', 'Consertos'], salarios: ['pessoa', 'Salários'], treinamento: ['capelo', 'Cursos e entrevistas'], reformas: ['martelo', 'Reformas'], licencas: ['cadeado', 'Licenças de espécies'] };
    const FIX = ['salarios', 'parque', 'encargos', 'impostos'];
    const linha = (ic, txt, val, cls) => h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon(ic, 20), txt), h('b', { class: cls }, val));
    this.showModal(() => h('div', {}, topoModal(`Fechamento do mês ${r.mes}`, 'grafico', 'gerencia'),
      tiles([tile('entra', '+' + money(r.receitas), 'receitas'), tile('sai', money(r.receitas - r.saldo), 'gastos'), tile(r.saldo >= 0 ? 'coin' : 'warn', money(r.saldo), 'saldo do mês')]),
      fig('', h('b', {}, icon('entra', 20), 'Receitas'), h('div', { class: 'muted' }, 'Ingressos, lanches, loja, estacionamento e metas'), h('div', { class: 'row' }, 'Total', h('b', { class: 'pos' }, '+' + money(r.receitas)))),
      fig('', h('b', {}, icon('sai', 20), 'Gastos'), ...Object.entries(r.cat).filter(([k, v]) => v > 0 && !FIX.includes(k) && !(r.impostos == null && k === 'manutencao' && v === r.manutencao)).map(([k, v]) => linha(L[k]?.[0] || 'coin', L[k]?.[1] || k, '−' + money(v), 'neg')),
        linha('pessoa', 'Salários do mês', '−' + money(r.salarios), 'neg'), r.encargos != null ? linha('pessoa', 'Encargos (INSS, FGTS, férias, 13º)', '−' + money(r.encargos), 'neg') : null, linha('chave', 'Manutenção dos prédios', '−' + money(r.manutencao), 'neg'),
        r.parque != null ? linha('arvore', 'Manutenção do parque', '−' + money(r.parque), 'neg') : null, r.impostos != null ? linha('calculadora', `Impostos (${Math.round((r.tributavel ? r.impostos / r.tributavel : 0) * 100)}% da receita)`, '−' + money(r.impostos), 'neg') : null),
      h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('people', 20), 'Visitantes no mês'), h('b', {}, r.visitantes)), h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('coin', 20), 'Caixa após o fechamento'), h('b', {}, money(r.caixa))),
      dica('calendario', 'Previsão do próximo mês', h('div', { class: 'row' }, 'Receitas', h('span', {}, money(r.previsao.receitas))), h('div', { class: 'row' }, 'Consumo (comida, remédios, consertos)', h('span', {}, money(r.previsao.consumo))), h('div', { class: 'row' }, r.impostos != null ? 'Salários, encargos, manutenção e impostos' : 'Salários e manutenção', h('span', {}, money(r.previsao.fixos))),
        h('div', { class: 'row' }, h('b', {}, 'Saldo previsto'), h('b', { class: r.previsao.saldo >= 0 ? 'pos' : 'neg' }, money(r.previsao.saldo)))),
      h('button', { class: 'btn', style: 'margin-top:10px;width:100%', onclick: () => this.closeModal() }, 'Continuar')));
  }
  startMove(id) {
    const a = this.s.animals.find(x => x.id === id); if (!a) return;
    if (a.escaped) return this.toast('O animal está solto. Recapture-o primeiro.', 'ruim');
    this.closeSheet(); this.moving = id;
    this.askConfirm(`Mover ${a.name}: toque no habitat de destino.`, () => {}, () => {});
    this.el.confirm.querySelector('.btn').remove(); this.el.confirm.querySelector('.btn').onclick = () => { this.moving = null; this.hideConfirm(); };
  }
  chooseTransfer(animalId, habId) {
    const s = this.s, a = s.animals.find(x => x.id === animalId), d = habById(s, habId), C = content(s);
    this.moving = null; this.hideConfirm();
    if (!a || !d) return; if (a.hab === d.id) return this.toast('O animal já está nesse habitat.', 'ruim');
    const su = suitability(s, d, a.sp), p = { x: a.x, z: a.z };
    const st = s.staff.filter(x => TRANSFER_ROLES.includes(x.role)).map(x => ({ x, d: Math.hypot(x.x - p.x, x.z - p.z) })).sort((u, v) => (u.x.task?.alertId ? 1 : 0) - (v.x.task?.alertId ? 1 : 0) || u.d - v.d);
    this.showModal(() => h('div', {}, topoModal(`Transferir ${a.name}`, 'caminhao', 'recinto'),
      h('div', { class: 'ftopo', style: 'padding-right:0' }, polaroid(ret(s, a.sp, a.sex, 92), C.species[a.sp].nome, -3), h('div', { class: 'info' }, fita(COR.recinto, icon('casa', 16), d.name), h('div', { class: 'muted' }, C.biomes[d.biome].nome), h('div', { class: 'humor' }, icon(su.total >= 0.6 ? 'ok' : 'warn', 22), `Adequação prevista: ${pct(su.total)}`))),
      su.total < 0.6 ? fig('aviso', h('b', {}, icon('warn', 20), 'Atenção'), h('div', { class: 'muted' }, 'O destino não é bom para essa espécie. Veja o que falta tocando no habitat.')) : null,
      saibaMais(this, 'transf', 'A equipe aplica um dardo tranquilizante e leva o animal de veículo.', 'Ele mantém nome, idade e saúde, mas fica um pouco estressado com a mudança.'),
      secao('team', 'Quem faz a transferência?'),
      st.length ? st.map(({ x, d: dd }) => fig('', h('div', { class: 'top' }, h('div', { style: 'display:flex;gap:9px;align-items:center;min-width:0' }, av(x, 46), h('div', { style: 'min-width:0' }, h('b', {}, x.name), h('div', { class: 'muted' }, C.roles[x.role].nome), h('div', { class: 'muted' }, `${x.fora ? 'em casa' : Math.round(dd) + ' m'} · energia ${pct(x.energy)} · ${situacao(s, x, taskName)}${!emServico(s, x) || x.fora ? ' · hora extra' : ''}`))),
        h('button', { class: 'btn sm', onclick: () => { const r = orderTransfer(s, a.id, d.id, x.id); this.closeModal(); this.toast(r.ok ? `${x.name} vai levar ${a.name} para o novo lar.` : r.msg, r.ok ? 'bom' : 'ruim'); } }, 'Enviar'))))
        : vazio('equipe', 'Ninguém para levar', 'Contrate um tratador, segurança ou veterinário para fazer transferências.')));
  }
  askConfirm(text, yes, no) {
    this.el.confirm.replaceChildren(rico(text), h('button', { class: 'btn sm', onclick: () => { this.hideConfirm(); yes(); } }, 'Confirmar'), h('button', { class: 'btn sec sm', onclick: () => { this.hideConfirm(); no?.(); } }, 'Cancelar'));
    this.el.confirm.classList.remove('hidden');
  }
  hideConfirm() { this.el.confirm.classList.add('hidden'); }
  askChoice(title, opcoes) { // modal com vários botões: opcoes = [[rótulo, ação], ...]
    this.showModal(() => h('div', {}, topoModal('Google Drive', 'nuvem', 'gerencia'), h('p', {}, title), ...opcoes.map(([n, f], i) => h('button', { class: 'btn ' + (i ? 'sec' : ''), style: 'display:flex;width:100%;margin:6px 0', onclick: () => { this.closeModal(); f(); } }, rico(n)))));
  }
  askText(title, value, done, big) {
    const inp = h(big ? 'textarea' : 'input', { value: big ? null : value, style: 'width:100%;font-size:15px;padding:8px;border-radius:10px;border:0;margin:8px 0;' + (big ? 'height:140px' : '') });
    const box = h('div', {}, topoModal(semEmoji(title).length > 26 ? 'Escreva aqui' : semEmoji(title), 'lapis', 'menu'), semEmoji(title).length > 26 ? h('p', { style: 'margin:4px 2px' }, semEmoji(title)) : null, inp, h('button', { class: 'btn', onclick: () => { const v = inp.value.trim(); this.closeModal(); if (v) done(v); } }, 'OK'));
    this.showModal(() => box); setTimeout(() => inp.focus(), 50);
  }

  // ---------- painel de seleção ----------
  select(kind, id) { const sh = this.el.sheet, novo = sh.classList.contains('hidden'), outro = novo || this.sel?.kind !== kind || this.sel?.id !== id; this.sel = { kind, id }; sh.classList.remove('hidden'); this.renderSheet(); if (outro) sh.scrollTop = 0; if (novo) this.enter(sh); }
  enter(el) { el.classList.remove('pop-up'); void el.offsetWidth; el.classList.add('pop-up'); clearTimeout(el._et); el._et = setTimeout(() => el.classList.remove('pop-up'), 380); }
  closeSheet() { this.sel = null; this.el.sheet.classList.add('hidden'); this.g.world.hideSelection(); }
  renderSheet() {
    if (!this.sel || this.g.live) return;
    if (this.el.sheet.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
    const s = this.s, C = content(s), { kind, id } = this.sel; let body;
    const close = h('button', { class: 'close', onclick: () => this.closeSheet() }, icon('x', 16));
    if (kind === 'animal') {
      const a = s.animals.find(a => a.id === id); if (!a) return this.closeSheet(); const S = C.species[a.sp], hb = habById(s, a.hab);
      if (!S) { this.closeSheet(); return this.toast('Este animal é de uma expansão desinstalada: reinstale a DLC para vê-lo.', 'ruim'); }
      this.g.world.showSelection(a.x, a.z, S ? Math.max(0.8, (['elefante', 'hipopotamo', 'rinoceronte'].includes(a.sp) || (S.raio ?? 0) >= 1.1 ? 2 : 1.2)) : 1);
      const fi = a.internado ? s.facilities.find(f => f.id === a.internado) : null, faltam = fi ? Math.max(0, a.intAte - s.clock.min) : 0;
      const g = a.sex === 'M' ? 'o' : 'a', H = humorAnimal(a, g);
      const estado = fi ? 'Internad' + g : a.sedAte ? 'Sedad' + g : ST_NOME[a.st] || a.st;
      // dica: o que mais pesa agora; sem problema, uma curiosidade da Zoopédia
      const Z = ZOOPEDIA[a.sp] || {}, cur = Z.curiosidades || [];
      const prob = a.sick ? ['saude', 'Precisa do veterinário', a.surto ? 'É uma gripe que passa para os outros do recinto. Use a Quarentena.' : 'Responda pelo rádio ou toque no alerta no mapa.'] : a.inq ? ['warn', 'Está inquiet' + g, `Motivo: ${IMP.MOTIVOS[a.inq.m].txt}. Resolva pelo rádio para evitar uma fuga.`] : a.escaped ? ['warn', 'Está solt' + g + ' pelo parque', 'Mande a segurança ou o veterinário pelo alerta no mapa.']
        : a.hunger > 0.6 && hb ? ['comida', 'Está com fome', hb.food < 0.5 ? `O comedouro do ${hb.name} está em ${pct(hb.food)}. Um tratador resolve.` : 'O comedouro está cheio: daqui a pouco vai lá comer.'] : a.thirst > 0.6 && hb ? ['agua', 'Está com sede', hb.waterLvl < 0.5 ? `O bebedouro do ${hb.name} está em ${pct(hb.waterLvl)}. Um tratador resolve.` : 'O bebedouro está cheio: logo vai beber.']
        : a.stress > 0.55 ? ['estresse', 'Está estressad' + g, 'Veja as sugestões do recinto: espaço, grupo, plantas e vizinhos fazem diferença.'] : null;
      body = [h('div', { class: 'ftopo' }, polaroid(ret(s, a.sp, a.sex, 92), fi ? 'Clínica veterinária' : hb?.name || S.nome),
          h('div', { class: 'info' }, placa(a.name, null, 'animal', 'nome'), fita(COR.animal, icon(a.sex === 'M' ? 'macho' : 'femea', 16), `${S.nome} · ${a.sex === 'M' ? 'macho' : 'fêmea'} · ${Math.floor(a.age)} ${Math.floor(a.age) === 1 ? 'dia' : 'dias'}`),
            h('div', { class: 'humor' }, icon(H.ic, 24), h('span', {}, H.txt)))),
        h('div', { class: 'pills' }, pill(fi ? 'clinica' : a.sedAte ? 'sono' : 'relogio', estado), JEITOS[a.jeito] ? pill(JEITOS[a.jeito].ic, JEITOS[a.jeito].nome, 'sol') : null, fi ? pill('relogio', `alta em ${Math.floor(faltam / 1440) ? Math.floor(faltam / 1440) + ' d ' : ''}${Math.floor((faltam % 1440) / 60)} h`) : null,
          a.sick ? pill(a.surto ? 'virus' : 'saude', a.surto ? 'Gripe que passa' : a.health < 0.4 ? 'Doente (grave)' : 'Doente', 'ruim') : null, a.quar ? pill('clinica', 'Em quarentena', 'sol') : null, a.inq ? pill('warn', 'Inquiet' + g, 'ruim') : null, a.escaped ? pill('warn', 'Fugiu!', 'ruim') : null, FIL.ehFilhote(S, a) ? pill('mamadeira', FIL.FASE_NOME[FIL.faseDe(S, a)], 'bom') : null, a.gest ? pill('coracao', 'Grávida', 'bom') : null, a.resgatado ? pill('clinica', 'Resgatad' + g, 'sol') : null),
        this.familiaCard(a, S, g),
        tiles([['bemestar', 'Bem-estar', a.welfare], ['saude', 'Saúde', a.health], ['energia', 'Energia', a.energy], ['comida', 'Fome', a.hunger, 1], ['agua', 'Sede', a.thirst, 1], ['estresse', 'Estresse', a.stress, 1]].map(([ic, n, v, inv]) => tile(ic, pct(v), n, v, corBarra(v, inv)))),
        prob ? dica(prob[0], prob[1], h('div', { class: 'muted' }, prob[2]))
          : cur.length ? dica('lampada', 'Você sabia?', saibaMais(this, 'cur:' + a.sp, cur[0], cur.slice(1).join(' '))) : null,
        barraRb(a.sick && !a.internado && !a.escaped ? rb('clinica', 'Quarentena', () => this.quarentena(a.id), 'sol') : null, rb('casa', 'Recinto', () => { const x = hb || habById(s, a.habOrig); if (x) this.select('hab', x.id); }), rb('caminhao', 'Mover', () => this.startMove(a.id), 'verde'),
          rb('lapis', 'Nome', () => this.askText(`Novo nome para ${a.name}`, a.name, n => { a.name = n.slice(0, 24); this.renderSheet(); this.toast(`Agora se chama ${a.name}!`, 'bom'); })),
          rb('livro', 'Zoopédia', () => this.openZoopedia(a.sp)),
          rb('caminhao', 'Doar', () => this.askConfirm(`Doar ${a.name} a outro zoo? Você não recebe dinheiro, mas ganha ${Math.round(PED.PEDIDOS.consDoar * PG.pesoAmeaca(s, a.sp))} pontos de conservação.`, () => { this.g.snapshot('doação de ' + a.name); const r = PED.doarAnimal(s, a.id); this.toast(r.msg, r.ok ? 'conquista' : 'ruim'); if (r.ok) this.closeSheet(); }), 'verde'),
          rb('coin', 'Vender', () => this.askConfirm(`Vender ${a.name}? Você recebe 40% do valor (${money(Math.round(S.custo * 0.4))}).`, () => { this.g.snapshot('venda de ' + a.name); const r = sellAnimal(s, a.id); this.toast(r.ok ? `Tchau, ${a.name}! Vendid${g} por 40% do valor.` : r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) this.closeSheet(); }), 'red'))];
    } else if (kind === 'hab') {
      const hb = habById(s, id); if (!hb) return this.closeSheet(); const F = C.fences[hb.fence];
      const c = tileToWorld(hb.x + hb.w / 2 - 0.5, hb.y + hb.h / 2 - 0.5); this.g.world.showSelection(c.x, c.z, Math.max(hb.w, hb.h) * 0.75);
      const an = s.animals.filter(a => a.hab === hb.id), sps = [...new Set(an.map(a => a.sp))];
      const LBL = { bioma: 'Bioma', espaco: 'Espaço', terreno: 'Terreno', plantas: 'Plantas', agua: 'Água', cerca: 'Barreira', grupo: 'Grupo', convivencia: 'Convivência' };
      const nt = tocasDe(s, hb.id).length, per = V.perigosos(s, hb), presos = an.filter(a => a.preso).length, sed = an.filter(a => a.sedAte).length, nInt = s.animals.filter(a => a.habOrig === hb.id && a.internado).length;
      const obH = OB.obrasDoHab(s, hb.id).sort((a, b) => (a.tipo === 'hab' ? -1 : 0) - (b.tipo === 'hab' ? -1 : 0)), vem = OB.aCaminhoDe(s, hb.id);
      const spFoto = sps[0] || vem[0]?.sp, B = C.biomes[hb.biome], cb = RET.COR_BIOMA[hb.biome] || ['#e8f1f3', '#9cc8cf'];
      const foto = spFoto ? ret(s, spFoto, 'F', 92) : h('div', { class: 'pfoto', style: `background:radial-gradient(circle at 50% 40%,${cb[0]} 0 50%,${cb[1]} 100%)` }, icon('cercaC', 54));
      const visita = hb.obra ? null : fig('', h('div', { class: 'top' }, h('b', {}, icon('fantasma', 20), 'Visitar no AO VIVO'), h('span', { class: 'muted' }, `${nt} toca${nt === 1 ? '' : 's'}`)),
        saibaMais(this, 'visita', 'Entre pelo portão como observador: os animais não percebem você.', 'Bom para ver a equipe trabalhando e testar as cercas.'),
        per.length && s.settings.selvagem !== false ? h('div', { class: 'muted conf-ic', style: 'margin-top:4px' }, icon('warn', 16), `${per.length} animal(is) perigoso(s): antes de cada serviço a equipe recolhe nas tocas${nt ? '' : ' (não há toca: o veterinário seda)'}.`) : null,
        presos || sed ? h('div', { class: 'muted conf-ic' }, icon('cadeado', 16), `${presos ? presos + ' recolhido(s) nas tocas' : ''}${presos && sed ? ' · ' : ''}${sed ? sed + ' sedado(s)' : ''} enquanto a equipe trabalha.`) : null,
        nInt ? h('div', { class: 'muted conf-ic' }, icon('clinica', 16), `${nInt} internado(s) na clínica.`) : null);
      const sg = hb.obra ? [] : this.habSuggestions(hb);
      body = [h('div', { class: 'ftopo' }, polaroid(foto, B.nome, -3),
          h('div', { class: 'info' }, placa(hb.name, null, 'recinto', 'nome'), fita(COR.recinto, icon('cercaC', 16), `${hb.cells.length} blocos · ${F.nome}`),
            h('div', { class: 'humor' }, icon(hb.gateOpen ? 'warn' : 'porta', 22), h('span', { class: hb.gateOpen ? 'neg' : '' }, `${F.fosso ? 'Ponte' : 'Portão'} ${hb.gateOpen ? 'ABERTO!' : 'fechado'}`)))),
        ...obH.map(o => this.obraCard(o)), vem.length ? this.aCaminhoCard(hb, vem) : null,
        hb.breaches?.length ? fig('perigo', h('b', {}, icon('cercaC', 20), `Cerca rompida em ${hb.breaches.length} ponto(s)`), h('div', { class: 'muted' }, 'Envie um segurança antes que alguém fuja!')) : null,
        hb.obra ? null : tiles([['comida', 'Comida', hb.food], ['agua', 'Água', hb.waterLvl], ['limpeza', 'Limpeza', hb.clean], ['cercaC', 'Cerca', hb.fenceHp]].map(([ic, n, v]) => tile(ic, pct(v), n, v, corBarra(v))), 4),
        this.gripeCard(hb), this.lotacaoCard(hb),
        hb.obra || !sps.length ? null : this.filhotesCard(hb),
        ...(hb.obra ? [] : sg.length ? [secao('lampada', 'Sugestões', h('span', { class: 'muted' }, `${sg.length}`)), ...sg.map(([tx, lab, fn, bad]) => h('div', { class: 'row' }, rico(tx, 18), h('button', { class: 'btn sm' + (bad ? ' red' : ''), onclick: fn }, lab)))]
          : [dica('ok', 'Tudo certo por aqui', h('div', { class: 'muted' }, 'Nenhuma melhoria pendente neste recinto.'))]),
        ...(sps.length ? sps.map(sp => { const su = suitability(s, hb, sp), n = an.filter(a => a.sp === sp).length; return fig('', h('div', { class: 'top' }, h('span', { style: 'display:flex;gap:8px;align-items:center' }, mini(s, sp, 34), h('b', {}, `${C.species[sp].nome} (${n})`)), pill(su.total >= 0.8 ? 'bemestar' : 'warn', 'Combina ' + pct(su.total), su.total >= 0.8 ? 'bom' : su.total < 0.6 ? 'ruim' : 'sol')),
            h('div', { class: 'pills', style: 'margin-top:6px' }, ...Object.entries(su.parts).map(([k, v]) => pill(v >= 0.95 ? 'ok' : 'x', `${LBL[k]}${v < 0.95 ? ' ' + pct(v) : ''}`, v >= 0.95 ? 'bom' : v < 0.6 ? 'ruim' : '')))); })
          : hb.obra ? [] : []),
        visita,
        barraRb(rb('lapis', 'Renomear', () => this.askText('Nome do habitat', hb.name, n => { renameHabitat(s, hb.id, n); this.renderSheet(); })),
          hb.obra ? null : rb('fantasma', 'Visitar', () => { this.closeSheet(); this.g.visitar(hb); }, 'sol'),
          spFoto ? rb('livro', 'Zoopédia', () => this.openZoopedia(spFoto)) : null)];
    } else if (kind === 'staff') {
      const st = s.staff.find(x => x.id === id); if (!st) return this.closeSheet(); this.g.world.showSelection(st.x, st.z, 0.7);
      body = this.personCard(st, true);
    } else if (kind === 'fac') {
      const f = s.facilities.find(x => x.id === id); if (!f) return this.closeSheet(); const D = C.facilities[f.type];
      const cli = isClinica(s, f) ? internados(s, f) : null;
      const dentro = f.type === 'centro' ? s.staff.filter(o => o.task?.centro === f.id && (o.dentro === f.id || o.task.phase === 'work')) : null;
      const ic = FAC_IC[f.type] || (D.comportamento === 'banheiro' ? 'limpeza' : 'loja');
      body = [topoModal(D.nome, ic, 'predio'), D.desc ? saibaMais(this, 'fac:' + f.type, D.desc.split('. ')[0] + (D.desc.includes('. ') ? '.' : ''), D.desc.split('. ').slice(1).join('. ')) : null,
        (f.type === 'banheiro' || D.comportamento === 'banheiro') ? tiles([tile('limpeza', pct(1 - (f.dirty || 0)), 'Limpeza', 1 - (f.dirty || 0), corBarra(1 - (f.dirty || 0)))], 3) : null,
        dentro ? fig('', h('div', { class: 'top' }, h('b', {}, icon('casa', 20), 'Lá dentro'), h('span', { class: 'muted' }, `${ocupacaoCentro(s, f)}/${D.lugares || CAP_CENTRO} lugares`)),
          ...(dentro.length ? dentro.map(o => h('div', { class: 'lrow', onclick: () => this.select('staff', o.id) }, av(o, 34), h('div', { class: 'nm' }, o.name, h('small', {}, `${C.roles[o.role].nome} · ${situacao(s, o, taskName)}`)))) : [h('div', { class: 'muted' }, 'Ninguém agora. A equipe vem aqui nos intervalos, quando cansa e quando se fere.')])) : null,
        f.type === 'estacionamento' ? tiles([tile('carro', String(vagasTotal(s)), 'vagas'), tile('coin', 'R$ ' + D.cobra, 'por carro'), tile('entra', money(s.stats.today.inc.estacionamento || 0), 'hoje')]) : null,
        cli ? fig('', h('div', { class: 'top' }, h('b', {}, icon('clinica', 20), 'Internados'), h('span', { class: 'muted' }, `${cli.length} de ${capClinica(s, f)} vagas`)),
          ...(cli.length ? cli.map(a => { const r = Math.max(0, a.intAte - s.clock.min); return h('div', { class: 'lrow', onclick: () => this.select('animal', a.id) }, mini(s, a.sp, 34), h('div', { class: 'nm' }, a.name, h('small', {}, `${C.species[a.sp]?.nome || '?'}${a.quar ? ' · quarentena' : ''} · saúde ${pct(a.health)} · alta em ${Math.floor(r / 1440) ? Math.floor(r / 1440) + ' d ' : ''}${Math.floor((r % 1440) / 60)} h`))); }) : [h('div', { class: 'muted' }, 'Nenhum animal internado.')])) : null,
        this.condCard(f),
        f.type === 'entrada' ? dica('ingresso', `Ingresso: ${money(s.ticket)}`, h('div', { class: 'muted' }, 'Ajuste em Gerência > Finanças.')) : h('div', { class: 'muted conf-ic', style: 'margin-top:6px' }, icon('chave', 16), `Manutenção: R$ ${D.manut || 0}/dia`)];
    }
    else if (kind === 'obra') {
      const o = OB.obraById(s, id); if (!o) return this.closeSheet();
      if (o.rect) { const c = tileToWorld(o.rect.x + o.rect.w / 2 - 0.5, o.rect.y + o.rect.h / 2 - 0.5); this.g.world.showSelection(c.x, c.z, Math.max(o.rect.w, o.rect.h) * 0.8); }
      const D = o.fac ? C.facilities[o.fac.type] : null;
      body = [topoModal(D?.nome || o.nome, 'obra', 'obra'), D?.desc ? h('div', { class: 'muted' }, D.desc) : null, this.obraCard(o),
        saibaMais(this, 'obra', 'A área fica fechada enquanto a obra não termina.', 'Visitantes e equipe não entram, e a obra continua mesmo com o jogo fechado.')];
    }
    this.el.sheet.replaceChildren(close, ...body.filter(Boolean));
  }
  // 1.8.3: cartão da obra: barra de progresso, tempo que falta (minutos reais) e Terminar agora
  obraCard(o) {
    const s = this.s, now = Date.now(), pr = OB.progresso(o, now), falta = OB.faltaMs(o, now), preco = OB.precoTerminar(s, o, now);
    const TIT = { hab: 'Recinto em obra', ampliar: `Ampliação em obra (+${o.cells?.length || 0} blocos)`, toca: 'Toca nova em obra', fac: 'Prédio em obra', reforma: 'Reforma em andamento', lago: 'Lago em obra', aterro: `Terraplanagem (${o.cells?.length || 0} blocos)` };
    const ETAPA = o.tipo === 'reforma' ? ['Tirando o velho', 'Consertos', 'Pintura', 'Limpeza final'] : o.tipo === 'aterro' ? ['Escoando a água', 'Aterrando', 'Nivelando', 'Acabamento'] : o.tipo === 'lago' ? ['Marcação', 'Escavação', 'Fundo do lago', 'Enchendo'] : ['Fundação', 'Estrutura', 'Paredes e cerca', 'Acabamento'];
    return fig('obra', h('div', { class: 'top' }, h('b', {}, icon('obra', 20), TIT[o.tipo] || 'Obra'), pill('relogio', `faltam ${OB.textoFalta(falta)}`)),
      barraIc('obra', ETAPA[OB.etapa(o, now) - 1], pr, '#f2b51c'),
      h('div', { style: 'margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center' },
        bt('terminar', preco ? `Terminar agora · ${money(preco)}` : 'Terminar agora · grátis!', () => { const r = OB.terminarAgora(s, o.id, Date.now()); if (r.msg) this.toast(r.msg, r.ok ? 'conquista' : 'ruim'); if (r.ok) sound.cash(); this.renderSheet(); }, 'sm', s.money < preco),
        s.obraGratis ? h('span', { class: 'muted' }, 'A primeira obra é por nossa conta.') : null));
  }
  aCaminhoCard(hb, vem) {
    const s = this.s, C = content(s), por = {}; for (const e of vem) por[e.sp] = (por[e.sp] || 0) + 1;
    const espera = vem.some(e => e.espera.length) ? 'Chegam de caminhão quando a obra terminar.' : 'Chegando…';
    return fig('', h('div', { class: 'top' }, h('b', {}, icon('caminhao', 20), 'A caminho'), h('span', { class: 'muted' }, `${vem.length} animal(is)`)),
      h('div', { class: 'pills', style: 'margin-top:6px' }, ...Object.entries(por).map(([sp, n]) => h('span', { class: 'pill', style: 'padding-left:2px' }, mini(s, sp, 22), `${n} ${n === 1 ? (C.species[sp]?.nome || sp).toLowerCase() : nomePlural(s, sp).toLowerCase()}`))),
      h('div', { class: 'muted' }, espera));
  }
  // 1.8.3: lotação de cada espécie com +1, Ampliar e + outra espécie (poucos toques, textos simples)
  lotacaoCard(hb) {
    const s = this.s, C = content(s), I = habInfo(s, hb), sps = [...new Set([...Object.keys(I.count), ...OB.aCaminhoDe(s, hb.id).map(e => e.sp)])].filter(k => C.species[k]);
    if (C.fences[hb.fence]?.fosso && !sps.length) return null;
    const btn = (lab, cls, fn, dis, ic) => bt(ic, lab, fn, 'sm ' + cls, dis);
    const linhas = sps.map(sp => {
      const S = C.species[sp], L = lotacao(s, hb, sp), c1 = custoMaisUm(s, hb, sp);
      const acao = L.cheio === 'grupo' ? pill('ok', 'Grupo completo', 'bom')
        : L.cheio === 'espaco' ? btn('Ampliar', '', () => this.ampliarHab(hb, sp), false, 'ampliar')
        : btn(`+1 · ${money(c1)}`, '', () => { this.g.snapshot('+1 ' + S.nome.toLowerCase()); const r = maisUm(s, hb, sp, { obra: true }); this.toast(r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) sound.cash(); this.renderSheet(); }, s.money < c1);
      return h('div', { class: 'row' }, h('span', { style: 'display:flex;gap:8px;align-items:center;min-width:0' }, mini(s, sp, 34), h('span', {}, h('b', { style: 'font:600 14px var(--fh)' }, S.nome), h('div', { class: 'muted' }, `${L.n} de ${L.cap}`, L.vem ? ` (${L.vem} a caminho)` : ''))), acao);
    });
    const comp = especiesCompativeis(s, hb).filter(o => !o.motivo);
    return fig('', h('div', { class: 'top' }, h('b', {}, icon('pata', 20), 'Quem mora aqui'), h('span', { class: 'muted' }, `${hb.cells.length} blocos`)),
      ...(linhas.length ? linhas : [h('div', { class: 'muted', style: 'margin:4px 0' }, 'Ninguém mora aqui ainda.')]),
      h('div', { style: 'margin-top:6px;display:flex;gap:6px;flex-wrap:wrap' },
        sps.length && !hb.obra && !OB.ampliacaoDe(s, hb.id) && !C.fences[hb.fence]?.fosso && !sps.some(sp => lotacao(s, hb, sp).cheio === 'espaco') ? btn('Ampliar', 'sec', () => this.ampliarHab(hb, sps[0]), false, 'ampliar') : null,
        comp.length && !hb.obra && !OB.ampliacaoDe(s, hb.id) ? btn(sps.length ? 'Outra espécie' : 'Trazer animais', sps.length ? 'sec' : '', () => this.outraEspecieModal(hb), false, 'mais') : null,
        !hb.obra && podeTerLago(s, hb) ? btn('Lago', 'sec', () => this.lagoHab(hb), false, 'agua') : null));
  }
  // 1.8.3b: + Lago (enfeite raso, obra de 3 min); sem espaço oferece Ampliar
  lagoHab(hb) {
    const s = this.s, p = planoLago(s, hb);
    if (!p.ok) {
      if (p.semEspaco && p.ampliar) { this.askConfirm(`💧 ${p.msg} Ampliar +${p.ampliar.blocos} blocos · ${money(p.ampliar.custo)}?`, () => this.ampliarHab(hb, null, p.blocos), () => {}); return; }
      this.toast(p.msg, 'ruim'); return;
    }
    const r0 = OB.retangulo(p.cells); if (r0) this.g.world.showCells(p.cells, '#5ab4e8', 0.5);
    this.askConfirm(`${p.msg} · 🚧 obra de ${minObra(p.dur)}`, () => {
      this.g.snapshot('lago'); const r = lagoNoRecinto(s, hb, { now: Date.now() }); this.g.world.hidePreview();
      this.toast(r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) sound.cash(); this.renderSheet();
    }, () => this.g.world.hidePreview());
  }
  ampliarHab(hb, sp, blocos) {
    const s = this.s, p = planoAmpliar(s, hb, blocos || blocosParaMais(s, hb, sp, 3));
    if (!p.ok) { this.toast(p.msg, 'ruim'); return; }
    if (p.rect) this.g.world.showPreview(p.rect.x, p.rect.y, p.rect.w, p.rect.h, true, 0.6);
    this.askConfirm(`Ampliar o ${hb.name}: ${p.msg} · 🚧 obra de ${minObra(OB.duracaoAmpliar(p.blocos))}`, () => {
      this.g.snapshot('ampliação'); const r = ampliarRapido(s, hb, p.blocos, { obra: true }); this.g.world.hidePreview();
      this.toast(r.ok ? (r.obra ? `🚧 ${r.msg} Fica pronta em ${minObra(r.obra.dur)}; os animais continuam no recinto.` : (sp ? `${r.msg} Agora cabem ${lotacao(s, hb, sp).cap}.` : r.msg)) : r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) sound.cash(); this.renderSheet();
    }, () => this.g.world.hidePreview());
  }
  outraEspecieModal(hb) {
    const s = this.s, lista = especiesCompativeis(s, hb);
    this.showModal(() => h('div', {}, topoModal('Quem pode morar aqui?', 'mais', 'recinto'),
      h('div', { class: 'muted', style: 'text-align:center' }, `${hb.name}: só aparecem os animais do mesmo bioma que convivem bem com quem já mora aqui.`),
      ...(lista.length ? lista.map(o => { const pl = o.motivo ? null : planoOutraEspecie(s, hb, o.sp);
        return fig(o.motivo ? '' : '', h('div', { class: 'top' }, h('span', { style: 'display:flex;gap:9px;align-items:center;min-width:0' }, mini(s, o.sp, 48), h('span', {}, h('b', {}, o.S.nome), h('div', { class: 'muted' }, `grupo de ${o.min}`))),
            o.motivo ? null : h('button', { class: 'btn sm', disabled: pl.ok ? null : true, onclick: () => { this.closeModal(); this.g.snapshot('nova espécie'); const r = outraEspecie(s, hb, o.sp, { obra: true }); this.toast(r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) sound.cash(); this.renderSheet(); } }, 'Trazer')),
          h('div', { class: 'muted', style: 'margin-top:4px' }, o.motivo ? `Não dá: ${o.motivo}.` : rico(pl.msg, 16))); }) : [vazio('animais', 'Nenhuma espécie combina', 'Este recinto não tem vizinhos compatíveis no jogo agora.')])));
  }
  personCard(p, full) {
    const s = this.s, C = content(s), isMgr = p.role === 'subgerente', T = isMgr ? TRACOS_GERENTE : TRACOS_EQUIPE;
    const pg = progresso(p), exp = emExperiencia(s, p), resc = rescisao(s, p), N = nivelDe(p), Hm = RET.humorDe(p.sat ?? 0.7), cor = COR_FUNCAO[p.role] || C.roles[p.role]?.cor || '#888';
    const dh = m => { const x = Math.max(0, m); return `${Math.floor(x / 1440) ? Math.floor(x / 1440) + ' d ' : ''}${Math.floor((x % 1440) / 60)} h`; };
    const sit = !isMgr ? situacao(s, p, taskName) : '';
    return [h('div', { class: 'ftopo' }, polaroid(av(p, 92, { cor: C.roles[p.role]?.cor }), C.roles[p.role].nome, 3),
        h('div', { class: 'info' }, placa(p.name, null, cor, 'nome'), fita(cor, icon('star', 16), `${C.roles[p.role].nome} · ${N.nome}`),
          h('div', { class: 'humor' }, icon(p.sat >= 0.45 ? 'bemestar' : 'estresse', 24), h('span', {}, Hm.nome + (sit ? ' · ' + sit : ''))))),
      tiles([tile('energia', pct(p.energy), 'Energia', p.energy, corBarra(p.energy)), tile('bemestar', pct(p.sat), 'Satisfação', p.sat, corBarra(p.sat)), tile('capelo', pg.prox ? pct(pg.frac) : 'Máx.', pg.prox ? `até ${pg.prox}` : 'carreira', pg.frac, '#8a6be0')]),
      saibaMais(this, 'car:' + p.id, pg.prox ? `Nível ${pg.nome}: faltam ${String(Math.ceil(pg.falta * 10) / 10).replace('.', ',')} pontos para ${pg.prox}.` : `Nível máximo: serviço ${Math.round((N.vel - 1) * 100)}% mais rápido.`,
        pg.prox ? `Ganha 1 ponto por hora de serviço e ${isMgr ? 2 : 1} por dia de casa.${N.vel > 1 ? ` Hoje trabalha ${Math.round((N.vel - 1) * 100)}% mais rápido.` : ''}` : ''),
      fig('', h('b', {}, icon('star', 20), 'Talentos'), h('div', { class: 'attrs' }, ...Object.entries(p.attrs).map(([k, v]) => h('div', { class: 'row', style: 'padding:4px 0' }, h('span', {}, ATTR_NOME[k]), estrelas(v, 5, 18)))),
        p.oculto ? h('div', { class: 'pills', style: 'margin-top:6px' }, pill('lupa', 'Traços: ??? (aparecem depois de 1 dia de trabalho)'))
          : h('div', { class: 'pills', style: 'margin-top:6px' }, ...(p.traits.length ? p.traits.map(t => pill(T[t]?.bom ? 'ok' : 'warn', `${T[t]?.nome || t}: ${T[t]?.desc || ''}`, T[t]?.bom ? 'bom' : 'ruim')) : [h('span', { class: 'muted' }, 'Sem traços especiais.')]))),
      exp ? fig('aviso', h('b', {}, icon('frasco', 20), 'Em experiência'), h('div', { class: 'muted' }, `Mais ${dh(p.exp - s.clock.min)} de jogo: dá para dispensar sem custo. Depois, demitir custa ${RESCISAO_DIAS} dias de salário.`)) : null,
      p.ferido ? fig('perigo', h('b', {}, icon('saude', 20), 'Ferido(a) por um animal'), h('div', { class: 'muted' }, `Afastado(a) por mais ${Math.max(1, Math.round((p.ferido - s.clock.min) / 60))} h de jogo (o salário continua).`)) : null,
      p.pedido ? this.pedidoCard(p) : null,
      !isMgr ? this.turnoCard(p) : null,
      fig('', h('div', { class: 'top' }, h('b', {}, icon('coin', 20), `${money(salarioDia(p))}/dia`), h('span', { style: 'display:flex;gap:4px' }, h('button', { class: 'btn sec sm', onclick: () => { ajustaSalario(s, p.id, 0.9); this.refresh(); } }, '−10%'), h('button', { class: 'btn sm', onclick: () => { ajustaSalario(s, p.id, 1.1); this.refresh(); } }, '+10%'))),
        h('div', { class: 'muted' }, isMgr || (p.adic ?? 1) === 1 ? `Espera ganhar ${money(p.expected)}/dia.` : `Base ${money(p.salary)} + ${Math.round(((p.adic ?? 1) - 1) * 100)}% do turno; espera ganhar ${money(p.expected)}/dia.`)),
      this.cursoCard(p),
      full ? h('div', { style: 'margin-top:8px' }, bt('sair', resc ? `Demitir (${money(resc)})` : 'Dispensar (sem custo)', () => this.askConfirm(resc ? `Demitir ${p.name}? Rescisão: ${money(resc)} (${RESCISAO_DIAS} dias de salário).` : `Dispensar ${p.name}? Está em experiência: sem custo.`, () => { demitir(s, p.id, fireById); this.closeSheet(); this.refresh(); }), 'red sm')) : null];
  }
  // 1.8: pedido de aumento (aceitar, negociar ou recusar)
  pedidoCard(p) {
    const s = this.s, q = p.pedido, resta = Math.max(0, PEDIDO_ESPERA - (s.clock.min - q.desde));
    const fim = (r, bom, ruim) => { if (!r.ok) this.toast(r.msg, 'ruim'); else this.toast(bom, ruim ? 'ruim' : 'bom'); this.refresh(); };
    return fig('aviso', h('div', { class: 'top' }, h('b', {}, icon('balao', 20), `${p.name} pediu aumento`), h('span', { class: 'dinheiro' }, `${money(p.salary)} → ${money(q.valor)}`)),
      saibaMais(this, 'ped:' + p.id, q.negociou ? 'Não aceitou a contraproposta. Aceite ou recuse.' : `Responda em até ${Math.floor(resta / 1440) ? Math.floor(resta / 1440) + ' d ' : ''}${Math.floor((resta % 1440) / 60)} h de jogo.`, q.negociou ? '' : 'Sem resposta, conta como recusa. Recusar derruba a satisfação; com 2 recusas a pessoa pode pedir demissão.'),
      h('div', { style: 'margin-top:7px;display:flex;gap:6px;flex-wrap:wrap' },
        h('button', { class: 'btn sm', onclick: () => fim(aceitarPedido(s, p.id), `Aumento aceito: ${p.name} ficou feliz com ${money(q.valor)}/dia.`) }, 'Aceitar'),
        h('button', { class: 'btn sol sm', disabled: q.negociou, onclick: () => { const r = negociarPedido(s, p.id); fim(r, r.aceitou ? `Acordo fechado: ${p.name} topou ${money(r.valor)}/dia.` : `${p.name} não topou ${money(r.valor)}/dia.`, !r.aceitou); } }, 'Negociar'),
        h('button', { class: 'btn red sm', onclick: () => fim(recusarPedido(s, p.id), `Aumento de ${p.name} recusado.`, true) }, 'Recusar')));
  }
  // 1.8: cursos (feitos na folga; um por vez)
  cursoCard(p) {
    const s = this.s;
    if (p.curso) { const K = CURSOS[p.curso.id], tot = p.curso.fim - p.curso.ini, r = Math.max(0, p.curso.fim - s.clock.min), f = clamp(1 - r / (tot || 1));
      return fig('', h('div', { class: 'top' }, h('b', {}, icon('capelo', 20), `Estudando: ${K?.nome || '?'}`), pill('relogio', `faltam ${Math.floor(r / 1440) ? Math.floor(r / 1440) + ' d ' : ''}${Math.floor((r % 1440) / 60)} h`)),
        barraIc('capelo', 'Progresso', f, '#8a6be0'), h('div', { class: 'muted' }, 'Estuda na folga: continua trabalhando no turno, mas volta um pouco mais cansado(a).')); }
    if (emExperiencia(s, p)) return fig('', h('b', {}, icon('capelo', 20), 'Cursos'), h('div', { class: 'muted' }, 'Só depois do período de experiência.'));
    const L = cursosPara(s, p), aberto = this._cursoAberto === p.id;
    return fig('', h('div', { class: 'top' }, h('b', {}, icon('capelo', 20), 'Cursos'), h('button', { class: 'btn sec sm', onclick: () => { this._cursoAberto = aberto ? null : p.id; this.refresh(); } }, aberto ? 'Fechar' : `Ver cursos (${L.filter(c => !c.motivo).length})`)),
      p.cursos?.length ? h('div', { class: 'muted' }, 'Concluídos: ' + p.cursos.join(', ')) : null,
      ...(aberto ? L.map(c => h('div', { class: 'row' }, h('div', {}, h('b', { style: 'font:600 14px var(--fh)' }, c.nome), h('div', { class: 'muted' }, `${c.desc} ${String(c.dias).replace('.', ',')} dias de jogo, na folga.${c.motivo ? ' ' + c.motivo + '.' : ''}`)),
        h('button', { class: 'btn sm', disabled: !!c.motivo || s.money < c.custo, onclick: () => { const r = matricular(s, p.id, c.id); this.toast(r.ok ? `${p.name} vai estudar ${c.nome}. Bons estudos!` : r.msg, r.ok ? 'bom' : 'ruim'); if (r.ok) { sound.cash(); this._cursoAberto = null; } this.refresh(); } }, money(c.custo)))) : []));
  }
  // 1.7.3: turno, horário e intervalos do funcionário; troca de turno (o salário é recalculado)
  turnoCard(p) {
    const s = this.s, t = turnoDe(p), T = TURNOS[t];
    return fig('', h('div', { class: 'top' }, h('b', {}, icon(t === 'noite' ? 'moon' : 'sun', 20), `Turno ${T.nome.toLowerCase()} · ${horarioTxt(t)}`), pill(emServico(s, p) ? 'ok' : 'casa', emServico(s, p) ? 'de turno' : 'de folga', emServico(s, p) ? 'bom' : '')),
      saibaMais(this, 'turno:' + p.id, 'Intervalos: ' + pausasTxt(t) + '.', ''),
      h('div', { style: 'margin-top:6px;display:flex;gap:5px;flex-wrap:wrap' }, ...Object.entries(TURNOS).map(([k, X]) => h('button', { class: 'btn sm ' + (k === t ? '' : 'sec'), disabled: k === 'noite' && !NOITE_ROLES.has(p.role),
        onclick: () => { if (k === t) return; const r = trocarTurno(s, p.id, k); this.toast(r.ok ? `${p.name}: turno ${X.nome.toLowerCase()} (${money(salarioDia(p))}/dia).` : r.msg, r.ok ? 'bom' : 'ruim'); this.refresh(); } },
        `${X.nome}${X.mult > 1 ? ` +${Math.round((X.mult - 1) * 100)}%` : ''}`))),
      !NOITE_ROLES.has(p.role) ? h('div', { class: 'muted', style: 'margin-top:4px' }, 'Faxineiro não tem turno da noite (o zoo fica fechado).') : null);
  }
  refresh() { this.renderSheet(); if (this.modal) this.renderModal(); }

  // ---------- modais ----------
  showModal(fn, para = false) { this.closeModal(); this.modalFn = fn; this._para = para; const m = this.modal = h('div', { class: 'modal-bg pop-in', onclick: e => { if (e.target === this.modal) this.closeModal(); } }); this.root.append(m); this.renderModal(); sound.open(); setTimeout(() => m.classList.remove('pop-in'), 380); }
  renderModal() {
    if (!this.modal) return;
    const ae = document.activeElement; if (this.modal.contains(ae) && ae.tagName === 'INPUT') return;
    const body = this.modalFn(), mc = body?.dataset?.mcls; // 1.8.6: o conteúdo escolhe a moldura (celular, jornal)
    const box = h('div', { class: 'modal' + (mc ? ' ' + mc : '') }, h('button', { class: 'close', onclick: () => this.closeModal() }, icon('x', 16)), body);
    const old = this.modal.firstChild, sc = old ? old.scrollTop : 0, ks = old?.querySelector?.('.keep-scroll'), ksc = ks ? ks.scrollTop : 0, kk = old?.className;
    this.modal.replaceChildren(box); box.scrollTop = sc; if (ks && kk === box.className) { const n = box.querySelector('.keep-scroll'); if (n) n.scrollTop = ksc; } // lista do celular não volta ao topo a cada segundo
  }
  closeModal() { this.modal?.remove(); this.modal = null; this._para = false; this.modalFn = null; this.modalName = null; if (this._demPrev) { this._demPrev = false; this.g.world.hidePreview(); } }
  openModal(name, tab) {
    this.tabs = this.tabs || {}; if (tab) this.tabs[name] = tab;
    const fn = { gerencia: () => this.mGerencia(), equipe: () => this.mEquipe(), metas: () => this.mMetas(), menu: () => this.mMenu(), social: () => mSocial(this), pedido: () => this.mPedido(), radio: () => mRadio(this), visita: () => mVisita(this), relatorio: () => mRelatorio(this) }[name];
    this.showModal(fn, ['radio', 'pedido', 'visita', 'relatorio'].includes(name)); // 1.8.7c: mensagens do rádio param o tempo enquanto abertas
    this.modalName = name;
  }
  tabBar(name, list) {
    const cur = this.tabs[name] || list[0][0];
    return [cur, h('div', { class: 'tabs' }, ...list.map(([k, n, ic]) => h('button', { class: k === cur ? 'on' : '', onclick: () => { this.tabs[name] = k; this.renderModal(); } }, ic ? icon(ic, 18) : null, n)))];
  }
  mGerencia() {
    const s = this.s, C = content(s), r = s.stats.rep;
    const [tab, bar] = this.tabBar('gerencia', [['geral', 'Visão geral', 'grafico'], ['fin', 'Finanças', 'coin'], ['ani', 'Animais', 'pata'], ['hab', 'Habitats', 'cercaC'], ['zoo', 'Zoopédia', 'livro'], ['jornal', 'Jornal', 'jornal'], ['area', 'Áreas', 'mapaA']]);
    let body = [];
    const LOG_IC = { bom: 'ok', ruim: 'warn', perigo: 'siren', info: 'info' };
    const logRow = l => h('div', { class: 'row' }, h('span', { style: 'display:flex;gap:6px;align-items:flex-start;min-width:0' }, /^\p{Extended_Pictographic}/u.test(l.msg) ? null : icon(LOG_IC[l.kind] || 'info', 18), rico(l.msg, 18)), h('span', { class: 'muted', style: 'white-space:nowrap' }, fmtClock(l.t).replace('Dia ', 'D')));
    if (tab === 'geral') {
      const st = stars(s), REP = [['pata', 'Cuidado com os animais', r.animais], ['folha', 'Sustentabilidade', r.sustent], ['livro', 'Educação dos visitantes', r.educacao], ['bemestar', 'Diversão dos visitantes', r.experiencia]];
      const pior = REP.slice().sort((a, b) => a[2] - b[2])[0];
      body = [h('div', { class: 'estrela-grande' }, estrelas(Math.round(st), 5, 30), st.toFixed(1).replace('.', ',')),
        h('div', { class: 'muted', style: 'text-align:center' }, 'Reputação do zoológico'),
        tiles(REP.map(([ic, n, v]) => tile(ic, pct(v), n, v, corBarra(v))), 2),
        dica('lampada', 'Dica', h('div', { class: 'muted' }, `Melhore primeiro o mais baixo: ${pior[1].toLowerCase()}.`), saibaMais(this, 'rep', '', 'Placas educativas perto dos habitats aumentam a educação; lanchonete, banheiro, bancos e lixeiras deixam a visita mais gostosa.')),
        tiles([tile('people', String(s.stats.visitantesHoje), 'visitantes hoje'), tile('bemestar', pct(s.stats.sat), 'satisfação', s.stats.sat, corBarra(s.stats.sat)), tile('celular', String(notaHoje(s)).replace('.', ','), 'nota online', notaHoje(s) / 5, corBarra(notaHoje(s) / 5)), tile('pata', String(s.animals.length), 'animais'), tile('team', String(s.staff.length), 'funcionários'), tile('escudo', String(s.managers.length), 'subgerentes'), tile('cercaC', String(s.habitats.length), 'recintos')]),
        secao('jornal', 'Acontecimentos recentes'), ...(s.log.length ? s.log.slice(-14).reverse().map(logRow) : [vazio('caderno', 'Nada por aqui ainda', 'Os acontecimentos do parque aparecem nesta lista.')])];
    } else if (tab === 'fin') {
      const t = s.stats.today, L = { ingressos: ['ingresso', 'Ingressos'], lanches: ['lanche', 'Lanchonetes'], loja: ['loja', 'Loja'], estacionamento: ['carro', 'Estacionamento'], metas: ['trophy', 'Metas e vendas'], premios: ['vip', 'Prêmios de visitas'], multas: ['prancheta', 'Multas'], salarios: ['pessoa', 'Salários'], comida: ['comida', 'Comida e remédios'], manutencao: ['chave', 'Manutenção'], construcao: ['obra', 'Construção'], animais: ['pata', 'Compra de animais'], treinamento: ['capelo', 'Cursos e entrevistas'], parque: ['arvore', 'Manutenção do parque'], encargos: ['pessoa', 'Encargos'], impostos: ['calculadora', 'Impostos'], reformas: ['martelo', 'Reformas'], licencas: ['cadeado', 'Licenças de espécies'] };
      const inc = Object.values(t.inc).reduce((a, b) => a + b, 0), exp = Object.values(t.exp).reduce((a, b) => a + b, 0);
      const P = s.fin?.pendente || { salarios: 0, manutencao: 0 }, dm = (s.clock.day % MES) + 1, mes = Math.floor(s.clock.day / MES) + 1;
      const linha = (k, v, sinal) => h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon(L[k]?.[0] || 'coin', 20), L[k]?.[1] || k), h('b', { class: sinal > 0 ? 'pos' : 'neg' }, (sinal > 0 ? '+' : '−') + money(v)));
      body = [tiles([tile('entra', '+' + money(inc), 'entrou hoje'), tile('sai', '−' + money(exp), 'saiu hoje'), tile(inc - exp >= 0 ? 'coin' : 'warn', money(inc - exp), 'saldo do dia')]),
        fig('', h('div', { class: 'top' }, h('b', {}, icon('calendario', 20), `Mês ${mes} · dia ${dm} de ${MES}`), pill('relogio', `fecha em ${MES - dm + 1} dia(s)`)),
          h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('pessoa', 20), 'Salários no fechamento'), h('b', {}, money(P.salarios))), h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('chave', 20), 'Manutenção no fechamento'), h('b', {}, money(P.manutencao))),
          h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('pessoa', 20), 'Encargos no fechamento'), h('b', {}, money(P.encargos || 0))), h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('arvore', 20), 'Manutenção do parque'), h('b', {}, money(P.parque || 0))),
          (() => { const rec = GA.receitaTributavel([...(dm > 1 ? s.stats.history.slice(-(dm - 1)) : []), { det: s.stats.today }]); return h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('calculadora', 20), `Impostos até agora (${Math.round(GA.taxaEfetiva(s, rec) * 100)}%)`), h('b', {}, money(GA.impostoDe(s, rec)))); })(),
          h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('grafico', 20), 'Custo fixo por mês (sem impostos)'), h('b', {}, money(fixedDaily(s) * MES))),
          saibaMais(this, 'fin', 'Salários, encargos, manutenção e impostos são pagos no fim do mês.', `Encargos: ${Math.round(GA.GASTOS.encargos * 100)}% sobre os salários. Manutenção do parque: cresce com caminhos, recintos, plantas, tocas, bancos e animais (e com as áreas abertas). Impostos: ${Math.round(GA.GASTOS.imposto[0][1] * 100)}% da receita até R$ 100 mil no mês e ${Math.round(GA.GASTOS.imposto[1][1] * 100)}% do que passar disso (prêmios de metas não pagam). Salários sobem ${Math.round(GA.GASTOS.reajuste * 100)}% a cada 12 meses. Comida, remédios, consertos, reformas, construção e compras são debitados na hora.`)),
        fig('', h('b', {}, icon('ingresso', 20), 'Preço do ingresso: ' + money(s.ticket)),
          h('input', { type: 'range', min: 0, max: 100, step: 1, value: s.ticket, oninput: e => { setTicket(s, +e.target.value); e.target.previousSibling.lastChild.textContent = 'Preço do ingresso: ' + money(s.ticket); } }),
          h('div', { class: 'muted' }, `Chegam uns ${arrivalRate(s).toFixed(0)} visitantes por hora (parque aberto das 8h às 18h). Preço alto afasta visitantes.`)),
        secao('calendario', 'Hoje'), ...(Object.keys(t.inc).length + Object.keys(t.exp).length ? [...Object.entries(t.inc).map(([k, v]) => linha(k, v, 1)), ...Object.entries(t.exp).map(([k, v]) => linha(k, v, -1))] : [h('div', { class: 'muted' }, 'Nenhum movimento hoje ainda.')]),
        secao('grafico', 'Meses fechados'), ...((s.fin?.meses || []).length ? s.fin.meses.slice(-6).reverse().map(m => h('div', { class: 'lrow', onclick: () => this.showMonth(m) }, icon('calendario', 26), h('div', { class: 'nm' }, `Mês ${m.mes}`, h('small', {}, `${m.visitantes} visitantes`)), h('b', { class: m.saldo >= 0 ? 'pos' : 'neg' }, money(m.saldo) + ' ›'))) : [vazio('caderno', 'Ainda sem fechamento', 'O primeiro fechamento acontece no fim do mês 1 (dia 30).')]),
        secao('relogio', 'Últimos dias'), ...(s.stats.history.length ? s.stats.history.slice(-7).reverse().map(d => h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('calendario', 18), `Dia ${d.dia}`), h('span', { class: 'muted' }, `${d.visitantes} visitantes`), h('span', {}, h('span', { class: 'pos' }, '+' + money(d.inc)), ' / ', h('span', { class: 'neg' }, '−' + money(d.exp))))) : [h('div', { class: 'muted' }, 'Ainda sem histórico.')])];
    } else if (tab === 'ani') {
      body = s.animals.length ? s.animals.map(a => h('div', { class: 'lrow', onclick: () => { this.closeModal(); this.g.controls.centerOn(a.x, a.z, 35); this.select('animal', a.id); } },
        C.species[a.sp] ? mini(s, a.sp, 38) : icon('pata', 38), h('div', { class: 'nm' }, a.name, h('small', {}, `${C.species[a.sp]?.nome || '(expansão ausente)'}${a.sick ? ' · doente' : ''}${a.escaped ? ' · fugiu!' : ''}`)),
        a.sick ? icon('saude', 20) : a.escaped ? icon('warn', 20) : null, h('div', { class: 'tm' }, h('i', { style: `width:${clamp(a.welfare) * 100}%;background:${corBarra(a.welfare)}` })), h('b', {}, pct(a.welfare))))
        : [vazio('animais', 'Nenhum animal ainda', 'Use Construir > Habitat > Construção rápida: escolha o bicho e toque no mapa.', bt('build', 'Construir', () => { this.closeModal(); this.cat = 'habitat'; this.opts.habMode = 'rapido'; this.toggleBuild(true); }, 'sm'))];
    } else if (tab === 'hab') {
      body = s.habitats.length ? s.habitats.map(hb => { const an = s.animals.filter(a => a.hab === hb.id); const sps = [...new Set(an.map(a => a.sp))]; const su = sps.length ? sps.reduce((t, sp) => t + suitability(s, hb, sp).total, 0) / sps.length : 0;
        return h('div', { class: 'lrow', onclick: () => { this.closeModal(); const c = tileToWorld(hb.x + (hb.w >> 1), hb.y + (hb.h >> 1)); this.g.controls.centerOn(c.x, c.z, 45); this.select('hab', hb.id); } },
          sps[0] ? mini(s, sps[0], 38) : icon('cercaC', 38), h('div', { class: 'nm' }, hb.name, h('small', {}, `${C.biomes[hb.biome].nome} · ${an.length} ${an.length === 1 ? 'animal' : 'animais'}`)), sps.length ? h('div', { class: 'tm' }, h('i', { style: `width:${su * 100}%;background:${corBarra(su)}` })) : null, h('b', {}, sps.length ? pct(su) : '—')); })
        : [vazio('recintos', 'Nenhum recinto ainda', 'Toque em Construir e escolha um animal: o jogo monta o recinto para você.')];
    } else if (tab === 'zoo') { body = this.zoopedia();
    } else if (tab === 'jornal') { if (this.s.social.jornal[0]) this.s.social.jornalVisto = Math.max(this.s.social.jornalVisto || 0, this.s.social.jornal[0].dia); body = [jornalPapel(this, false)];
    } else if (tab === 'area') {
      const nx = AREAS[s.areaLevel + 1];
      body = [tiles([tile('mapaA', `${s.areaLevel + 1} de ${AREAS.length}`, 'tamanho do parque', (s.areaLevel + 1) / AREAS.length, '#5c9a3f'), tile('escudo', String(VAGAS[s.areaLevel]), 'vagas de subgerente')], 2),
        nx ? fig('', h('b', {}, icon('mapaA', 20), 'Próxima área'), h('p', { style: 'margin:4px 0' }, `Inaugurar custa ${money(nx.custo)}. Chegam até 10 currículos novos${VAGAS[s.areaLevel + 1] > VAGAS[s.areaLevel] ? ' e abre mais uma vaga de subgerente' : ''}.`),
          bt('brilho', 'Inaugurar nova área', () => { const r = expandArea(s); this.toast(r.ok ? 'Nova área inaugurada! Tem mais espaço para sonhar.' : r.msg, r.ok ? 'bom' : 'ruim'); this.renderModal(); }, '', s.money < nx.custo))
          : dica('trophy', 'Parque no tamanho máximo', h('div', { class: 'muted' }, 'Você já abriu todas as áreas.'))];
    }
    return h('div', {}, topoModal('Gerência', 'clip', 'gerencia'), bar, ...body);
  }
  // 1.8.6: rede social (celular) — guarda o que ainda era novo para destacar e zera o contador
  openSocial(tab) { const S = this.s.social; this._vistosAntes = S.vistos || 0; this._edicao = 0; this.tabs = this.tabs || {}; this.tabs.social = tab || (S.posts.some(p => p.id > (S.vistos || 0)) || !jornalNovo(this.s) ? 'posts' : 'jornal'); this.openModal('social'); this.marcarSocial(); }
  marcarSocial() { const S = this.s.social, t = this.tabs?.social || 'posts'; if (t === 'posts' && S.posts[0]) S.vistos = Math.max(S.vistos || 0, S.posts[0].id); if (t === 'jornal' && S.jornal[0]) { S.jornalVisto = Math.max(S.jornalVisto || 0, S.jornal[0].dia); this._edicao ??= 0; } }
  openZoopedia(sp) { this.zpSel = sp; this.openModal('gerencia', 'zoo'); }
  zoopedia() {
    const s = this.s, C = content(s), ids = Object.keys(C.species); const sel = this.zpSel && C.species[this.zpSel] ? this.zpSel : ids[0];
    const S = C.species[sel], Z = ZOOPEDIA[sel] || {}, mine = s.animals.filter(a => a.sp === sel);
    const grid = h('div', { class: 'zp-grid' }, ...ids.map(k => h('button', { class: k === sel ? 'on' : '', onclick: () => { this.zpSel = k; this.renderModal(); } }, mini(s, k, 46), C.species[k].nome, h('small', {}, `${s.animals.filter(a => a.sp === k).length} no parque`))));
    const B = C.biomes[S.bioma].nome, F = Object.values(C.fences).filter(f => !f.inativo && f.altura >= S.barreira.altura && f.resistencia >= S.barreira.resistencia).map(f => f.nome);
    const linha = (ic, n, v) => h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon(ic, 20), n), h('b', { style: 'text-align:right' }, v));
    return [grid,
      h('div', { class: 'ftopo', style: 'margin-top:12px' }, polaroid(ret(s, sel, 'F', 92), B, -3), h('div', { class: 'info' }, placa(S.nome, null, 'zoo', 'nome'),
        Z.status ? fita(STATUS_COR[Z.status] || '#555', icon('globo', 16), Z.status) : null, Z.cientifico ? h('div', { class: 'muted', style: 'font-style:italic' }, Z.cientifico) : null)),
      fig('', linha('globo', 'Onde vive', B), linha('comida', 'Alimentação', S.dieta), linha('people', 'Grupo', `${S.social.min} a ${S.social.max}`), linha('regua', 'Espaço por animal', `${S.espaco} blocos`),
        linha('cercaC', 'Barreira mínima', `${S.barreira.altura} m · resistência ${S.barreira.resistencia}`), linha('escudo', 'Cercas que seguram', F.length ? F.join(', ') : 'nenhuma 100%'),
        S.agua ? linha('agua', 'Água no habitat', `${S.agua} blocos${S.aguaFunda ? ` (${S.aguaFunda} fundos)` : ''}`) : null,
        linha('brilho', 'Habilidades', [S.tracos.pula && 'pula', S.tracos.escala && 'escala', S.tracos.nada && 'nada', S.tracos.forca >= 7 && 'muito forte', S.tracos.perigoso && 'perigoso'].filter(Boolean).join(', ') || '—'),
        linha('coin', 'Preço', money(S.custo))),
      Z.curiosidades ? dica('lampada', 'Curiosidades', ...Z.curiosidades.map(t => h('div', { class: 'conf-ic', style: 'margin:5px 0;align-items:flex-start' }, icon('pata', 16), h('span', {}, t)))) : null,
      fig('', h('b', {}, icon('pata', 20), `No seu parque (${mine.length})`),
        ...(mine.length ? mine.map(a => h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon(a.sex === 'M' ? 'macho' : 'femea', 18), `${a.name} · ${Math.floor(a.age)} dias`),
          h('span', { style: 'display:flex;gap:4px' }, bt('lapis', '', () => this.askText(`Novo nome para ${a.name}`, a.name, n => { a.name = n.slice(0, 24); this.openZoopedia(sel); }), 'sec sm'),
            bt('pin', 'Ver', () => { this.closeModal(); this.g.controls.flyTo(a.x, a.z, 30); this.select('animal', a.id); }, 'sm')))) : [h('div', { class: 'muted' }, 'Nenhum ainda. Compre em Construir > Animais.')])),
      h('div', { class: 'muted' }, 'Status de conservação segundo a Lista Vermelha da IUCN.')];
  }
  mEquipe() {
    const s = this.s, C = content(s), now = Date.now();
    const [tab, bar] = this.tabBar('equipe', [['func', `Funcionários ${s.staff.length}`, 'team'], ['cv', `Currículos ${s.candidates.length}`, 'clip'], ['sub', 'Subgerente', 'escudo']]);
    let body = [];
    if (tab === 'func') {
      // 1.8.5: cobertura de cada setor em quadradinhos (6h–18h, 18h–22h, 22h–6h): verde 2 ou mais, amarelo 1, vermelho ninguém
      const cv = cobertura(s), resumo = cv.filter(x => x.ok);
      const setores = resumo.length ? h('div', { class: 'setores' }, ...resumo.map(x => { const n = x.n, so = !NOITE_ROLES.has(x.role), qtd = s.staff.filter(o => o.role === x.role).length, falta = so ? n.dia < 2 : (n.dia < 2 || n.tarde < 2 || n.madrugada < 2);
        return h('div', { class: 'setor', style: falta ? 'border-color:#e08a1e' : '' }, av({ id: 2, role: x.role, sat: 0.9 }, 42, { semHumor: true, semNivel: true }), h('div', { style: 'min-width:0' }, h('b', {}, `${qtd} ${C.roles[x.role].nome}`), quadradinhos(so ? [n.dia, null, null] : [n.dia, n.tarde, n.madrugada]))); })) : null;
      const leg = resumo.length ? saibaMais(this, 'cob', 'Quadradinhos: 6h–18h · 18h–22h · 22h–6h.', 'Verde: 2 ou mais trabalhando (o ideal). Amarelo: só 1. Vermelho: ninguém. Turnos: Dia 6h–18h · Noite 18h–6h (+25%) · Integral 6h–22h (+40%). Nos intervalos, pelo menos 2 de cada setor continuam trabalhando.') : null;
      const ped = pedidos(s);
      const cartao = st => { const cor = COR_FUNCAO[st.role] || C.roles[st.role]?.cor || '#888';
        return h('div', { class: 'pfig', onclick: e => { if (e.target.closest('button')) return; this.closeModal(); if (!st.fora) this.g.controls.centerOn(st.x, st.z, 35); this.select('staff', st.id); } },
          st.pedido ? h('span', { class: 'bal' }, icon('balao', 24)) : null, h('span', { class: 'sal' }, money(salarioDia(st))), av(st, 74), h('b', {}, st.name.split(' ')[0]),
          h('span', { class: 'fun', style: `background:${cor}` }, C.roles[st.role].nome),
          h('div', { class: 'pills' }, h('span', { class: 'pill' }, icon(turnoDe(st) === 'noite' ? 'moon' : 'sun', 14), TURNOS[turnoDe(st)].nome), emExperiencia(s, st) ? h('span', { class: 'pill' }, icon('frasco', 14)) : null, st.curso ? h('span', { class: 'pill' }, icon('capelo', 14)) : null),
          h('div', { class: 'mini' }, icon('energia', 16), h('div', { class: 'tm' }, h('i', { style: `width:${clamp(st.energy) * 100}%;background:${corBarra(st.energy)}` })), icon('bemestar', 16), h('div', { class: 'tm' }, h('i', { style: `width:${clamp(st.sat) * 100}%;background:${corBarra(st.sat)}` }))),
          h('div', { class: 'sit' }, situacao(s, st, taskName))); };
      body = s.staff.length ? [setores, leg, ...ped.map(q => this.pedidoCard(q)), h('div', { class: 'figs' }, ...s.staff.map(cartao))]
        : [...ped.map(q => this.pedidoCard(q)), vazio('equipe', 'Ninguém contratado ainda', 'Comece com um tratador: ele alimenta os animais e limpa os recintos.', bt('clip', 'Ver currículos', () => { this.tabs.equipe = 'cv'; this.renderModal(); }, 'sm'))];
    }
    else if (tab === 'cv') {
      const nxt = Math.max(0, s.hiring.nextAt - now);
      const cvCard = c => { const T = c.role === 'subgerente' ? TRACOS_GERENTE : TRACOS_EQUIPE, cor = COR_FUNCAO[c.role] || C.roles[c.role]?.cor || '#888';
        const go = turno => { const r = hire(s, c.id, turno); if (!r.ok) return this.toast(r.msg, 'ruim');
          this.toast((r.person.oculto ? `Bem-vind${/a$/.test(c.name.split(' ')[0]) ? 'a' : 'o'}, ${c.name}! Em experiência por ${EXP_DIAS} dias; os traços aparecem depois de 1 dia de trabalho.` : r.person.traits.length ? `${c.name} foi contratad${/a$/.test(c.name.split(' ')[0]) ? 'a' : 'o'}! Em experiência por ${EXP_DIAS} dias. Traço: ${T[r.person.traits[0]].nome}.` : `${c.name} foi contratad${/a$/.test(c.name.split(' ')[0]) ? 'a' : 'o'}! Em experiência por ${EXP_DIAS} dias.`) + (turno ? ` Turno ${TURNOS[turno].nome.toLowerCase()}.` : ''), !r.person.oculto && r.person.traits.length && !T[r.person.traits[0]].bom ? 'ruim' : 'bom'); this.renderModal(); };
        const sug = turnoSugerido(s, c.role);
        return h('div', { class: 'pfig cvfig' },
          h('div', { class: 'cvtopo' }, av({ ...c, sat: 0.8 }, 64, { semHumor: true, semNivel: true }), h('div', { style: 'min-width:0' }, h('b', { style: 'font:600 15px var(--fh)' }, c.name), h('div', {}, h('span', { class: 'fun', style: `background:${cor}` }, C.roles[c.role].nome), h('span', { class: 'sal' }, money(c.salary) + '/dia')), h('div', { class: 'muted conf-ic' }, icon('relogio', 14), `expira em ${Math.max(0, Math.floor((c.expiresAt - now) / 3600e3))} h`))),
          h('div', { class: 'attr' }, ...Object.entries(c.attrs).flatMap(([k, v]) => [h('span', {}, ATTR_NOME[k]), estrelas(v, 5, 16)])),
          h('div', { class: 'pills' }, ...(!c.entrev ? [pill('lupa', 'Traços: ???')] : c.hidden.length ? c.hidden.map(t => pill(T[t].bom ? 'ok' : 'warn', `${T[t].nome}: ${T[t].desc}`, T[t].bom ? 'bom' : 'ruim')) : [pill('ok', 'Entrevistado: sem traços especiais', 'bom')])),
          h('div', { class: 'acts' }, c.role === 'subgerente' ? h('button', { class: 'btn sm', onclick: () => go() }, 'Contratar')
            : Object.entries(TURNOS).filter(([k]) => k !== 'noite' || NOITE_ROLES.has(c.role)).map(([k, X]) => h('button', { class: 'btn sm ' + (k === sug ? '' : 'sec'), title: horarioTxt(k), onclick: () => go(k) }, k === sug ? icon('star', 16) : null, `${X.nome} ${money(Math.round(c.salary * X.mult))}`))),
          h('div', { class: 'acts' }, c.entrev ? null : bt('lupa', `Entrevistar ${money(ENTREVISTA)}`, () => { const r = entrevistar(s, c.id); if (!r.ok) return this.toast(r.msg, 'ruim'); this.toast(r.tracos.length ? `Entrevista: ${c.name} é ${T[r.tracos[0]].nome}.` : `Entrevista: ${c.name} não tem traços especiais.`, r.tracos.length && !T[r.tracos[0]].bom ? 'ruim' : 'bom'); this.renderModal(); }, 'sec sm', s.money < ENTREVISTA),
            bt('x', 'Dispensar', () => { s.candidates = s.candidates.filter(x => x !== c); this.renderModal(); }, 'sec sm'))); };
      body = [h('div', { class: 'muted conf-ic' }, icon('balao', 16), `Próximo currículo em ${Math.floor(nxt / 3600e3)} h ${Math.floor((nxt % 3600e3) / 60e3)} min (tempo real).`),
        ...s.candidates.slice().reverse().map(cvCard),
        s.candidates.length ? saibaMais(this, 'cvinfo', `A estrela marca o turno que mais falta no setor.`, `Dia 6h–18h · Noite 18h–6h · Integral 6h–22h. A entrevista (${money(ENTREVISTA)}) mostra os traços antes de contratar; sem ela, aparecem depois de 1 dia de trabalho. Todo contratado passa ${EXP_DIAS} dias em experiência (dispensa sem custo). Máximo de 10 currículos; cada um expira em 72 h.`)
          : vazio('cv', 'Nenhum currículo agora', 'Chega um novo de tempos em tempos. Inaugure uma nova área (Gerência > Áreas) para receber mais.')];
    } else {
      const P = s.policies, tog = (k, ic, label, desc) => h('div', { class: 'cfg' }, icon(ic, 26), h('div', { class: 'txt' }, h('b', {}, label), h('div', { class: 'muted' }, desc)), h('button', { class: 'btn sm ' + (P[k] ? '' : 'sec'), onclick: () => { P[k] = !P[k]; this.renderModal(); } }, P[k] ? 'Ligado' : 'Desligado'));
      body = [saibaMais(this, 'sub', `Vagas: ${s.managers.length}/${VAGAS[s.areaLevel]}. O subgerente despacha a equipe sozinho seguindo suas regras.`, 'Sem subgerente, as emergências esperam por você.', 'dica'),
        ...s.managers.map(m => fig('', ...this.personCard(m, true))),
        s.managers.length ? null : vazio('equipe', 'Nenhum subgerente', 'Procure um currículo de subgerente na aba Currículos.'),
        secao('escudo', 'Regras do subgerente'),
        tog('doencaPrimeiro', 'saude', 'Doença primeiro', 'Animais doentes têm prioridade.'), tog('segurancaPrimeiro', 'cercaC', 'Segurança primeiro', 'Cercas e portões antes de fome e doença.'), tog('fugaImediata', 'warn', 'Fuga imediata', 'Em fuga, despacha na hora, sem esperar.')];
    }
    return h('div', {}, topoModal('Equipe', 'team', 'equipe'), bar, ...body.filter(Boolean));
  }
  // 1.8.7: Metas com 3 abas — Metas (fixas + desafios sem fim), Espécies (trancadas e como liberar) e Pesquisa (projetos)
  _metasBadge(s) {
    const C = content(s), P = PG.prog(s);
    const prontas = Object.keys(C.species).filter(sp => !C.species[sp].inativo && PG.prontaParaLiberar(s, sp)).length;
    const proj = Object.entries(PG.PROJETOS).filter(([k, J]) => !P.proj[k] && P.pesq >= J.pesq).length;
    return prontas + proj;
  }
  mMetas() {
    const s = this.s, C = content(s), P = PG.prog(s), D = P.des;
    const [tab, bar] = this.tabBar('metas', [['metas', 'Metas', 'target'], ['esp', 'Espécies', 'cadeado'], ['pesq', 'Pesquisa', 'lupa']]);
    const dec = v => String(v).replace('.', ',');
    const pts = h('div', {}, tiles([tile('lupa', String(Math.floor(P.pesq)), 'pesquisa'), tile('folha', String(Math.floor(P.consTotal)), 'conservação'), tile('nivel', String(D.nivel), 'nível do zoo')]),
      h('div', { class: 'muted', style: 'text-align:center;margin:-2px 0 6px' }, `Por dia: +${dec(PG.pesquisaDia(s))} de pesquisa e +${dec(PG.conservacaoDia(s))} de conservação`));
    let body = [];
    if (tab === 'metas') {
      const done = METAS.filter(m => s.metas[m.id]).length, fixas = done === METAS.length;
      const card = m => fig('', h('div', { class: 'top' }, h('span', { style: 'display:flex;gap:8px;align-items:center;min-width:0' }, icon(s.metas[m.id] ? 'trophy' : 'target', 28), h('span', {}, h('b', {}, m.nome), h('div', { class: 'muted' }, m.desc))), h('span', { class: 'pill ' + (s.metas[m.id] ? 'bom' : 'sol') }, icon('coin', 14), money(m.premio))));
      const des = g => fig('desafio', h('div', { class: 'top' }, h('span', { style: 'display:flex;gap:8px;align-items:center;min-width:0' }, icon(PG.DES_IC[g.tipo] || 'target', 28), h('span', {}, h('b', {}, g.nome), h('div', { class: 'muted' }, g.desc))),
        h('span', { class: 'pills', style: 'flex-direction:column;align-items:flex-end' }, h('span', { class: 'pill sol' }, icon('coin', 14), money(g.din)), g.pesq ? h('span', { class: 'pill' }, icon('lupa', 14), '+' + g.pesq) : null, g.cons ? h('span', { class: 'pill bom' }, icon('folha', 14), '+' + g.cons) : null)));
      const pend = METAS.filter(m => !s.metas[m.id]), feitas = METAS.filter(m => s.metas[m.id]);
      body = [tiles([tile('trophy', `${done} de ${METAS.length}`, 'metas cumpridas', done / METAS.length, '#f2c14e'), tile('nivel', `Nível ${D.nivel}`, `${D.feitos} desafios`, (D.feitos % 3) / 3, '#7b5cd6')], 2),
        fixas ? secao('nivel', 'Desafios do zoo', pill('star', `${3 - (D.feitos % 3)} para o nível ${D.nivel + 1}`, 'sol')) : null,
        fixas ? (D.ativos.length ? h('div', {}, ...D.ativos.map(des)) : vazio('caderno', 'Desafios a caminho', 'Novos desafios chegam na próxima hora de jogo.')) : dica('nivel', 'Desafios sem fim', h('div', { class: 'muted' }, `Termine as ${METAS.length} metas para abrir os desafios do zoo: sempre 3 de cada vez, com dinheiro, pesquisa e conservação de prêmio. A cada 3, o zoo sobe de nível.`)),
        pend.length ? secao('target', 'Metas para cumprir') : null, ...pend.map(card),
        feitas.length ? secao('trophy', 'Metas cumpridas') : null, ...feitas.map(card)];
    } else if (tab === 'esp') {
      const sps = Object.entries(C.species).filter(([, S]) => !S.inativo);
      const tranc = sps.filter(([k]) => !PG.liberada(s, k)), lib = sps.filter(([k]) => PG.liberada(s, k));
      const cardT = ([k, S]) => { const L = PG.requisitos(s, k), ok = L.every(r => r.ok), req = PG.reqDe(s, k) || {};
        return fig('esp' + (ok ? ' pronta' : ' tranc'), h('div', { class: 'top' }, h('span', { style: 'display:flex;gap:10px;align-items:center;min-width:0' }, h('span', { class: 'lockret' }, mini(s, k, 52), ok ? null : h('i', {}, icon('cadeado', 22))), h('span', {}, h('b', {}, S.nome), h('div', { class: 'muted' }, ZOOPEDIA[k]?.status || C.biomes[S.bioma]?.nome || ''))),
          ok ? h('span', { class: 'pill bom' }, icon('ok', 14), 'pronto!') : h('span', { class: 'pill' }, icon('cadeado', 14), 'trancado')),
          h('div', { class: 'reqs' }, ...L.map(r => h('div', { class: 'req' + (r.ok ? ' ok' : '') }, icon(r.ok ? 'ok' : r.ic, 18), h('span', {}, r.txt), h('small', {}, r.ok ? (r.k === 'lic' ? 'paga ao liberar' : r.gasta ? 'gasta ao liberar' : 'feito') : r.falta)))),
          bt(ok ? 'cadeado' : 'relogio', ok ? (req.lic ? `Liberar · ${money(req.lic)}` : 'Liberar') : 'Ainda não dá', () => { const r = PG.liberar(s, k); this.toast(r.msg, r.ok ? 'conquista' : 'ruim'); if (r.ok) { sound.cash(); } this.renderModal(); }, 'sm' + (ok ? '' : ' sec'), !ok, { style: 'margin-top:6px;width:100%' })); };
      body = [pts, dica('lampada', 'Como liberar', h('div', { class: 'muted' }, 'Espécies novas abrem com estrelas de reputação, pontos de conservação (animais ameaçados bem cuidados e placas educativas), pontos de pesquisa (veterinários e a clínica) e uma licença paga. Pesquisa e licença são gastas; estrelas e conservação só precisam ser alcançadas.')),
        tranc.length ? secao('cadeado', `Trancadas (${tranc.length})`) : vazio('animais', 'Todas liberadas!', 'O seu zoo já pode ter todas as espécies.'), ...tranc.map(cardT),
        secao('ok', `Liberadas (${lib.length})`), h('div', { class: 'libgrid' }, ...lib.map(([k, S]) => h('div', { class: 'libsp' }, mini(s, k, 44), h('small', {}, nomeCurto(C, S)))))];
    } else {
      const cardP = ([k, J]) => { const feito = !!P.proj[k], ok = !feito && P.pesq >= J.pesq;
        return fig('proj' + (feito ? ' feito' : ''), h('div', { class: 'top' }, h('span', { style: 'display:flex;gap:8px;align-items:center;min-width:0' }, icon(J.ic, 30), h('span', {}, h('b', {}, J.nome), h('div', { class: 'muted' }, J.desc))),
          feito ? h('span', { class: 'pill bom' }, icon('ok', 14), 'feito') : h('span', { class: 'pill' + (ok ? ' sol' : '') }, icon('lupa', 14), String(J.pesq))),
          feito ? null : bt('lupa', ok ? `Pesquisar · ${J.pesq} pontos` : `Faltam ${Math.ceil(J.pesq - P.pesq)} pontos`, () => { const r = PG.pesquisar(s, k); this.toast(r.msg, r.ok ? 'conquista' : 'ruim'); if (r.ok) sound.cash(); this.renderModal(); }, 'sm' + (ok ? '' : ' sec'), !ok, { style: 'margin-top:6px;width:100%' })); };
      body = [pts, dica('lupa', 'De onde vem a pesquisa', h('div', { class: 'muted' }, 'Todo dia: 1 ponto, mais cada veterinário (mais experiente, mais pontos), a clínica, o centro de cuidados e cada espécie diferente no zoo. Os pontos servem para os projetos abaixo e para liberar espécies.')),
        ...Object.entries(PG.PROJETOS).map(cardP)];
    }
    return h('div', {}, topoModal('Metas', 'target', 'metas'), bar, ...body.filter(Boolean));
  }
  // 1.8.7b: família do animal (casal, gestação, mãe, fase de crescimento)
  familiaCard(a, S, g) {
    const s = this.s; if (!S) return null;
    const G = FIL.gestacao(s, a), par = FIL.parceiro(s, a), mae = a.mae ? s.animals.find(b => b.id === a.mae) : null, fil = s.animals.filter(b => b.mae === a.id && FIL.ehFilhote(S, b));
    if (!G && !par && !mae && !fil.length && !FIL.ehFilhote(S, a)) return null;
    const lin = [];
    if (G) lin.push(barraIc('coracao', `Gestação · faltam ${G.faltam < 1 ? 'menos de 1 dia' : Math.ceil(G.faltam) + ' dias'}`, G.pct, '#d6587a', pct(G.pct)));
    if (FIL.ehFilhote(S, a)) { const ad = FIL.adultoDe(S, a); lin.push(barraIc('mamadeira', `${FIL.FASE_NOME[FIL.faseDe(S, a)]} · adulto em ${Math.max(1, Math.ceil(ad - a.age))} dia${Math.ceil(ad - a.age) > 1 ? 's' : ''}`, Math.min(1, a.age / ad), '#6bb04a', pct(Math.min(1, a.age / ad)))); }
    const nomes = [];
    if (par) nomes.push(h('span', { class: 'pill' }, icon('coracao', 14), (G ? 'Pai: ' : 'Casal com ') + par.name));
    if (mae) nomes.push(h('span', { class: 'pill' }, icon('femea', 14), 'Mãe: ' + mae.name));
    if (fil.length) nomes.push(h('span', { class: 'pill bom' }, icon('mamadeira', 14), `${fil.length} filhote${fil.length > 1 ? 's' : ''}: ${fil.map(b => b.name).join(', ')}`));
    return fig('familia', h('b', { class: 'conf-ic' }, icon('coracao', 20), 'Família'), ...lin, nomes.length ? h('div', { class: 'pills', style: 'margin-top:4px' }, ...nomes) : null);
  }
  // 1.8.7c: gripe no recinto (quem está doente, risco de passar e Quarentena)
  quarentena(id) { const r = IMP.quarentenar(this.s, id); this.toast(r.msg, r.ok ? 'bom' : 'ruim'); this.refresh(); }
  gripeCard(hb) {
    const s = this.s, D = s.animals.filter(a => a.hab === hb.id && IMP.contagioso(s, a)); if (!D.length) return null;
    const R = IMP.riscoContagio(s, hb), doentes = D.filter(a => a.sick), indo = a => s.staff.some(x => x.task?.type === 'treat' && x.task.target === a.id);
    return fig('perigo', h('div', { class: 'top' }, h('b', { class: 'conf-ic' }, icon('virus', 20), 'Gripe no recinto'), pill('warn', 'risco ' + R.nivel, R.nivel === 'baixo' ? 'bom' : R.nivel === 'médio' ? 'sol' : 'ruim')),
      h('div', { class: 'muted', style: 'margin:3px 0 6px' }, `${doentes.length ? `${doentes.length} doente${doentes.length > 1 ? 's' : ''}` : 'Já medicado, mas ainda passa por algumas horas'}. ${R.sujo ? 'Limpar o recinto diminui o risco. ' : ''}${R.cheio ? 'Recinto cheio passa mais rápido: amplie. ' : ''}${R.vac ? 'As Vacinas estão ajudando.' : ''}`),
      ...doentes.map(a => h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, mini(s, a.sp, 28), a.name), indo(a) ? h('span', { class: 'muted' }, 'veterinário a caminho') : h('button', { class: 'btn sm', onclick: () => this.quarentena(a.id) }, icon('clinica', 16), 'Quarentena'))));
  }
  // 1.8.7b: "Permitir filhotes" e situação da família no recinto
  filhotesCard(hb) {
    const s = this.s, C = content(s), sps = [...new Set(s.animals.filter(a => a.hab === hb.id).map(a => a.sp))];
    const gest = s.animals.filter(a => a.hab === hb.id && a.gest).length, bebes = s.animals.filter(a => a.hab === hb.id && FIL.ehFilhote(C.species[a.sp], a)).length;
    const lot = sps.filter(sp => FIL.vagasGrupo(s, hb, sp) <= 0).map(sp => C.species[sp].nome.toLowerCase());
    const casal = sps.some(sp => { const S = C.species[sp], g = FIL.aptos(s, hb, sp, S); return g.some(a => a.sex === 'M') && g.some(a => a.sex === 'F'); });
    const on = FIL.permite(hb);
    const msg = !on ? 'Desligado: nenhuma gestação nova neste recinto (as que começaram terminam).' : lot.length ? `Lotado de ${lot.join(' e ')}: amplie o recinto ou doe um animal para nascerem filhotes.` : casal ? 'Casal bem cuidado (bem-estar acima de 70%) pode ter filhote.' : 'Precisa de um macho e uma fêmea adultos da mesma espécie.';
    return fig('filhotes', h('div', { class: 'top' }, h('b', { class: 'conf-ic' }, icon('mamadeira', 20), 'Filhotes'), h('span', { class: 'pills' }, gest ? pill('coracao', `${gest} grávida${gest > 1 ? 's' : ''}`, 'bom') : null, bebes ? pill('mamadeira', `${bebes} filhote${bebes > 1 ? 's' : ''}`, 'bom') : null)),
      h('div', { class: 'muted', style: 'margin:4px 0' }, msg),
      h('div', { class: 'row' }, h('span', { class: 'conf-ic' }, icon('coracao', 18), 'Permitir filhotes'), h('button', { class: 'btn sm ' + (on ? '' : 'sec'), onclick: () => { hb.filhotes = !on; this.toast(hb.filhotes ? 'Filhotes permitidos neste recinto.' : 'Sem filhotes novos neste recinto.', 'info'); this.renderSheet(); } }, on ? 'Ligado' : 'Desligado')));
  }
  // 1.8.7b: pedido de doação ou resgate (abre sozinho quando chega e pelo botão "pedido")
  mPedido() {
    const s = this.s, C = content(s), L = PED.pendentes(s);
    if (!L.length) return h('div', {}, topoModal('Pedidos', 'caixa', 'metas'), vazio('caixa', 'Nenhum pedido agora', 'De vez em quando outros zoos oferecem animais e chegam animais resgatados. Fique de olho!'));
    const card = p => { const S = C.species[p.sp], hb = s.habitats.find(x => x.id === p.hab), imp = PED.impedimento(s, p), resg = p.tipo === 'resgate', faltam = Math.max(0, p.expira - s.clock.min);
      const pts = Math.round((resg ? PED.PEDIDOS.consResgate : PED.PEDIDOS.consRecebe) * PG.pesoAmeaca(s, p.sp));
      return fig('pedido ' + p.tipo, h('div', { class: 'ftopo' }, polaroid(ret(s, p.sp, p.sex, 84), resg ? 'Resgate' : 'Doação', resg ? 3 : -3),
          h('div', { class: 'info' }, placa(S?.nome || p.sp, null, 'animal'), fita(resg ? '#3d8f9e' : '#5c9a3f', icon(p.sex === 'M' ? 'macho' : 'femea', 16), `${p.sex === 'M' ? 'macho' : 'fêmea'} · ${resg ? 'resgate' : 'doação'}`),
            h('div', { class: 'muted' }, resg ? `${p.de.charAt(0).toUpperCase() + p.de.slice(1)} encontrou este animal machucado. Ele fica uns dias na clínica e depois vai para o ${hb?.name || 'recinto'}.` : `O ${p.de} quer doar este animal de graça. Ele vem de caminhão para o ${hb?.name || 'recinto'}.`))),
        h('div', { class: 'pills' }, pill('folha', `+${pts} de conservação`, 'bom'), pill('coin', 'grátis', 'sol'), pill('relogio', `responda em ${Math.floor(faltam / 60)} h`)),
        imp ? dica('warn', 'Ainda não dá', h('div', { class: 'muted' }, imp)) : null,
        h('div', { style: 'display:flex;gap:6px;margin-top:8px' }, bt('ok', 'Aceitar', () => { const r = PED.aceitar(s, p.id); this.toast(r.msg, r.ok ? 'conquista' : 'ruim'); if (r.ok) sound.cash(); if (!PED.pendentes(s).length) this.closeModal(); else this.renderModal(); }, '', !!imp, { style: 'flex:1' }),
          bt('x', 'Recusar', () => { PED.recusar(s, p.id); if (!PED.pendentes(s).length) this.closeModal(); else this.renderModal(); }, 'sec', false, { style: 'flex:1' }))); };
    return h('div', {}, topoModal(L.length > 1 ? `${L.length} pedidos` : L[0].tipo === 'resgate' ? 'Pedido de resgate' : 'Pedido de doação', L[0].tipo === 'resgate' ? 'clinica' : 'caixa', 'metas'), ...L.map(card),
      h('div', { class: 'muted', style: 'text-align:center;margin-top:6px' }, 'Com o app fechado, o subgerente aceita o que couber.'), this.parado ? h('div', { class: 'rd-tempo' }, icon('relogio', 16), 'O tempo volta sozinho quando você responder.') : null);
  }
  // 1.8.7: retrato com cadeado (espécie trancada) e o quadrinho "como liberar" na gaveta de construção
  retLock(sp, size) { const lk = !PG.liberada(this.s, sp); return h('span', { class: 'lockret' + (lk ? ' on' : '') }, mini(this.s, sp, size), lk ? h('i', {}, icon('cadeado', Math.round(size * 0.45))) : null); }
  lockBox(sp) {
    const s = this.s, S = content(s).species[sp], L = PG.requisitos(s, sp), ok = L.every(r => r.ok);
    return h('div', { class: 'lockbox' }, h('b', {}, icon('cadeado', 18), `${S.nome}: ${ok ? 'pronto para liberar!' : 'como liberar'}`), h('div', { class: 'reqs' }, ...L.map(r => h('div', { class: 'req' + (r.ok ? ' ok' : '') }, icon(r.ok ? 'ok' : r.ic, 16), h('span', {}, r.txt), h('small', {}, r.ok ? 'ok' : r.falta)))),
      bt('cadeado', ok ? 'Liberar agora' : 'Ver em Metas', () => { if (ok) { const r = PG.liberar(s, sp); this.toast(r.msg, r.ok ? 'conquista' : 'ruim'); if (r.ok) sound.cash(); this.renderDrawer(); } else { this.toggleBuild(false); this.openModal('metas', 'esp'); } }, 'sm', false, { style: 'margin-top:4px' }));
  }
  // 1.8.7: conservação do prédio (envelhece) e Reformar
  condCard(f) {
    const s = this.s, C = content(s); if (!GA.envelhece(C, f)) return null;
    const c = f.cond ?? 1, ob = f.reforma && OB.obraById(s, f.reforma);
    if (ob) return this.obraCard(ob);
    const est = GA.estadoDe({ cond: c }), custo = GA.custoReforma(s, f);
    const TX = { bom: 'Em bom estado.', velho: 'Desgastado: os visitantes reparam e reclamam.', ruim: 'Muito velho: precisa de reforma!' };
    return fig('', barraIc('martelo', 'Conservação', c, corBarra(c), pct(c)), h('div', { class: 'muted' }, TX[est] + ` Fica fechado durante a reforma (${minObra(GA.duracaoReforma(s, f))}).`),
      bt('martelo', c >= 0.95 ? 'Novinho em folha' : `Reformar · ${money(custo)}`, () => { const r = GA.reformar(s, f.id, Date.now()); if (!r.ok) return this.toast(r.msg, 'ruim'); sound.cash(); this.toast('Reforma começou!', 'conquista'); this.renderSheet(); }, 'sm' + (est === 'bom' ? ' sec' : ''), c >= 0.95 || s.money < custo, { style: 'margin-top:6px;width:100%' }));
  }
  mMenu() {
    const s = this.s, g = this.g;
    const [tab, bar] = this.tabBar('menu', [['cfg', 'Configurações', 'gear'], ['save', 'Progresso', 'disquete'], ['dlc', 'DLCs', 'brilho'], ['news', 'Novidades' + (g.updateInfo?.available ? ' •' : ''), 'novo'], ['ajuda', 'Ajuda', 'ajuda']]);
    let body = [];
    // cada opção: ícone, nome, uma frase curta e o resto no "saiba mais"
    const linha = (k, ic, label, curto, longo, botao) => h('div', { class: 'cfg' }, icon(ic, 26), h('div', { class: 'txt' }, h('b', {}, label), saibaMais(this, 'cfg:' + k, curto, longo)), botao);
    const tg = (k, ic, label, curto, longo, after) => linha(k, ic, label, curto, longo, h('button', { class: 'btn sm ' + (s.settings[k] ? '' : 'sec'), onclick: () => { s.settings[k] = !s.settings[k]; after?.(); this.renderModal(); } }, s.settings[k] ? 'Ligado' : 'Desligado'));
    if (tab === 'cfg') body = [
      h('div', { class: 'cfg' }, icon('eye', 26), h('div', { class: 'txt' }, h('b', {}, 'Gráficos'), saibaMais(this, 'cfg:graf', 'Um gráfico só, com 3 perfis de desempenho.', 'Leve: para bateria fraca ou celular simples (animais mais leves, sem sombra do sol). Equilibrado: céu de verdade que muda com a hora, terreno com textura, capim e pelo de perto. Máximo: tudo, com sombra mais fina, mais capim e pelo de mais longe (baixa uns 2,5 MB na primeira vez).'),
        h('span', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-top:6px' }, ...['baixo', 'alto', 'ultra'].map(q => h('button', { class: 'btn sm ' + (s.settings.quality === q ? '' : 'sec'), onclick: () => { g.setQuality(q); this.renderModal(); } }, PERFIS[q]))))),
      tg('autoQualidade', 'reciclar', 'Ajuste automático', 'Se o jogo ficar lento, fica mais leve sozinho.', 'Reduz a resolução e depois passa para um perfil mais leve (Máximo → Equilibrado → Leve).'),
      tg('subSoFechado', 'escudo', 'Subgerente só com o jogo fechado', 'Com o jogo aberto, os alertas são seus.', 'Ligado: o subgerente só age enquanto o app está fechado ou o celular bloqueado (e ao avançar o relógio). Desligado: ele age também com o jogo aberto.'),
      tg('selvagem', 'pata', 'Modo selvagem', 'Animais perigosos podem atacar quem entra sem cuidado.', 'Leão, tigre, hipopótamo, rinoceronte, elefante e gorila podem atacar quem entra no recinto sem recolhê-los antes nas tocas ou sedá-los. O funcionário fica ferido e 1 dia afastado; ninguém morre. No Modo Tranquilo o animal só ameaça e o serviço atrasa. Desligado: nenhum ataque e os serviços não precisam recolher ninguém. No AO VIVO você é um observador: os animais nunca atacam você.'),
      tg('pausaAlerta', 'pause', 'Parar o tempo ao responder o rádio', 'O jogo só para com a mensagem aberta.', 'Os alertas chegam pelo rádio e o jogo continua andando. Ao abrir uma mensagem o tempo para, e volta sozinho quando você responde ou fecha. Desligado: o tempo nunca para. No AO VIVO nunca para.'),
      tg('economia', 'folha', 'Economia de calor e bateria', 'O celular esquenta menos.', 'Usa uma resolução um pouco menor e para as animações de enfeite (vento nas plantas, borboletas, vaga-lumes, folhas caindo, gotas, pelo de longe, retratos parados). O jogo roda sempre a 30 quadros por segundo, com ou sem a Economia.', () => g.applyEco()),
      tg('telaLigada', 'sun', 'Manter a tela ligada', 'A tela não apaga sozinha.', 'Gasta um pouco mais de bateria.', () => g.wakeSync()),
      tg('emojis', 'feliz', 'Emojis dos personagens', 'Carinhas acima de visitantes e funcionários, de perto e no AO VIVO.', 'Mostram fome, banheiro, cansaço, alegria, bronca, susto e as cenas dos animais. Aparecem só com a câmera perto (e sempre no AO VIVO) e somem ao afastar. Na Economia de calor e bateria aparecem sem animação; no perfil Leve aparecem menos ao mesmo tempo.'),
      tg('mostrarFps', 'grafico', 'Mostrar FPS', 'Quadros por segundo no canto.', 'Mostra quantos quadros por segundo o aparelho está desenhando.'),
      linha('tranq', 'folha', 'Modo Tranquilo', 'Sem fugas e sem mortes por falta de cuidados.', 'Bom para construir com calma.', h('button', { class: 'btn sm ' + (s.settings.tranquilo ? '' : 'sec'), onclick: () => { s.settings.tranquilo = !s.settings.tranquilo; this.renderModal(); } }, s.settings.tranquilo ? 'Ligado' : 'Desligado')),
      linha('fugas', 'warn', 'Fuga de animais', s.settings.tranquilo ? 'Desligada pelo Modo Tranquilo.' : 'Desligue para não ter fugas.', '', h('button', { class: 'btn sm ' + (s.settings.fugas && !s.settings.tranquilo ? '' : 'sec'), disabled: s.settings.tranquilo, onclick: () => { s.settings.fugas = !s.settings.fugas; this.renderModal(); } }, s.settings.fugas && !s.settings.tranquilo ? 'Ativa' : 'Desligada')),
      secao('som', 'Som'),
      tg('som', 'som', 'Som', 'Cliques, dinheiro, alertas e vozes dos animais.', ''),
      tg('ambiente', 'arvore', 'Sons do ambiente', 'Pássaros de dia, grilos à noite e o público.', '', () => sound.configure(s.settings)),
      h('div', { class: 'cfg' }, icon('som', 26), h('div', { class: 'txt' }, h('b', {}, 'Volume'), h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(s.settings.volume * 100), oninput: e => { s.settings.volume = +e.target.value / 100; sound.configure(s.settings); }, onchange: () => sound.cash() })))];
    else if (tab === 'save') body = [
      fig('', h('b', {}, icon('disquete', 20), 'Salvamento automático'), h('div', { class: 'muted' }, `A cada 15 segundos e ao sair. Último: ${g.lastSave ? new Date(g.lastSave).toLocaleTimeString('pt-BR') : '—'} (${{ idb: 'no aparelho', ls: 'no navegador', mem: 'só na memória: exporte para não perder' }[g.saveWhere] || '—'}).`),
        h('div', { class: 'items', style: 'margin-top:8px' }, bt('disquete', 'Salvar agora', async () => { await g.save(); this.toast('Jogo salvo. Tudo guardadinho!', 'bom'); this.renderModal(); }),
          bt('baixar', 'Exportar arquivo', () => g.exportSave(), 'sec'), bt('subir', 'Importar arquivo', () => g.importSave(), 'sec'),
          bt('copiar', 'Copiar save', () => g.copySave(), 'sec'), bt('baixar', 'Colar save', () => this.askText('Cole aqui o save copiado', '', t => g.pasteSave(t), true), 'sec')),
        saibaMais(this, 'save', 'Exporte o save de vez em quando como cópia de segurança.', 'No iPhone, o sistema pode limpar dados de sites pouco usados.')),
      fig('', h('b', {}, icon('nuvem', 20), 'Sincronia com o Google Drive'),
        saibaMais(this, 'drive', 'Jogue no celular e no iPad com o mesmo zoológico.', 'O save fica numa pasta oculta do jogo no seu Drive (o jogo não vê seus outros arquivos). Ao abrir, o mais recente é carregado; mudanças são enviadas a cada 3 minutos e ao sair. Se os dois aparelhos mudaram, o jogo pergunta qual manter. Os gráficos, som e economia continuam separados em cada aparelho.'),
        h('div', { class: 'row' }, h('div', {}, h('b', { style: 'font:600 14px var(--fh)' }, 'Estado'), h('div', { class: 'muted' }, g.drive.status + (g.drive.lastSync ? ` · último contato ${new Date(g.drive.lastSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''))),
          g.drive.ativo ? h('span', { style: 'display:flex;gap:4px' }, h('button', { class: 'btn sm', onclick: () => g.syncDrive() }, 'Sincronizar agora'), h('button', { class: 'btn red sm', onclick: () => g.drive.desligar() }, 'Desligar'))
            : h('button', { class: 'btn sm', disabled: !g.drive.configurado, onclick: () => g.drive.conectar() }, 'Conectar ao Drive')),
        h('div', { class: 'row' }, h('div', {}, h('b', { style: 'font:600 14px var(--fh)' }, 'ID de cliente do Google'), h('div', { class: 'muted' }, g.drive.clientId ? g.drive.clientId.slice(0, 18) + '… (configurado)' : 'Ainda não informado. Crie no Google Cloud (passo a passo no README do projeto) e cole aqui; só precisa fazer uma vez em cada aparelho.')),
          h('button', { class: 'btn sec sm', onclick: () => this.askText('Cole o ID de cliente OAuth (termina com .apps.googleusercontent.com)', g.drive.clientId, async t => { await g.drive.setClientId(t); this.toast('ID salvo. Toque em Conectar ao Drive.', 'bom'); this.renderModal(); }) }, g.drive.clientId ? 'Trocar' : 'Colar ID'))),
      fig('perigo', h('b', {}, icon('brilho', 20), 'Novo jogo'), h('div', { class: 'muted' }, 'O zoológico atual é guardado numa cópia de segurança antes.'),
        h('div', { class: 'items', style: 'margin-top:6px' },
          h('button', { class: 'btn red', onclick: () => this.askConfirm('Começar um novo zoológico (modo Normal)? O atual será substituído.', () => g.newGame({ tranquilo: false })) }, 'Novo jogo · Normal'),
          bt('folha', 'Novo jogo · Tranquilo', () => this.askConfirm('Começar um novo zoológico no Modo Tranquilo? O atual será substituído.', () => g.newGame({ tranquilo: true })), 'red')))];
    else if (tab === 'dlc') body = [fig('', h('div', { class: 'top' }, h('b', {}, icon('pata', 20), 'Jogo base'), pill('ok', 'Instalado', 'bom')), h('div', { class: 'muted' }, 'Savana, floresta e 10 espécies. Não pode ser removido.')),
      ...DLC_CATALOG.map(d => fig('', h('div', { class: 'top' }, h('b', {}, icon('brilho', 20), d.nome), pill(d.estado === 'em_breve' ? 'relogio' : s.packs[d.id] ? 'ok' : 'baixar', d.estado === 'em_breve' ? 'Em breve' : s.packs[d.id] ? 'Instalada' : 'Disponível', s.packs[d.id] ? 'bom' : '')),
        saibaMais(this, 'dlc:' + d.id, d.desc.split('. ')[0] + (d.desc.includes('. ') ? '.' : ''), d.desc.split('. ').slice(1).join('. ')),
        h('div', { class: 'top', style: 'margin-top:6px' }, h('span', { class: 'muted' }, d.tamanho),
          s.packs[d.id] ? h('button', { class: 'btn red sm', onclick: () => g.uninstallPack(d.id) }, 'Desinstalar') : bt('baixar', 'Baixar e instalar', () => g.installPack(d.id), 'sm', d.estado === 'em_breve')))),
      h('p', { class: 'muted' }, 'Ao desinstalar uma expansão, os itens dela no seu parque ficam guardados e desativados no save, e voltam quando você reinstalar.')];
    else if (tab === 'news') { const u = g.updateInfo || {}; body = [
      fig('', h('div', { class: 'top' }, h('b', {}, icon('novo', 20), `Versão instalada: ${APP_VERSION}`), u.available ? h('button', { class: 'btn sm', onclick: () => g.applyUpdate() }, `Atualizar para ${u.latest}`) : bt('reciclar', 'Verificar', async () => { await g.checkUpdate(true); this.renderModal(); }, 'sec sm')),
        h('div', { class: 'muted' }, u.checking ? 'Verificando…' : u.available ? 'Há uma versão nova! Seu progresso é copiado antes de atualizar.' : u.error ? 'Sem conexão para verificar agora.' : u.checked ? 'Você está na versão mais recente.' : 'O jogo verifica sozinho ao abrir, quando há internet.')),
      ...(u.available && u.notes ? [dica('brilho', `Novidades da ${u.latest}`, ...u.notes.map(n => h('div', { class: 'conf-ic', style: 'align-items:flex-start;margin:3px 0' }, icon('pata', 14), rico(n))))] : []),
      ...CHANGELOG.map((c, i) => fig('', h('div', { class: 'top' }, h('b', {}, icon(i ? 'jornal' : 'novo', 20), c.titulo), h('span', { class: 'muted' }, c.data)), ...(i && !this._sm?.has('nov:' + i) ? [h('div', { class: 'conf-ic', style: 'align-items:flex-start;margin:3px 0' }, icon('pata', 14), rico(c.itens[0])), c.itens.length > 1 ? saibaMais(this, 'nov:' + i, '', `+${c.itens.length - 1}`) : null]
        : [...c.itens.map(it => h('div', { class: 'conf-ic', style: 'align-items:flex-start;margin:3px 0' }, icon('pata', 14), rico(it))), i ? saibaMais(this, 'nov:' + i, '', ' ') : null])))]; }
    else { const DIC = [['pessoa', 'Você é o gerente. A equipe faz as rotinas sozinha; você cuida das emergências.'], ['energia', 'Construir > Habitat > Construção rápida: escolha o animal e toque no mapa. O jogo monta o recinto inteiro.'], ['lapis', 'Quem quiser desenhar o próprio recinto usa o Desenho livre, planta vegetação do bioma e compra animais.'],
        ['lampada', 'Cada espécie precisa de bioma, espaço, plantas, terreno, barreira e grupo certos. Toque no recinto para ver as sugestões, cada uma com um botão para resolver.'], ['clip', 'Contrate tratador, veterinário, faxineiro e segurança em Equipe > Currículos.'],
        ['radio', 'Quando algo acontece, a equipe chama pelo rádio com respostas prontas, e o jogo não para. O que ficou sem resposta espera no botão Rádio. Com o app fechado, o subgerente responde.'], ['virus', 'Às vezes um animal pega uma gripe que passa para os outros do recinto: use a Quarentena. Recinto limpo, com espaço, e a pesquisa Vacinas ajudam.'], ['prancheta', 'De vez em quando chega um fiscal, uma visita VIP ou o crítico do jornal. Eles avisam 2 horas antes: dá tempo de limpar e consertar.'], ['lanche', 'Visitantes andam pelos caminhos: coloque lanchonete, mesas, banheiro, loja e placas educativas, e deixe postes, lixeiras e bancos pelo caminho.'],
        ['relogio', 'Tempo: 1 dia de jogo = 1 hora real. A noite passa rápido. Avançar o relógio leva até a manhã (para sozinho em emergência). AO VIVO: ande pelo parque em tempo real.'], ['calendario', 'Salários e manutenção são pagos no fechamento do mês (a cada 30 dias). Comida, remédios e consertos são cobrados na hora.'],
        ['moon', 'Com o app fechado o parque continua em tempo real por até 72 h.'], ['montanha', 'Relevo: molde colinas e lagos fundos em Construir > Relevo. Ilhas com fosso e viveiros com tela estão em Construir > Habitat.'], ['caminhao', 'Para mudar um animal de recinto, toque nele e use Mover.'],
        ['map', 'Câmera: arraste um dedo para mover; pinça para aproximar; dois dedos girando para rodar; dois dedos arrastando para cima ou para baixo para inclinar; toque duplo para chegar perto. Os botões redondos fazem o mesmo, e a bússola volta para o norte.'],
        ['reciclar', 'Errou uma construção? Use Desfazer no canto da tela (vale por 60 segundos).'], ['livro', 'Zoopédia (em Gerência): fatos reais sobre cada espécie e a lista dos seus animais. Toque num animal e use Nome para batizá-lo.'], ['cadeado', 'Espécies novas: em Metas > Espécies aparece o que falta para liberar (estrelas, conservação, pesquisa e licença). Prédio velho? Toque nele e use Reformar.']];
      body = [fig('', h('b', {}, icon('ajuda', 20), 'Como jogar'), ...DIC.map(([ic, tx]) => h('div', { class: 'conf-ic', style: 'align-items:flex-start;margin:7px 0' }, icon(ic, 20), h('span', {}, tx)))),
        bt('capelo', 'Refazer tutorial', () => { this.tut.restart(); this.closeModal(); this.toast('Tutorial reiniciado.', 'bom'); }, '', false, { style: 'margin-top:8px' })]; }
    return h('div', {}, topoModal('Menu', 'gear', 'menu'), bar, ...body);
  }
  advanceMenu() {
    const s = this.s;
    this.showModal(() => h('div', {}, topoModal('Avançar relógio', 'relogio', 'gerencia'), h('p', {}, `Agora: ${fmtClock(s.clock.min)}. O tempo é simulado de verdade (os animais comem, a equipe trabalha). O avanço termina antes se chegar uma mensagem no rádio.`),
      h('div', { class: 'items' }, ...[[7, 'Até amanhã de manhã (7h)', 'sun'], [12, 'Até o meio-dia', 'sun'], [18, 'Até o fim da tarde (18h)', 'moon']].map(([hr, l, ic]) => bt(ic, l, () => { this.closeModal(); this.g.advance(hr); })))));
  }
  showReport(rep, title) {
    if (!rep) return;
    const hrs = Math.floor(rep.minutos / 60), mins = Math.round(rep.minutos % 60);
    const evs = rep.eventos.filter(e => e.kind !== 'info').slice(-30).reverse(), mi = this.s.clock.min % 1440, noite = mi < 360 || mi >= 1080;
    const LOG_IC = { bom: 'ok', ruim: 'warn', perigo: 'siren' };
    const ilu = h('div', { html: ILU.relatorio(noite) });
    this.showModal(() => h('div', {}, topoModal(semEmoji(title), /Relógio/.test(title) ? 'relogio' : 'jornal', 'relatorio'), ilu,
      tiles([tile('relogio', `${hrs} h ${mins} min`, 'de jogo'), tile(rep.dinheiro >= 0 ? 'entra' : 'sai', (rep.dinheiro >= 0 ? '+' : '') + money(rep.dinheiro), 'dinheiro'), tile(rep.alertas ? 'siren' : 'ok', String(rep.alertas), 'alertas abertos'), ...(rep.curriculos > 0 ? [tile('clip', String(rep.curriculos), 'currículos novos')] : [])], rep.curriculos > 0 ? 2 : 3),
      rep.limitado ? dica('info', 'Limite de 72 h', h('div', { class: 'muted' }, 'O parque parou de evoluir depois disso.')) : null,
      rep.parou ? fig('perigo', h('b', {}, icon('warn', 20), 'Relógio parado por emergência'), h('div', { class: 'muted' }, rep.parou)) : null,
      secao('jornal', 'O que aconteceu'), ...(evs.length ? evs.map(e => h('div', { class: 'row' }, h('span', { style: 'display:flex;gap:6px;align-items:flex-start;min-width:0' }, /^\p{Extended_Pictographic}/u.test(e.msg) ? null : icon(LOG_IC[e.kind] || 'info', 18), rico(e.msg, 18)), h('span', { class: 'muted', style: 'white-space:nowrap' }, fmtClock(e.t).replace('Dia ', 'D')))) : [vazio('tranquilo', 'Tudo tranquilo', 'Os bichos e a equipe cuidaram de tudo direitinho.')]),
      h('button', { class: 'btn', style: 'margin-top:10px;width:100%', onclick: () => this.closeModal() }, 'Continuar')));
  }
  toast(msg, kind = 'bom') {
    // 1.8.1: ícone por tipo; conquistas (meta, nível novo, curso concluído, contratação, filhote) ganham faixa dourada com brilho
    // 1.8.5: emojis do texto viram ícones desenhados
    const conq = kind === 'bom' && /^Meta conclu|subiu para|concluiu o curso|foi contratad|^Nasceu| pronto! \d|^Bem-vind/.test(msg);
    if (conq && !/^Meta conclu|^Nasceu/.test(msg)) sound.good(); // meta e filhote já tocam pelo registro
    msg = leve(msg);
    const lead = /^\p{Extended_Pictographic}/u.test(msg);
    const t = h('div', { class: 'toast ' + (conq ? 'conquista' : kind) }, lead && !conq ? null : icon(conq ? 'trophy' : { bom: 'ok', ruim: 'warn', perigo: 'siren', info: 'info' }[kind] || 'info', 24), rico(msg, 22)); this.el.toasts.append(t); setTimeout(() => t.remove(), 4600);
    while (this.el.toasts.children.length > 4) this.el.toasts.firstChild.remove();
    if (kind === 'perigo') navigator.vibrate?.(200);
  }
  welcome() {
    const t = this.s.settings.tranquilo;
    this.showModal(() => h('div', {}, h('div', { html: ILU.abertura() }), topoModal('Bem-vindo ao seu zoológico!', 'pata', 'animal'),
      h('p', { style: 'text-align:center;margin:6px 4px' }, 'Você é o gerente: constrói o parque, contrata a equipe e cuida dos animais. Um tutorial rápido vai mostrar cada passo com uma seta.'),
      t ? dica('folha', 'Modo Tranquilo ligado', h('div', { class: 'muted' }, 'Sem fugas e sem mortes por falta de cuidados.')) : null,
      dica('lampada', 'Dica', h('div', { class: 'muted' }, 'Zebras e girafas aceitam cerca de ferro. Leões, tigres, elefantes e gorilas precisam de muro.')),
      h('button', { class: 'btn', style: 'width:100%;margin-top:6px;font-size:16px;padding:10px', onclick: () => this.closeModal() }, 'Vamos lá!')));
  }
  updateWorkBars() {
    const s = this.s, W = this.g.world, seen = new Set(); this.workEls ||= new Map();
    const ICO = { feed: '🍖', water: '💧', clean: '🧹', wc: '🧽', litter: '🧹', repair: '🔧', close: '🚪', treat: '🩺', checkup: '🩺', recapture: '🎯', patrol: '👮', sedar: '💉' };
    for (const st of s.staff) {
      const t = st.task; if (!t || !ICO[t.type] || !['work', 'sedate', 'load', 'release', 'recolher', 'sedar'].includes(t.phase) || !t.work0) continue;
      seen.add(st.id); let el = this.workEls.get(st.id);
      if (!el) { el = h('div', { class: 'wbar' }, h('span'), h('div', { class: 'meter' }, h('i'))); this.el.alerts.append(el); this.workEls.set(st.id, el); }
      const prog = Math.max(0, Math.min(1, 1 - t.work / t.work0));
      const lab = t.phase === 'recolher' ? '🏠 recolhendo' : t.phase === 'sedar' || t.type === 'sedar' ? '💉 sedando' : t.type === 'recapture' || t.modo === 'internar' ? { sedate: '🎯 dardo', load: '📦 carregando', release: t.modo === 'internar' ? '🏥 internando' : '🔓 soltando' }[t.phase] : t.type === 'treat' ? '🎯 remédio' : t.type === 'clean' ? `🧹 ${(s.habitats.find(x => x.id === t.target)?.dirt || []).length}` : ICO[t.type];
      if (el._lab !== lab) { el._lab = lab; el.firstChild.replaceChildren(rico(lab, 14)); }
      el.lastChild.firstChild.style.width = (prog * 100).toFixed(0) + '%';
      const p = W.project(st.x, 2.3, st.z); el.style.display = p.vis && !this.g.live ? '' : 'none'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    }
    for (const [id, el] of this.workEls) if (!seen.has(id)) { el.remove(); this.workEls.delete(id); }
  }
  tick(dt = 0.016) {
    this.radio.tick(); this.updateVisita(dt);
    this.updateHud(); this.updateAlerts(); this.updateWorkBars(); this.tut.tick();
    (this.emo ||= new Emojis(this)).update(dt); // 1.8.6: emojis acima de visitantes e funcionários
    // sons ligados aos acontecimentos
    const L = this.s.log; if (this.logSeen > L.length) this.logSeen = L.length;
    for (const e of L.slice(this.logSeen)) { if (e.kind === 'perigo') sound.alarm(); else if (/^Meta conclu|^Nasceu/.test(e.msg)) sound.good(); }
    this.logSeen = L.length;
    // vozes dos animais perto da câmera e ambiente
    sound.crowd(dt, this.s.stats.visitorsIn || 0, this.g.live || !this.g.controls ? 8 : this.g.controls.cam.dist, hourOf(this.s.clock.min));
    if (this.g.live || !this.g.controls) return;
    const c = this.g.controls, cam = this.g.world.camera; sound.ambience(dt, hourOf(this.s.clock.min), c.cam.dist);
    this.voiceT -= dt; if (this.voiceT > 0) return; this.voiceT = 4 + Math.random() * 6;
    const an = this.s.animals.filter(a => !a.sedated && a.st !== 'sleep'); if (!an.length) return;
    const a = an[Math.floor(Math.random() * an.length)], p = this.g.world.project(a.x, 1, a.z); if (!p.vis) return;
    sound.animal(a.sp, (p.x / innerWidth) * 2 - 1, Math.hypot(cam.position.x - a.x, cam.position.y, cam.position.z - a.z), content(this.s).species[a.sp]);
  }
  flash(k = 0.6) { const f = this.el.flash; f.style.transition = 'none'; f.style.opacity = k; requestAnimationFrame(() => { f.style.transition = 'opacity .7s'; f.style.opacity = 0; }); }
  // botão Entrar/Sair e faixa de aviso da visita (texto só é trocado quando muda)
  updateVisita(dt) {
    const g = this.g; if (!g.live || !g.controls) return;
    this._vt = (this._vt || 0) - dt; if (this._vt > 0) return; this._vt = 0.2;
    const s = this.s, L = g.controls.live, hb = g.habVisita(), b = this.el.visitBtn, m = this.el.visitMsg;
    let bt = null, mt = null, cls = '';
    if (hb) {
      const pd = V.pontoDentro(hb), dg = Math.hypot(pd.x - L.x, pd.z - L.z); if (dg < 1.5) bt = '🚪 Sair do recinto';
      // seta para a saída, relativa a para onde o jogador olha
      const ang = Math.atan2(pd.x - L.x, pd.z - L.z) - Math.atan2(-Math.sin(L.yaw), -Math.cos(L.yaw)), seta = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗'][((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
      const saida = dg < 1.5 ? '' : ` · saída ${seta} ${Math.round(dg)} m`;
      mt = `👻 ${hb.name} (observador)${saida}`;
    } else { const p = g.portaoPerto(); if (p) { bt = '🚪 Entrar'; mt = `Portão do ${p.name}`; } }
    if (bt !== this._vb) { this._vb = bt; b.classList.toggle('hidden', !bt); if (bt) b.replaceChildren(rico(bt, 20)); }
    const key = mt + '|' + cls; if (key !== this._vm) { this._vm = key; m.classList.toggle('hidden', !mt); m.className = 'visitmsg' + (mt ? '' : ' hidden') + (cls ? ' ' + cls : ''); if (mt) m.replaceChildren(rico(mt, 18)); }
  }
  slowTick() {
    this.renderSheet(); if (this.modal && this.modalName) this.renderModal();
    // 1.8.5: tira com calma (uma por vez) as fotos das espécies que já estão no parque, para os painéis abrirem prontos
    if (!this._prewarm || --this._prewarm <= 0) { this._prewarm = 5; const s = this.s, C = content(s); for (const sp of new Set(s.animals.map(a => a.sp))) if (C.species[sp] && !RET.url(s, sp, 'F')) break; }
  }
}
