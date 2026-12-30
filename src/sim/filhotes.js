// 1.8.7b: reprodução com casal + gestação + controle por recinto, e filhote que cresce em 3 fases (bebê, jovem, adulto).
// Um macho e uma fêmea adultos e bem cuidados no mesmo recinto formam casal; a fêmea fica grávida (a.gest) por alguns
// dias de jogo, conforme a espécie; no fim nasce um filhote perto dela. Cada filhote nascido daqui em diante leva
// a.adulto dias para virar adulto (animais antigos continuam com o S.vida.adulto de antes, então ninguém "encolhe").
// Recinto com "Permitir filhotes" desligado (h.filhotes === false) não tem gestação nova; as que já começaram terminam.
// Recinto lotado (grupo + gestações + a caminho no máximo da espécie): sem gestação nova e um aviso para ampliar ou doar.
// Save (SCHEMA 15): a.gest = { ini, ate, pai }, a.ultParto, a.adulto, a.mae; h.filhotes; h.avisoLotado.
// Espécie de DLC: campos opcionais S.vida.gestacao e S.vida.cresce (dias de jogo).
import { content } from '../content/registry.js';
import { log, rnd } from './util.js';
import { newAnimal } from './animals.js';
import { noticia } from './social.js';
import { ganharPontos, pesoAmeaca } from './progresso.js';
import { aCaminhoDe } from './obras.js';

const DIA = 1440;
// dias de jogo (encurtado; elefante mais longo, flamingo mais curto)
export const GEST = { flamingo: 2, tartaruga: 3, macaco: 4, leao: 4, zebra: 5, hipopotamo: 6, gorila: 6, girafa: 7, rinoceronte: 7, elefante: 8 };
export const CRESCE = { flamingo: 10, tartaruga: 12, macaco: 14, zebra: 16, leao: 18, girafa: 22, hipopotamo: 22, gorila: 24, rinoceronte: 26, elefante: 30 };
export const CHANCE = 0.1; // por recinto e espécie por dia, com o grupo bem (bem-estar médio > 70%)
// no máximo 1 gestação de cada vez por espécie no recinto (2 em grupo grande); a mãe descansa 3 gestações antes da próxima
export const maxGest = n => (n >= 10 ? 2 : 1);
const clampI = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));
export const gestDias = (S, sp) => S?.vida?.gestacao ?? GEST[sp] ?? clampI((S?.vida?.adulto || 6) * 0.6, 2, 8);
export const cresceDias = (S, sp) => S?.vida?.cresce ?? CRESCE[sp] ?? clampI((S?.vida?.adulto || 6) * 2.5, 10, 30);
export const adultoDe = (S, a) => a?.adulto ?? S?.vida?.adulto ?? 6;
export const ehFilhote = (S, a) => !!S && a.age < adultoDe(S, a);
// bebê (até 1/3 do crescimento), jovem, adulto, idoso
export function faseDe(S, a) {
  if (!S) return 'adulto'; const ad = adultoDe(S, a);
  if (a.age < ad / 3) return 'bebe'; if (a.age < ad) return 'jovem'; if (a.age >= S.vida.velhice) return 'idoso'; return 'adulto';
}
export const FASE_NOME = { bebe: 'Bebê', jovem: 'Jovem', adulto: 'Adulto', idoso: 'Idoso' };
// tamanho do corpo pela idade (bebê 0,5 → adulto 1), usado pela simulação e pelo desenho
export const escalaIdade = (S, a) => { const ad = adultoDe(S, a); return S && a.age < ad ? 0.5 + 0.5 * Math.max(0, a.age / ad) : 1; };
export const permite = h => h?.filhotes !== false;
const dia = s => s.clock.min / DIA;

export function aptos(s, h, sp, S) {
  return s.animals.filter(a => a.hab === h.id && a.sp === sp && !a.escaped && !a.internado && !a.carriedBy && a.age >= adultoDe(S, a) && a.age < S.vida.velhice);
}
// quantos cabem ainda (conta os que estão na barriga e a caminho)
export function vagasGrupo(s, h, sp) {
  const S = content(s).species[sp]; if (!S) return 0;
  const n = s.animals.filter(a => a.hab === h.id && a.sp === sp).length, g = s.animals.filter(a => a.hab === h.id && a.sp === sp && a.gest).length;
  return Math.max(0, S.social.max - n - g - aCaminhoDe(s, h.id, sp).length);
}
export function engravidar(s, f, m) {
  const S = content(s).species[f.sp]; if (!S || f.gest) return false;
  const d = gestDias(S, f.sp); f.gest = { ini: dia(s), ate: dia(s) + d, pai: m?.id || 0 };
  log(s, `💕 ${f.name} (${S.nome}) está esperando filhote! Nasce em uns ${d} dias.`, 'bom');
  const h = s.habitats.find(x => x.id === f.hab);
  noticia(s, 'gestacao', { sp: f.sp, nome: f.name, recinto: h?.name || 'recinto' });
  return true;
}
export const gestacao = (s, f) => (f.gest ? { pct: Math.max(0, Math.min(1, (dia(s) - f.gest.ini) / Math.max(0.01, f.gest.ate - f.gest.ini))), faltam: Math.max(0, f.gest.ate - dia(s)), total: f.gest.ate - f.gest.ini } : null);
export function parceiro(s, a) {
  if (a.gest?.pai) return s.animals.find(b => b.id === a.gest.pai) || null;
  const S = content(s).species[a.sp]; if (!S || a.age < adultoDe(S, a)) return null;
  return s.animals.find(b => b !== a && b.hab === a.hab && b.sp === a.sp && b.sex !== a.sex && b.age >= adultoDe(S, b) && b.age < S.vida.velhice) || null;
}
export function nascer(s, f) {
  const C = content(s), S = C.species[f.sp], h = s.habitats.find(x => x.id === f.hab); if (!S || !h) return null;
  const b = newAnimal(s, f.sp, h, false);
  b.age = 0; b.adulto = cresceDias(S, f.sp); b.mae = f.id; b.x = f.x + (rnd(s) - 0.5) * 0.8; b.z = f.z + (rnd(s) - 0.5) * 0.8; b.st = 'idle'; b.stT = 1;
  s.animals.push(b); f.gest = null; f.ultParto = dia(s);
  const pts = Math.round(3 * pesoAmeaca(s, f.sp)); ganharPontos(s, 0, pts);
  s.prog && (s.prog.filhotes = (s.prog.filhotes || 0) + 1);
  log(s, `🍼 Nasceu ${b.name}, filhote de ${S.nome.toLowerCase()} no ${h.name}! (+${pts} de conservação)`, 'bom');
  noticia(s, 'filhote', { sp: f.sp, recinto: h.name, nome: b.name });
  return b;
}
// uma vez por dia de jogo (dailyAnimals)
export function filhotesDia(s) {
  const C = content(s), d = dia(s);
  // nascimentos
  for (const f of [...s.animals]) if (f.gest && d >= f.gest.ate && f.hab && !f.internado && !f.escaped && !f.carriedBy) nascer(s, f);
  // gestações novas
  for (const h of s.habitats) {
    if (h.obra) continue;
    const sps = [...new Set(s.animals.filter(a => a.hab === h.id).map(a => a.sp))];
    for (const sp of sps) {
      const S = C.species[sp]; if (!S) continue;
      const g = aptos(s, h, sp, S), machos = g.filter(a => a.sex === 'M'); if (!machos.length) continue;
      const femeas = g.filter(a => a.sex === 'F' && !a.gest && !(a.ultParto != null && d - a.ultParto < gestDias(S, sp) * 3));
      const n = s.animals.filter(a => a.hab === h.id && a.sp === sp).length, emCurso = s.animals.filter(a => a.hab === h.id && a.sp === sp && a.gest).length;
      if (emCurso >= maxGest(n)) continue;
      if (!femeas.length) continue;
      if (!permite(h)) continue;
      if (vagasGrupo(s, h, sp) <= 0) {
        h.avisoLotado ||= {};
        if (!h.avisoLotado[sp]) { h.avisoLotado[sp] = 1; log(s, `🏠 O ${h.name} está lotado de ${(S.plural || S.nome + 's').toLowerCase()}: amplie o recinto ou doe um animal para nascerem filhotes.`, 'info'); }
        continue;
      }
      if (h.avisoLotado?.[sp]) delete h.avisoLotado[sp];
      const w = g.reduce((t, a) => t + a.welfare, 0) / g.length; if (w <= 0.7) continue;
      if (rnd(s) < CHANCE * (S.chanceFilhote ?? 1) * (0.5 + w * 0.5)) engravidar(s, femeas[Math.floor(rnd(s) * femeas.length)], machos[Math.floor(rnd(s) * machos.length)]);
    }
  }
}
// save antigo (14 -> 15): recintos com filhotes permitidos; quem já era filhote continua crescendo no ritmo antigo
export function migrarFilhotes(s) { for (const h of s.habitats || []) if (h.filhotes == null) h.filhotes = true; return s; }
