import { leao } from './felinos.js';
import { zebra } from './ungulados.js';
import { elefante } from './pesados.js';
import { humano } from './gente.js';
export const FORMAS = { leao, zebra, elefante, humano };
const G4 = f => [0, 1, 2, 3].map(i => f + i);
export const variantes = { humano: ['tratador', 'veterinario', 'faxineiro', 'seguranca', 'subgerente'].flatMap(G4), leao: ['M', 'F', 'J', 'B'], zebra: ['F', 'B'], elefante: ['M', 'F', 'B'] };
// malha de perto e de longe de uma espécie (roda no worker). ossos = esqueleto do JSON (os mesmos nomes e juntas de antes)
export function gerar(id, v, ossos, leve = false) { const f = FORMAS[id]; return { perto: f(ossos, v, { esc: leve ? 1.45 : 1 }), longe: f(ossos, v, { longe: true, esc: leve ? 2.6 : 2.1 }), jeito: f.jeito, meta: f.meta?.(v) }; }
