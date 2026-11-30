// 1.8.6: telas da rede social (celular "ZooPosts") e do jornal (folha de papel "Gazeta do Zoo").
// Escolha do usuário: rede social no celular de brinquedo (proposta B) + jornal de papel (proposta A).
import { h, placa, estrelas, saibaMais, vazio, pill } from './painel.js';
import { icon, svg } from './icons.js';
import * as RET from './retratos.js';
import { avatarEl } from './retratos.js';
import { notaHoje, efeitoDe, temaInfo, PELES, CABELOS, ROUPAS, MAX_POSTS } from '../sim/social.js';
import { content } from '../content/registry.js';

const OL = '#3b2414';
const nf = v => String(Math.round(v * 10) / 10).replace('.', ',');
const pctTxt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.round(Math.abs(v) * 100) + '%';
// rostinho do visitante que postou (mesmo traço dos avatares da equipe)
const cacheR = new Map();
export function rostoSVG(a, humor = 1, size = 36) {
  const k = [a.pele, a.cabelo, a.roupa, a.kid ? 1 : 0, humor, size].join('|'); if (cacheR.has(k)) return cacheR.get(k);
  const pele = PELES[a.pele] || PELES[1], cab = CABELOS[a.cabelo] || CABELOS[0], roupa = ROUPAS[a.roupa] || ROUPAS[0], kid = a.kid, y = kid ? 18 : 17;
  const boca = humor > 0 ? `M16.5 ${y + 3.5}q3.5 3 7 0` : humor < 0 ? `M16.5 ${y + 5}q3.5 -2.5 7 0` : `M17 ${y + 4}h6`;
  const out = `<svg width="${size}" height="${size}" viewBox="0 0 40 40" class="rosto" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="#fff8e6" stroke="${OL}" stroke-width="2"/><path d="M7 37c2-7 7-9 13-9s11 2 13 9" fill="${roupa}" stroke="${OL}" stroke-width="1.8"/><circle cx="20" cy="${y}" r="${kid ? 8 : 8.5}" fill="${pele}" stroke="${OL}" stroke-width="1.8"/><path d="M${kid ? 12 : 11.5} ${y - 2}c1-6 15-6 16 0c-3-2-12-2-16 0z" fill="${cab}" stroke="${OL}" stroke-width="1.4"/>${kid ? `<circle cx="31" cy="27" r="5" fill="${pele}" stroke="${OL}" stroke-width="1.4"/><path d="M27.5 25.5c1-3 6-3 7 0" fill="${cab}"/>` : ''}<circle cx="17" cy="${y + 0.5}" r="1.1" fill="${OL}"/><circle cx="23" cy="${y + 0.5}" r="1.1" fill="${OL}"/><path d="${boca}" fill="none" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  cacheR.set(k, out); return out;
}
export function quando(s, t) {
  const d = Math.max(0, s.clock.min - t);
  if (d < 3) return 'agora'; if (d < 60) return `há ${Math.round(d)} min`; if (d < 1440) return `há ${Math.floor(d / 60)} h`;
  const dd = Math.floor(s.clock.min / 1440) - Math.floor(t / 1440); return dd <= 1 ? 'ontem' : `há ${dd} dias`;
}
const temaPill = t => { const [ic, nome, cor] = temaInfo(t); return h('span', { class: 'tpill', style: `background:${cor}` }, icon(ic, 14), nome); };

function postEl(ui, p) {
  const s = ui.s, C = content(s), humor = p.e >= 4 ? 1 : p.e <= 2 ? -1 : 0;
  const st = p.staff && [...s.staff, ...s.managers].find(x => x.id === p.staff);
  const foto = p.sp && C.species[p.sp] ? h('div', { class: 'pfoto-post' }, h('div', { class: 'polaroid' }, RET.elemento(s, p.sp, 'F', 84), h('span', {}, C.species[p.sp].nome))) : null;
  return h('div', { class: 'post' + (p.neg ? ' neg' : '') },
    h('div', { class: 'who', html: rostoSVG(p.a, humor) }, h('div', { class: 'nm' }, h('b', {}, p.a.nome), h('small', {}, quando(s, p.t))), temaPill(p.tema)),
    h('p', {}, p.txt), foto,
    st ? h('button', { class: 'marca', onclick: () => { ui.closeModal(); ui.select('staff', st.id); } }, avatarEl(st, 22, { semNivel: true }), st.name.split(' ')[0]) : null,
    h('div', { class: 'ft' }, estrelas(p.e, 5, 13), h('span', { style: 'flex:1' }), icon('coracao', 16), String(p.likes)));
}
// faixa da nota (no topo do celular)
function notaFaixa(s) {
  const n = notaHoje(s), ef = s.social.efeito;
  return h('div', { class: 'nota-faixa' }, h('div', { class: 'nq' }, nf(n)),
    h('div', { style: 'flex:1;min-width:0' }, h('b', {}, 'Nota online de hoje'), estrelas(Math.round(n), 5, 16)),
    h('div', { class: 'ef ' + (ef.vis >= 0 ? 'up' : 'down') }, h('small', {}, 'hoje, pela nota de ontem'), h('b', {}, `${pctTxt(ef.vis)} visitantes`)));
}

// ---------- celular: Posts e Nota ----------
export function mSocial(ui) {
  const s = ui.s, S = s.social, tab = ui.tabs.social || 'posts';
  if (tab === 'jornal') return jornalPapel(ui, true);
  let tela;
  if (tab === 'posts') {
    const novos = S.posts.filter(p => p.id > (ui._vistosAntes ?? S.vistos)).length;
    tela = [h('div', { class: 'app-top' }, icon('celular', 26), h('b', {}, 'ZooPosts'), novos ? h('span', { class: 'novos' }, `${novos} ${novos === 1 ? 'novo' : 'novos'}`) : null),
      notaFaixa(s),
      h('div', { class: 'feed keep-scroll' }, ...(S.posts.length ? S.posts.slice(0, 25).map(p => postEl(ui, p)) : [vazio('caderno', 'Nenhum post ainda', 'Quando os visitantes chegarem, eles vão contar aqui como foi a visita.')]))];
  } else {
    const n = notaHoje(s), amanha = efeitoDe(n), H = S.hist.slice(-7), d = S.dia;
    const temas = Object.entries(d.temas).filter(([, v]) => v.pos + v.neg > 0).sort((a, b) => (b[1].pos + b[1].neg) - (a[1].pos + a[1].neg));
    const piorT = temas.slice().sort((a, b) => b[1].neg - a[1].neg)[0];
    tela = [h('div', { class: 'app-top' }, icon('star', 24), h('b', {}, 'Nota online')),
      h('div', { class: 'feed keep-scroll' },
        h('div', { class: 'nota-grande' }, h('div', { class: 'nq big' }, nf(n)), h('div', {}, estrelas(Math.round(n), 5, 22), h('div', { class: 'muted' }, `${d.posts} ${d.posts === 1 ? 'post' : 'posts'} hoje · ${d.pos} elogiando · ${d.neg} reclamando`))),
        h('div', { class: 'efeitos' }, h('div', { class: 'ef ' + (amanha.vis >= 0 ? 'up' : 'down') }, h('small', {}, 'Se terminar assim, amanhã:'), h('b', {}, `${pctTxt(amanha.vis)} visitantes`), h('b', {}, `${amanha.rep >= 0 ? '+' : '−'}${nf(Math.abs(amanha.rep) * 5)} estrela`))),
        saibaMais(ui, 'nota', 'A nota é a média das estrelas dos posts do dia.', 'Ela fecha à meia-noite e vale para o dia seguinte: nota acima de 3 traz mais visitantes e um pouco de reputação; abaixo de 3, afasta. No Modo Tranquilo as reclamações pesam a metade. Fugas, sujeira, filas e preço alto viram reclamação; animais felizes, lanche, banheiro limpo e uma equipe gentil viram elogio.'),
        h('div', { class: 'secao-cel' }, icon('grafico', 18), 'Últimos dias'),
        H.length ? h('div', { class: 'barras' }, ...H.map(x => h('div', { class: 'bcol' }, h('small', {}, nf(x.nota)), h('i', { style: `height:${Math.max(6, (x.nota / 5) * 64)}px;background:${x.nota >= 3.5 ? '#6bb04a' : x.nota >= 2.6 ? '#f2b33a' : '#e0533a'}` }), h('span', {}, `D${x.dia + 1}`))))
          : h('div', { class: 'muted', style: 'padding:4px 2px' }, 'O gráfico aparece depois do primeiro dia.'),
        h('div', { class: 'secao-cel' }, icon('balao', 18), 'O que estão comentando hoje'),
        temas.length ? h('div', { class: 'pills' }, ...temas.map(([t, v]) => { const [ic, nome] = temaInfo(t); return h('span', { class: 'pill ' + (v.neg > v.pos ? 'ruim' : 'bom') }, icon(ic, 16), `${nome}: ${v.pos} bom · ${v.neg} ruim`); }))
          : h('div', { class: 'muted', style: 'padding:4px 2px' }, 'Ninguém comentou ainda hoje.'),
        piorT && piorT[1].neg ? h('div', { class: 'dica' }, h('b', {}, icon('lampada', 20), 'Dica'), h('div', { class: 'muted' }, DICAS[piorT[0]] || 'Cuide do que os visitantes mais reclamam.')) : null)];
  }
  const nav = h('div', { class: 'cel-nav' }, ...[['posts', 'Posts', 'coracao'], ['jornal', 'Jornal', 'jornal'], ['nota', 'Nota', 'star']].map(([k, n, ic]) =>
    h('button', { class: k === tab ? 'on' : '', onclick: () => { ui.tabs.social = k; ui.marcarSocial(); ui.renderModal(); } }, icon(ic, 22), n, k === 'jornal' && jornalNovoUi(s) ? h('i', { class: 'ponto' }) : null)));
  const root = h('div', { class: 'cel' }, h('div', { class: 'notch' }), h('div', { class: 'cel-tela' }, ...tela, nav));
  root.dataset.mcls = 'm-cel'; return root;
}
const jornalNovoUi = s => { const J = s.social.jornal[0]; return !!J && J.dia > (s.social.jornalVisto || 0); };
const DICAS = { fila: 'Mais uma lanchonete ou banheiro perto da entrada acaba com as filas.', sujeira: 'Lixeiras pelo caminho e mais faxineiros deixam o parque limpinho.', preco: 'Um ingresso mais em conta traz notas melhores.', lanche: 'Uma lanchonete com mesas deixa a visita mais gostosa.', banheiro: 'Banheiro limpo (e o familiar, para quem vem com criança) evita reclamação.', animais: 'Animal bem alimentado e recinto limpo deixam todo mundo feliz.', fuga: 'Cerca em dia e seguranças atentos evitam fugas.', ataque: 'Recolha os perigosos nas tocas antes de entrar no recinto.', equipe: 'Funcionário descansado e satisfeito atende melhor.', passeio: 'Bancos, plantas e playground deixam o passeio mais gostoso.' };

// ---------- jornal de papel: Gazeta do Zoo ----------
export function jornalPapel(ui, doCelular) {
  const s = ui.s, S = s.social, J = S.jornal, i = Math.min(ui._edicao || 0, Math.max(0, J.length - 1)), ed = J[i], C = content(s);
  const topo = doCelular ? h('div', { class: 'mtopo' }, placa('Jornal', 'jornal', 'gerencia')) : null;
  const voltar = doCelular ? h('div', { class: 'jr-nav' }, h('button', { class: 'btn sec sm', onclick: () => { ui.tabs.social = 'posts'; ui.renderModal(); } }, icon('celular', 18), 'Voltar ao celular')) : null;
  if (!ed) { const d = h('div', {}, topo, vazio('caderno', 'O primeiro jornal sai amanhã cedo', 'Toda meia-noite sai uma edição nova com o que aconteceu no zoo.'), voltar); if (doCelular) d.dataset.mcls = 'm-jornal'; return d; }
  const mes = Math.floor(ed.dia / 30) + 1, foto = ed.man.sp && C.species[ed.man.sp] ? h('div', { class: 'polaroid jr-foto', style: 'transform:rotate(-3deg)' }, RET.elemento(s, ed.man.sp, 'F', 104), h('span', {}, C.species[ed.man.sp].nome))
    : h('div', { class: 'jr-ic' }, icon(ed.man.ic || 'jornal', 54));
  const col = o => h('div', { class: 'jr-col' }, h('h4', {}, icon(o.ic || 'jornal', 16), o.tit), h('p', {}, o.txt));
  const N = ed.num, papel = h('div', { class: 'jornal' },
    h('div', { class: 'mast' }, h('b', {}, 'GAZETA DO ZOO'), h('small', {}, h('span', {}, `Dia ${ed.dia + 1} · mês ${mes}`), h('span', {}, 'Edição da manhã'), h('span', {}, 'Grátis'))),
    h('h2', {}, ed.man.tit), h('div', { class: 'lead' }, foto, h('p', {}, ed.man.txt)),
    ed.outras.length ? h('div', { class: 'jr-cols' + (ed.outras.length === 1 ? ' um' : '') }, ...ed.outras.map(col)) : null,
    h('div', { class: 'jr-box' }, icon(ed.efeito.vis >= 0 ? 'up' : 'down', 16), `Ontem: ${N.vis} visitantes · nota ${nf(N.nota)} · ${N.elog} ${N.elog === 1 ? 'elogio' : 'elogios'} à equipe · ${N.recl} ${N.recl === 1 ? 'reclamação' : 'reclamações'}`, h('br'),
      h('span', { class: 'muted' }, `Efeito hoje: ${pctTxt(ed.efeito.vis)} visitantes`)));
  const nav = h('div', { class: 'jr-nav' },
    h('button', { class: 'btn sec sm', disabled: i >= J.length - 1 ? true : null, onclick: () => { ui._edicao = i + 1; ui.renderModal(); } }, '‹ Anterior'),
    h('span', { class: 'muted' }, i === 0 ? 'Edição de hoje' : `${i} ${i === 1 ? 'dia' : 'dias'} atrás`),
    h('button', { class: 'btn sec sm', disabled: i === 0 ? true : null, onclick: () => { ui._edicao = i - 1; ui.renderModal(); } }, 'Próxima ›'));
  const d = h('div', {}, topo, papel, nav, voltar); if (doCelular) d.dataset.mcls = 'm-jornal'; return d;
}
export { MAX_POSTS };
