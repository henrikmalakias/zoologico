// 1.8.6: rede social do zoo (visitantes postando sobre a visita), jornal de notícias e nota online.
// Os posts vêm de duas fontes: a rotina (3 a 6 por dia de jogo, sobre o que o visitante viveu) e os acontecimentos
// (fuga, ataque, filhote, animal novo, obra pronta...). No fim do dia os posts viram a NOTA ONLINE (0 a 5), que
// mexe na chegada de visitantes (até ±15%) e na reputação (até ±0,3 estrela) do dia seguinte. Às 0h sai o jornal.
// Usa um sorteio próprio (s.social.rng): ligar a rede social não muda o resto da simulação.
// Todos os textos são escritos aqui (nada vem de fora): sem palavrão e sem conteúdo pesado.
import { content, papel, ZOOPEDIA } from '../content/registry.js';
import { clamp } from './util.js';
import { nomePlural, artigoPlural } from './rapido.js';

export const MAX_POSTS = 40, MAX_EDICOES = 7, MAX_HIST = 14;
export const EFEITO_VIS = 0.15, EFEITO_REP = 0.06; // peso médio: ±15% de visitantes e ±0,3 estrela (0,06 de 1,0)
const DIA = 1440;

// ---------- estado ----------
export const novoDia = () => ({ soma: 0, peso: 0, pos: 0, neg: 0, posts: 0, temas: {}, elogios: 0, recl: 0, eventos: [], fila: 0, sujeira: 0 });
export function novoSocial(seed = 12345) {
  return { rng: seed | 0, seq: 0, posts: [], jornal: [], vistos: 0, jornalVisto: 0, nota: 3.5, hist: [], efeito: { vis: 0, rep: 0 }, dia: novoDia(), prox: 0 };
}
export function prepSocial(s) {
  s.social ||= novoSocial((s.rng ^ 0x5bd1e995) | 0);
  const S = s.social;
  S.posts ||= []; S.jornal ||= []; S.hist ||= []; S.efeito ||= { vis: 0, rep: 0 }; S.dia ||= novoDia();
  S.dia.temas ||= {}; S.dia.eventos ||= []; S.seq ||= 0; S.vistos ||= 0; S.jornalVisto ||= 0; if (S.nota == null) S.nota = 3.5;
  return S;
}
function r(s) { // mesmo gerador do jogo, com semente própria
  const S = s.social; let t = (S.rng = (S.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pk = (s, a) => a[Math.floor(r(s) * a.length)];
const hourOf = m => (m % DIA) / 60;
const aberto = s => { const h = hourOf(s.clock.min); return h >= 8 && h < 18; };

// ---------- quem posta ----------
const ELAS = ['Ana', 'Carla', 'Elisa', 'Gabi', 'Iara', 'Karen', 'Marta', 'Olga', 'Rita', 'Tânia', 'Vera', 'Yara', 'Bia', 'Duda', 'Lia', 'Malu', 'Clara', 'Luna', 'Nina', 'Cida'];
const ELES = ['Bruno', 'Diego', 'Fábio', 'Heitor', 'João', 'Lucas', 'Nilo', 'Paulo', 'Sérgio', 'Zeca', 'Caio', 'Enzo', 'Rafa', 'Teo', 'Davi', 'Pedro', 'Gael', 'Tonho'];
const SOBRENOMES = ['Silva', 'Souza', 'Lima', 'Costa', 'Rocha', 'Alves', 'Melo', 'Dias', 'Reis', 'Nunes', 'Pereira', 'Santos', 'Oliveira', 'Ramos'];
export const PELES = ['#f1c9a5', '#e7b48a', '#c98d5f', '#a8775a', '#8a5a3a', '#6b4429'];
export const CABELOS = ['#2a1a10', '#5a3215', '#1e120a', '#8a5a2a', '#d8d2c8', '#b5651d'];
export const ROUPAS = ['#5c9a3f', '#3d8f9e', '#c8432b', '#d9971f', '#7b5cd6', '#2f62a8', '#e0703a', '#b0479a'];
function autor(s, kid) {
  const t = r(s), ela = r(s) < 0.5, n = pk(s, ela ? ELAS : ELES), sob = pk(s, SOBRENOMES);
  const nome = kid && t < 0.55 ? `Família ${sob}` : t < 0.12 ? `${ela ? 'Vó' : 'Vô'} ${n}` : t < 0.26 ? `${ela ? 'Tia' : 'Tio'} ${n}` : n;
  const idoso = /^V[óô] /.test(nome);
  return { nome, pele: Math.floor(r(s) * PELES.length), cabelo: idoso ? 4 : Math.floor(r(s) * 4), roupa: Math.floor(r(s) * ROUPAS.length), kid: !!(kid && /^Família/.test(nome)) };
}

// ---------- textos (curtos, para criança) ----------
const sub = (t, d) => t.replace(/\{(\w+)\}/g, (_, k) => d[k] ?? '');
const T = {
  animaisBom: ['Que dia incrível! Vimos {osEsp} no {recinto} e tudo estava muito bem cuidado.', 'As crianças amaram ver {osEsp} de pertinho!', 'Melhor parte do passeio: {osEsp}. Dá para ver que os bichos são felizes aqui.', 'Passamos um tempão olhando {osEsp}. Voltaremos!'],
  animaisMeio: ['Gostei de ver {osEsp}, mas pareciam meio pra baixo.', 'Passeio legal, mas quase não deu para ver {osEsp}.'],
  animaisRuim: ['{OsEsp} pareciam tristes e com fome. Cuidem melhor dos animais!', 'Fiquei com pena {dosEsp}: recinto mal cuidado.'],
  cena: { lama: ['Banho de lama {dosEsp}! Fiquei rindo à toa.', 'Vimos {osEsp} rolando na lama. Que bagunça divertida!'], agua: ['Hora do banho {dosEsp}. Que fofura!', '{OsEsp} se refrescando na água. Lindo de ver!'], arvore: ['{OsEsp} subindo nas árvores foram o máximo!', 'Pulos de galho em galho no recinto {dosEsp}. Que show!'], esguicho: ['O elefante deu um esguicho de água. A criançada gritou de alegria!', 'Tomamos um susto com o esguicho do elefante. Muito engraçado!'], comer: ['Vimos a hora da comida {dosEsp}. Muito legal!', 'Que fome! {OsEsp} comendo foi a parte favorita das crianças.'], curioso: ['Um bicho curioso do recinto {dosEsp} veio pertinho da cerca olhar a gente!', 'Parecia que {osEsp} também queriam ver a gente!'], brincar: ['{OsEsp} correndo e brincando. Amei!', 'Que alegria ver {osEsp} brincando juntos!'] },
  fila: ['Fila enorme na lanchonete... esperei um tempão pelo lanche.', 'Muita fila para o banheiro. Precisa de mais um!', 'Passei mais tempo na fila do que vendo os animais.'],
  sujeira: ['Tinha lixo no caminho perto do {recinto}.', 'Os caminhos estavam sujos. Faltam lixeiras e faxina.', 'Recinto {dosEsp} bem sujinho hoje.'],
  caro: ['Ingresso caro para o que tem para ver.', 'Achei o preço do ingresso salgado.'],
  barato: ['Ingresso baratinho e passeio ótimo!', 'Preço justo. Vale muito a pena!'],
  semLanche: ['Não tem onde comer! A gente ficou com fome.', 'Faltou uma lanchonete no zoo.'],
  lanche: ['O lanche da lanchonete estava uma delícia!', 'Lanche gostoso e passeio tranquilo.'],
  semBanheiro: ['Não achei banheiro no zoo inteiro!', 'Faltou banheiro. Que aperto!'],
  banheiroSujo: ['Banheiro bem sujo hoje.', 'O banheiro precisava de uma limpeza.'],
  passeioBom: ['Passeio perfeito com a família!', 'Lugar lindo, bancos à sombra e muito verde.', 'Dia maravilhoso no zoológico!'],
  passeioMeio: ['Passeio ok. Dá para melhorar.', 'Foi legal, mas esperava mais.'],
  passeioRuim: ['Não gostei muito da visita.', 'Visita cansativa. Faltou coisa para fazer.'],
  elogio: ['{Nome}, da equipe, explicou tudo sobre os animais. Que atenção!', '{Nome}, da equipe, foi super gentil com a gente!', 'Parabéns, {Nome}: zoológico limpinho e caprichado!'],
  reclAtendida: ['Reclamei {daTema} e {Nome}, da equipe, resolveu na hora. Gostei!'],
  reclNao: ['Reclamei {daTema} com {Nome}, da equipe, e nada mudou.'],
  fuga: ['Socorro! Um animal fugiu do recinto {dosEsp} e todo mundo correu!', 'Vi um animal solto no caminho! Que susto!'],
  ataque: ['Que susto no {recinto}! Alguém da equipe precisou se afastar. Espero que fique bem!'],
  filhote: ['Nasceu um filhote no recinto {dosEsp}! Fofura demais!', 'Conhecemos o filhote {dosEsp}. Que lindo!'],
  chegou: ['Tem bicho novo no zoo: {osEsp}! Corre para ver!', 'Chegou morador novo no {recinto}. Que demais!'],
  obra: ['Recinto novo no zoo: {recinto}! Ficou lindo.'],
  // 1.8.7
  velho: ['{OP} está bem {velhinho}. Precisa de uma reforma!', 'Tinta descascando {naP}... dá uma reformada, zoo!', '{OP} já viu dias melhores.'],
  reforma: ['{OP} {reformado} ficou {lindo}!', 'Tudo novinho {naP}. Gostei!'],
  especie: ['Ouvi dizer que o zoo vai receber {osEsp}! Mal posso esperar!', 'Novidade: o zoo conseguiu licença para {osEsp}. Que demais!'],
  pesquisa: ['O zoo está pesquisando: {pesquisa}. Que legal ver ciência de perto!'],
  // 1.8.7b
  gestacao: ['Dizem que vem filhote no recinto {dosEsp}! Que ansiedade!', 'Tem mamãe esperando filhote no {recinto}. Que fofura!'],
  doacao: ['O zoo doou um animal para outro zoo. Bonito ver os zoológicos se ajudando!'],
  doacaoRecebida: ['O zoo vai ganhar mais um morador no recinto {dosEsp}, doado por outro zoo!'],
  // 1.8.7c
  surto: ['Tem bicho gripado no {recinto}. Melhoras!', 'Vi {osEsp} espirrando no {recinto}. Tomara que cuidem logo!'],
  surtoFim: ['{OsEsp} do {recinto} já sararam. Parabéns à equipe!', 'Que bom: a gripe do {recinto} acabou!'],
  quarentena: ['O zoo separou o bichinho gripado para cuidar dele. Muito responsável!'],
  vipBom: ['{Nome} passeou no zoo hoje e adorou! Consegui até uma foto!', 'Encontrei {Nome} no zoo! Saiu sorrindo de orelha a orelha.'],
  vipRuim: ['Vi {Nome} no zoo hoje. Não saiu muito contente...', '{Nome} queria {pedido} e não deu certo. Que pena!'],
  inspecaoBom: ['Tinha fiscal no zoo hoje e deu nota {nota}! Orgulho!'],
  inspecaoRuim: ['Tinha fiscal no zoo hoje e a nota foi só {nota}. Precisa melhorar.'],
  resgate: ['O zoo resgatou um animal ferido e está cuidando na clínica. Que orgulho!', 'Animal resgatado sendo cuidado no zoo. Torcendo pela recuperação!'],
};
const TEMA = { animais: ['pata', 'Animais', '#5c9a3f'], cena: ['brilho', 'Animais', '#5c9a3f'], fila: ['relogio', 'Fila', '#c8432b'], sujeira: ['lixeira', 'Sujeira', '#c8432b'], preco: ['ingresso', 'Preço', '#c8432b'], barato: ['ingresso', 'Preço', '#5c9a3f'], lanche: ['lanche', 'Lanche', '#3d8f9e'], banheiro: ['agua', 'Banheiro', '#3d8f9e'], passeio: ['arvore', 'Passeio', '#3d8f9e'], equipe: ['team', 'Equipe', '#d9971f'], fuga: ['warn', 'Fuga', '#c8432b'], ataque: ['warn', 'Ataque', '#c8432b'], filhote: ['coracao', 'Filhote', '#5c9a3f'], chegou: ['novo', 'Novidade', '#7b5cd6'], obra: ['obra', 'Obra', '#d9971f'], velho: ['chave', 'Prédio velho', '#c8432b'], gestacao: ['coracao', 'Família', '#d6587a'], doacao: ['caminhao', 'Doação', '#5c9a3f'], doacaoRecebida: ['caminhao', 'Doação', '#5c9a3f'], resgate: ['clinica', 'Resgate', '#3d8f9e'], reforma: ['chave', 'Reforma', '#5c9a3f'], surto: ['virus', 'Gripe', '#c8432b'], surtoFim: ['saude', 'Saúde', '#5c9a3f'], quarentena: ['clinica', 'Saúde', '#3d8f9e'], vip: ['vip', 'Visita VIP', '#d9971f'], inspecao: ['prancheta', 'Inspeção', '#3d8f9e'], especie: ['cadeado', 'Novidade', '#7b5cd6'], pesquisa: ['lupa', 'Ciência', '#3d8f9e'] };
export const temaInfo = t => TEMA[t] || ['balao', 'Visita', '#3d8f9e'];
const NEG = new Set(['fila', 'sujeira', 'preco', 'fuga', 'ataque', 'velho']);
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const nomeEsp = (C, sp) => (C.species[sp]?.nome || 'animal').toLowerCase();
// "as zebras", "dos leões": artigo e plural da espécie (iguais aos da construção rápida)
function espD(s, sp) { if (!sp) return { osEsp: 'os animais', OsEsp: 'Os animais', dosEsp: 'dos animais', especie: 'animal', Especie: 'Animal' };
  const pl = nomePlural(s, sp).toLowerCase(), de = artigoPlural(s, sp), os = de === 'das' ? 'as' : 'os', esp = nomeEsp(content(s), sp);
  return { osEsp: `${os} ${pl}`, OsEsp: cap(`${os} ${pl}`), dosEsp: `${de} ${pl}`, especie: esp, Especie: cap(esp) }; }
const FUNCAO = { tratador: 'tratador', veterinario: 'veterinário', faxineiro: 'faxineiro', seguranca: 'segurança', subgerente: 'subgerente' };

// ---------- publicar ----------
// tema, estrelas (1 a 5), texto; extra: sp (foto), staff (id), peso (eventos valem mais), kid
export function postar(s, tema, estrelas, txt, extra = {}) {
  const S = prepSocial(s);
  const e = clamp(Math.round(estrelas), 1, 5), neg = e <= 2 || (NEG.has(tema) && e <= 3);
  const likes = Math.round((e >= 4 ? 8 : 2) + r(s) * (e >= 4 ? 30 : 10));
  const p = { id: ++S.seq, t: Math.floor(s.clock.min), tema, e, neg, txt, likes, a: autor(s, extra.kid ?? r(s) < 0.35), ...(extra.sp ? { sp: extra.sp } : {}), ...(extra.staff ? { staff: extra.staff } : {}) };
  S.posts.unshift(p); if (S.posts.length > MAX_POSTS) S.posts.length = MAX_POSTS;
  // conta na nota do dia; no Modo Tranquilo os negativos pesam a metade
  const w = (extra.peso || 1) * (neg && s.settings?.tranquilo ? 0.5 : 1);
  S.dia.soma += e * w; S.dia.peso += w; S.dia.posts++; if (neg) S.dia.neg++; else if (e >= 4) S.dia.pos++;
  const k = tema === 'cena' ? 'animais' : tema === 'barato' ? 'preco' : tema; const tt = (S.dia.temas[k] ||= { pos: 0, neg: 0 }); if (neg) tt.neg++; else if (e >= 4) tt.pos++;
  return p;
}
// nota de hoje até agora (com o "jeito do parque" como base: 3 votos da satisfação média)
export function notaHoje(s) {
  const S = prepSocial(s), prior = 1 + 4 * clamp(s.stats?.sat ?? 0.6), k = 3;
  return Math.round(((S.dia.soma + prior * k) / (S.dia.peso + k)) * 10) / 10;
}
export const efeitoDe = nota => { const f = clamp((nota - 3) / 1.5, -1, 1); return { vis: Math.round(EFEITO_VIS * f * 1000) / 1000, rep: Math.round(EFEITO_REP * f * 1000) / 1000 }; };
export const novosPosts = s => (s.social?.posts || []).filter(p => p.id > (s.social.vistos || 0)).length;
export const jornalNovo = s => { const J = s.social?.jornal?.[0]; return !!J && J.dia > (s.social.jornalVisto || 0); };

// ---------- acontecimentos ----------
// tipo: fuga, ataque, filhote, chegou, obra, morte, promocao, contratacao, demissao, meta, area, aumento
const PRI = { critico: 8.6, inspecao: 8.2, surto: 7.6, vip: 6.5, surtoFim: 5.5, quarentena: 4.5, fuga: 9, morte: 8, ataque: 8, filhote: 7, resgate: 7, especie: 6, gestacao: 5, doacaoRecebida: 4, doacao: 4, area: 6, chegou: 5, obra: 4, meta: 4, pesquisa: 4, fechamento: 3, reajuste: 3, reforma: 3, promocao: 3, demissao: 3, contratacao: 2 };
export function noticia(s, tipo, d = {}) {
  if (!s || !s.clock) return;
  const S = prepSocial(s), D = { ...espD(s, d.sp), recinto: d.recinto || 'recinto', nome: d.nome || '', funcao: FUNCAO[d.role] || 'funcionário' };
  const ev = { tipo, pri: PRI[tipo] || 1, t: Math.floor(s.clock.min), ...d };
  S.dia.eventos.push(ev); if (S.dia.eventos.length > 24) { S.dia.eventos.sort((a, b) => b.pri - a.pri); S.dia.eventos.length = 24; }
  // post na hora (só quando há visitantes para ver; no app fechado também, o parque continua aberto)
  const gente = aberto(s) && ((s.stats?.visitorsIn || 0) > 0 || (s.stats?.visitantesHoje || 0) > 0) || tipo === 'vip' || tipo === 'inspecao'; // 1.8.7c: a visita famosa é gente também
  if (!gente) return;
  if (tipo === 'fuga') postar(s, 'fuga', 1, sub(pk(s, T.fuga), D), { peso: 1.5, sp: d.sp });
  else if (tipo === 'ataque') postar(s, 'ataque', 2, sub(pk(s, T.ataque), D), { peso: 1.5 });
  else if (tipo === 'filhote') postar(s, 'filhote', 5, sub(pk(s, T.filhote), D), { peso: 1.5, sp: d.sp, kid: true });
  else if (tipo === 'chegou' && r(s) < 0.7) postar(s, 'chegou', 5, sub(pk(s, T.chegou), D), { sp: d.sp });
  else if (tipo === 'obra' && d.hab && r(s) < 0.6) postar(s, 'obra', 4, sub(pk(s, T.obra), D));
  // 1.8.7
  else if (tipo === 'gestacao' && r(s) < 0.6) postar(s, 'gestacao', 5, sub(pk(s, T.gestacao), D), { sp: d.sp, kid: true });
  else if (tipo === 'resgate') postar(s, 'resgate', 5, sub(pk(s, T.resgate), D), { sp: d.sp, peso: 1.3 });
  else if ((tipo === 'doacao' || tipo === 'doacaoRecebida') && r(s) < 0.6) postar(s, tipo, 5, sub(pk(s, T[tipo]), D), { sp: d.sp });
  else if (tipo === 'especie') postar(s, 'especie', 5, sub(pk(s, T.especie), D), { sp: d.sp, kid: true });
  else if (tipo === 'reforma' && r(s) < 0.7) postar(s, 'reforma', 5, sub(pk(s, T.reforma), predioD(d.nome)));
  // 1.8.7c
  else if (tipo === 'surto') postar(s, 'surto', 2, sub(pk(s, T.surto), D), { sp: d.sp });
  else if (tipo === 'surtoFim' || (tipo === 'quarentena' && r(s) < 0.5)) postar(s, tipo, 5, sub(pk(s, T[tipo]), D), { sp: d.sp });
  else if (tipo === 'vip') { const tr = s.settings?.tranquilo; postar(s, 'vip', d.ok ? 5 : tr ? 3 : 2, sub(pk(s, d.ok ? T.vipBom : T.vipRuim), { ...D, Nome: (d.nome || '').split(',')[0], pedido: { especie: `ver ${D.osEsp}`, lanche: 'um lanche sem fila', banheiro: 'um banheiro limpo' }[d.pede] || 'passear' }), { sp: d.pede === 'especie' ? d.sp : null, peso: 2 }); }
  else if (tipo === 'inspecao' && d.nota !== 3) postar(s, 'inspecao', d.nota, sub(pk(s, d.nota > 3 ? T.inspecaoBom : T.inspecaoRuim), { nota: d.nota }));
  else if (tipo === 'pesquisa' && r(s) < 0.5) postar(s, 'pesquisa', 5, sub(pk(s, T.pesquisa), { pesquisa: (d.nome || '').toLowerCase() }));
}

// ---------- experiências dos visitantes (contadas durante o dia) ----------
export function viveu(s, tema, n = 1) { const S = prepSocial(s); S.dia[tema] = (S.dia[tema] || 0) + n; }
// cena de animal que o visitante parou para ver: às vezes vira post na hora
export function viuCena(s, cena, sp, recinto, mult = 1) {
  const S = prepSocial(s); S.dia.cenas = (S.dia.cenas || 0) + 1;
  if ((S.dia.pCena || 0) < 2 && r(s) < 0.05 * mult && T.cena[cena]) { S.dia.pCena = (S.dia.pCena || 0) + 1; postar(s, 'cena', 5, sub(pk(s, T.cena[cena]), { ...espD(s, sp), recinto }), { sp, kid: r(s) < 0.6 }); } // no máximo 2 por dia
}
// conversa de visitante com funcionário (elogio ou reclamação): conta no dia e às vezes vira post
export function papo(s, st, tipo, ok, tema = 'sujeira') {
  const S = prepSocial(s), D = { nome: st.name.split(' ')[0], Nome: st.name.split(' ')[0], funcao: FUNCAO[st.role] || 'funcionário', daTema: { fila: 'da fila', sujeira: 'da sujeira', banheiro: 'do banheiro', lanche: 'da falta de lanche', preco: 'do preço', animais: 'do animal escondido', velho: 'do prédio velho' }[tema] || 'da visita' };
  const pode = (S.dia.pPapo || 0) < 2; // no máximo 2 posts de conversa por dia
  if (tipo === 'elogio') { S.dia.elogios++; if (pode && r(s) < 0.3) { S.dia.pPapo = (S.dia.pPapo || 0) + 1; postar(s, 'equipe', 5, sub(pk(s, T.elogio), D), { staff: st.id }); } }
  else { S.dia.recl++; if (pode && r(s) < 0.25) { S.dia.pPapo = (S.dia.pPapo || 0) + 1; postar(s, 'equipe', ok ? 4 : 2, sub(pk(s, ok ? T.reclAtendida : T.reclNao), D), { staff: st.id }); } }
}

// ---------- rotina: 3 a 6 posts por dia de jogo ----------
const litterN = s => { let n = 0; for (const k in s.litter || {}) n += s.litter[k]; return n; };
const F = (s, t) => { const C = content(s); return s.facilities.filter(f => papel(C, f.type) === t && !f.reforma); };
// fila: visitantes que desistiram/esperaram muito hoje + pressão estimada (gente demais para as lanchonetes e banheiros)
// "a lanchonete" / "o banheiro": artigo e concordância do nome do prédio
export function predioD(nome = 'Lanchonete') { const n = nome.toLowerCase(), f = /[ae]$/.test(n.split(' ')[0]); return { OP: (f ? 'A ' : 'O ') + n, naP: (f ? 'na ' : 'no ') + n, velhinho: f ? 'velhinha' : 'velhinho', reformado: f ? 'reformada' : 'reformado', lindo: f ? 'linda' : 'lindo', novinho: f ? 'novinha' : 'novinho' }; }
const velhos = s => { const C = content(s); return s.facilities.filter(f => f.cond != null && f.cond < 0.5 && !f.reforma && ['lanchonete', 'banheiro', 'loja'].includes(papel(C, f.type))).sort((a, b) => a.cond - b.cond); };
export function pressaoFila(s) {
  const L = F(s, 'lanchonete').length, W = F(s, 'banheiro').length, gente = s.stats?.visitorsIn || 0;
  if (!gente) return 0;
  const cap = L * 30 + W * 70; // atendimentos por hora de jogo (aprox.)
  return cap ? clamp((gente * 0.45) / cap, 0, 3) : 0;
}
function escolherTema(s) {
  const C = content(s), S = s.social, st = s.stats, an = s.animals.filter(a => !a.escaped && !a.internado && C.species[a.sp]);
  const lit = litterN(s), sujos = s.habitats.filter(h => (h.clean ?? 1) < 0.4).length, pf = pressaoFila(s);
  const valor = 12 + 30 * (st.rep?.total ?? 0.4) + 2 * new Set(an.map(a => a.sp)).size;
  const L = F(s, 'lanchonete'), W = F(s, 'banheiro'), Wsujo = W.some(f => (f.dirty || 0) > 0.7);
  const opts = [
    ['animais', an.length ? 2.2 : 0],
    ['fila', clamp((S.dia.fila || 0) * 0.35, 0, 2.5) + (pf > 0.9 ? (pf - 0.6) * 2 : 0)],
    ['sujeira', clamp(lit / 12, 0, 2.5) + sujos * 0.6 + clamp((S.dia.sujeira || 0) / 40, 0, 1.2)],
    ['preco', s.ticket > valor * 1.3 ? 1.2 + (s.ticket / valor - 1.3) * 2 : s.ticket < valor * 0.7 ? 0.7 : 0],
    ['lanche', L.length ? 0.5 : st.visitantesHoje > 5 ? 1.1 : 0],
    ['banheiro', !W.length && st.visitantesHoje > 5 ? 1.1 : Wsujo ? 0.9 : 0],
    ['velho', velhos(s).length ? 0.5 + 0.5 * velhos(s).length : 0], // 1.8.7: prédio de visitante desgastado
    ['passeio', 1],
  ];
  let tot = 0; for (const o of opts) tot += o[1]; let x = r(s) * tot;
  for (const o of opts) { x -= o[1]; if (x <= 0) return o[0]; } return 'passeio';
}
export function postRotina(s) {
  const C = content(s), st = s.stats, sat = clamp(st.sat ?? 0.6), tema = escolherTema(s);
  if (tema === 'animais') {
    const an = s.animals.filter(a => !a.escaped && !a.internado && C.species[a.sp]); if (!an.length) return null;
    const a = pk(s, an), h = s.habitats.find(h => h.id === a.hab), D = { ...espD(s, a.sp), recinto: h?.name || 'recinto' };
    const w = a.welfare ?? 0.6, e = w > 0.72 ? 5 : w > 0.58 ? 4 : w > 0.42 ? 3 : 2;
    return postar(s, 'animais', e, sub(pk(s, e >= 4 ? T.animaisBom : e === 3 ? T.animaisMeio : T.animaisRuim), D), { sp: e >= 4 && r(s) < 0.5 ? a.sp : null });
  }
  if (tema === 'fila') return postar(s, 'fila', 2, pk(s, T.fila));
  if (tema === 'velho') { const f = velhos(s)[0]; if (!f) return null; return postar(s, 'velho', f.cond < 0.25 ? 1 : 2, sub(pk(s, T.velho), predioD(content(s).facilities[f.type]?.nome))); }
  if (tema === 'sujeira') {
    const h = s.habitats.filter(h => (h.clean ?? 1) < 0.4)[0] || pk(s, s.habitats.length ? s.habitats : [{ name: 'parque' }]), a = h.id && s.animals.find(a => a.hab === h.id);
    return postar(s, 'sujeira', litterN(s) > 30 ? 1 : 2, sub(pk(s, a ? T.sujeira : T.sujeira.slice(0, 2)), { ...espD(s, a?.sp), recinto: h.name }));
  }
  if (tema === 'preco') { const valor = 12 + 30 * (st.rep?.total ?? 0.4); return s.ticket > valor ? postar(s, 'preco', 2, pk(s, T.caro)) : postar(s, 'barato', 5, pk(s, T.barato)); }
  if (tema === 'lanche') return F(s, 'lanchonete').length ? postar(s, 'lanche', 4 + (r(s) < 0.5), pk(s, T.lanche)) : postar(s, 'lanche', 2, pk(s, T.semLanche));
  if (tema === 'banheiro') return F(s, 'banheiro').length ? postar(s, 'banheiro', 2, pk(s, T.banheiroSujo)) : postar(s, 'banheiro', 2, pk(s, T.semBanheiro));
  const e = clamp(Math.round(1 + 4 * sat + (r(s) - 0.5)), 1, 5);
  return postar(s, 'passeio', e, pk(s, e >= 4 ? T.passeioBom : e === 3 ? T.passeioMeio : T.passeioRuim));
}
// chamado a cada ~15 minutos de jogo (no jogo aberto e com o app fechado)
export function socialTick(s, q = 15) {
  const S = prepSocial(s);
  if (!aberto(s) || (!(s.stats.visitorsIn > 0) && !(s.stats.visitantesHoje > 0))) return;
  // 3 a 6 posts de rotina por dia, espalhados pelas horas de visita (sorteia a meta do dia e reparte o que falta)
  const D = S.dia; D.meta ||= 3 + Math.floor(r(s) * 4); D.rot ||= 0;
  const falta = D.meta - D.rot; if (falta <= 0) return;
  const checagens = Math.max(1, ((18 - hourOf(s.clock.min)) * 60) / Math.max(1, q));
  if (r(s) < falta / checagens && postRotina(s)) D.rot++;
}

// ---------- fim do dia: nota online e jornal ----------
export function socialDia(s) {
  const S = prepSocial(s), C = content(s), d = S.dia, nota = notaHoje(s), dia = s.clock.day; // dia que começa agora
  S.hist.push({ dia: dia - 1, nota, pos: d.pos, neg: d.neg, posts: d.posts, vis: s.stats.history?.[s.stats.history.length - 1]?.visitantes ?? 0, elog: d.elogios, recl: d.recl });
  if (S.hist.length > MAX_HIST) S.hist.shift();
  S.nota = nota; S.efeito = efeitoDe(nota);
  const ed = edicao(s, d, nota, dia, C); S.jornal.unshift(ed); if (S.jornal.length > MAX_EDICOES) S.jornal.length = MAX_EDICOES;
  S.dia = novoDia();
  return ed;
}
const pior = d => { let k = null, m = 0; for (const [t, v] of Object.entries(d.temas)) if (v.neg > m) { m = v.neg; k = t; } return k; };
const melhor = d => { let k = null, m = 0; for (const [t, v] of Object.entries(d.temas)) if (v.pos > m) { m = v.pos; k = t; } return k; };
const TEMA_NOME = { velho: 'os prédios velhos', animais: 'os animais', fila: 'as filas', sujeira: 'a sujeira', preco: 'o preço do ingresso', lanche: 'a falta de lanche', banheiro: 'os banheiros', passeio: 'o passeio', equipe: 'a equipe', surto: 'a gripe dos animais', surtoFim: 'o cuidado com os animais', quarentena: 'o cuidado com os animais', vip: 'a visita famosa', inspecao: 'a inspeção', fuga: 'a fuga', ataque: 'o susto no recinto' };
const DICA = { velho: 'Toque no prédio desgastado e use Reformar: fica novinho em poucos minutos.', fila: 'Mais uma lanchonete ou um banheiro perto da entrada ajudam a acabar com as filas.', sujeira: 'Lixeiras pelo caminho e mais faxineiros deixam o parque limpinho.', preco: 'Um ingresso mais em conta traz mais gente e notas melhores.', lanche: 'Uma lanchonete com mesas deixa a visita mais gostosa.', banheiro: 'Banheiro limpo (e o familiar, para quem vem com criança) evita reclamação.', animais: 'Animal bem alimentado e recinto limpo deixam todo mundo feliz.', surto: 'Use a Quarentena: o doente vai para a clínica e a gripe para de passar. Recinto limpo e com espaço também ajuda.', vip: 'Veja o pedido no rádio e prepare o zoo antes da visita.', inspecao: 'O relatório da inspeção (no rádio) mostra o que melhorar.', fuga: 'Cerca em dia e seguranças atentos evitam fugas.', ataque: 'Recolher os perigosos nas tocas antes de entrar evita sustos.' };
function edicao(s, d, nota, dia, C) {
  const ev = [...d.eventos].sort((a, b) => b.pri - a.pri || b.t - a.t), sp = x => (x.sp ? nomeEsp(C, x.sp) : 'animal'), dos = x => espD(s, x.sp).dosEsp;
  const mat = x => {
    switch (x.tipo) {
      case 'fuga': return { tit: `Fuga no zoo: ${x.nome || 'animal'} escapa do recinto ${dos(x)}`, txt: `${x.nome || 'Um animal'} (${sp(x)}) saiu do ${x.recinto || 'recinto'} e deu um susto nos visitantes. A equipe foi chamada para levar o animal de volta.`, sp: x.sp, ic: 'warn' };
      case 'ataque': return { tit: `Susto no ${x.recinto || 'recinto'}`, txt: `${x.nome || 'Alguém da equipe'} levou um susto com ${x.animal || 'um animal'} e vai descansar um pouco. Ninguém corre perigo.`, ic: 'warn', staff: x.staff };
      case 'morte': return { tit: `Despedida: ${x.animal || 'um animal'} (${sp(x)})`, txt: x.causa === 'velhice' ? `${x.animal} viveu muitos anos no zoo e vai deixar saudade.` : `${x.animal} não resistiu. Os leitores pedem mais cuidado com os animais.`, ic: 'coracao' };
      case 'filhote': return { tit: `Nasceu um filhote no recinto ${dos(x)}!`, txt: `A novidade no ${x.recinto || 'recinto'} encantou a criançada.`, sp: x.sp, ic: 'coracao' };
      case 'chegou': return { tit: `Morador novo no ${x.recinto || 'zoo'}`, txt: `${x.nome || 'O animal'} (${sp(x)}) chegou e já está explorando a casa nova.`, sp: x.sp, ic: 'novo' };
      case 'obra': return { tit: `Obra pronta: ${x.recinto || x.nome || 'novidade'}`, txt: 'O zoo ficou maior e mais bonito.', ic: 'obra' };
      case 'area': return { tit: 'Zoo inaugura área nova', txt: 'Mais espaço para recintos, e novos candidatos querem trabalhar aqui.', ic: 'mapaA' };
      case 'meta': return { tit: `Conquista: ${x.nome}`, txt: 'O zoo bateu mais uma meta.', ic: 'trophy' };
      case 'promocao': return { tit: `${x.nome} agora é ${x.nivel}`, txt: `Promoção na equipe (${FUNCAO[x.role] || 'funcionário'}): serviço mais rápido!`, ic: 'star', staff: x.staff };
      case 'contratacao': return { tit: `${x.nome} chega à equipe`, txt: `Entra como ${FUNCAO[x.role] || 'funcionário'}. Boas-vindas!`, ic: 'team', staff: x.staff };
      case 'demissao': return { tit: `${x.nome} deixa a equipe`, txt: x.motivo || 'O zoo agradece pelo trabalho.', ic: 'team' };
      case 'gestacao': return { tit: `Vem filhote por aí no recinto ${dos(x)}`, txt: `${x.nome || 'A mamãe'} está esperando e a equipe cuida de tudo.`, sp: x.sp, ic: 'coracao' };
      case 'resgate': return { tit: `Zoo resgata animal ferido`, txt: `${x.nome || 'O animal'} está na clínica e depois vai para o ${x.recinto || 'recinto'}.`, sp: x.sp, ic: 'clinica' };
      case 'doacao': return { tit: `Zoo doa ${x.nome || 'um animal'} ao ${x.de || 'outro zoo'}`, txt: 'Doar animais ajuda a conservação das espécies.', sp: x.sp, ic: 'caminhao' };
      case 'doacaoRecebida': return { tit: `Zoo recebe doação do ${x.de || 'outro zoo'}`, txt: `O novo morador vai para o ${x.recinto || 'recinto'}.`, sp: x.sp, ic: 'caminhao' };
      case 'surto': return { tit: `Gripe no recinto ${dos(x)}`, txt: `${x.nome || 'Um animal'} ficou doente no ${x.recinto}. A equipe corre para a gripe não passar para os outros.`, sp: x.sp, ic: 'virus' };
      case 'surtoFim': return { tit: `Gripe controlada no ${x.recinto}`, txt: x.casos === 1 ? 'Só um animal ficou doente. A equipe agiu rápido!' : `${x.casos} animais ficaram doentes e já estão se recuperando.`, sp: x.sp, ic: 'saude' };
      case 'quarentena': return { tit: `${x.nome || 'Animal'} em quarentena`, txt: 'Fica na clínica até sarar, longe dos amigos por uns dias.', sp: x.sp, ic: 'clinica' };
      case 'inspecao': return { tit: `Inspeção dá nota ${x.nota} ao zoo`, txt: x.valor > 0 ? `${x.nome} elogiou o zoo, que ganhou um prêmio de R$ ${x.valor.toLocaleString('pt-BR')}.` : x.valor < 0 ? `${x.nome} encontrou problemas e aplicou uma multa de R$ ${(-x.valor).toLocaleString('pt-BR')}.` : `${x.nome} achou o zoo ${x.nota >= 3 ? 'em ordem' : 'precisando de cuidados'}.`, ic: 'prancheta' };
      case 'vip': return { tit: x.ok ? `${String(x.nome).split(',')[0]} se encanta com o zoo` : `Visita de ${String(x.nome).split(',')[0]} deixa a desejar`, txt: x.ok ? 'A visita famosa saiu sorrindo e deixou um presente para os animais.' : 'O pedido especial não foi atendido. Fica para a próxima!', sp: x.pede === 'especie' ? x.sp : null, ic: 'vip' };
      case 'critico': return { tit: ['', 'Crítica: este zoo precisa mudar muito', 'Crítica: dá para melhorar', 'Crítica: um passeio simpático', 'Crítica: um ótimo zoológico!', 'Crítica: o melhor zoo da região!'][x.nota] || 'Crítica da semana', txt: x.nota >= 3 ? `Por ${x.nome}: nota ${x.nota} de 5. Ponto alto: ${String(x.bom).toLowerCase()}. ${x.nota === 5 ? 'Imperdível!' : `Pode melhorar: ${String(x.ruim).toLowerCase()}.`}` : `Por ${x.nome}: nota ${x.nota} de 5. O que mais incomodou: ${String(x.ruim).toLowerCase()}. Salvou o dia: ${String(x.bom).toLowerCase()}.`, ic: 'critico' };
      case 'especie': return { tit: `Zoo recebe licença para ${espD(s, x.sp).osEsp}`, txt: 'A nova espécie já pode ganhar um recinto. A criançada está ansiosa!', sp: x.sp, ic: 'cadeado' };
      case 'pesquisa': return { tit: `Pesquisa do zoo: ${x.nome}`, txt: x.desc || 'A ciência ajuda a cuidar melhor dos animais.', ic: 'lupa' };
      case 'reforma': { const D = predioD(x.nome); return { tit: `${x.nome} ${D.reformado}`, txt: `Ficou ${D.novinho} e os visitantes aprovaram.`, ic: 'chave' }; }
      case 'fechamento': return { tit: `Mês ${x.mes} fechado ${x.saldo >= 0 ? 'no azul' : 'no vermelho'}`, txt: `Saldo de R$ ${Math.abs(x.saldo).toLocaleString('pt-BR')}${x.saldo < 0 ? ' negativo' : ''}. Impostos pagos: R$ ${(x.impostos || 0).toLocaleString('pt-BR')}.`, ic: 'coin' };
      case 'reajuste': return { tit: `Equipe ganha reajuste de ${x.pct}%`, txt: 'Os salários sobem uma vez por ano.', ic: 'pessoa' };
      default: return null;
    }
  };
  const mats = ev.map(mat).filter(Boolean);
  const neg = pior(d), pos = melhor(d), visOntem = s.stats.history?.[s.stats.history.length - 1]?.visitantes ?? 0;
  let man = mats.shift();
  if (!man) man = nota >= 4 ? { tit: `Visitantes aprovam o zoo: nota ${String(nota).replace('.', ',')}`, txt: `${visOntem} pessoas passearam ontem${pos ? ` e elogiaram ${TEMA_NOME[pos]}` : ''}.`, ic: 'star' }
    : nota < 2.6 && neg ? { tit: `Nota online cai para ${String(nota).replace('.', ',')}`, txt: `Visitantes reclamam de ${TEMA_NOME[neg]}.`, ic: 'warn' }
    : { tit: visOntem ? `${visOntem} visitantes passearam ontem` : 'Zoo se prepara para receber visitantes', txt: visOntem ? `A nota online ficou em ${String(nota).replace('.', ',')}.` : 'Construa recintos e traga animais para abrir a visitação.', ic: 'people' };
  const outras = mats.slice(0, 2);
  if (neg && outras.length < 3) outras.push({ tit: `Leitores reclamam: ${TEMA_NOME[neg]}`, txt: DICA[neg] || 'A direção promete melhorar.', ic: temaInfo(neg)[0] });
  if (pos && outras.length < 3 && pos !== neg) outras.push({ tit: `Elogios para ${TEMA_NOME[pos]}`, txt: 'Os visitantes saíram contentes.', ic: temaInfo(pos)[0] });
  // curiosidade da Zoopédia sobre um morador do parque (o jornal nunca sai vazio)
  const sps = [...new Set(s.animals.map(a => a.sp))].filter(x => ZOOPEDIA[x]?.curiosidades?.length);
  if (outras.length < 3 && sps.length) { const x = pk(s, sps); outras.push({ tit: `Você sabia? ${C.species[x]?.nome || ''}`, txt: pk(s, ZOOPEDIA[x].curiosidades), ic: 'livro' }); }
  return { dia, man, outras, num: { vis: visOntem, nota, elog: d.elogios, recl: d.recl, posts: d.posts }, efeito: efeitoDe(nota) };
}

// ---------- save antigo (13): começa vazio, com a nota pela satisfação atual ----------
export function migrarSocial(s) {
  const S = prepSocial(s); S.nota = Math.round((1 + 4 * clamp(s.stats?.sat ?? 0.6)) * 10) / 10; S.efeito = { vis: 0, rep: 0 };
  for (const a of s.animals || []) if (!a.jeito) a.jeito = jeitoPorId(a.id);
  return s;
}

// ---------- jeito (personalidade) dos animais ----------
export const JEITOS = { brincalhao: { nome: 'Brincalhão', ic: 'brilho', desc: 'Brinca, corre e chama atenção.' }, curioso: { nome: 'Curioso', ic: 'lupa', desc: 'Chega perto da cerca para olhar os visitantes.' }, timido: { nome: 'Tímido', ic: 'casa', desc: 'Prefere a toca e o canto mais calmo do recinto.' }, preguicoso: { nome: 'Preguiçoso', ic: 'sono', desc: 'Descansa bastante e anda devagar.' }, comilao: { nome: 'Comilão', ic: 'comida', desc: 'Vive perto do comedouro.' } };
const JK = Object.keys(JEITOS);
export const jeitoPorId = id => JK[Math.abs((id * 2654435761) | 0) % JK.length];
