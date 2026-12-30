# Projeto Zoológico — v1.8.7g

Jogo particular de gestão de zoológico 3D para celular (PWA offline). Three.js + JavaScript em módulos, empacotado com Vite.

## Rodar e publicar
- `npm install` e `npm run dev` para testar no navegador.
- `npm run build` gera a pasta `dist/`, que é o site pronto.
- GitHub Pages: o workflow `.github/workflows/pages.yml` testa, gera e publica sozinho a cada envio para a branch `main` (em Settings > Pages, escolha Source: GitHub Actions). Endereço: `https://henrikmalakias.github.io/zoologico/`.
- `npm test` roda os testes da simulação. Outros: `node tests/v14.test.js` e os testes de navegador `tests/*_browser.py` (Playwright, com `dist/` servido em localhost:8765).

## Nova versão
1. Atualize `APP_VERSION` e `CHANGELOG` em `src/content/registry.js`.
2. Atualize `public/version.json` (versão e novidades) e o nome do cache em `public/sw.js`.
3. Mudou o formato do save? Suba `SCHEMA` em `src/sim/core.js` e crie a migração em `src/save/save.js`.

## Estrutura
- `src/content/` pacotes de conteúdo (base) e catálogo de DLCs
- `src/sim/` simulação (tempo, animais, equipe, alertas, visitantes, economia, construção)
- `src/save/` save no IndexedDB, migrações, exportar/importar
- `src/render/` cena 3D, modelos procedurais, qualidade Baixo/Alto
- `src/ui/` interface de gerente, câmera de toque (`controls.js`), tutorial (`tutorial.js`) e AO VIVO
- `src/audio/` sons gerados na hora com Web Audio (sem arquivos)

## Modelos realistas (gráfico Alto)
- Especificações em `src/content/modelos/*.json` (ossos, formas, cores, padrões).
- `node tools/gerar-modelos.mjs` recria os JSON a partir dos parâmetros de cada espécie.
- `src/render/sdf.js` transforma o JSON em malha com esqueleto (roda num Web Worker e fica em cache no aparelho).
- Ao mudar o gerador, suba `GEN` em `src/render/library.js` para invalidar o cache.

## Gráfico Ultra
- `src/render/ultra.js`: céu 360° por hora (Poly Haven, CC0), luz do ambiente, terreno com texturas (array de texturas), capim instanciado, água com ondas, copas de folhas, pelo em camadas e rugas.
- `python3 tools/baixar-polyhaven.py` baixa e converte as texturas e céus para `public/ultra/` (créditos em `public/ultra/CREDITOS.txt`).
- Só carrega os arquivos do Ultra quando o jogador escolhe esse gráfico.

## Carreira da equipe (1.8)
- `src/sim/carreira.js`: `NIVEIS` (Júnior, Pleno 12, Sênior 40, Especialista 100 pontos; `vel` e `sal`), `ganhaXp` (1 ponto por hora de serviço em `completeTask`, +1 por dia de casa, +2 para subgerente), `CURSOS`/`cursosPara`/`matricular` (`p.curso = { id, ini, fim }`, concluído em `carreiraHora`), pedidos de aumento (`p.pedido = { valor, desde, negociou }`; `aceitarPedido`, `negociarPedido`, `recusarPedido`, `gerentePedidos` com o app fechado), `entrevistar` (`c.entrev`), experiência (`p.exp` = minuto em que acaba; `p.oculto` = traços ainda escondidos), `demitir`/`rescisao`, `migrarCarreira`.
- `core.js`: `hourTick` chama `carreiraHora`, `dayTick` chama `carreiraDia` (no máximo 1 pedido novo por dia) e a demissão por 2 recusas (`querSair`). `staff.js`: `workMul` × nível, traços `cuidadoso` e `socorrista` (só por curso: `curso: true` em `TRACOS_EQUIPE`, fora do sorteio dos currículos).
- Gasto novo: categoria `treinamento` (cursos e entrevistas). Rescisão entra em `salarios`.
- Save 11 (migração 10 → 11). Testes: `tests/v18.test.js` (aceita SEED) e `tests/v18_browser.py`.

## Turnos, Centro de cuidados e rua da frente (1.7.3)
- `src/sim/turnos.js`: `TURNOS` (dia 6h–18h, noite 18h–6h +25%, integral 6h–22h +40% e cansa ×1,3), `emServico` (chega 15 min antes), `pausaDevida` (intervalos escalonados: mantém max(min(2, n−1), ⌊n/2⌋) do setor trabalhando), `chamar`/`pagarExtra` (hora extra +50%, quem está em casa chega em ~20 min de jogo), Centro com 8 lugares (`centroPara`, `ocupacaoCentro`; `st.dentro` esconde o funcionário), `cobertura`, `turnoSugerido`, `distribuirTurnos` (migração).
- `src/sim/staff.js`: no fim do turno a tarefa `casa` leva ao ponto de ônibus (`st.fora`); tarefa `pausa`; `eligibleStaff` devolve `folga`; `dispatch`, `orderTask` e `orderTransfer` chamam a hora extra. Salário do dia = `salarioDia(p)` (salário × `p.adic`).
- `src/sim/grid.js`: `AREAS` com `y1 = 51` (só crescem para trás do portão); `RUA` (muro na linha 52 com o portão em x 35–36, calçadas 53–54 e 59–60, rua 55–58, lotes 61–67); `staffPassable` bloqueia o muro e libera a catraca da Entrada.
- `src/sim/rua.js`: ônibus a cada 20 min de jogo das 7h às 19h (`s._bus`, `s._fila`), origem dos visitantes (`sortearOrigem`: carro/ônibus/a pé), `rotaChegada`, estacionamento (+15% de chegada, R$ 10 por carro). Visitante na rua = `v.rua` (lista de pontos); `v.kid` = família com criança (meia-entrada).
- `src/sim/build.js`: `limparRuaDaFrente` (chamada ao carregar um save 9): tudo da linha 52 para baixo sai com 100% devolvido; habitat que cruza a linha é cortado (ou sai inteiro, com os animais, se perder portão/comedouro/bebedouro/toca ou ficar com menos de 12 blocos).
- Desenho: `src/render/rua.js` (`RuaView`: muro, calçadas, asfalto, faixa de pedestres, ponto, postes, ônibus, carros passando e parados); modelos `banheiro_familiar`, `estacionamento`, `buildCar`, `buildBus` em models.js; capim do Ultra não nasce na rua.
- Save 10. Testes: `tests/v173.test.js` (aceita SEED) e `tests/v173_browser.py [baixo|alto|ultra]`.

## Funcionário sem caminho (1.7.2f)
- `buildRoute`: quem está de pé dentro de um recinto sem `inHab` (rota interrompida ao recarregar o save) recebe a marca de volta e sai pelo portão. Descanso/afastamento sem rota fica no lugar; o aviso de caminho tem limite de 1 por hora de jogo por funcionário (`st._semRota`). Teste: `tests/v172f.test.js`.

## Caminhos do veículo e animações (1.7.2e)
- `buildRoute` (src/sim/staff.js): destino fora de via (animal solto atrás de um muro ou dentro de outro habitat) vira o bloco livre mais perto com caminho (`blocoDeAproximo`); a rota nunca mais termina em linha reta por cima de muros. Animal que corre: a rota é refeita (`t.chase`, no máximo a cada ~0,8 s).
- Veículo: `vehPassable` (não passa por objetos), vias custam 1 e grama 3, cantos chanfrados (`chanfrar`); caminhão 1,6 x 5,6 m e jipe 1,4 x 3,6 m (cabem em 1 bloco de 2 m).
- Render (src/render/world.js): `giro` (giro suave) para animais, equipe e veículo; carga animada do animal sedado; animal deitado no sentido do veículo.
- Fuga animada (animals.js): vira para a cerca; pulo com partida e chegada suaves. Teste: `tests/v172e.test.js`.

## Correções da revisão (1.7.2d)
- World.dispose() volta a liberar o Kit (materiais, geometrias e texturas), a textura do terreno (ttex), o material do chão e o waterMat a cada troca de gráfico; as três chamadas tinham ficado dentro de um comentário na 1.7.2a.
- checkShrink recusa o recorte que pega os 2 blocos do vidro (dir) ou os da entrada (porta) de uma toca, não só os 4 blocos dela — antes a toca ficava sem acesso e todo serviço caía na sedação.
- tocaVagas: espécie com alto: true (girafa) também fica sozinha na toca, como as de 
aio >= 1,1 m. Máximo continua 6 tocas por habitat e 2 animais por toca (decisão da 1.7.2b).
- DLC_CATALOG ganhou obras ("Obras e Construções", em_breve); comunicacoes saiu do contrato (vira parte da 1.9).
- Drive: meta() pede etag e enviar() manda If-Match; 412 significa que outro aparelho gravou no meio, então o sync refaz a decisão uma vez e pergunta em vez de sobrescrever.
- Changelog da 1.7.2b corrigido (o AO VIVO é observador desde a 1.7.2c). Testes: tests/v172b.test.js, tests/v172c.test.js, tests/v1721.test.js, tests/v171.test.js.

## Animais e funcionários (1.7.2c)
- O perigo vale para a equipe (`perigoDe`, `PERIGOSO`, `wildBehave` em `src/sim/animals.js`, alvo = funcionários dentro do recinto, `equipeDentro`). Os mansos se afastam ~4 m (`MEDO`, estado `medo`).
- Serviços que entram no recinto (feed, water, clean, checkup; transferência e internação também): `startTask` manda primeiro ao portão (`t.pre`); `noPortao` (staff.js) usa `planoServico` (quem cabe nas tocas e quem sobra). Fases: `recolher` (chama de fora para as tocas, `h.seg` segura enquanto alguém está lá dentro) → `espera`/`sedar` (veterinário seda no lugar: `sedarNoLugar`, `SED_MIN` 60 min, R$ 100) → entra. Ataque: sem toca e sem veterinário, traço `distraido` (30% esquece) ou sedativo que acaba. Ferido: `st.ferido` (1 dia), tarefa `ferido`, alerta `ferido` (segurança confere). App fechado: `preAbstrato` (tempo extra + chance de ataque).
- Tratamento: `modoTratamento` (saúde ≥ 40% = dardo de fora; abaixo = internação). `src/sim/clinica.js`: `BASE_PACK.facilities.clinica` (3 x 3, 2 vagas, várias permitidas), `a.internado`, `a.habOrig`, `a.hab = 0`, `a.intAte` (1 a 3 dias), alta no portão de dentro do habitat.
- AO VIVO fantasma (`src/sim/visita.js`): só entrar/sair; sem aviso, ataque, espera nem Preparar visita; `visitOpen` não abre o portão de verdade.
- Save: `SCHEMA 9` (migração 8 → 9: `st.ferido`, `a.internado`, `h.seg`, tira `s.player`, `h.preparo`, `h.visitaAte`, `h.visitaRisco`, alerta `visita`, tarefa `guardar`). Testes: `tests/v172c.test.js`.

## Vida selvagem (1.7.2b)
- Tocas com vidro (`s.tocas`, `src/sim/tocas.js`): 2 x 2 blocos dentro do habitat, vidro no lado `dir` e entrada no lado `porta`; colocadas em Construir > Habitat > Toca com vidro e movidas em Mover objetos. Cada toca abriga 2 animais da mesma espécie (1 dos bem grandes); até 6 por habitat.
- Rotina por espécie (`rotina` em `src/content/base.js`): hora de acordar/dormir, janelas de atividade (pastar, descanso, banho, social, filtrar), onde dorme (toca, árvore, água). Vale também no modo abstrato (app fechado).
- Visita no AO VIVO (`src/sim/visita.js`, `Controls.blocked`): botão Entrar no portão, ponte da ilha andável, `h.visitOpen` (não é `gateOpen`: não gera alerta).
- Modo selvagem (`perigoDe`, `wildBehave` em `src/sim/animals.js`): na 1.7.2b o alvo era o jogador (encarar e investida, sem mortes); desde a 1.7.2c o alvo é a equipe e o AO VIVO é observador — veja a seção "Animais e funcionários (1.7.2c)".
- Save: `SCHEMA 8` (migração 7 → 8 cria `tocas`, `player` e o ajuste `selvagem`). Testes: `tests/v172b.test.js`.

## Correções e expansões (1.7.2a)
- Rodada de bugs do Deepseek (B01–B20): sincronia com o Drive por "rev" (contador gravado no Drive) e conteúdo, nunca pelo relógio dos aparelhos; cópia do save do Drive antes de substituir; tempo fora do jogo; avisos; alertas; memória.
- Expansões: pacotes em `src/content/dlc/<id>/pack.js`, registrados em `src/content/dlc/index.js` (o catálogo vira "Disponível" sozinho). Campos de DLC por espécie: `velocidade`, `raio`, `calado`, `fezes`, `baixo`, `voz`, `pelo`, `pele`, `dimorfismo`, `filtrador`, `banhoMin`, `caminhao`; instalações com `parecido` e `comportamento`; plantas com `parecido` e `cor`; modelo realista com `aspereza`. DLC nunca sobrescreve id do jogo base. Biomas e cercas de DLC desinstalada ficam inativos (habitats prontos não quebram).

## Árvores, água e macacos (1.7.2 = etapa 1.7.2a)
- Árvores altas (`alta: true` em `src/content/base.js`) têm `tronco` (raio sólido), `galho` (altura onde os macacos sentam) e `copa`. Em `habObstacles` só elas são sólidas; `collide` empurra para fora do tronco e `detour` desvia as rotas.
- Água por espécie: `aguaModo` (anfibio/vadeador/evita) e `aguaMax` (profundidade máxima). `depthAt` (grid.js) mede a profundidade; rotas e destinos evitam o que for fundo demais. `DRAFT` (animals.js) é o calado de quem boia.
- `fixShore` (grid.js) deixa raso o canto onde a água encosta em caminho, instalação ou cerca; `rebuildWater` só estende a margem para blocos do mesmo lado da cerca.
- Versões com letra (ex.: 1.7.2b) são aceitas na checagem de atualização a partir da 1.7.2.

## Sincronia com o Google Drive (1.7.1)
`src/save/drive.js` guarda o save numa pasta oculta do app no Drive (escopo `drive.appdata`, o jogo não vê outros arquivos). Precisa de um ID de cliente OAuth, criado uma vez:
1. console.cloud.google.com > novo projeto (ex.: "Zoologico") > APIs e serviços > Biblioteca > ative **Google Drive API**.
2. Tela de consentimento OAuth: tipo Externo, nome do app, seu e-mail; em Escopos adicione `.../auth/drive.appdata`; em Usuários de teste adicione seu e-mail (e o da sobrinha). Pode deixar em "Teste".
3. Credenciais > Criar credenciais > ID do cliente OAuth > Aplicativo da Web; em **Origens JavaScript autorizadas** coloque `https://henrikmalakias.github.io`.
4. No jogo: Menu > Salvar > Colar ID > Conectar ao Drive (em cada aparelho). Para já vir pronto, cole o ID em `CLIENT_ID_PADRAO` em `src/save/drive.js`.
Obs.: em modo "Teste" o Google pede para reautorizar a cada 7 dias; publicar o app (escopo não sensível) evita isso.

## Aparência do HUD e dos painéis (1.8.1)
- Visual "cartum safári" em `src/ui/style.css`: variáveis de cor em `:root` (`--ol` contorno, `--wood`, `--cream`, `--leaf`, `--sun`, `--red`, `--sky`), botões com sombra sólida que afundam no `:active`, painéis creme com contorno grosso. Sem `backdrop-filter` (mais leve no celular).
- Fontes dentro do jogo em `src/ui/fonts/` (Fredoka nos títulos, números e botões; Nunito no texto; licença OFL ao lado). O Vite empacota os `.woff2` e o service worker guarda no primeiro uso: funciona offline, sem CDN.
- Ícones SVG coloridos em `src/ui/icons.js` (`icon(nome, tamanho)` devolve elemento, `svg()` devolve texto). Os de controle usam `currentColor`. Alertas no mapa usam o nome do tipo de alerta como ícone.
- `ui.js`: fichas do HUD com `<span>` trocado só quando muda (`setTxt`), dinheiro que conta (`_mv`) e pulsa (`pulse(el, 'up'|'down'|'bump')`) em mudanças ≥ R$ 500, sol/lua e barra do dia, entrada com mola (`enter()` na ficha e na gaveta, `pop-in` na janela por 380 ms para não repetir nos redesenhos), toasts com ícone e `conquista` (meta, nível, curso, contratação).
- Economia de calor e bateria: classe `eco` no `#app` (em `updateHud`) corta laços infinitos, quiques, brilho e contagem; entradas ficam curtas. `prefers-reduced-motion` faz o mesmo.
- Sons em `src/audio/sound.js`: `click` (bolha), `tab`, `open`. Vibração de 8 ms na barra e na velocidade quando o som está ligado.
- Testes: `tests/v181.test.js` e `tests/v181_browser.py`. Retratos e redesenho das fichas e da Equipe passaram para a 1.8.4.

## Animais realistas no gráfico Ultra (1.8.2)
- Cada JSON de `src/content/modelos/` ganhou o bloco opcional `ultra` (`celula`, `ossos`, `formas`, `extras`, `cores`, `camadas`, `padrao`). Só o Ultra lê esse bloco; o Baixo e o Alto usam o resto do JSON como antes (a malha do Alto é idêntica, conferida por hash em `tests/v182.test.js`).
- O bloco é gerado por `node tools/gerar-modelos.mjs`, com a anatomia em `tools/ultra-anatomia.mjs`: `equino` (zebra, girafa), `felino` (leão), `paquiderme` (elefante, rinoceronte, hipopótamo), `primata` (gorila, macaco), `tartaruga`, `flamingo`, mais cabeças, pescoço, crina, juba e caudas. Os ossos têm os mesmos nomes do Alto (as animações não mudam), com as juntas das pernas no lugar anatômico.
- `src/render/sdf.js`: `buildMesh(spec, variante, { ultra: true })` usa `ultraSpec(spec)`. Formas com `op: 'sub'` cavam vincos, narinas e sulcos (subtração suave, aplicada depois das formas). `camadas`: `dorso` (mais escuro em cima), `sujeira` (poeira subindo do chão até `altura`), `manchas` (lama) e `variacao` (tom e matiz). Padrões novos: `listrasPerna`, `listrasCoxa`, `manchasPernaU`. Forma com `pelo` (> 1) vira juba: o vértice leva o atributo `pelo`.
- Espécie sem bloco `ultra` (DLC): o Ultra tira o `ruido` das formas, marca joelho/jarrete/boleto nas juntas `perna*2`/`perna*3`, alarga o casco embaixo e aplica camadas automáticas.
- `src/render/library.js`: chave `especie:variante:u` para o Ultra (o Alto continua `especie:variante`), `GEN = 'g4'` (refaz o cache). `world.js` pede a chave `:u` só no Ultra; os funcionários continuam com o modelo do Alto (ficam para a 1.8.3).
- `src/render/ultra.js`: `addFur` cria a casca extra da juba (9 camadas, só onde `pelo` > 1,6). `addSkinDetail` troca o ruído que parecia caroço por vincos finos (mesmo custo). Economia de calor e bateria: pelo até ~30 m e juba até ~22 m (sem economia: ~39 m e ~33 m).
- Testes: `tests/v182.test.js` e `tests/v182_closes.py [baixo|alto|ultra] [prefixo]` (closes de lado, frente e pernas de cada espécie no meio de um recinto; `SO=leao,zebra` limita as espécies). O visualizador `tests/viewer` aceita `?u=1` para ver o modelo do Ultra.

## Construção rápida e tempo de obra (1.8.3)
- `src/sim/rapido.js` (parte 1): construção rápida de recinto (`planoRapido`, `construirRapido`), caminho automático em volta, ficha com `lotacao`, `maisUm`, `planoAmpliar`/`ampliarRapido`, `especiesCompativeis`/`outraEspecie`. Campo opcional `h.rapido = { sp, anel }`.
- `src/sim/obras.js` (parte 2): obras em MINUTOS REAIS (`Date.now()`), não em tempo de jogo. `s.obras = [{ id, tipo: 'hab'|'ampliar'|'toca'|'fac', ini, dur, custo, nome, hab?, cells?, toca?, fac?, rect }]`, `s.aCaminho = [{ id, sp, sex, hab, espera: [ids], custo, pack }]`, `s.obraGratis` (só zoo novo). Recinto em obra: `h.obra = id` (o habitat existe, vazio). Ampliação, toca nova e prédio NÃO entram em `habitats`/`tocas`/`facilities` até terminar: os blocos ficam reservados em `s._occ.obra` (grid.js) e bloqueiam construção, caminho e a equipe.
- Durações (`OBRA` em obras.js): recinto 6 min até 36 blocos e 60 min com 400 (linear), ampliação 0,15 min por bloco (mín. 3), toca 3 min, prédio 3 a 12 min pelo custo (log entre R$ 2.000 e R$ 15.000; abaixo de R$ 1.000 é instantâneo). Prédio de DLC pode trazer `obraMin` (opcional).
- `obraTick(s, now)`: chamado 1 vez por segundo em `main.js` e dentro de `simulateAbstract` com a hora real de cada passo (`realIni`, app fechado 1:1). `terminarAgora` cobra `ceil(custo x 0,6 x fração que falta)`. `entregar` cria os animais no portão quando nenhuma obra que eles esperam existe mais; `s._entregas` (transitório) mostra o caminhão parado.
- As funções de construção só criam obra com `{ obra: true }` (a interface sempre passa; os testes antigos continuam instantâneos): `placeHabitat`, `expandHabitat`, `placeToca`, `placeFacility` (build.js) e `construirRapido`, `maisUm`, `ampliarRapido`, `outraEspecie` (rapido.js). `buyAnimal` em recinto em obra vai para "a caminho". Demolir uma obra devolve tudo.
- `src/render/obras.js`: `ObraView` (tapume pelos lados dos blocos, andaime de 4 níveis, estrutura de concreto, guindaste em obras de 3 x 3 ou mais, operários a até 70 m da câmera — 45 m na Economia, que não anima —, barra em sprite e caminhão `buildVehicle('caminhao')` pela rede de caminhos da Entrada até o portão nos últimos 16 s).
- Save 12 (`MIGRATIONS[11]`): só acrescenta as listas vazias; tudo o que já existia continua pronto.
- Entrada com um portão só: o modelo `entrada` (models.js) virou catracas + bilheteria; o portão do muro (`rua.js`) ganhou arco, placa nos dois lados, lampiões e vasos.
- Testes: `tests/v183.test.js` (construção rápida), `tests/v183b.test.js` (tempo de obra) e `tests/v183b_browser.py`.

## Demolir por recinto/prédio/área e lagos (1.8.3b)
- `src/sim/demolir.js` (novo): `planoDemolir(s, alvo)` com `alvo = { modo: 'bloco'|'recinto'|'predio', tx, ty }` ou `{ modo: 'area', x0, y0, x1, y1 }` devolve o que sai (`recintos`, `facs`, `obras`, `furn`, `plantas`, `caminho`), a água que sobra (`agua`, `custoAterro`, `durAterro`), os animais (`mudar` com destino, `vender` com valor), `cells` (prévia vermelha) e `volta`. `executarDemolir(s, alvo, { aterrar, lagoTodo })` refaz o plano e executa; `resumoPlano` monta os textos da prévia.
- Modos: Bloco segue a ordem antiga (obra, prédio, mobiliário, toca, planta, recinto, caminho) e usa `demolish` de build.js; tocar num recinto usa a regra nova; água solta pergunta (este bloco ou o lago todo, `lagoLivre` em lagos.js). Recinto: 1 toque, sai com tocas (50%) e plantas de dentro; o caminho em volta fica. Prédio: 1 toque (obra de prédio é cancelada com 100%). Área: plantas, caminho, mobiliário e prédios que encostam no retângulo; recinto só se estiver inteiro dentro (com as ampliações em obra); a entrada e a clínica com internado ficam (aviso).
- Animais: `planoAnimais` procura, por espécie, recintos com vaga (`vagasPara`: mesmo bioma, cerca que segura, viveiro para quem sobe em árvore, água que basta, sem predador com presa, espaço e máximo do grupo, contando quem está a caminho, internados e reservas), primeiro os que já têm a espécie. Mudam na hora (de caminhão: `s._entregas` estaciona o caminhão no portão do destino, estresse +0,15); internados só trocam o `habOrig`; quem não couber é vendido (40%). Fugido ou animal sendo levado pela equipe bloqueia com aviso.
- Lagos: `src/sim/lagos.js` (novo) com `cavar` (fundo raso/fundo, antes dentro de `fazerLago`), `aterrar` (chão do bioma em volta ou grama, cantos alisados na altura do chão em volta) e `lagoLivre`. Obras novas em obras.js: `aterro` (R$ 60/bloco, 3 min até 13 blocos +0,09 min por bloco, máx. 6) e `lago` (+ Lago na ficha: 6 blocos rasos, R$ 75/bloco, 3 min). As duas reservam `cells` em `s._occ.obra`; o lago em obra vira caixa sólida em `habObstacles` (os animais contornam o tapume) e já conta na `lotacao`.
- Construção rápida: `planoRapido(..., { lago: true })` / `construirRapido(..., { lago: true })` para espécies sem `agua`: 6 blocos rasos, custo de cavar e +2 min de obra (`p.dur`); `h.rapido.lago = true`. Ficha: `podeTerLago`, `planoLago` (sem espaço devolve `semEspaco` e um plano de Ampliar) e `lagoNoRecinto`.
- Interface (ui.js): Construir > Demolir com 4 modos (`opts.demMode`), arrasto na Área com prévia (`mostraDemolir`), `confirmaDemolir` (barra simples ou janela com "Vai sair", "Mudam de recinto", "Vendidos", "Volta para o caixa" e Manter/Aterrar o lago), botão 💧 Com lago na prévia rápida e 💧 + Lago na Lotação. render/obras.js: terraplanagem com tapume baixo e terra subindo por etapa; lago com montes de terra; sem guindaste nem andaime.
- Save: continua no SCHEMA 12 (tipos novos de obra dentro de `s.obras` e o campo opcional `h.rapido.lago`); save da 1.8.3 carrega igual. Contrato de DLC sem campo novo (espécie de DLC sem `agua` também ganha o Com lago).
- Testes: `tests/v183b_demolir.test.js` (124 verificações) e `tests/v183b_demolir_browser.py` (usa a build da 1.8.3 em :8766 para gerar o save antigo).


## Animação e funcionários no Ultra (1.8.4)
- `src/render/animUltra.js` (novo): `animateUltraAnimal(o, a, dt, info)` e `animateUltraHuman(o, dt, info, acao, t)`, usados só com as malhas do Ultra (o Alto continua com `animateSDFAnimal`/`animateSDFHuman`). `info = { sd, moving, v, base, eco, lama }`: `v` é a velocidade medida no desenho (world.js) e `base` a velocidade normal da espécie × `world.moveMul` (ritmo do relógio, posto por main.js).
- Passo: a fase do ciclo anda `v·dt / passada` (passada = 2·amp·perna/duty), então o casco fica parado no apoio; cada pata tem avanço (ombro/quadril), dobra na volta (carpo/boleto na frente; joelho e jarrete atrás, com `jarrete`/`boleto` menores nos paquidermes) e o casco de pé no apoio (`casco`). O corpo desce pela queda média das patas no chão (`queda`), inclina (`pitch`), sobe no trote/galope (`bob`), balança de lado (`roll`) e a coluna dobra no galope de felino (`flex`).
- Andaduras (`G`) e sequências (`SEQ`): passo lateral, marcha da girafa, trote, galope transverso, rotativo (felino), salto (primatas/girafa), passo pesado e "ambl" do elefante, nós dos dedos do gorila. `SP` diz quais 3 andaduras cada espécie usa; `escolheAndadura(rel, atual)` troca por velocidade relativa (0,9/1,3 subindo, 0,8/1,2 descendo) e a troca é misturada em ~0,3 s. Espécie de DLC sem entrada usa `PADRAO`.
- Extras: `drink` vira pose de beber (girafa abre as pernas, elefante mergulha e leva a tromba à boca, leão agacha e lambe); banho (`bath`) de elefante/rinoceronte/hipopótamo: world.js decide `lama` (1 = rola na beira rasa, 2 = elefante esguicha) e guarda `e.mud` (some em 160 s); `mudMaterial` (ultra.js) pinta a lama em 3 estágios; `fxJato`/`tickJato` (world.js) soltam as gotas pela ponta da tromba (um InstancedMesh de 220; desligado na Economia).
- Funcionários: bloco `ultra` em humano.json (gerado por `humano()` em tools/ultra-anatomia.mjs e `humanoUltra()` em tools/gerar-modelos.mjs): ossos do Alto + `coluna` e `pescoco`, célula 0,012, `corNitida` 0,4 (cores sem borrar entre roupa e pele; `buildMesh` usa `spec.corNitida`), tags por função/cabelo/manga/camisa social/bota e 2 variantes por função (`tratador`, `tratador2`...). world.js pede `humano:<variante>:u` só no Ultra (`pessoaU`) e usa o do Alto enquanto o do Ultra é gerado.
- Cache: `GENU = 'u5'` só para as chaves `:u`; o Alto continua em `g4` (nada é refeito no aparelho para quem joga no Alto).
- Ajustes da 1.8.2: juba sem mechas na testa (moldura só dos lados e embaixo, mechas atrás das orelhas), `prata` do gorila `#4f4b47`, macaco com corpo escuro e rosto/barriga claros.
- Save: nada novo (SCHEMA 12). Contrato de DLC sem campo novo.
- Testes: `tests/v184.test.js`, `tests/v184_anim.py` (animais andando/correndo/bebendo/no banho e funcionários no jogo, câmera de lado) e `tests/viewer/anim.html` (tira de poses: `?sp=zebra&rel=1.8&n=5`).

## Gráfico único: realista + animação (1.8.4b)
- Baixo, Alto e Ultra viraram um gráfico só com 3 perfis de desempenho: Leve (save `baixo`), Equilibrado (`alto`) e Máximo (`ultra`). O save não mudou (SCHEMA 12): o valor antigo vira o perfil equivalente. `PERFIL` em `src/render/world.js`, rótulos `PERFIS` em `src/ui/ui.js`.
- Estilo (referência: Zoo Life, "realista suave", animação média): `estilizar()` em `src/render/sdf.js` aumenta a cabeça (1,15, a partir da junta do pescoço, com tudo o que pende dela), os olhos (1,3 sobre a cabeça) e engrossa as pernas (1,08) de toda malha do bloco `ultra` (e da gerada sozinha para DLC). Bloco opcional `estilo` no JSON troca os números; `escala` muda só o tamanho no desenho (macaco 1,4). Funcionários: cabeça e olhos, pernas iguais.
- Brilho branco nos olhos (`makeTemplate(..., { brilho })` em `sdfThree.js`). Material: `estiloShader` em `ultra.js` (saturação `SAT`, luz de borda `RIM` com a cor do sol). Tom: `CustomToneMapping` (curva neutra + cor um pouco mais viva e quente), dentro de cada material.
- Luz: o sol do céu 360° passa pelo sul, então a câmera (que olha para o norte) vê tudo iluminado de frente. Sombra macia de contato (`sombraContato`, uma malha instanciada) embaixo de animais, funcionários e visitantes, em todos os perfis.
- Leve: malhas `:l` (célula 1,6x, ~14 mil triângulos por animal), sem sombra do sol, céu simples, chão pintado puxado para o capim seco. Equilibrado: malhas `:u`, céu 360°, terreno com textura, capim (9 mil, raio 14 m), sombra 1024, pelo e juba só a 60% da distância. Máximo: tudo (capim 28 mil, sombra 2048, pelo de mais longe). Cache das malhas `u6`.
- Ajuste automático: resolução, depois Máximo → Equilibrado → Leve. Economia: menos resolução, sem gotas, pelo mais perto, movimentos pequenos parados.
- Macaco-vervet (cinza, barriga branca, rosto preto, faixa e costeletas brancas) em `tools/gerar-modelos.mjs`/`tools/ultra-anatomia.mjs` (`corTesta`, `bochechas`).
- Testes: `tests/v184b.test.js`; navegador: `tests/v184b_browser.py` (perfis, custo, ajuste automático, saves antigos) e `tests/v184b_proto.py` (closes antes/depois).

## Painéis e fichas, parte 2: retratos e redesenho (1.8.5)
- Visual "álbum de figurinhas" (proposta B escolhida pelo usuário), nas cores safári da 1.8.1: placa de madeira com ícone e cor por assunto, fita colorida, foto tipo polaroid, números em quadradinhos com ícone, figurinhas (cartões com contorno e sombra), botões redondos, abas como divisórias de pasta, "Saiba mais" nos textos longos, estados vazios com desenho. Peças em `src/ui/painel.js`; ilustrações SVG (abertura, relatório dia/noite, 6 estados vazios) em `src/ui/ilustras.js`.
- Retratos (`src/ui/retratos.js`): foto do próprio modelo 3D do estilo 1.8.4b (malha `:u`, ou `:l` no Leve, a mesma que o mapa já gerou), enquadrando a cabeça (vértices presos ao osso `cabeca` e filhos) de 3/4, num renderizador pequeno separado (224 px, fundo transparente) que é liberado quando a fila acaba. Uma foto por espécie/sexo (leão e gorila têm macho e fêmea), guardada no IndexedDB (`cacheSet('retrato:sp:sexo:versão-do-JSON:r2')`) e reaproveitada. Ajuste fino por espécie em `ENQ`. Espécie de DLC sem JSON: foto do modelo simples (`buildAnimal`); sem WebGL: desenho de pata. Respiração leve por CSS com atraso negativo (não recomeça quando o painel é redesenhado); parada na Economia (`.eco`), no Leve (`.p-leve`) e com movimento reduzido. As espécies do parque são fotografadas aos poucos (uma por vez, a cada 5 s) para os painéis abrirem prontos.
- Avatar do funcionário: SVG com a pele, o cabelo e o penteado da mesma variante do modelo 3D (`(id*7+3)%2`), uniforme da função (chapéu safári, jaleco com estetoscópio, boné, quepe, terno), selo do nível (bronze, prata, ouro, roxo com 1 a 4 estrelas) e anel do humor (verde, verde-claro, laranja, vermelho, com a boca e as sobrancelhas mudando). Currículo sem anel nem selo.
- Painéis redesenhados: ficha do animal (frase de humor, 6 quadradinhos, dica do que mais pesa ou curiosidade), ficha do recinto (4 quadradinhos, "Quem mora aqui" com retratos, sugestões, adequação por espécie em pílulas, visita), ficha do funcionário, Equipe (setores com a cobertura em quadradinhos 6h–18h / 18h–22h / 22h–6h e cada funcionário como figurinha), currículos, subgerente, Gerência (visão geral, Finanças, Animais, Habitats, Zoopédia com retratos, Áreas), Metas, Menu (Configurações com "Saiba mais", Progresso, DLCs, Novidades, Ajuda), alerta, transferir, enviar alguém, fechamento do mês, avançar relógio, relatório e abertura. A gaveta Construir ganhou ícones e retratos na construção rápida e nos animais.
- Emojis: os que estavam dentro dos painéis viraram ícones desenhados (56 novos em `icons.js`, com cache de nós); textos que vêm do jogo (registro, avisos, sugestões, tutorial) passam por `rico()`, que troca cada emoji por um ícone na hora de mostrar (o texto salvo não muda). Estrelas em texto viraram estrelas desenhadas. Avisos com frases mais leves (`leve()` em ui.js).
- Save: nada novo (SCHEMA 12). Contrato de DLC sem campo novo (espécie sem retrato próprio ganha retrato automático).
- Testes: `tests/v185.test.js`; navegador: `tests/v185_paineis.py URL PREFIXO perfil eco` (cada painel, retratos e avatares, estados vazios) e `tests/v185_save.py` (save da 1.8.4b aberto na 1.8.5, build antiga em :8766).


## Comunicação e inteligência (1.8.6)
- Escolhas do usuário: posts por evento + rotina (3 a 6 por dia) e jornal diário; interações reclamar e elogiar (mudam a satisfação dos dois e dão experiência); emojis de necessidades, humor, cenas de animal e trabalho; inteligência nos visitantes (reação, filas de verdade) e nos animais (jeito); carreira na comunicação (posts e jornal); nota online com peso médio; Modo Tranquilo com reclamações pela metade; ideias guardadas para uma DLC "Mídia e Eventos"; telas: rede social no celular (proposta B) + jornal de papel (proposta A).
- `src/sim/social.js`: estado `s.social` (posts, jornal, nota, histórico, efeito, acumulado do dia) com sorteio próprio (`social.rng`), textos escritos no jogo, `noticia()` chamada nos acontecimentos (fuga, ataque, filhote, chegada, obra, morte, promoção, contratação, demissão, meta, área), `socialTick` a cada 15 min de jogo e `socialDia` à meia-noite (nota → `efeito.vis` em `arrivalRate`, `efeito.rep` em `updateRep`; jornal com manchete pela prioridade). No máximo 2 posts de cena e 2 de conversa por dia. Jeito dos animais por `jeitoPorId(id)` (não mexe no sorteio do jogo).
- `src/sim/visitors.js`: perfis, filas (`ATENDE`: lanchonete 3 × 6 min, banheiro 4 × 3 min, loja 4 × 5 min; paciência 20 min de jogo; fila refeita a cada passo por `montaFilas`), cenas (`cenaDe`, `olharCena`), conversa com a equipe (`conversar`; o funcionário para uns segundos em `staff.js` com `_papo`), queixas (`v.queixa`), recintos ainda não vistos primeiro, fila estimada na visita virtual. `src/sim/animals.js`: pesos do jeito na escolha e ida à cerca do curioso.
- UI: `src/ui/social.js` (celular ZooPosts com Posts/Jornal/Nota e jornal de papel, também na aba Jornal da Gerência), `src/ui/emojis.js` (balões em DOM projetados na tela, só de perto e no AO VIVO, 6/10/16 por perfil, sem animação na Economia), botão Social na barra com contador, opção "Emojis dos personagens" em Configurações, jeito na ficha do animal. O modal escolhe a moldura pelo `dataset.mcls` do conteúdo; a lista do celular mantém a rolagem quando o painel é redesenhado.
- Save: SCHEMA 13 (migração 12 → 13: rede social vazia com a nota pela satisfação atual e um jeito para cada animal). Contrato de DLC: só campos opcionais `vagas`/`atende` nas instalações.
- Testes: `tests/v186.test.js`; navegador: `tests/v186_browser.py NOVO VELHO` (save da 1.8.5 aberto na 1.8.6, rede social, nota, jornal, filas, conversa, emojis de perto/longe/AO VIVO nos 3 perfis com e sem Economia, ficha com o jeito).


## Gastos novos e progressão (1.8.7, parte A da 1.8.7)
- Escolhas do usuário: gastos no nível médio; doença contagiosa, fuga, inspeção e visitante exigente entram no jogo base (parte B, 1.8.7b); espécies abrem por reputação, pesquisa, conservação e licença; trancar parte das 10 atuais e também criar espécies novas (parte C, 1.8.7c, com modelos 3D); casal + gestação + controle, doar, receber doação e resgates (parte B); rede social e jornal noticiam tudo; 3 partes publicadas uma por vez.
- `src/sim/gastos.js`: manutenção do parque por caminho, bloco de recinto, planta, toca, mobiliário e animal (+20% por área aberta), encargos de 40% sobre os salários, impostos sobre a receita do mês (15% até R$ 100 mil, 22% acima; prêmios de metas não pagam), reajuste de 5% a cada 12 meses, conservação dos prédios (`f.cond`, perde 1/75 por dia; abaixo de 50% incomoda o visitante e vira reclamação) e reforma (30% do preço, obra `tipo: 'reforma'` com tapume e andaime, prédio fechado até terminar; com o app fechado o subgerente reforma o que estiver abaixo de 30%). Num zoo cuidado os gastos novos ficam em ~45–50% do lucro do mês.
- `src/sim/progresso.js`: `s.prog` com pontos de pesquisa (moeda: veterinários, clínica, centro, espécies) e de conservação (marca acumulada: animais ameaçados bem cuidados pelo status da Zoopédia, placas educativas), espécies trancadas (`LIBERA`: leão, hipopótamo, elefante, rinoceronte e gorila; zoo novo começa com zebra, girafa, macaco, flamingo e tartaruga), 6 projetos de pesquisa (ração, vacinas, manutenção preventiva, programa educativo, energia solar, contador) e desafios sem fim depois das 16 metas fixas (3 de cada vez, a cada 3 o zoo sobe de nível). Não usa o sorteio do jogo.
- `core.js`: SCHEMA 14, 4 metas fixas novas, fechamento do mês com os gastos novos; correção: o pagamento do fechamento anterior (que cai no 1º dia do mês) não conta mais como consumo do mês seguinte.
- UI: Metas com abas Metas / Espécies / Pesquisa e contador no botão (espécie pronta para liberar ou projeto ao alcance), cadeado e "como liberar" na construção rápida e na compra de animais, conservação e botão Reformar na ficha do prédio, Finanças e fechamento com encargos, manutenção do parque e impostos, ícones novos (calculadora, martelo, nível).
- Save: SCHEMA 14 (migração 13 → 14: prédios com 85%, espécies que o zoo já tem ou que estão a caminho ficam liberadas, pontos de boas-vindas pelo tempo de jogo). Contrato de DLC: campos opcionais `libera` na espécie e `desgaste` no prédio.
- Testes: `tests/v187.test.js` (roda sem o modo de teste); os testes antigos rodam com `ZOO_LIBERA=1` (todas as espécies liberadas). Navegador: `tests/v187_browser.py NOVO VELHO` e capturas `tests/v187_shots.py URL PREFIXO`.


## Espécies novas (1.8.7g)
- Escolhas do usuário: suricato (savana), capivara, panda-vermelho, panda-gigante e tigre (floresta); dificuldade média para liberar (4,2 a 4,7 estrelas, 100 a 180 de pesquisa, 130 a 280 de conservação, licença de R$ 50 a 100 mil) e preço médio (R$ 5.000, 6.500, 8.000, 28.000 e 25.000); gestos: sentinela, relaxar com passarinho, braços para cima, bambu + cambalhota + coçar as costas, afiar as garras. Protótipo aprovado antes.
- Dados em `src/content/base.js`, só com campos do contrato de DLC (`velocidade`, `raio`, `calado`, `fezes`, `vida.gestacao/cresce`, `libera`, `plural`, `genero`) e três campos opcionais novos: `tocaGrupo` (`tocas.js`: 6 suricatos por toca, em 2 fileiras), `vigia` (`animals.js`: de dia um adulto do grupo fica no estado `vigia`) e `chanceFilhote` (`filhotes.js`: panda 0,5). As tabelas das 10 primeiras não mudaram; a meta "Coleção completa" continua com elas (`DEZ` em `core.js`).
- Desenho em `src/render/bichos/novos.js` (variantes M, F, B); esqueletos em `tools/ossos-novos.mjs` → `src/content/modelos/<id>.json` (só `ossos`, `anim` e `estilo.escala`). `forma.js`: `mask` de uma forma pode ser função (listras falhadas do tigre). Peças de gesto num osso escondido (`ESCONDE` em `modelo.js`): `bambu` e `passaro`.
- `anima.js`: `cot` (cotovelo para trás), `rabo` (cauda sobe ao sentar), gestos em pé (`DE_PE`), `cambalhota` (o corpo todo gira), sentinela contínuo no estado `vigia`. Correções da 1.8.7f: `volta` (a pata chega ao chão já na velocidade do chão), o passo usa a velocidade no tamanho do desenho (`/ esc` em `world.js`: filhotes e macaco), sola do macaco, flamingo dobra as pernas e come com a cabeça no chão.
- Save 16. Testes: `tests/v187g.test.js` (aceita SEED), `tests/v187g_browser.py NOVO VELHO`, `tests/v187g_medir.py NOVO VELHO` (`TROCA=1` põe as novas no lugar de 5 antigas), capturas `tests/v187g_proto.py` e `tests/v187g_gestos.py`.

## Animais e equipe (1.8.7f)
- Escolhas do usuário: animações vivas, gestos comuns, gesto da espécie e filhote brincando; diferenças entre indivíduos (tom, padrão, idoso grisalho, marquinhas); estados no corpo (sujo, doente, dormindo, grávida); 4 aparências por função; veículo de captura novo; juba com mechas finas; leão dourado; olhos da equipe um pouco menores; animação melhorada ao máximo. Subgerente continua fora do mapa.
- `src/render/bichos/forma.js` (`Forma`): campo de distância em blocos + "surface nets" com encaixe na superfície, zonas de célula menor (cabeça) e peças em polígonos (olhos com pálpebra, mechas, orelhas, chifres, chapéus). Tudo vira uma malha só, de perto e de longe, gerada no worker e guardada no aparelho (`GENB` em `library.js`; mudar quando o desenho mudar). `pesos.js` acerta os pesos dos ossos (pé firme, manga separada do tronco).
- Espécies: `felinos.js`, `ungulados.js`, `pesados.js`, `primatas.js`, `outros.js`; equipe em `gente.js` + `aparencia.js` (4 pessoas por função, pelo nome e id). `index.js` tem as variantes: M, F, J (leão jovem), B (bebê).
- `pelagem.js`: material Lambert com textura 3D de ruído gerada no jogo (listras, manchas, pelo, pele, poeira, lama, doente, grisalho, molhado, luz da noite). `vivo.js`: sorteio fixo pelo id e estado do corpo.
- `anima.js`: patas por cinemática inversa (a pata fica parada no apoio), molas na cauda, orelhas e tromba, olhar, sono, gestos (`JEITO`, `DURA`). `pessoa.js`: o mesmo para a equipe, com as mãos presas na ferramenta (`ferramentas.js`). Anima só quem aparece na tela; de longe, 1 a cada 2 ou 3 quadros.
- Espécie de DLC (fora de `FORMAS`) continua no caminho antigo: JSON → `sdf.js` → `sdfThree.js` + `animUltra.js`.
- Testes: `tests/v187f.test.js` (usa `tests/v187f_passo.mjs`, que mede o escorregar das patas); navegador: `tests/v187f_browser.py NOVO VELHO`; medição: `tests/v187f_medir.py NOVO VELHO`; capturas: `tests/v187f_estudio.py`, `tests/v187f_galeria.py`; bancada de modelagem: `tests/viewer/bichos.html`.

## Plantas e cenários (1.8.7e)
- `src/render/natureza.js`: texturas pintadas no jogo (camadas), material único com vento, montador `Broto` (tronco em tubo, copa = miolo + cartões de folhas) e as plantas/enfeites, 3 formatos cada, malha de perto, de longe e de sombra.
- `src/render/cercas.js`: peças de 2 m (ferro, muro, viveiro, ilha), portões, mirante, tocas, comedouro, bebedouro, muro da rua, ponto, postes e lixeira; desgaste em 2 estágios (70% e 35%).
- `src/render/cenario.js` (`CenarioView`): tudo entra em lotes de cópias (InstancedMesh); a cada movimento da câmera só o que aparece é copiado, da frente para trás, com troca perto/longe. Também cuida dos enfeites automáticos (sorteio fixo pelo bloco), da cúpula do viveiro, da ponte e da vida (borboletas, vaga-lumes, folhas).
- `src/render/fundo.js`: morros e mata em volta. `src/render/ultra.js`: chão por bioma, calçamento, margens, água do lago, capim em 9 quadros e a luz do céu resumida em 9 números (`CEU`, `luzCeu`), que substitui a leitura do mapa de reflexos nos materiais foscos.
- O jogo roda sempre a 30 quadros por segundo (`main.js`, `frame`).
- Testes: `tests/v187e.test.js`; navegador: `tests/v187e_browser.py NOVO VELHO`; medição em rodízio: `tests/v187e_medir.py NOVO VELHO`; capturas: `tests/v187e_proto.py`.

## Prédios (1.8.7d)
- Escolhas do usuário: tema safári com cor por função; desgaste em 2 estágios; toldos, bandeirinhas, balões, fumaça e balanço (a Economia desliga); sem letreiro piscando; versão única com o portão da rua. Protótipo aprovado (enfeite grande no telhado e luz da noite como estavam).
- `src/render/predios.js`: `Malha` monta cada prédio por código numa malha só, com os atributos `color` e `aux` (camada da textura, luz da noite, vento, brilho). `PREDIOS.<tipo>(m, w, d, cor)` desenha; a frente é +z e `m.det` separa a versão de perto da de longe. Peças prontas: `corpo`, `telhado2`, `telhado4`, `toldo`, `janela`, `porta`, `letreiro`, `lampiao`, `vaso`...
- Textura: uma `DataArrayTexture` com 13 camadas pintadas em canvas (512 px; 256 no Leve): reboco, madeira, telha, pedra, letreiros, adesivos. O alfa é o relevo. Um material por estágio de desgaste (`materialPredio`), com vento, luz da noite e manchas no shader: 1 chamada de desenho por prédio.
- `PrediosView`: troca perto/longe (24 m no Leve, 32 m no Equilibrado, 44 m no Máximo; de perto a sombra usa a malha simples), hora da luz, fumaça e luz quente no chão. Na Economia o tempo do vento para e a fumaça some.
- Desgaste: `estadoDe(f)` (gastos.js) entra na chave de `syncStatic`, então o prédio é redesenhado só quando muda de estágio ou é reformado.
- Banco dos caminhos: mesmo desenho, em malha leve (`partesBancoCaminho`). O portão da rua é `PREDIOS.portao`, colocado por `rua.js`.
- Save igual (SCHEMA 16). Contrato de DLC sem campo novo. Testes: `tests/v187d.test.js`; navegador `tests/v187d_browser.py NOVO VELHO`, medição `tests/v187d_medir.py URL` e capturas `tests/v187d_shots.py`.

## Imprevistos e rádio da equipe (1.8.7c)
- Escolhas do usuário: prêmio e multa conforme a receita do zoo (nota 5 = 1,5 dia de receita, 4 = meio dia, 3 = nada, 2 = −meio dia, 1 = −1 dia; VIP = metade da nota 5); subgerente resolve conforme a habilidade com o app fechado; fuga com sinal antes; alertas viram um rádio da equipe que não pausa o jogo (o tempo só para com a mensagem aberta e volta sozinho ao decidir).
- `src/sim/imprevistos.js`: agenda (1 a cada 4 a 6 dias de jogo, um de cada vez), gripe que passa no recinto (`a.surto`, `a.passa`, `a.imune`) e Quarentena (`a.quar`), animal inquieto (`a.inq`, `MOTIVOS`), visitas (`s.impr.ativo`: aviso 2 h antes, roteiro, critérios, nota, prêmio, reputação por 3 dias) e o sorteio próprio `s.impr.rng`.
- `src/sim/radio.js`: `mensagens(s)` monta a lista a partir de alertas, pedidos e imprevistos; `responder(s, key, k)` executa a resposta. `src/ui/radio.js`: cartão no mapa, botão Rádio, lista, visita e relatório. `ui.parado` = tempo parado (nunca mexe em `s.clock.speed`).
- Fiscal, VIP e crítico são visitantes com `v.esp` (roteiro em `objetivoEspecial`/`chegouEspecial`); com o app fechado `concluirVisita` usa o estado do parque.
- Save 16. Testes: `tests/v187c.test.js`, `tests/v187c_browser.py`, capturas `tests/v187c_shots.py`. Testes de navegador antigos que esperavam a pausa ou os botões "N alertas"/"N pedidos" (v187b_browser.py) valem só até a 1.8.7b.

## Filhotes, doações e resgates (1.8.7b)
- Escolhas do usuário: imprevistos raros (1 a cada ~5 dias de jogo), inspeção com nota + prêmio ou multa, doença que se espalha só no recinto com botão Quarentena, visitante exigente = VIP com pedido e crítico do jornal, Modo Tranquilo com imprevistos mais leves (tudo isso na 1.8.7c); gestação pela espécie, encurtada; pedidos de doação e resgate 1 por semana de jogo; 1.8.7b e 1.8.7c separadas (espécies novas passam para a 1.8.7d).
- `src/sim/filhotes.js`: casal (macho e fêmea adultos, bem-estar médio > 70%), `a.gest` (2 a 8 dias de jogo: `GEST`), no máximo 1 gestação de cada vez por espécie no recinto (2 em grupo de 10+), descanso de 3 gestações; filhote com `a.adulto` (10 a 30 dias: `CRESCE`) em 3 fases (bebê, jovem, adulto; `faseDe`, `escalaIdade`); animais antigos sem `a.adulto` seguem o `S.vida.adulto` de antes. `h.filhotes` (Permitir filhotes) e aviso de recinto lotado. Substitui a reprodução antiga de `dailyAnimals`.
- `src/sim/pedidos.js`: `doarAnimal` (conservação × peso da Lista Vermelha), pedidos a cada 7 dias alternando doação recebida (chega de caminhão por `encomendar`, de graça) e resgate (animal ferido internado na Clínica; na alta vai para o recinto escolhido), validade de 1 dia, subgerente aceita com o app fechado. Escolhas por contador (não usa o sorteio do jogo).
- UI: cartão Família na ficha do animal (gestação, fase, mãe, pai, filhotes), pílulas Bebê/Jovem/Grávida/Resgatado, botão Doar; cartão Filhotes na ficha do recinto com Permitir filhotes; janela de pedido que abre sozinha (pausa com "Pausar em alerta") e botão "N pedidos" no mapa; ícones mamadeira e caixa. Notícias: gestação, filhote, doação, doação recebida, resgate. 2 metas novas.
- Save: SCHEMA 15 (migração 14 → 15: Permitir filhotes ligado em todos os recintos, primeiro pedido em 2 dias). Contrato de DLC: `vida.gestacao` e `vida.cresce` opcionais.
- Testes: `tests/v187b.test.js`; navegador `tests/v187b_browser.py NOVO VELHO`, capturas `tests/v187b_shots.py URL PREFIXO`.
