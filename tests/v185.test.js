// Testes da 1.8.5: painéis e fichas, parte 2 (retratos, avatares e redesenho no estilo "álbum de figurinhas").
// Confere: só visual (SCHEMA 12, save sem campo novo), ícones usados existem, emojis dos textos do jogo viram ícones,
// ilustrações offline, retratos guardados no aparelho e com reserva para DLC, animações reduzidas na Economia e no Leve,
// textos e versão. Aceita SEED.
import { readFileSync } from 'node:fs';
import { SCHEMA, newGame } from '../src/sim/core.js';
import { serialize, deserialize } from '../src/save/save.js';
import { APP_VERSION, CHANGELOG } from '../src/content/registry.js';
import { ICON_NAMES, svg } from '../src/ui/icons.js';
import * as ILU from '../src/ui/ilustras.js';
import { EMO, semEmoji, COR, COR_FUNCAO } from '../src/ui/painel.js';
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? 'ok - ' : 'FALHOU: ') + m); if (!c) fails++; };
const rd = p => readFileSync(new URL(p, import.meta.url), 'utf8');
let seed = +(process.env.SEED || Date.now() % 100000); console.log('SEED', seed);
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ui = rd('../src/ui/ui.js'), pn = rd('../src/ui/painel.js'), ret = rd('../src/ui/retratos.js'), css = rd('../src/ui/style.css'), tut = rd('../src/ui/tutorial.js'), html = rd('../index.html');

// 1) só visual: save igual
ok(SCHEMA >= 12, 'save no SCHEMA 12 ou mais novo (1.8.6: 13)');
{ const s = newGame(1e12 + Math.floor(rnd() * 1e6)), j = JSON.stringify(serialize(s)), s2 = deserialize(JSON.parse(j));
  ok(!/retrato|avatar|_sm|saiba/i.test(j), 'nada de retrato, avatar ou "saiba mais" vai para o save');
  const k1 = Object.keys(JSON.parse(j)).sort().join(), k2 = Object.keys(serialize(s2)).sort().join(); ok(k1 === k2 && s2.schemaVersion === SCHEMA, 'save vai e volta com os mesmos campos'); }
ok(!/s\.(retratos|avatares)\b/.test(ui) && !/state\.retr/.test(ret), 'retratos ficam fora do estado do jogo (só cache do aparelho)');

// 2) ícones: todos os nomes usados nos painéis existem
const NOMES = new Set(ICON_NAMES), usados = new Set();
for (const src of [ui, pn, tut]) {
  for (const m of src.matchAll(/\b(?:icon|svg|bt|rb|tile|pill|secao|dica|barraIc)\(\s*'([a-zA-Z]+)'/g)) usados.add(m[1]);
  for (const m of src.matchAll(/\btopoModal\([^,]+,\s*'([a-zA-Z]+)'/g)) usados.add(m[1]);
  for (const m of src.matchAll(/\[\s*'\w+',\s*'[A-ZÁ-Ú][^']*',\s*'([a-z][a-zA-Z]*)'\s*\]/g)) usados.add(m[1]); // abas [id, Nome, ícone]
  for (const m of src.matchAll(/\[\s*'\w+',\s*'([a-z][a-zA-Z]*)',\s*'[A-ZÁ-Ú][^']*'/g)) usados.add(m[1]); // listas [id, ícone, Nome]
}
for (const m of ui.matchAll(/(?:ICON_AL|FAC_IC) = \{([^}]+)\}/g)) for (const x of m[1].matchAll(/:\s*'([a-zA-Z]+)'/g)) usados.add(x[1]);
for (const v of Object.values(EMO)) usados.add(v);
const faltam = [...usados].filter(x => !NOMES.has(x) && !['sm', 'sec', 'red', 'sol', 'verde'].includes(x));
ok(faltam.length === 0, `todos os ${usados.size} ícones usados existem${faltam.length ? ' (faltam: ' + faltam.join(', ') + ')' : ''}`);
ok(ICON_NAMES.length >= 90 && ICON_NAMES.every(k => svg(k, 20).includes('<path') || svg(k, 20).includes('<circle') || svg(k, 20).includes('<rect') || svg(k, 20).includes('<ellipse')), `${ICON_NAMES.length} ícones desenhados (SVG)`);

// 3) emojis: os que sobram em textos do jogo (registro, avisos, sugestões) viram ícones na hora de mostrar
const PIC = /\p{Extended_Pictographic}/gu, todos = new Set();
for (const f of ['../src/ui/ui.js', '../src/sim/demolir.js', '../src/sim/obras.js', '../src/sim/rapido.js', '../src/main.js', '../src/ui/tutorial.js']) for (const m of rd(f).matchAll(PIC)) todos.add(m[0]);
const sem = [...todos].filter(e => !EMO[e] && !['©', '®', '‼', '™', '↔', '↩', '↪', '↶', '↖', '↗', '↘', '↙', '◀', '▶', '♀', '♂'].includes(e));
ok(sem.length === 0, `todo emoji de texto do jogo tem ícone (${todos.size} tipos)${sem.length ? ' faltam: ' + sem.join(' ') : ''}`);
ok(!/'★'|'☆'|starStr/.test(ui), 'estrelas em texto (★☆) trocadas por estrelas desenhadas');
ok(/rico\(/.test(ui) && /toast\(msg[\s\S]{0,1500}rico\(msg/.test(ui) && /askConfirm\(text[\s\S]{0,120}rico\(text\)/.test(ui), 'avisos e confirmações mostram ícones no lugar dos emojis');
ok(semEmoji('📰 Enquanto você esteve fora') === 'Enquanto você esteve fora' && semEmoji('⏩ Relógio avançado') === 'Relógio avançado', 'títulos sem emoji nas placas');
// botões e abas de painel sem emoji direto (o texto do tutorial procura "Habitat", "Plantas", "Currículos", "Terminar agora"…)
const linhasPainel = ui.split('\n').filter(l => /h\('button'|tabBar\(|bt\(|rb\(/.test(l) && !/rico\(|toast\(|askConfirm\(|out\.push/.test(l));
const comEmoji = linhasPainel.filter(l => /'[^']*\p{Extended_Pictographic}[^']*'|`[^`]*\p{Extended_Pictographic}[^`]*`/u.test(l));
ok(comEmoji.length === 0, `botões e abas sem emoji${comEmoji.length ? ': ' + comEmoji.map(l => l.trim().slice(0, 60)).join(' | ') : ''}`);
for (const t of ['Habitat', 'Plantas', 'Animais', 'Instalações', 'Concluir', 'Currículos', 'Terminar agora', 'Vamos lá!']) ok(ui.includes(`'${t}`) || ui.includes(`${t}'`) || ui.includes(`${t} `), `texto "${t}" continua nos botões (tutorial e testes)`);

// 4) ilustrações e estados vazios: SVG desenhado no jogo, sem nada da internet
const ilus = [ILU.abertura(), ILU.relatorio(true), ILU.relatorio(false), ...Object.values(ILU.VAZIO).map(f => f(110))];
ok(ilus.every(x => x.startsWith('<svg') && !/https?:|url\(\s*['"]?http/.test(x)), `${ilus.length} ilustrações SVG offline (abertura, relatório dia/noite e ${Object.keys(ILU.VAZIO).length} estados vazios)`);
ok(/ILU\.abertura\(\)/.test(ui) && /ILU\.relatorio\(/.test(ui), 'ilustração na abertura e no relatório');
for (const k of ['equipe', 'cv', 'animais', 'recintos', 'tranquilo', 'caderno']) ok(new RegExp(`vazio\\('${k}'`).test(ui), `estado vazio com desenho: ${k}`);
ok(!/https?:\/\/fonts|googleapis/.test(css + html) && /@font-face[^}]+url\(\.\/fonts\//.test(css), 'fontes locais (sem internet)');

// 5) retratos: uma vez por espécie, guardados no aparelho, renderizador próprio liberado depois; reserva para DLC
ok(/cacheGet\(k\)/.test(ret) && /cacheSet\(job\.k, u\)/.test(ret), 'retrato guardado no aparelho (IndexedDB) e reaproveitado');
ok(/retrato:\$\{sp\}:\$\{sx\}:\$\{sd \? sd\.versao : 'p'\}:\$\{RET\}/.test(ret), 'chave do retrato muda junto com o modelo da espécie (versão do JSON)');
ok(/forceContextLoss/.test(ret) && /setTimeout\(liberar/.test(ret), 'renderizador do retrato é liberado quando a fila termina');
ok(/if \(rodando \|\| !fila\.length\) return/.test(ret), 'um retrato por vez (fila)');
ok(/buildAnimal\(world\.kit/.test(ret) && /ret-vazio/.test(ret), 'DLC sem modelo próprio: foto do modelo simples; sem WebGL: desenho de pata');
ok(/world\?\.leve \? ':l' : ':u'/.test(ret), 'no Leve usa a malha leve que o mapa já gerou (não gera malha extra)');
ok(/\.eco \.retrato img,\.p-leve \.retrato img\{animation:none\}/.test(css) && /prefers-reduced-motion:reduce\)\{\.retrato img/.test(css), 'respiração do retrato parada na Economia, no Leve e com movimento reduzido');
ok(/animationDelay = fase\(\)/.test(ret), 'respiração continua do ponto certo quando o painel é redesenhado');
ok(/\.eco \.pfig \.bal\{animation:none\}/.test(css) && /\.eco \.tm i\{transition:none\}/.test(css), 'Economia também para o balão e a barra animada');
ok(/aoFicarPronto/.test(ui) && /_prewarm/.test(ui), 'painel se atualiza quando a foto fica pronta; espécies do parque são fotografadas aos poucos');

// 6) avatar: rosto e cores do mesmo modelo 3D, uniforme da função, nível e humor
ok(/aparencia\(p\)/.test(ret) && /aparencia\(st\)/.test(rd('../src/render/world.js')), // 1.8.7f: 4 aparências, a mesma função nos dois
  'avatar usa a mesma variante (pele e cabelo) do funcionário no mapa');
ok(/NIVEL_COR/.test(ret) && /humorDe/.test(ret) && /semHumor/.test(ret), 'avatar com selo do nível e anel de humor (currículo sem humor)');
ok(Object.keys(COR_FUNCAO).every(k => ['tratador', 'veterinario', 'faxineiro', 'seguranca', 'subgerente'].includes(k)) && Object.keys(COR).length >= 8, 'cor por função e por assunto');

// 7) painéis redesenhados
for (const [k, re] of [['ficha do animal', /polaroid\(ret\(s, a\.sp, a\.sex/], ['ficha do recinto', /fita\(COR\.recinto/], ['ficha do funcionário', /polaroid\(av\(p, 92/], ['Equipe com setores em quadradinhos', /quadradinhos\(so \?/],
  ['currículos em figurinhas', /pfig cvfig/], ['Gerência', /topoModal\('Gerência'/], ['Finanças', /entrou hoje/], ['Metas', /topoModal\('Metas'/], ['Menu', /topoModal\('Menu'/], ['Zoopédia com retratos', /zp-grid[\s\S]{0,200}mini\(s, k, 46\)/], ['saiba mais', /saibaMais\(this, 'cfg:'/]])
  ok(re.test(ui), `${k} no visual novo`);
ok(/class: 'tabs'/.test(ui) && /\.tabs button\.on\{background:var\(--sun\)/.test(css), 'abas como divisórias de pasta');

// 8) versão
const vnum = v => String(v).split('.').map(p => { const m = /^(\d+)([a-z]?)$/.exec(p); return m ? +m[1] + (m[2] ? (m[2].charCodeAt(0) - 96) / 100 : 0) : 0; });
const cmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); return 0; };
ok(cmp('1.8.5', '1.8.4b') > 0 && cmp('1.8.5', '1.8.6') < 0, 'versão: 1.8.4b < 1.8.5 < 1.8.6');
const v = JSON.parse(rd('../public/version.json')), sw = rd('../public/sw.js'), pk = JSON.parse(rd('../package.json'));
ok(cmp(APP_VERSION, '1.8.5') >= 0 && CHANGELOG.some(c => c.versao === '1.8.5' && c.itens.length >= 6), 'versão 1.8.5 com novidades');
ok(v.versao === APP_VERSION && sw.includes(`zoo-${APP_VERSION}`) && pk.version === APP_VERSION && pk.scripts.test.includes('v185.test.js'), 'version.json, cache, package.json e npm test na 1.8.5');
console.log(`\n${n - fails}/${n} verificações`); if (fails) { console.log(`${fails} FALHARAM`); process.exit(1); }
