import { BASE_PACK, ZOOPEDIA as Z_BASE } from './base.js';
import { DLC_PACKS, DLC_ZOOPEDIA } from './dlc/index.js';

export const APP_VERSION = '1.8.7g';
export const AVAILABLE_PACKS = { base: BASE_PACK, ...DLC_PACKS };
export const ZOOPEDIA = { ...Z_BASE, ...DLC_ZOOPEDIA };

// Catálogo de expansões. "em_breve" = ainda não publicada.
export const DLC_CATALOG = [ // estado: 'em_breve' até o pacote entrar em dlc/index.js (aí vira 'disponivel' sozinho)
  { id: 'aquario', nome: 'Aquário', desc: 'Tanques com vidro, filtragem, salinidade e temperatura, equipe de mergulho e túnel de vidro.', tamanho: '~30 MB', estado: 'em_breve' },
  { id: 'hoteis', nome: 'Hotéis', desc: 'Visitantes que passam a noite, diárias e noites ao vivo no parque.', tamanho: '~15 MB', estado: 'em_breve' },
  { id: 'pesquisa', nome: 'Centro de Pesquisa', desc: 'Pontos de pesquisa que liberam melhorias de veterinária, reprodução e espécies.', tamanho: '~10 MB', estado: 'em_breve' },
  { id: 'museu', nome: 'Museu', desc: 'Educação e prestígio: aumenta a reputação e atrai visitantes.', tamanho: '~12 MB', estado: 'em_breve' },
  { id: 'conservacao', nome: 'Conservação e Reservas', desc: 'Solte animais em reservas naturais e restaure ecossistemas.', tamanho: '~40 MB', estado: 'em_breve' },
  { id: 'compras', nome: 'Compras e Estoque', desc: 'Almoxarifado, comprador contratado, fornecedores com preço e prazo, estoques de carne, feno, frutas, remédios e produtos de limpeza, entregas por caminhão e alertas de estoque baixo.', tamanho: '~10 MB', estado: 'em_breve' },
  { id: 'energia', nome: 'Energia e Iluminação', desc: 'Postes e luz nos habitats, rede elétrica, gerador, conta de luz mensal e quedas de energia.', tamanho: '~8 MB', estado: 'em_breve' },
  { id: 'noturno', nome: 'Passeio Noturno', desc: 'Visitação à noite com iluminação especial. Reajusta o relógio para noites mais longas.', tamanho: '~8 MB', estado: 'em_breve' },
  { id: 'fachadas', nome: 'Fachadas', desc: 'Entrada nova com bilheterias e catracas, portal temático e estacionamento pago para gerar mais receita.', tamanho: '~12 MB', estado: 'em_breve' },
  { id: 'biomas', nome: 'Biomas', desc: 'Deserto, floresta tropical, ártico, montanha, Pantanal e litoral, com espécies novas e domos imersivos: paisagem 360° por dentro, habitat com animais e tela de LED por fora.', tamanho: '~60 MB', estado: 'em_breve' },
  { id: 'clima', nome: 'Clima e Estações', desc: 'Estações do ano e clima mudando o ambiente e as necessidades.', tamanho: '~8 MB', estado: 'em_breve' },
  { id: 'obras', nome: 'Obras e Construções', desc: 'Reforma de habitat (muda bioma e proteção sem demolir), pedreiros e engenheiros que aceleram as obras, novos veículos e objetos de construção. (O tempo de obra com tapume já vem no jogo base desde a 1.8.3.)', tamanho: '~6 MB', estado: 'em_breve' },
].map(d => ({ ...d, estado: AVAILABLE_PACKS[d.id] ? 'disponivel' : d.estado }));

export const CHANGELOG = [
  { versao: '1.8.7g', data: '29/12/2026', titulo: 'Versão 1.8.7g: 5 espécies novas', itens: [
    'Suricato, capivara, panda-vermelho, panda-gigante e tigre chegam ao jogo, com macho, fêmea e filhote, retrato, voz e página na Zoopédia. O zoo pode ter até 15 espécies',
    'Elas são as últimas da progressão: abrem nessa ordem em Metas > Espécies, depois do gorila, com estrelas, conservação, pesquisa e licença. As 10 primeiras continuam com os mesmos preços e requisitos',
    'Suricato (savana): vive em grupo grande e dorme com até 5 companheiros na mesma toca. De dia, um deles fica sempre de sentinela, em pé',
    'Capivara (floresta): passa boa parte do dia no lago e aceita vizinhos mansos. Quando relaxa, um passarinho pousa nas costas dela',
    'Panda-vermelho (floresta): sobe e dorme nas árvores, por isso precisa de viveiro com tela. Fica em pé com os braços para cima para parecer maior',
    'Panda-gigante (floresta): senta para comer bambu, dá cambalhota e se coça de um lado para o outro. Filhote de panda é raro',
    'Tigre (floresta): entra no lago fundo, nada e afia as garras em pé. É o mais perigoso: precisa de muro e de toca',
    'As patas de todos os animais escorregam menos ao tocar o chão, principalmente nos filhotes e no macaco, e o flamingo agora come com a cabeça no chão',
    'O seu zoo continua igual: save sem mudança, com as espécies novas trancadas' ] },
  { versao: '1.8.7f', data: '26/12/2026', titulo: 'Versão 1.8.7f: animais e equipe novos', itens: [
    'Os 10 animais foram redesenhados do zero: corpo, cara, olhos, pelo, pele, juba, penas e casco. Machos, fêmeas e filhotes são diferentes entre si',
    'Cada animal é único: tom do pelo, listras e manchas próprias, pintinhas e orelha com cortezinho. O idoso fica grisalho',
    'Animação nova: as patas pisam firme no chão, o corpo balança com o peso, a cauda, as orelhas e a tromba têm movimento próprio, e eles olham em volta (às vezes para você)',
    'Gestos: bocejar, se coçar, se lamber, se sacudir e um gesto de cada espécie. O gorila bate no peito, o hipopótamo abre o bocão, o elefante levanta a tromba, o flamingo abre as asas e a tartaruga se esconde no casco',
    'Filhotes têm cabeça e olhos grandes e brincam: pulam, dão cabeçadas e correm atrás do rabo',
    'O corpo mostra como o animal está: sujo de poeira, com barro, molhado, abatido quando doente, barriguda quando grávida e de olhos fechados dormindo',
    'Equipe nova: 4 aparências por função, uniforme que se reconhece de longe (chapéu de palha, touca com cruz, macacão com botas amarelas, faixas refletivas) e o mesmo rosto na ficha',
    'A equipe trabalha de verdade: varre com as duas mãos, mira com a luneta, ajoelha para tratar. Parada, olha o relógio, acena, alonga e fala no rádio',
    'Veículo de captura novo, no estilo safári, e retratos novos nas fichas',
    'À noite ficou mais fácil enxergar os animais e a equipe',
    'Nada mudou no jogo: comportamentos, preços, salários, velocidades e o seu save continuam iguais',
  ] },
  { versao: '1.8.7e', data: '26/12/2026', titulo: 'Versão 1.8.7e: plantas e cenários novos', itens: [
    'Plantas de verdade: acácia guarda-chuva, baobá barrigudo, árvore tropical com frutas, árvore com cipós, samambaia, capim com espigas e arbustos floridos. Cada uma tem 3 formatos, para não parecerem cópias',
    'Recintos novos: muro de pedra com mirantes de telhado de palha e luneta, cerca de ferro com pontas douradas, viveiro com cúpula de tela, ilha com pedras e ponte de corda, tocas de pedra e de troncos, portões com telhadinho',
    'Cerca gasta aparece: abaixo de 70% surgem ferrugem e musgo; abaixo de 35%, barras tortas, rachaduras e tábuas de remendo. Consertar deixa novinha',
    'Chão novo: gramado verde, savana dourada, mata verde-escura, calçada de lajes com meio-fio, areia molhada na beira e lago que fica mais azul no fundo',
    'Enfeites que aparecem sozinhos, de graça: pedras e flores nos recintos, taboa e vitória-régia nos lagos, troncos caídos e cogumelos na mata',
    'Vida no parque: folhas e cipós ao vento, folhas caindo, borboletas de dia e vaga-lumes à noite (a Economia deixa tudo parado)',
    'Rua nova: muro com telhas e vasos, ponto de ônibus de palha, postes com lampião, lixeira com orelhinhas e morros com mata em volta do parque',
    'Ficou mais fácil tocar nos animais do viveiro: o toque passa pela tela',
    'O jogo agora roda sempre a 30 quadros por segundo, para gastar menos bateria e esquentar menos',
    'Nada mudou no jogo: blocos, preços, árvores que os macacos sobem, obras e o seu save continuam iguais',
  ] },
  { versao: '1.8.7d', data: '25/12/2026', titulo: 'Versão 1.8.7d: prédios novos', itens: [
    'Todos os prédios ganharam desenho novo, no estilo safári: madeira, pedra, telhado de telha, janelas, portas, toldo e letreiro. A cor mostra a função: laranja é lanche, azul é banheiro, roxo é loja, verde é equipe',
    'Fácil de achar de cima: hambúrguer gigante na lanchonete, presente na loja, patinho no banheiro da família, chapéu de safári na casa da equipe e cruz verde na clínica',
    'De perto e no AO VIVO: cozinha com balcão, vitrine com bichinhos de pelúcia, refeitório da equipe, comida nas mesas, playground com gangorra e girafa de medir altura',
    'À noite as janelas, os letreiros e os lampiões acendem e iluminam o chão',
    'Movimento de perto: toldos, bandeirinhas e balões ao vento, fumaça na chaminé e balanço (a Economia deixa tudo parado)',
    'Prédio velho aparece velho: abaixo de 50% a tinta desbota e mancha; abaixo de 25% surgem tábuas pregadas, telha faltando e letreiro torto. Reformar deixa novinho',
    'Portão da rua e bilheteria novos, com um leão e um elefante recebendo os visitantes',
    'Nada mudou no jogo: tamanhos, portas, filas, obras, preços e o seu save continuam iguais',
  ] },
  { versao: '1.8.7c', data: '25/12/2026', titulo: 'Versão 1.8.7c: rádio da equipe e imprevistos', itens: [
    'Rádio da equipe: os alertas não pausam mais o jogo. Alguém da equipe chama pelo rádio com uma frase curta e respostas prontas. O tempo só para quando você abre uma mensagem e volta sozinho assim que você decide. O que ficou sem resposta espera no botão Rádio (dá para mudar em Configurações)',
    'Gripe que passa: às vezes um animal fica doente e a gripe pega nos outros do mesmo recinto (sujo ou cheio passa mais rápido; as Vacinas ajudam). Use a Quarentena: o doente vai para a clínica e a gripe para de passar',
    'Fuga com sinal: antes de fugir o animal fica inquieto, e o rádio diz o motivo (cerca gasta, fome, sede, sujeira, estresse). Resolva a tempo e ele não foge. Se fugir, uma seta na borda da tela mostra para onde ele foi',
    'Inspeção: um fiscal anda pelo zoo e dá nota de 1 a 5, com relatório. Nota alta dá prêmio e reputação; nota baixa, multa',
    'Visita VIP com um pedido (ver uma espécie, lanche sem fila ou banheiro limpo) e crítico do jornal, que escreve uma matéria boa ou ruim. Eles avisam 2 horas antes',
    'São raros: um imprevisto a cada 5 dias de jogo, mais ou menos. No Modo Tranquilo são mais leves: a gripe passa devagar, não há multa nem fuga, e as visitas são boazinhas',
    'Rede social e jornal noticiam tudo. Com o app fechado, o subgerente cuida dos imprevistos conforme a habilidade dele',
  ] },
  { versao: '1.8.7b', data: '18/12/2026', titulo: 'Versão 1.8.7b: filhotes, doações e resgates', itens: [
    'Casal e gestação: um macho e uma fêmea adultos e bem cuidados no mesmo recinto podem ter filhote. A fêmea fica grávida por 2 a 8 dias de jogo (elefante mais tempo, flamingo menos) e a ficha mostra quanto falta',
    'Filhote cresce em 3 fases (bebê, jovem e adulto) e vira adulto em 10 a 30 dias de jogo, conforme a espécie. A ficha mostra a mãe, o pai e os filhotes',
    'Permitir filhotes: botão em cada recinto. Recinto lotado avisa para ampliar ou doar',
    'Doar: na ficha do animal, envie um animal sobrando para outro zoo e ganhe pontos de conservação (mais se a espécie estiver ameaçada)',
    'Pedidos (1 por semana de jogo): outro zoo oferece um animal de graça ou chega um animal resgatado que fica na clínica e depois vai para o recinto. Aceite ou recuse em até 1 dia; com o app fechado o subgerente aceita o que couber',
    'Rede social e jornal noticiam gestação, filhote, doação e resgate. 2 metas novas: Família crescendo e Herói dos animais',
  ] },
  { versao: '1.8.7', data: '09/12/2026', titulo: 'Versão 1.8.7: gastos novos e progressão do zoo', itens: [
    'Espécies trancadas: um zoo novo começa com zebra, girafa, macaco, flamingo e tartaruga. Leão, hipopótamo, elefante, rinoceronte e gorila abrem com estrelas, pontos de conservação, pontos de pesquisa e uma licença paga (Metas > Espécies). Quem já tinha a espécie no zoo continua com ela liberada',
    'Pesquisa: pontos todo dia (veterinários, clínica, centro de cuidados e espécies diferentes) para liberar espécies e fazer projetos: Ração balanceada, Vacinas, Manutenção preventiva, Programa educativo, Energia solar e Contador do zoo (Metas > Pesquisa)',
    'Conservação: pontos por animal ameaçado bem cuidado e por placa educativa perto dos recintos',
    'Desafios sem fim: terminadas as metas, chegam 3 desafios de cada vez, com dinheiro, pesquisa e conservação de prêmio; a cada 3, o zoo sobe de nível',
    'Gastos novos (nível médio): manutenção do parque que cresce com o tamanho do zoo, encargos sobre os salários, impostos sobre a receita do mês e reajuste anual dos salários, tudo no fechamento do mês',
    'Prédios envelhecem: lanchonete, banheiro, loja e os outros perdem conservação com o tempo; prédio velho incomoda os visitantes. Toque nele e use Reformar (obra curta, fica fechado até terminar). Com o app fechado o subgerente manda reformar o que está muito velho',
    'Rede social e jornal noticiam espécie liberada, pesquisa, reforma, fechamento do mês e reajuste; visitantes reclamam de prédio velho',
    'Correção: o fechamento do mês não conta mais duas vezes os salários pagos no fechamento anterior',
  ] },
  { versao: '1.8.6', data: '29/11/2026', titulo: 'Versão 1.8.6: rede social, jornal e personagens mais espertos', itens: [
    'Rede social do zoo num celular (botão Social na barra): os visitantes postam sobre a visita, com estrelas, foto dos animais e um contador de posts novos',
    'Nota online: a média das estrelas do dia. Nota boa traz mais visitantes e um pouco de reputação no dia seguinte; nota ruim afasta (fuga, sujeira, fila e preço alto viram reclamação)',
    'Jornal "Gazeta do Zoo" toda manhã, no celular e na Gerência: manchete do dia, promoções, contratações, filhotes, reclamações dos leitores e curiosidades',
    'Filas de verdade na lanchonete, no banheiro e na loja: quem espera demais desiste e reclama',
    'Visitantes com jeito próprio (curioso, comilão, apressado, fotógrafo, sossegado): param para ver os animais brincando, preferem recintos que ainda não viram e conversam com a equipe',
    'Visitantes reclamam ou elogiam os funcionários: muda a satisfação dos dois e dá experiência na carreira',
    'Cada animal tem um jeito (brincalhão, curioso, tímido, preguiçoso ou comilão), que aparece na ficha e muda o que ele faz',
    'Emojis acima de visitantes e funcionários (fome, banheiro, cansaço, alegria, bronca, susto, cenas dos animais), de perto e no AO VIVO; dá para desligar em Configurações',
  ] },
  { versao: '1.8.5', data: '29/11/2026', titulo: 'Versão 1.8.5: fichas e painéis no estilo álbum de figurinhas', itens: [
    'Fichas novas no estilo álbum de figurinhas: foto do animal tirada do próprio modelo 3D, nome numa placa de madeira, números em quadradinhos com ícone e botões redondos',
    'Funcionários com avatar: rosto e uniforme da função, selo do nível (de Júnior a Especialista) e anel colorido com o humor',
    'Equipe redesenhada: a cobertura de cada setor em quadradinhos (6h–18h, 18h–22h, 22h–6h) e cada funcionário como uma figurinha',
    'Ficha do recinto, currículos, Gerência, Finanças, Zoopédia, Metas e Menu no visual novo, com "Saiba mais" nos textos longos',
    'Ilustração na abertura e no relatório "Enquanto você esteve fora", e desenhos quando uma lista está vazia',
    'Ícones desenhados no lugar dos emojis, estrelas desenhadas e avisos com frases mais leves',
    'Leve no celular: cada foto é tirada uma vez e guardada no aparelho; na Economia e no perfil Leve os retratos ficam parados. Espécies de expansão ganham retrato automático',
  ] },
  { versao: '1.8.4b', data: '27/11/2026', titulo: 'Versão 1.8.4b: gráfico único, realista com cara de animação', itens: [
    'Baixo, Alto e Ultra viraram um gráfico só, com 3 perfis de desempenho em Menu > Configurações: Leve (bateria fraca), Equilibrado e Máximo. Quem estava no Baixo fica no Leve, no Alto fica no Equilibrado e no Ultra fica no Máximo',
    'Estilo novo em todos os perfis, inspirado nos jogos de zoológico para a família: cabeça um pouco maior, olhos maiores com brilho, pernas um pouco mais fortes e cores mais vivas, sem deixar de parecer o animal de verdade',
    'Funcionários no mesmo estilo (rosto mais simpático, olhos com brilho), com a animação de andar e correr da 1.8.4',
    'Luz nova: o sol agora ilumina de frente para quem olha o parque (antes ficava tudo contra a luz), com contorno claro nos animais e sombra macia embaixo de cada animal, funcionário e visitante',
    'Macaco: agora é o macaco-vervet de verdade (corpo cinza, barriga branca, rosto preto com faixa e costeletas brancas) e aparece 1,4 vez maior; dá para ver de longe',
    'Leve: animais e funcionários do estilo novo com malha mais leve, sem a sombra do sol (só a sombra macia embaixo), céu simples. Equilibrado: céu de verdade, terreno com textura, capim e pelo de perto. Máximo: tudo, com sombra mais fina, mais capim e pelo de mais longe',
    'O ajuste automático continua: se o jogo ficar lento, diminui a resolução e depois desce de perfil (Máximo → Equilibrado → Leve). A Economia de calor e bateria continua tirando gotas, pelo de longe e movimentos pequenos',
  ] },
  { versao: '1.8.4', data: '27/11/2026', titulo: 'Versão 1.8.4: animais andando de verdade e equipe nova no Ultra', itens: [
    'Gráfico Ultra: os animais pisam de verdade. Cada pata fica parada no chão enquanto o corpo passa por cima, joelho, jarrete e casco dobram na volta da perna e o corpo sobe, desce e balança com o peso',
    'Cada espécie com seu jeito de andar: passo, trote e galope (zebra, rinoceronte, hipopótamo), galope de felino com a coluna dobrando (leão), galope de girafa com o pescoço balançando, elefante que acelera sem galopar, gorila nos nós dos dedos e macaco aos saltos',
    'Beber de cabeça baixa: a girafa abre as pernas da frente, o elefante leva a água à boca com a tromba e o leão se agacha e lambe a água',
    'Banho de lama: elefante, rinoceronte e hipopótamo deitam e rolam na lama da beira do lago e ficam manchados de barro por uns minutos (a lama seca e some aos poucos)',
    'O elefante esguicha água nas costas com a tromba, com gotas caindo (sem as gotas na Economia de calor e bateria)',
    'Funcionários no Ultra com rosto (olhos, sobrancelhas, nariz, boca, orelhas), mãos com dedos e roupa com dobras; uniforme por função: tratador com chapéu de safári e botas, veterinário de jaleco e estetoscópio, faxineiro de macacão, luvas e galochas amarelas, segurança com boné, distintivo e rádio. Duas aparências por função',
    'Funcionários andam com o calcanhar e a ponta do pé, giram o quadril e balançam os braços; correm quando vão atender um alerta; parados, respiram e trocam o peso de perna',
    'Juba do leão sem o "capuz" na testa (a juba começa atrás das orelhas), costas prateadas do gorila sem estourar no sol forte e macaco com mais contraste',
    'Baixo e Alto continuam exatamente iguais; o save não muda',
  ] },
  { versao: '1.8.3b', data: '21/11/2026', titulo: 'Versão 1.8.3b: Demolir por recinto, prédio e área, e lagos', itens: [
    'Construir > 🧨 Demolir agora tem 4 modos: 🧱 Bloco (como antes), 🦁 Recinto (1 toque tira o recinto inteiro), 🏪 Prédio (1 toque tira o prédio inteiro) e ⬛ Área (arraste um retângulo)',
    'Área: saem as plantas, o caminho, os bancos, postes e lixeiras e os prédios dentro do retângulo; um recinto só sai se estiver inteiro dentro. A prévia fica vermelha e mostra quanto dinheiro volta',
    'Recinto com animais: antes de demolir o jogo mostra para onde cada um vai. Eles mudam na hora, de caminhão, para outro recinto que combine e tenha vaga; quem não couber é vendido (40% do valor)',
    'Recinto com lago (ou bloco de água): escolha 💧 Manter o lago (grátis) ou 🚜 Aterrar e nivelar (R$ 60 por bloco, obra de 3 a 6 min com tapume). Depois vira chão plano e liso',
    'Lago de enfeite para leão, zebra, girafa, macaco, gorila e tartaruga: botão 💧 Com lago na construção rápida (lago raso, um pouco mais caro e +2 min de obra) e 💧 + Lago na ficha do recinto pronto (obra de 3 min; se faltar espaço, oferece Ampliar)',
    'Ao tirar um recinto, as tocas também devolvem 50% e as plantas de dentro saem junto; o caminho em volta fica',
  ] },
  { versao: '1.8.3', data: '18/11/2026', titulo: 'Versão 1.8.3: construção rápida de recinto e tempo de obra', itens: [
    'Obras levam tempo de verdade (minutos reais, em qualquer velocidade e até com o jogo fechado): recinto pequeno 6 min, grande até 1 h, prédios de 3 a 12 min, ampliação pelo tamanho que cresce e toca nova 3 min. Caminho, banco, poste, lixeira e plantas continuam na hora',
    'Na obra: tapume em volta, andaime que sobe em 4 etapas, prédio subindo, operários e guindaste trabalhando (de perto) e barra com a porcentagem e o tempo que falta. A Economia de calor e bateria deixa a obra parada',
    '⏩ Terminar agora: paga para acabar na hora, proporcional ao que falta (no máximo 60% do custo da obra). A primeira obra de um zoo novo é por nossa conta',
    'Durante a obra a área fica fechada aos visitantes e à equipe. Os animais comprados ficam "a caminho" (aparecem na ficha) e chegam de caminhão quando a obra termina',
    'Ampliar deixa os animais no recinto e só a faixa nova fica em obra; +1 com toca nova e Outra espécie só esperam quando precisam de obra',
    'O relatório "Enquanto você esteve fora" conta as obras que terminaram e os animais que chegaram',
    'Entrada com um portão só: o portão do muro ganhou arco, placa, lampiões e vasos; as catracas e a bilheteria ficam logo atrás dele',
    'Construir > Habitat > ⚡ Construção rápida: escolha o animal, toque no mapa e veja a prévia já no tamanho certo, com o preço. Girar vira o recinto e Construir monta tudo',
    'O recinto sai completo: bioma da espécie, cerca certa (muro para os perigosos, viveiro com tela para os macacos), lago quando a espécie precisa (raso para os flamingos, fundo para hipopótamos e elefantes), plantas, toca e portão virado para o caminho',
    'Já chega o grupo mínimo da espécie, com espaço para mais 3. Se o dinheiro não der, dá para fazer a versão só com o grupo mínimo',
    'Caminho de pedra em volta, ligado ao caminho mais próximo, com banco a cada ~6 blocos, poste a cada ~4, lixeira no portão e canteiros nos cantos e na frente do portão',
    'Ficha do recinto com Lotação (ex.: 3 de 6): +1 até o máximo do grupo (com toca nova quando falta lugar), Ampliar (o caminho vai para fora junto) e ➕ Outra espécie, que mostra só os animais que combinam',
    'O desenho livre continua igual (✏️ Desenho livre) e o tutorial agora usa a construção rápida',
  ] },
  { versao: '1.8.2', data: '14/11/2026', titulo: 'Versão 1.8.2: animais mais realistas no gráfico Ultra', itens: [
    'Gráfico Ultra com modelo próprio para cada animal: ombro, cernelha, costelas, cintura, garupa e coxa no lugar das "bolhas"',
    'Pernas com joelho, jarrete, boleto e casco largo (zebra e girafa), patas com dedos (leão), pés com unhas (elefante, rinoceronte, hipopótamo) e mãos apoiadas nos nós dos dedos (gorila)',
    'Cabeças com testa, olho fundo, bochecha, focinho e narinas; orelhas em concha; chifres, presas e ossicones com base larga',
    'Cor mais natural: dorso mais escuro, barriga clara, poeira e barro nas pernas, manchas de lama e variação de tom (fim da cor única e pálida)',
    'Pele grossa com dobras e vincos de verdade (elefante, rinoceronte, hipopótamo) em vez de caroços; casco da tartaruga com escudos e sulcos',
    'Juba do leão em mechas com pelo longo, mais escura atrás e mais clara em volta da cara; flamingo com asas fechadas e pontas pretas',
    'Baixo e Alto continuam exatamente iguais; na Economia de calor e bateria o pelo e a juba só aparecem mais de perto',
  ] },
  { versao: '1.8.1', data: '14/11/2026', titulo: 'Versão 1.8.1: cara nova no HUD e nos painéis', itens: [
    'Visual novo "cartum safári": botões com contorno e relevo que afundam ao toque, cores de madeira, lona, folha e sol, e fonte arredondada de jogo (vem dentro do jogo e funciona offline)',
    'Ícones desenhados no jogo para dinheiro, relógio, estrelas, visitantes, velocidade, AO VIVO, câmera e barra de baixo: iguais em qualquer celular',
    'Dinheiro que conta até o valor novo e pulsa em compras e vendas grandes; relógio com sol de dia, lua à noite e barra do dia',
    'Janelas e fichas entram com mola; marcas de aviso quicam quando mudam; avisos com ícone e conquistas (meta, nível novo, curso concluído, contratação) em faixa dourada com brilho',
    'Alertas no mapa em balões com ícone e botão de próximo alerta com sirene',
    'Sons de toque novos (bolha nos botões, clique nas abas, abertura de janela) e vibração leve na barra e na velocidade',
    'Economia de calor e bateria agora também reduz as animações (sem pulsar, quicar nem brilho; entradas mais curtas e dinheiro sem contagem)',
    'Nada mudou nas regras do jogo nem no save; os gráficos Baixo, Alto e Ultra continuam iguais',
  ] },
  { versao: '1.8', data: '13/11/2026', titulo: 'Versão 1.8: carreira da equipe (níveis, cursos, aumentos e entrevista)', itens: [
    'Níveis de carreira: Júnior, Pleno, Sênior e Especialista. A experiência vem do serviço feito (1 ponto por hora) e do tempo de casa; cada nível deixa o serviço mais rápido (8%, 16% e 25%) e aumenta o salário esperado',
    'Cursos pagos na ficha do funcionário, feitos na folga (ele continua trabalhando no turno e volta um pouco mais cansado): +1 estrela de Habilidade, Rapidez ou Dedicação; Manejo seguro (traço Cuidadoso), Primeiros socorros (Socorrista) e Condicionamento físico (Resistente). Um curso por vez; no turno integral demora 50% a mais. Subgerentes têm cursos próprios',
    'Reciclagem: curso que corrige um traço ruim (Distraído, Preguiçoso, Reclamão, e os do subgerente)',
    'Pedido de aumento: quem ganha menos que o esperado pede aumento (aviso, marca no botão Equipe e lista em Equipe). Aceitar, Negociar (metade, pode não aceitar) ou Recusar. Recusar derruba a satisfação e, com 2 recusas, a pessoa pode pedir demissão. Sem resposta em 3 dias de jogo conta como recusa. Com o app fechado, o subgerente responde os pedidos da equipe',
    'Aumento manual (+10%) na ficha agora anima o funcionário e atende o pedido quando cobre o valor; corte de salário desanima',
    'Traço oculto resolvido: Entrevistar (R$ 300) no currículo mostra os traços antes de contratar. Sem entrevista, os traços aparecem depois de 1 dia de trabalho',
    'Período de experiência: todo contratado passa 3 dias de jogo em experiência e pode ser dispensado sem custo. Depois disso, demitir custa 5 dias de salário',
    'Seu zoo atual: a equipe já contratada vira efetiva, ganha experiência pelo tempo de jogo e mantém salário e salário esperado. Os primeiros pedidos de aumento chegam aos poucos (no máximo 1 por dia)',
    'Finanças: nova linha "Cursos e entrevistas"',
  ] },
  { versao: '1.7.3', data: '13/11/2026', titulo: 'Versão 1.7.3: turnos, intervalos, Centro de cuidados e rua da frente', itens: [
    'Turnos fixos: Dia (6h–18h), Noite (18h–6h, +25% no salário) e Integral (6h–22h, +40%, cansa mais). Noite só para tratador, veterinário e segurança. O turno é escolhido na contratação (⭐ = o que mais falta no setor) e pode ser trocado na ficha',
    'Fim do turno: o funcionário termina o que está fazendo, sai pelo portão e pega o ônibus; volta 15 min antes do próximo turno com a energia cheia',
    'Alerta sem ninguém de turno: quem está de folga aparece no menu com "hora extra" (+50% da hora, pago no fechamento do mês). Quem está em casa leva ~20 min de jogo para chegar. Com o app fechado, o subgerente faz o mesmo',
    'Intervalos escalonados: café da manhã, almoço e café da tarde (noite: jantar e café da madrugada). Pelo menos 2 de cada setor continuam trabalhando e no máximo metade sai ao mesmo tempo',
    'Centro de cuidados: a equipe entra no prédio (8 lugares, com refeitório) para os intervalos, para descansar e quando se fere. Dá para construir vários. Sem vaga, descansam num banco perto da entrada e recuperam menos',
    'Rua da frente: muro com o portão, calçadas, rua de 2 faixas com carros, faixa de pedestres e ponto de ônibus (de dia, um ônibus a cada 20 min traz visitantes). As áreas novas crescem só para trás do portão; o que estava abaixo dele saiu com 100% do dinheiro devolvido',
    'Estacionamento (nos lotes do outro lado da rua): cobra R$ 10 por carro e traz +15% de visitantes (até 2 estacionamentos)',
    'Famílias: parte dos visitantes chega com criança (meia-entrada). Banheiro familiar novo, com trocador: as famílias preferem e ficam mais satisfeitas',
    'Equipe > Funcionários mostra quantos de cada setor trabalham em cada horário e avisa quando há menos de 2',
  ] },
  { versao: '1.7.2f', data: '13/11/2026', titulo: 'Versão 1.7.2f: correção do funcionário sem caminho', itens: [
    'Funcionário ferido (ou descansando) que estava dentro de um recinto quando o jogo foi fechado ou atualizado não fica mais preso repetindo "não encontrou caminho": ele sai pelo portão e vai descansar',
    'Descanso sem caminho até o Centro de cuidados: o funcionário descansa onde está, sem tentar de novo a cada instante',
    'O aviso "não encontrou caminho" aparece no máximo uma vez por hora de jogo para cada funcionário',
  ] },
  { versao: '1.7.2e', data: '13/11/2026', titulo: 'Versão 1.7.2e: caminhos do veículo e animações', itens: [
    'O veículo de captura (e quem vai até um animal solto) não atravessa mais muros, habitats nem instalações: a rota termina no bloco livre mais perto do animal e o dardo é dado dali. Se o animal corre, a rota é refeita no caminho',
    'Caminhão e jipe ficaram mais estreitos e passam numa via de 1 bloco; nas esquinas eles cortam o canto dentro do próprio bloco. O animal vai deitado no sentido do veículo, sem sobrar para o lado',
    'Animais, funcionários e veículos viram de forma suave, e não de uma vez. O veículo nasce virado para onde o funcionário olha e estaciona logo atrás dele',
    'O animal sedado sobe na carroceria em vez de aparecer lá de repente',
    'Fuga animada: o animal vira para a cerca antes de pular ou empurrar e o pulo sai e chega devagar',
  ] },
  { versao: '1.7.2d', data: '10/11/2026', titulo: 'Versão 1.7.2d: correções da revisão', itens: [
    'Trocar o gráfico (Baixo, Alto, Ultra) agora libera de verdade o que o gráfico antigo usava: dá para alternar sem a memória do aparelho ir acumulando',
    'O recorte do habitat não pode mais pegar os 2 blocos na frente do vidro nem os da entrada da toca, senão ela ficaria sem acesso (o jogo avisa "Mova a toca antes de recortar")',
    'A girafa passa a ocupar sozinha cada toca, como o elefante, o hipopótamo e o rinoceronte',
    'A Central de Expansões mostra a DLC Obras e Construções (ainda em breve): obras com prazo, tapumes e barra de progresso',
    'Sincronia com o Drive: o envio confere a versão do arquivo antes de gravar. Se outro aparelho gravar no mesmo instante, o jogo pergunta em vez de sobrescrever',
    'As novidades da 1.7.2b foram corrigidas: no AO VIVO você é observador desde a 1.7.2c (sem ataque ao jogador, sem "Preparar visita" e sem "Visitante em risco")',
  ] },
  { versao: '1.7.2c', data: '10/11/2026', titulo: 'Versão 1.7.2c: animais e funcionários', itens: [
    'O perigo dos animais agora vale para a equipe: antes de comida, água, limpeza ou checagem, o funcionário para no portão e chama os animais perigosos para as tocas. Faz o serviço e, quando sai, eles são soltos',
    'Sem toca (ou sem vaga): o veterinário vem sedar os perigosos com dardo, de fora da cerca. Cada sedação custa R$ 100 e estressa o animal. A toca compensa',
    'Ataque a funcionário: quando entra sem toca e sem veterinário, quando um funcionário distraído esquece de recolher, ou quando o sedativo acaba num serviço demorado. Ninguém morre: ele fica ferido, 1 dia de jogo afastado no Centro de cuidados, e aparece o alerta "Funcionário ferido". No Modo Tranquilo o animal só ameaça e o serviço atrasa',
    'Os animais que não oferecem perigo têm medo: ficam a uns 4 m de quem trabalha no recinto e esperam a equipe sair de perto do comedouro',
    'Tratamento: caso leve (saúde a partir de 40%) com remédio por dardo, de fora da cerca. Caso grave: sedação, veículo e internação de 1 a 3 dias na Clínica veterinária',
    'Clínica veterinária nova (Construir > Instalações): 2 vagas de internação, pode construir várias. Com mais de uma, você escolhe o destino no alerta; com o app fechado o subgerente escolhe a mais perto com vaga. O Centro de cuidados fica para a equipe',
    'AO VIVO "fantasma": entre e saia dos recintos pelo portão como observador. Os animais não percebem você (sem aviso, ataque nem espera) e a visita não abre o portão de verdade',
  ] },
  { versao: '1.7.2b', data: '10/11/2026', titulo: 'Versão 1.7.2b: vida selvagem', itens: [
    'Tocas com vidro: em Construir > Habitat > Toca com vidro. De pedra na savana e de madeira na floresta, com o vidro virado para os visitantes e a entrada do animal em outro lado. Cada toca abriga 2 animais (1 dos bem grandes); até 6 por habitat',
    'Os animais descansam e dormem dentro das tocas, e dá para vê-los pelo vidro. Tocar na toca mostra quem está lá dentro',
    'Mover objetos agora também move as tocas (o animal que estiver dentro vai junto)',
    'Rotina de cada espécie: pastar de manhã e à tarde, descanso no meio do dia (leão deitado, zebra e girafa em pé, flamingo numa perna só), banho de poeira do elefante e do rinoceronte. O hipopótamo dorme de dia dentro da água e sai à noite para pastar. Vale também com o jogo fechado',
    'AO VIVO dentro dos recintos: chegue ao portão e toque em Entrar (ou use Visitar no painel do habitat). Na ilha, a ponte agora é caminho. Lá dentro você anda mais devagar e não atravessa tocas, troncos nem água funda',
    'Modo selvagem: os animais perigosos reagem a quem entra no recinto. Desde a 1.7.2c isso vale para a equipe, não para você (no AO VIVO você só observa). Dá para desligar em Menu > Configurações',
    'Seu save é convertido sozinho',
  ] },
  { versao: '1.7.2a', data: '09/11/2026', titulo: 'Versão 1.7.2a: correções e preparação para expansões', itens: [
    'Sincronia com o Drive mais segura: não decide mais pelo relógio dos aparelhos, nunca envia por cima sem perguntar, guarda uma cópia do save do Drive antes de substituir e não cria save duplicado',
    'A pergunta "qual zoológico manter" só aparece ao abrir o jogo, ao voltar ao app ou em Sincronizar agora (no meio do jogo vira um aviso)',
    'Tempo fora do jogo: o app em segundo plano não "come" mais o tempo que passou; o relatório "Enquanto você esteve fora" fica certo',
    'Avisos (toasts) aparecem por cima das janelas, e o balão de alerta no mapa fica no lugar certo',
    'Enviar funcionário a um alerta sem destino não cancela mais o que ele fazia e mostra o aviso certo',
    'Funcionário sem caminho até o destino não atravessa mais cercas: desiste e avisa',
    'Botão de próximo alerta percorre só os alertas livres, sem pular nenhum',
    'Som volta sozinho no iPad depois de ligação ou bloqueio de tela',
    'Mais leve: comedouro e bebedouro mudam sem redesenhar o habitat inteiro; viveiros, faíscas, dardos e troca de gráfico liberam memória; arrastar caminho longo ficou leve',
    'Painéis de animal e habitat não travam o jogo com itens de expansão desinstalada',
    'Preparação para expansões (DLCs): o jogo já sabe ler espécies, plantas e instalações novas vindas dos pacotes',
  ] },
  { versao: '1.7.2', data: '09/11/2026', titulo: 'Versão 1.7.2 (etapa 1.7.2a): árvores, água e macacos nas árvores', itens: [
    'Árvores sólidas: os animais não atravessam mais troncos (o do baobá é bem grosso) e desviam deles no caminho; arbustos, capim e samambaia continuam atravessáveis',
    'Água por espécie: hipopótamo passa o dia na água e boia com só olhos e narinas de fora; elefante entra até a barriga e toma banho com a tromba; rinoceronte e tartaruga só no raso; flamingo filtra comida na água rasa; leão, zebra, girafa, macaco e gorila desviam da água funda',
    'Quem entra na água sai molhado (no Ultra, pele e pelo mais escuros por um tempo)',
    'Macacos (e gorilas jovens) sobem nas árvores altas, andam e pulam entre os galhos e dormem lá em cima à noite. Sem árvore alta no habitat, ficam no chão e aparece uma sugestão',
    'Galho por cima da cerca facilita um pouco a fuga de quem sobe (nunca no viveiro com tela; nada muda no Modo Tranquilo)',
    'Ilhas e lagos: a água não aparece mais por fora do muro nem em cima do caminho/calçada; a água termina na linha da cerca',
  ] },
  { versao: '1.7.1', data: '09/11/2026', titulo: 'Versão 1.7.1: som, animais mais naturais e sincronia com o Drive', itens: [
    'Vozes novas: leão, rinoceronte e gorila (e as demais) refeitas com timbre de garganta e formantes, sem o som de "ruído grave". Cada voz é gerada uma vez e reaproveitada',
    'Burburinho do público: vozes indistintas que aumentam com o número de visitantes e com a câmera perto (também no AO VIVO); só durante a visitação. Entra em Configurações > Sons do ambiente',
    'Ultra: animais com menos contraste, cores mais naturais e sombra mais suave; modelo detalhado (pele e pelo) só perto da câmera e simples ao longe',
    'Ultra: pele do rinoceronte e do elefante sem cintilação (rugas suavizadas e que somem com a distância)',
    'Sincronia automática com o Google Drive (Menu > Salvar): abre o zoológico mais recente, envia alterações a cada 3 minutos e ao sair, e pergunta qual manter se os dois aparelhos mudaram. Precisa do ID de cliente do Google (uma vez)',
    'Importar arquivo corrigido para o iPad (seletor sem filtro de tipo)',
  ] },
  { versao: '1.7.0', data: '09/11/2026', titulo: 'Versão 1.7: habitats do seu jeito', itens: [
    'Habitat com formato livre: arraste o retângulo e ele contorna sozinho instalações, caminhos e outros habitats (dá para cercar o playground pelos lados e pelo fundo). A cerca segue o contorno',
    'Construir > Habitat agora tem Ampliar (acrescenta blocos encostados), Recortar (tira um pedaço) e Mover objetos (plantas, comedouro e bebedouro)',
    'Muro com plataforma mais bonito: pedras, pilares e mirantes com escada do lado de fora, que cabem na folga de 1 bloco (não precisa mais deixar 2)',
    'Lagos com margem natural: a água acompanha o relevo, fica clarinha no raso e a terra perto da água fica molhada',
    'Faixa de atualização: quando sair versão nova, aparece um aviso com Atualizar agora e Depois',
    'Botão de alerta na lateral: leva a câmera até o próximo alerta e abre as opções',
    'Mais leve: com o jogo pausado e a câmera parada, a tela é redesenhada só 1 vez por segundo; animais e cercas com menos peças; sombras recalculadas a cada 2 quadros na Economia',
  ] },
  { versao: '1.6.5', data: '09/11/2026', titulo: 'Versão 1.6.5: os alertas são seus', itens: [
    'Avançar o relógio com o jogo aberto agora para no primeiro alerta novo (doença, fome, cerca, portão, fuga...) e o subgerente não age: você resolve o caos. O subgerente continua agindo só com o app fechado ou o celular bloqueado',
    'A pausa em alerta novo já valia nas velocidades normal, 2x e 3x',
  ] },
  { versao: '1.6.4', data: '09/11/2026', titulo: 'Versão 1.6.4: menos calor e mais FPS', itens: [
    'Postes, lixeiras, bancos, plantas, cercas e construções agora são desenhados em lotes: metade das chamadas de desenho (de ~750 para ~350 no exemplo de teste), então o celular trabalha menos e esquenta menos',
    'Nova opção Economia de calor e bateria (ligada): limita a 30 quadros por segundo e usa resolução um pouco menor nos gráficos Alto e Ultra. Desligue em Menu > Configurações para 60 FPS',
  ] },
  { versao: '1.6.3', data: '09/11/2026', titulo: 'Versão 1.6.3: alertas para você, subgerente com o jogo fechado', itens: [
    'Com o jogo aberto, os alertas ficam para você resolver; o subgerente só age enquanto o app está fechado ou o celular bloqueado (e ao avançar o relógio). Dá para mudar em Menu > Configurações > Subgerente só com o jogo fechado',
    'Quando surge um alerta novo, o jogo pausa sozinho para você ler e decidir (não pausa no AO VIVO). Opção: Menu > Configurações > Pausar quando surgir alerta',
  ] },
  { versao: '1.6.2', data: '09/11/2026', titulo: 'Versão 1.6.2: tela sempre ligada', itens: [
    'A tela do celular não apaga mais sozinha com o jogo aberto (dá para desligar em Menu > Configurações > Manter a tela ligada)',
  ] },
  { versao: '1.6.1', data: '09/11/2026', titulo: 'Versão 1.6.1: parque já cheio ao reabrir', itens: [
    'Ao fechar e abrir o jogo de dia (8h às 18h), o parque já começa com visitantes passeando em vez de zerado; os que passam do limite aparecem só no contador 👥, sem pagar ingresso duas vezes',
    'Aplicativo marcado como jogo (categoria) no manifesto, para ajudar o Game Hub / Game Booster do celular a reconhecê-lo',
  ] },
  { versao: '1.6.0', data: '09/11/2026', titulo: 'Versão 1.6: caminhos, mobiliário e animais sem atravessar nada', itens: [
    'Animais não se sobrepõem mais e não atravessam plantas, comedouro e bebedouro: eles contornam os obstáculos',
    'Máximo de 100 visitantes desenhados: os que passam disso continuam contando no 👥 e pagando, só não aparecem na tela (mais fluidez no celular)',
    '4 tipos de caminho: pedra, terra, cimentado e cimentado com calçada',
    'Postes de luz, lixeiras e bancos: barras para escolher a quantidade ao desenhar o caminho, espalhados sem sobreposição nas bordas ou na calçada; os postes acendem à noite',
    'Visitantes usam as lixeiras (menos lixo no chão) e os bancos (descanso)',
    'Construções sempre viradas para um caminho: a entrada gira sozinha; bancos só ao lado de caminhos, virados para eles',
    'Nova construção: área de mesas, ao lado das lanchonetes. Lanchonetes e mesas ganham uma lixeira de brinde',
    'Lanchonete, banheiro e loja bem mais bonitas: toldos listrados, emblemas, janelas, plantas, luzes e balões',
    'Correção no gráfico Ultra: elefantes, rinocerontes, hipopótamos e tartarugas voltam a aparecer com a pele detalhada (o efeito da pele estava com erro)',
    'Seu save é convertido sozinho' ] },
  { versao: '1.5.0', data: '08/11/2026', titulo: 'Versão 1.5: gráfico Ultra', itens: [
    'Novo gráfico Ultra (o Baixo e o Alto continuam iguais): céu de verdade em 360° que muda com a hora, do amanhecer à noite estrelada',
    'Sol que nasce a leste e se põe a oeste, com luz e sombras mudando de cor; luz do ambiente tirada do próprio céu',
    'Terreno com texturas de foto (capim, terra, areia, lama, rocha e caminho de pedra) e bordas naturais entre elas',
    'Capim em 3D balançando ao vento, água com ondas e reflexo, copas de árvores feitas de folhas e casca de árvore real',
    'Pelo nos leões, macacos e gorilas e rugas na pele de elefantes, rinocerontes, hipopótamos e tartarugas',
    'Se o aparelho ficar lento, o jogo passa sozinho do Ultra para o Alto',
    'Texturas e céus do Poly Haven (licença livre CC0). DLC Biomas no catálogo' ] },
  { versao: '1.4.0', data: '08/11/2026', titulo: 'Versão 1.4: câmera, tutorial e 5 espécies novas', itens: [
    'Câmera feita para o dedo: pinça aproxima na direção dos dedos, dois dedos girando rodam, dois dedos arrastando para cima/baixo inclinam, toque duplo aproxima e o movimento tem inércia',
    'Botões de câmera na tela (girar, inclinar, aproximar) e bússola que volta para o norte; a câmera nunca entra no relevo',
    'Tutorial guiado com setas, que dá para pular e refazer em Menu > Ajuda',
    'Modo Tranquilo: sem fugas e sem mortes por falta de cuidados (escolha no Novo jogo ou nas Configurações)',
    'Desfazer a última construção por 60 segundos e confirmação antes de vender um animal',
    'Sons: cliques, dinheiro, alertas, vozes dos animais e ambiente com pássaros e grilos',
    'Medidor de FPS e ajuste automático da qualidade quando o jogo fica lento',
    'Zoopédia com fatos reais de cada espécie e a opção de dar nome aos animais',
    'Cinco espécies novas com modelos realistas: hipopótamo, rinoceronte, flamingo, gorila e tartaruga-gigante' ] },
  { versao: '1.3.0', data: '08/11/2026', titulo: 'Versão 1.3: gestão mais completa', itens: [
    'Painel do habitat com sugestões de melhoria e botões: enviar funcionário, plantar, pintar terreno, criar lago, comprar ou transferir animais',
    'Fechamento mensal: salários e manutenção são pagos no fim do mês (a cada 30 dias), com relatório e previsão do próximo mês',
    'Dia mais longo e noite mais curta: as horas do dia passam devagar e a noite passa rápido (continua 1 dia = 1 hora real)',
    'Novas expansões no catálogo: Compras e Estoque, Energia e Iluminação, Passeio Noturno e Fachadas' ] },
  { versao: '1.2.0', data: '08/11/2026', titulo: 'Versão 1.2: relevo, ilhas e transferências', itens: [
    'Relevo: suba, baixe, suavize e nivele o terreno; lagos com profundidade (elefantes tomam banho em água funda)',
    'Ilhas prontas com fosso: água funda no lugar da cerca, com ponte e portão',
    'Viveiro com tela: cerca com rede por cima, ideal para macacos',
    'Fugas animadas: macacos escalam, leões pulam, animais fortes derrubam a cerca e elefantes atravessam o fosso a nado',
    'Brechas na cerca: ficam abertas até um segurança consertar, e outros animais podem sair por elas',
    'Animais fortes e estressados desgastam a cerca mais rápido',
    'Transferência de animais entre habitats: toque no animal, 🚚 Mover, escolha o destino e quem leva' ] },
  { versao: '1.1.0', data: '08/11/2026', titulo: 'Versão 1.1: captura, consertos e limpeza', itens: [
    'Captura de verdade: a equipe vai de jipe (ou caminhão para elefante e girafa), aplica dardo tranquilizante, coloca o animal na jaula do veículo e o leva de volta',
    'Consertos animados: maçarico com faíscas na cerca de ferro, martelo no muro, cones de sinalização, e a cerca vai se recuperando aos poucos',
    'Limpeza dos habitats: os animais fazem fezes e espalham comida; o tratador varre item por item',
    'Gráfico Alto com modelos realistas novos: animais e equipe com corpo suave, pelagem com padrões (listras, manchas, juba) e esqueleto animado',
    'Barras de progresso sobre a equipe mostrando cada trabalho',
    'Seu progresso da 1.0 é convertido automaticamente' ] },
  { versao: '1.0.0', data: '08/11/2026', titulo: 'Versão 1.0, a primeira', itens: [
    'Bem-vindo ao seu zoológico!',
    'Savana e floresta, com leão, zebra, elefante, girafa e macaco',
    'Funcionários, subgerente e alertas: você comanda, a equipe trabalha',
    'Gráficos Baixo e Alto, e modo AO VIVO em primeira pessoa',
    'Jogue offline e guarde seu progresso com segurança',
    'Em breve: novas expansões na aba DLCs.' ] },
];

// Conteúdo combinado dos pacotes instalados
let merged = null, mergedKey = '';
export function content(state) {
  const ids = Object.keys(state?.packs || { base: 1 }).filter(id => AVAILABLE_PACKS[id]).sort((a, b) => (b === 'base') - (a === 'base') || a.localeCompare(b));
  const key = ids.join(',');
  if (merged && key === mergedKey) return merged;
  const out = { terrains: {}, biomes: {}, plants: {}, fences: {}, species: {}, facilities: {}, roles: {}, furniture: {}, estruturas: {} };
  for (const id of ids) {
    const p = AVAILABLE_PACKS[id];
    for (const k of Object.keys(out)) for (const [kk, v] of Object.entries(p[k] || {})) {
      if (out[k][kk] && id !== 'base') { console.warn(`DLC ${id}: id repetido ${k}.${kk} ignorado`); continue; } // DLC nunca sobrescreve o base
      out[k][kk] = { ...v, pack: id };
    }
  }
  // biomas e cercas de expansões desinstaladas continuam conhecidos (inativos) para os habitats já construídos não quebrarem
  for (const id of Object.keys(AVAILABLE_PACKS)) if (!ids.includes(id)) for (const k of ['biomes', 'fences'])
    for (const [kk, v] of Object.entries(AVAILABLE_PACKS[id][k] || {})) if (!out[k][kk]) out[k][kk] = { ...v, pack: id, inativo: true };
  out.tempo = ids.map(id => AVAILABLE_PACKS[id].tempo).filter(Boolean).pop();
  merged = out; mergedKey = key; return out;
}
// papel de uma instalação para os visitantes: as do base pelo próprio tipo; as de DLC pelo "comportamento"
const PAPEL = { comida: 'lanchonete', compras: 'loja', banheiro: 'banheiro', lazer: 'playground', mesas: 'mesas', descanso: 'banco', clinica: 'clinica' };
export const papel = (C, t) => { const D = C.facilities[t]; return !D ? null : D.comportamento ? (PAPEL[D.comportamento] || null) : t; };
export const has = (state, kind, id) => !!content(state)[kind][id];
