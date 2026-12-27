// 1.8.7f: as 10 espécies e a equipe, desenhadas por código. Espécie que não está aqui (DLC) continua pelo JSON (sdf.js).
import { leao } from './felinos.js';
import { zebra, girafa } from './ungulados.js';
import { elefante, hipopotamo, rinoceronte } from './pesados.js';
import { gorila, macaco } from './primatas.js';
import { tartaruga, flamingo } from './outros.js';
import { humano } from './gente.js';
import { acerta } from './pesos.js';
export const FORMAS = { leao, zebra, elefante, girafa, macaco, hipopotamo, rinoceronte, flamingo, gorila, tartaruga, humano };
const FB = ['F', 'B'], MFB = ['M', 'F', 'B'], G4 = f => [0, 1, 2, 3].map(i => f + i);
export const variantes = { humano: ['tratador', 'veterinario', 'faxineiro', 'seguranca', 'subgerente'].flatMap(G4), leao: ['M', 'F', 'J', 'B'], zebra: FB, macaco: FB, tartaruga: FB, flamingo: FB, elefante: MFB, girafa: MFB, gorila: MFB, hipopotamo: MFB, rinoceronte: MFB };
// malha de perto e de longe de uma espécie (roda no worker). ossos = esqueleto do JSON (os mesmos nomes e juntas de antes)
export function gerar(id, v, ossos, leve = false) { const f = FORMAS[id]; return { perto: acerta(f(ossos, v, { esc: leve ? 1.45 : 1 })), longe: acerta(f(ossos, v, { longe: true, esc: leve ? 2.6 : 2.1 })), jeito: f.jeito }; }
