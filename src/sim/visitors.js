import { content, papel } from '../content/registry.js';
import { clamp, rnd, pick, uid, dist, hourOf } from './util.js';
import { MAP, idx, tileToWorld, worldToTile, astar, isPath, isPathT, accessTile, viewTiles } from './grid.js';
import { earn } from './staff.js';
import { sortearOrigem, rotaChegada, fatorChegada, PCT_FAMILIA } from './rua.js';
import { viveu, viuCena, papo } from './social.js';
import { ganhaXp } from './carreira.js';
import { penalDesgaste } from './gastos.js';
import { objetivoEspecial, chegouEspecial, especialSaiu } from './imprevistos.js';

// ---------- 1.8.6: visitantes com jeito próprio, filas de verdade, cenas dos animais e conversa com a equipe ----------
// perfil: curioso (vê mais recintos e demora olhando), comilão (fome mais rápida), apressado (fica menos e tem menos paciência),
// fotógrafo (para em toda cena de animal e posta mais), sossegado (descansa mais e espera mais na fila)
export const PERFIS = ['curioso', 'comilao', 'apressado', 'fotografo', 'sossegado'];
const PACIENCIA = { apressado: 0.5, sossegado: 1.6 }; // × 20 minutos de jogo na fila
const emo = (p, k, t = 3.2) => { p._emo = { k, t }; };
// atendimento: quantos ao mesmo tempo e quantos minutos de jogo cada um leva (DLC: "vagas" e "atende" na instalação)
export const ATENDE = { lanchonete: [3, 6], banheiro: [4, 3], loja: [4, 5] };
const SERV = { food: 'lanchonete', wc: 'banheiro', loja: 'loja' };
export const FILA_PAC = 20;
// cena de animal que vale a pena parar para ver
export function cenaDe(s, a) {
  if (!a || a.escaped || a.carriedBy || a.internado || a.sedated || a.asleep) return null;
  const st = a.st;
  if (st === 'bath') return a.sp === 'elefante' ? 'esguicho' : ['hipopotamo', 'rinoceronte', 'elefante'].includes(a.sp) ? 'lama' : 'agua';
  if (st === 'poeira') return 'lama';
  if (st === 'tree_move' || st === 'salto' || st === 'climb_up') return 'arvore';
  if (st === 'eat') return 'comer';
  if (a._brinca && (st === 'walk' || st === 'social')) return 'brincar';
  if (a._curioso && st === 'idle') return 'curioso';
  return null;
}

export const isOpen = s => { const h = hourOf(s.clock.min); return h >= 8 && h < 18; };
// no máximo 100 visitantes desenhados (70 no gráfico Baixo); os demais contam e pagam, mas não aparecem
export const visitorCap = s => (s.settings.quality !== 'baixo' ? 100 : 70);
const entranceTile = s => { const e = s.facilities.find(f => f.type === 'entrada'); return e ? accessTile(s, e) : null; };

export function arrivalRate(s) {
  const C = content(s);
  let appeal = 0; for (const a of s.animals) if (!a.escaped && C.species[a.sp]) appeal += C.species[a.sp].apelo * (0.5 + a.welfare);
  if (!appeal) return 3;
  const attraction = clamp(appeal / 40, 0.15, 1.5);
  const price = clamp(1.5 - s.ticket / 60, 0.1, 1.4);
  return (3 + 32 * s.stats.rep.total * attraction) * price * fatorChegada(s) * (1 + (s.social?.efeito?.vis || 0)); // 1.7.3: o estacionamento traz mais gente; 1.8.6: nota online de ontem (±15%)
}

const recordSat = (s, v, a = 0.05) => { s.stats.sat += (clamp(v) - s.stats.sat) * a; };

export function arrive(s, ctx) {
  s.stats.visitantesHoje++;
  earn(s, 'ingressos', s.ticket);
  // 1.7.3: famílias com criança (meia-entrada da criança) e origem na rua da frente (ônibus, carro no estacionamento ou a pé)
  const kid = rnd(s) < PCT_FAMILIA; if (kid) earn(s, 'ingressos', Math.round(s.ticket / 2));
  const origem = sortearOrigem(s);
  if (origem.tipo === 'carro' && rnd(s) < 0.45) earn(s, 'estacionamento', content(s).facilities.estacionamento?.cobra || 10); // ~1 carro a cada 2 visitantes
  const et = entranceTile(s), fila = (s._fila ||= []);
  if (!ctx.abstract && et && s.visitors.length + fila.length < visitorCap(s)) {
    const v = { id: uid(s), x: 0, z: 0, route: [], goal: null, useT: 0, hunger: rnd(s) * 0.4, bath: rnd(s) * 0.4, energy: 0.8 + rnd(s) * 0.2,
      sat: 0.6, stay: 150 + rnd(s) * 180, col: Math.floor(rnd(s) * 8), off: { x: (rnd(s) - 0.5) * 1.2, z: (rnd(s) - 0.5) * 1.2 }, loja: false, panic: false, rot: 0, kid, origem };
    v.perfil = PERFIS[Math.floor(rnd(s) * PERFIS.length)]; if (v.perfil === 'apressado') v.stay *= 0.75;
    if (origem.tipo === 'onibus') { fila.push(v); return; } // espera o próximo ônibus parar no ponto
    v.rua = ruaComEntrada(s, v, et); v.x = v.rua[0].x; v.z = v.rua[0].z; s.visitors.push(v);
  } else { virtualVisit(s, kid); if (!ctx.abstract) (s.vstock ||= []).push(s.clock.min + 150 + rnd(s) * 180); }
}
const ruaComEntrada = (s, v, et) => { const p = tileToWorld(et[0], et[1]); return [...rotaChegada(s, v).map(q => ({ x: q.x + v.off.x * 0.6, z: q.z + v.off.z * 0.3 })), { x: p.x + v.off.x, z: p.z + v.off.z }]; };
// ao abrir o jogo no horário de visitação, o parque já começa com gente dentro (em vez de zerado):
// sorteia quem teria chegado nas últimas horas e ainda estaria passeando; os que passam do limite viram "fantasmas" (só contam)
export function seedCrowd(s) {
  if (!isOpen(s) || s.visitors.length + s.vstock.length > 0 || !s.facilities.some(f => f.type === 'entrada')) return 0;
  const T = Math.min(hourOf(s.clock.min) - 8, 5.5); if (T < 0.08) return 0;
  const n = Math.round((arrivalRate(s) * T) * 0.97);
  const tiles = []; for (let i = 0; i < MAP * MAP; i++) if (isPathT(s.terrain[i])) tiles.push(i);
  const cap = visitorCap(s); let made = 0;
  for (let k = 0; k < n; k++) {
    const age = rnd(s) * T, stay = 150 + rnd(s) * 180, left = stay - age * 60; // tempo de permanência sorteado − tempo desde a chegada
    if (left <= 5) continue;
    made++;
    if (s.visitors.length < cap && tiles.length) {
      const i = pick(s, tiles), p = tileToWorld(i % MAP, Math.floor(i / MAP));
      s.visitors.push({ id: uid(s), x: p.x, z: p.z, route: [], goal: null, useT: rnd(s) * 3, kid: rnd(s) < PCT_FAMILIA, origem: sortearOrigem(s), hunger: clamp(rnd(s) * 0.4 + 0.15 * age), bath: clamp(rnd(s) * 0.4 + 0.18 * age), energy: clamp(0.8 + rnd(s) * 0.2 - 0.1 * age),
        sat: 0.6, stay: left, col: Math.floor(rnd(s) * 8), off: { x: (rnd(s) - 0.5) * 1.2, z: (rnd(s) - 0.5) * 1.2 }, loja: false, panic: false, rot: rnd(s) * 6.28, perfil: PERFIS[k % PERFIS.length] });
    } else s.vstock.push(s.clock.min + left);
  }
  s.stats.visitorsIn = s.visitors.length + s.vstock.length;
  return made;
}
const binCover = s => { const bins = s.furn.reduce((n, f) => n + (f.type === 'lixeira'), 0); return clamp((bins / Math.max(1, (s._pathN || 1) / 12)) * 0.7, 0, 0.85); };
const has = (s, type) => s.furn.some(f => f.type === type);
const F2 = (s, t) => { const C = content(s); return s.facilities.filter(f => papel(C, f.type) === t && !f.reforma); }; // 1.8.7: prédio em reforma fica fechado
function virtualVisit(s, kid) {
  const C = content(s), fac = t => s.facilities.filter(f => papel(C, f.type) === t && !f.reforma);
  const L = fac('lanchonete'), W = fac('banheiro'), J = fac('loja');
  const lucro = list => { const D = C.facilities[list[0].type]; return (D.venda || 0) - (D.custoVenda || 0); };
  if (L.length) earn(s, 'lanches', 0.7 * lucro(L));
  if (J.length) earn(s, 'loja', 0.35 * lucro(J));
  if (W.length) { const w = pick(s, W); w.dirty = clamp((w.dirty || 0) + 0.02); }
  if (L.length && rnd(s) < 0.2 * (1 - binCover(s))) dropLitterRandom(s);
  const r = s.stats.rep;
  const est = 0.35 + 0.3 * r.animais + 0.1 * !!L.length + 0.1 * !!W.length + 0.08 * !!J.length + 0.07 * !!fac('playground').length
    + (kid ? (W.some(w => C.facilities[w.type]?.familiar) ? 0.03 : -0.03) : 0)
    + 0.03 * has(s, 'lixeira') + 0.03 * (has(s, 'banco') || !!fac('banco').length) + 0.04 * !!(fac('mesas').length && L.length) - litterPenalty(s)
    - desgasteVirtual(s) // 1.8.7: lanchonete, banheiro e loja velhos
    - filaVirtual(s); // 1.8.6: com o parque cheio e poucas lanchonetes/banheiros, a fila também pesa para quem não aparece no mapa
  recordSat(s, est, 0.02);
}
// 1.8.7: prédios de visitante desgastados pesam na visita de quem não aparece no mapa (até −0,08)
function desgasteVirtual(s) { const C = content(s), L = s.facilities.filter(f => f.cond != null && ATENDE[papel(C, f.type)]); if (!L.length) return 0; return Math.min(0.08, L.reduce((t, f) => t + penalDesgaste(f), 0) / L.length * 0.8); }
// quanto a fila pesa na visita virtual: gente no parque × procura por hora ÷ atendimentos por hora
function filaVirtual(s) {
  const C = content(s); let cap = 0; for (const f of s.facilities) { const p = papel(C, f.type), A = ATENDE[p]; if (A && p !== 'loja') { const D = C.facilities[f.type]; cap += ((D.vagas || A[0]) * 60) / (D.atende || A[1]); } }
  const gente = s.stats.visitorsIn || 0; if (!gente || !cap) return 0;
  const x = (gente * 0.45) / cap; return x > 1 ? Math.min(0.12, (x - 1) * 0.1) : 0;
}
export function litterCount(s) { let n = 0; for (const k in s.litter) n += s.litter[k]; return n; }
const litterPenalty = s => clamp(litterCount(s) / 60, 0, 0.3);
function dropLitterRandom(s) {
  const tiles = []; for (let i = 0; i < MAP * MAP; i++) if (isPathT(s.terrain[i])) tiles.push(i);
  if (tiles.length) { const i = pick(s, tiles); s.litter[i] = Math.min(3, (s.litter[i] || 0) + 1); }
}

function routeTo(s, v, tx, ty) {
  const c = worldToTile(v.x, v.z);
  const path = astar(s, c.tx, c.ty, tx, ty, (x, y) => isPath(s, x, y));
  if (!path) return false;
  v.route = path.map(([x, y]) => { const p = tileToWorld(x, y); return { x: p.x + v.off.x, z: p.z + v.off.z }; });
  return true;
}

function chooseGoal(s, v) {
  if (v.esp) return objetivoEspecial(s, v, (tx, ty) => routeTo(s, v, tx, ty)); // 1.8.7c: fiscal, VIP e crítico têm roteiro próprio
  const C = content(s), F = t => s.facilities.filter(f => papel(C, f.type) === t && !f.reforma);
  const go = (type, fac) => { const t = accessTile(s, fac); if (t && routeTo(s, v, t[0], t[1])) { v.goal = { type, id: fac.id }; return true; } return false; };
  const nearest = list => list.sort((a, b) => dist(v, tileToWorld(a.tx, a.ty)) - dist(v, tileToWorld(b.tx, b.ty)));
  if (v.trash && !v.panic) { // lixo na mão: vai até a lixeira mais próxima; sem lixeira por perto, joga no chão
    v.trash = false;
    const b = nearest(s.furn.filter(f => f.type === 'lixeira'))[0];
    if (b && dist(v, tileToWorld(b.tx, b.ty)) < 36 && routeTo(s, v, b.tx, b.ty)) { v.goal = { type: 'bin' }; return; }
    const c = worldToTile(v.x, v.z), i = idx(c.tx, c.ty); if (isPathT(s.terrain[i]) && rnd(s) < 0.85) s.litter[i] = Math.min(3, (s.litter[i] || 0) + 1);
  }
  if (v.next === 'mesas' && !v.leaving && !v.panic) { v.next = null; for (const f of nearest(F('mesas'))) if (go('sit', f)) return; }
  if (v.leaving || v.stay <= 0 || v.energy < 0.1 || !isOpen(s)) {
    v.leaving = true;
    if (!v.loja && !v.panic && rnd(s) < 0.35) { v.loja = true; for (const f of nearest(F('loja'))) if (go('loja', f)) return; }
    const e = entranceTile(s);
    if (e && routeTo(s, v, e[0], e[1])) { v.goal = { type: 'exit' }; return; }
    v.goal = { type: 'exit' }; v.route = []; return;
  }
  if (v.bath > 0.7) { // 1.7.3: família com criança procura primeiro o banheiro familiar
    const W = F('banheiro'), fam = f => !!C.facilities[f.type]?.familiar;
    for (const f of v.kid ? [...nearest(W.filter(fam)), ...nearest(W.filter(f => !fam(f)))] : nearest(W)) if (go('wc', f)) return; v.sat -= 0.05; v.bath = 0.5; v.queixa = 'banheiro'; emo(v, 'banheiro'); }
  if (v.hunger > 0.6) { for (const f of nearest(F('lanchonete'))) if (go('food', f)) return; v.sat -= 0.05; v.hunger = 0.4; v.queixa = 'lanche'; emo(v, 'fome'); }
  if (v.energy < 0.35) {
    const seats = [...F('playground'), ...F('banco'), ...F('mesas'), ...s.furn.filter(f => f.type === 'banco')];
    for (const f of nearest(seats)) { if (f.ox !== undefined) { if (routeTo(s, v, f.tx, f.ty)) { v.goal = { type: 'rest', furn: f.id }; return; } } else if (go('rest', f)) return; }
    v.sat -= 0.03; v.energy = 0.45;
  }
  if (rnd(s) < (v.kid ? 0.2 : 0.12) * (v.perfil === 'sossegado' ? 1.6 : 1)) { for (const f of nearest(F('playground'))) if (go('rest', f)) return; }
  const habs = s.habitats.filter(h => s.animals.some(a => a.hab === h.id && !a.escaped));
  if (habs.length) {
    const vistos = (v.vistos ||= []);
    let tot = 0; const w = habs.map(h => { const x = s.animals.filter(a => a.hab === h.id).reduce((t, a) => t + (C.species[a.sp]?.apelo || 1), 0) * (vistos.includes(h.id) ? 0.4 : 2.2); tot += x; return x; });
    let r = rnd(s) * tot, h = habs[0]; for (let i = 0; i < habs.length; i++) { r -= w[i]; if (r <= 0) { h = habs[i]; break; } }
    const vt = viewTiles(s, h);
    if (vt.length) { const t = pick(s, vt); if (routeTo(s, v, t[0], t[1])) { v.goal = { type: 'view', id: h.id }; if (!vistos.includes(h.id)) { vistos.push(h.id); if (vistos.length > 12) vistos.shift(); } return; } }
    v.sat -= 0.02;
  }
  // passear
  const c = worldToTile(v.x, v.z);
  for (let k = 0; k < 6; k++) { const x = c.tx + Math.floor((rnd(s) - 0.5) * 16), y = c.ty + Math.floor((rnd(s) - 0.5) * 16); if (isPath(s, x, y) && routeTo(s, v, x, y)) { v.goal = { type: 'wander' }; return; } }
  v.goal = { type: 'wander' }; v.useT = 2;
}

function applyGoal(s, v) {
  const C = content(s), g = v.goal; v.goal = null;
  if (!g) return;
  if (g.type === 'esp') return chegouEspecial(s, v);
  const f = g.id && s.facilities.find(x => x.id === g.id);
  if (f && penalDesgaste(f) > 0 && ['food', 'wc', 'loja'].includes(g.type)) { v.sat -= penalDesgaste(f); viveu(s, 'velho'); if (!v.queixa) v.queixa = 'velho'; } // 1.8.7: prédio velho
  if (g.type === 'food' && f) { const D = C.facilities[f.type] || C.facilities.lanchonete; earn(s, 'lanches', D.venda - D.custoVenda); v.hunger = 0; v.sat += 0.05; v.trash = true;
    const m = F2(s, 'mesas'); if (m.length && rnd(s) < 0.6) v.next = 'mesas'; }
  else if (g.type === 'sit' && f) { v.energy = clamp(v.energy + 0.3); v.sat += 0.06; }
  else if (g.type === 'bin') { v.sat += 0.01; }
  else if (g.type === 'wc' && f) { const fam = !!C.facilities[f.type]?.familiar; v.bath = 0; f.dirty = clamp((f.dirty || 0) + (fam ? 0.03 : 0.04)); v.sat += (f.dirty > 0.7 ? -0.12 : 0.03) + (v.kid ? (fam ? 0.06 : -0.04) : 0); }
  else if (g.type === 'loja' && f) { const D = C.facilities[f.type] || C.facilities.loja; earn(s, 'loja', D.venda - D.custoVenda); v.sat += 0.05; }
  else if (g.type === 'rest' && g.furn) { v.energy = clamp(v.energy + 0.5); v.sat += 0.04; }
  else if (g.type === 'rest' && f) { v.energy = clamp(v.energy + 0.5); v.sat += papel(C, f.type) === 'playground' ? 0.07 : 0.03; }
  else if (g.type === 'view') {
    const an = s.animals.filter(a => a.hab === g.id && !a.escaped && C.species[a.sp]);
    if (an.length) { const w = an.reduce((t, a) => t + a.welfare, 0) / an.length, ap = an.reduce((t, a) => t + C.species[a.sp].apelo, 0) / an.length;
      const h = s.habitats.find(h => h.id === g.id); v.sat += 0.03 + 0.08 * w * (ap / 10) + (h && C.fences[h.fence]?.plataforma ? 0.02 : 0) - (h && h.clean < 0.4 ? 0.04 : 0);
      if (h && h.clean < 0.4) { v.queixa = 'sujeira'; viveu(s, 'sujeira'); }
      // 1.8.6: todos escondidos (toca, dormindo) = visitante triste; feliz quando os animais estão bem
      const vis = an.filter(a => !(a.toca != null && (a.st === 'in_toca' || a.st === 'toca_in')));
      if (!vis.length) { v.sat -= 0.03; v.queixa ||= 'animais'; emo(v, 'triste'); } else if (w > 0.75 && rnd(s) < 0.3) emo(v, 'feliz'); }
    else v.sat -= 0.02;
  }
  // lixo por perto
  const t = worldToTile(v.x, v.z); let n = 0;
  for (let y = t.ty - 2; y <= t.ty + 2; y++) for (let x = t.tx - 2; x <= t.tx + 2; x++) n += s.litter[idx(x, y)] || 0;
  v.sat = clamp(v.sat - 0.01 * n);
  if (n >= 3) { viveu(s, 'sujeira'); v.queixa = 'sujeira'; if (rnd(s) < 0.5) emo(v, 'bravo'); } // 1.8.6: lixo por perto incomoda
}

export function updateVisitors(s, gameMin, ctx) {
  const hrs = gameMin / 60;
  const escaped = s.animals.filter(a => a.escaped);
  // 1.8.6: quem está sendo atendido e quem está na fila de cada instalação (refeito a cada passo: ninguém fica "preso" numa fila que sumiu)
  const filas = ctx.abstract ? null : montaFilas(s);
  for (let i = s.visitors.length - 1; i >= 0; i--) {
    const v = s.visitors[i];
    v.hunger = clamp(v.hunger + 0.15 * hrs * (v.perfil === 'comilao' ? 1.4 : 1)); v.bath = clamp(v.bath + 0.18 * hrs); v.energy = clamp(v.energy - 0.1 * hrs * (v.perfil === 'sossegado' ? 1.2 : 1));
    v.sat = clamp(v.sat - 0.03 * hrs); v.stay -= gameMin;
    if (!v.panic) for (const a of escaped) if (dist(v, a) < 12) { v.panic = true; v.leaving = true; v.sat = clamp(v.sat - 0.3); v.route = []; v.goal = null; v.useT = 0; v.fila = 0; v.serv = 0; v.olha = 0; emo(v, 'susto', 4); }
    if (ctx.abstract) {
      if (v.saindo || v.stay <= 0 || !isOpen(s) || v.panic) { if (!v.saindo) recordSat(s, v.sat); s.visitors.splice(i, 1); }
      else if (v.rua) { const e = entranceTile(s); if (e) { const p = tileToWorld(e[0], e[1]); v.x = p.x; v.z = p.z; } v.rua = null; }
      v.fila = 0; v.serv = 0; v.olha = 0;
      continue;
    }
    // 1.7.3: andando na rua da frente (chegando pela calçada/faixa ou indo embora até o ponto, o carro ou a esquina)
    if (v.rua) {
      let left = (v.panic ? 2.6 : 1.25) * ctx.moveMul * ctx.realDt;
      while (left > 0 && v.rua.length) { const p = v.rua[0], dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz);
        if (d <= left) { v.x = p.x; v.z = p.z; left -= d; v.rua.shift(); } else { v.x += (dx / d) * left; v.z += (dz / d) * left; v.rot = Math.atan2(dx, dz); left = 0; } }
      if (!v.rua.length) { v.rua = null; if (v.saindo) { s.visitors.splice(i, 1); continue; } v.useT = 0; }
      continue;
    }
    // 1.8.6: parado olhando uma cena de animal ou conversando com alguém da equipe
    if (v.olha > 0) { v.olha -= ctx.realDt * ctx.moveMul; if (v.olhaRot != null) v.rot = v.olhaRot; continue; }
    // 1.8.6: fila e atendimento (lanchonete, banheiro, loja)
    if (v.fila || v.serv) { if (filaPasso(s, v, gameMin, filas, ctx)) continue; }
    if (v.route.length) {
      let left = (v.panic ? 2.6 : 1.2) * ctx.moveMul * ctx.realDt;
      while (left > 0 && v.route.length) {
        const p = v.route[0], dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz);
        if (d <= left) { v.x = p.x; v.z = p.z; left -= d; v.route.shift(); } else { v.x += (dx / d) * left; v.z += (dz / d) * left; v.rot = Math.atan2(dx, dz); left = 0; }
      }
      if (!v.panic && !v.leaving) { v._chk = (v._chk || 0) - ctx.realDt; if (v._chk <= 0) { v._chk = 0.9 + (i % 5) * 0.12; if (!v.esp && (olharCena(s, v) || conversar(s, v, ctx))) continue; } }
      if (!v.route.length && v.goal) {
        if (SERV[v.goal.type] && entraFila(s, v, filas)) continue;
        v.useT = v.goal.type === 'exit' ? 0 : v.goal.type === 'wander' ? 1 : (3 + rnd(s) * 3) * (v.goal.type === 'view' && v.perfil === 'curioso' ? 1.6 : 1);
      }
      continue;
    }
    if (v.useT > 0) { v.useT -= ctx.realDt * ctx.moveMul; continue; }
    if (v.goal?.type === 'exit') { recordSat(s, v.sat); v.goal = null; if (v.esp) especialSaiu(s, v); if (!v.origem) { s.visitors.splice(i, 1); continue; } v.saindo = true; v.rua = rotaChegada(s, v).reverse().map(q => ({ x: q.x + v.off.x * 0.6, z: q.z + v.off.z * 0.3 })); continue; }
    if (v.goal) applyGoal(s, v);
    chooseGoal(s, v);
  }
  s.vstock = (s.vstock || []).filter(t => t > s.clock.min); if (!isOpen(s)) s.vstock.length = 0;
  s.stats.visitorsIn = s.visitors.reduce((n, v) => n + (v.esp ? 0 : 1), 0) + s.vstock.length + (s._fila?.length || 0); // o contador inclui quem não é desenhado (e quem espera o ônibus)
}

// ---------- 1.8.6: filas ----------
function atende(s, f) { const C = content(s), p = papel(C, f.type), A = ATENDE[p] || [3, 4], D = C.facilities[f.type] || {}; return [D.vagas || A[0], D.atende || A[1]]; }
function montaFilas(s) {
  const M = new Map();
  for (const v of s.visitors) { const id = v.serv ? v.servF : v.fila; if (!id) continue; let q = M.get(id); if (!q) M.set(id, q = { srv: 0, q: [] }); if (v.serv) q.srv++; else q.q.push(v); }
  for (const q of M.values()) q.q.sort((a, b) => a.filaT - b.filaT);
  return M;
}
// lugar na fila: para fora da porta, um atrás do outro
function lugarFila(s, f, k, v) {
  const a = accessTile(s, f); if (!a) return null; const p = tileToWorld(a[0], a[1]), c = tileToWorld(f.tx + ((content(s).facilities[f.type]?.w || 2) - 1) / 2, f.ty + ((content(s).facilities[f.type]?.h || 2) - 1) / 2);
  let dx = p.x - c.x, dz = p.z - c.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const lado = (k % 2 ? 0.25 : -0.25);
  return { x: p.x + dx * (0.9 + k * 0.75) - dz * lado + (v.off.x * 0.15), z: p.z + dz * (0.9 + k * 0.75) + dx * lado + (v.off.z * 0.15) };
}
// chegou na porta: é atendido na hora ou entra na fila
function entraFila(s, v, filas) {
  const f = s.facilities.find(x => x.id === v.goal.id); if (!f) return false;
  const [cap, min] = atende(s, f), q = filas.get(f.id) || { srv: 0, q: [] };
  if (q.srv < cap && !q.q.length) { v.serv = min * (0.8 + rnd(s) * 0.4); v.servF = f.id; q.srv++; filas.set(f.id, q); return true; }
  v.fila = f.id; v.filaT = s.clock.min + rnd(s) * 0.01; v.espera = 0; q.q.push(v); filas.set(f.id, q);
  const p = lugarFila(s, f, q.q.length - 1, v); if (p) v.route = [p];
  if (rnd(s) < 0.5) emo(v, 'tedio');
  return true;
}
// true = este passo é dele na fila (não anda livre)
const anda = (v, ctx) => { if (!v.route.length) return; const left = 1.1 * ctx.moveMul * ctx.realDt, p = v.route[0], dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz);
  if (d <= left) { v.x = p.x; v.z = p.z; v.route.shift(); } else { v.x += (dx / d) * left; v.z += (dz / d) * left; v.rot = Math.atan2(dx, dz); } };
function filaPasso(s, v, gameMin, filas, ctx) {
  if (v.serv) { // sendo atendido (antes, termina de chegar à porta)
    if (v.route.length) { anda(v, ctx); return true; }
    v.serv -= gameMin; if (v.serv > 0) return true;
    v.serv = 0; v.servF = 0; v.useT = 0.3; return false; // termina: applyGoal no próximo passo (goal continua)
  }
  const f = s.facilities.find(x => x.id === v.fila);
  if (!f || !isOpen(s) || f.reforma) { v.fila = 0; v.goal = null; v.route = []; return false; }
  const q = filas.get(f.id) || { srv: 0, q: [v] }, k = q.q.indexOf(v), [cap, min] = atende(s, f);
  v.espera += gameMin;
  if (k === 0 && q.srv < cap) { // a vez dele
    q.q.shift(); q.srv++; v.fila = 0; v.serv = min * (0.8 + rnd(s) * 0.4); v.servF = f.id; const a = accessTile(s, f);
    if (a) { const p = tileToWorld(a[0], a[1]); v.route = [{ x: p.x + v.off.x * 0.5, z: p.z + v.off.z * 0.5 }]; }
    if (v.espera > 8) { viveu(s, 'fila'); v.queixa = 'fila'; }
    return true;
  }
  const pac = FILA_PAC * (PACIENCIA[v.perfil] || 1);
  if (v.espera > pac) { // cansou de esperar
    q.q.splice(k, 1); v.fila = 0; v.goal = null; v.route = []; v.sat = clamp(v.sat - 0.08); v.queixa = 'fila'; viveu(s, 'fila'); emo(v, 'bravo', 4);
    if (f && content(s).facilities[f.type] && papel(content(s), f.type) === 'lanchonete') v.hunger = Math.min(v.hunger, 0.5);
    if (papel(content(s), f.type) === 'banheiro') v.bath = Math.min(v.bath, 0.6);
    return false;
  }
  // anda até o lugar dele na fila (quando a fila anda)
  if (v.filaK !== k) { v.filaK = k; const p = lugarFila(s, f, Math.max(0, k), v); if (p) v.route = [p]; }
  anda(v, ctx);
  return true;
}

// ---------- 1.8.6: cenas dos animais ----------
function olharCena(s, v) {
  if ((v._cenaAte || 0) > s.clock.min) return false;
  let best = null, bd = v.perfil === 'fotografo' ? 11 : 8.5;
  for (const a of s.animals) { const d = Math.hypot(a.x - v.x, a.z - v.z); if (d < bd) { const c = cenaDe(s, a); if (c) { best = { a, c }; bd = d; } } }
  if (!best || (v.perfil !== 'fotografo' && rnd(s) < 0.35)) { v._cenaAte = s.clock.min + 4; return false; }
  const { a, c } = best, h = s.habitats.find(h => h.id === a.hab);
  v.olha = 2.5 + rnd(s) * 2 * (v.perfil === 'fotografo' || v.perfil === 'curioso' ? 1.6 : 1); v.olhaRot = Math.atan2(a.x - v.x, a.z - v.z); v.rot = v.olhaRot;
  v._cenaAte = s.clock.min + (v.perfil === 'fotografo' ? 8 : 15); v.sat = clamp(v.sat + 0.035);
  emo(v, ['arvore', 'esguicho', 'brincar', 'lama'].includes(c) ? 'risada' : 'encantado', 3.4);
  viuCena(s, c, a.sp, h?.name || 'recinto', v.perfil === 'fotografo' ? 2 : 1);
  return true;
}

// ---------- 1.8.6: conversa com a equipe (reclamar ou elogiar) ----------
export function conversar(s, v, ctx) {
  if (v.falou || (!v.queixa && v.sat < 0.72)) return false;
  for (const st of s.staff) {
    if (st.fora || st.veh || st.inHab || st.ferido || (st._papo > 0) || (st._papoAte || 0) > s.clock.min) continue;
    if (st.task && (st.task.phase === 'work' || st.task.type === 'recapture' || st.task.type === 'transfer' || st.task.type === 'casa')) continue;
    const d = Math.hypot(st.x - v.x, st.z - v.z); if (d > 2.4) continue;
    const queixa = v.queixa, tipo = queixa && rnd(s) < 0.55 ? 'recl' : !queixa && rnd(s) < 0.3 ? 'elogio' : null;
    if (!tipo) { v.falou = rnd(s) < 0.5; return false; }
    v.falou = true; st._papoAte = s.clock.min + 25;
    const dur = 3 + rnd(s) * 1.5; v.olha = dur; v.olhaRot = Math.atan2(st.x - v.x, st.z - v.z); v.rot = v.olhaRot; st._papo = dur; st._papoRot = Math.atan2(v.x - st.x, v.z - st.z);
    if (tipo === 'elogio') { v.sat = clamp(v.sat + 0.03); st.sat = clamp(st.sat + 0.03); ganhaXp(s, st, 0.5); emo(v, 'feliz', dur); emo(st, 'orgulhoso', dur + 0.5); papo(s, st, 'elogio', true); }
    else {
      const A = st.attrs || {}, q = clamp((((A.habilidade || 3) + (A.dedicacao || 3)) / 10) * (st.energy < 0.3 ? 0.6 : 1) * (st.sat < 0.3 ? 0.7 : 1) * (st.traits?.includes('reclamao') ? 0.7 : 1), 0.1, 0.95), ok = rnd(s) < q;
      if (ok) { v.sat = clamp(v.sat + 0.04); st.sat = clamp(st.sat - 0.005); ganhaXp(s, st, 0.4); emo(v, 'feliz', dur); emo(st, 'ocupado', dur); }
      else { v.sat = clamp(v.sat - 0.03); st.sat = clamp(st.sat - 0.02); ganhaXp(s, st, 0.2); emo(v, 'bravo', dur); emo(st, 'triste', dur); } // não resolveu, mas aprendeu um pouco
      papo(s, st, 'recl', ok, queixa); v.queixa = null;
    }
    return true;
  }
  return false;
}
