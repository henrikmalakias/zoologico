# Contrato de DLC — Projeto Zoológico (para o Gemini)

Jogo: henrikmalakias/zoologico (Three.js + JavaScript em módulos + Vite, PWA). Versão do jogo: 1.7.2a (núcleo já preparado para DLCs).
Este contrato diz o formato de um pacote de expansão (DLC), o que pode e o que não pode ser tocado, e como entregar. O Claude revisa e integra cada DLC.

## 1. Regra de ouro: só arquivos novos

PODE criar:
- `src/content/dlc/<id>/pack.js` — o pacote (dados). Exporta `export const PACK = { ... }`.
- `src/content/dlc/<id>/zoopedia.js` — fatos reais das espécies novas (opcional, ver seção 6).
- `src/content/dlc/<id>/LEIA.md` — resumo da DLC, lista de ids criados, mecânicas que precisam de núcleo (seção 8) e dúvidas.
- `src/content/modelos/<especie>.json` — modelo realista (gráficos Alto/Ultra) de cada espécie NOVA.
- `tests/dlc_<id>.test.js` — teste da DLC (opcional, recomendado).

NÃO PODE (nem uma linha):
- Editar qualquer arquivo que já existe: `src/content/registry.js`, `src/content/base.js`, `src/sim/*`, `src/render/*`, `src/save/*`, `src/ui/*`, `src/audio/*`, `src/main.js`, `public/*`, `package.json`, testes existentes, modelos existentes.
- Mudar `SCHEMA`, migrações de save ou o formato do save.
- Mudar ou reaproveitar ids do jogo base (leao, savana, ferro, lanchonete, tratador etc.).
- Instalar dependências, baixar imagens/sons/modelos da internet ou copiar assets com licença.
- Mexer na branch `main`: todo push na main publica o jogo na hora para a sobrinha.

Integração (importar o pacote em `src/content/dlc/index.js` — o catálogo vira "Disponível" sozinho —, changelog, número de versão, publicação) = Claude.

## 2. Ids

- `<id>` da DLC = exatamente o id do catálogo: `aquario`, `hoteis`, `pesquisa`, `museu`, `conservacao`, `compras`, `energia`, `noturno`, `fachadas`, `biomas`, `clima`, `obras`.
- Ids de itens: minúsculas, sem acento, `snake_case` (ex.: `urso_polar`, `pinheiro_neve`). Nunca repetir um id que já existe no base (desde a 1.8.7g também `suricato`, `capivara`, `panda_vermelho`, `panda` e `tigre`) nem em outra DLC (o conteúdo é mesclado por id; repetir sobrescreve o base e quebra saves).
- Referências entre itens só podem apontar para ids do base ou da própria DLC.

## 3. Esqueleto do pacote

```js
// src/content/dlc/biomas/pack.js
export const PACK = {
  id: 'biomas', versao: '1.0.0', nome: 'Biomas',
  // NÃO incluir "tempo" (relógio). Só a DLC "noturno" pode, e só com aprovação.
  terrains: {}, biomes: {}, plants: {}, fences: {}, species: {}, facilities: {}, roles: {}, furniture: {},
};
```
Chaves vazias podem ser omitidas. Nenhuma outra chave de topo além das listadas (e as da seção 6).

## 4. Campos por tipo (iguais ao `src/content/base.js`; ler o arquivo como referência)

**terrains** — **DLC não cria terreno novo.** O save guarda o mapa como 1 caractere por bloco, e as letras livres são poucas e disputadas entre DLCs. Se precisar (neve, gelo, cascalho), descrever no LEIA.md (seção 8) e o Claude reserva a letra.

**biomes** `{ nome, terreno:{ g:0.6, d:0.3, s:0.1 }, plantas:[ids] }` — proporções somam 1 e só usam letras do base (g capim, d terra, s areia, m lama, w água, r rocha).

**plants** `{ nome, bioma, custo, alta?:true, tronco, galho, copa, parecido }`
- `alta: true` = árvore sólida (animais não atravessam; macacos sobem). Exige `tronco` (raio do tronco em m), `galho` (altura onde o macaco senta, m) e `copa` (raio dos galhos, m). Sem `alta`, a planta é atravessável.
- `parecido`: id de uma planta do base cujo desenho será reaproveitado (`acacia`, `baoba`, `capim_alto`, `arbusto_seco`, `arvore_floresta`, `arvore_cipo`, `samambaia`, `arbusto`), com `cor` opcional (`'#rrggbb'`) para a folhagem. Desde a 1.8.7e os desenhos são novos (`src/render/natureza.js`, 3 formatos por planta) e os dois campos funcionam igual; sem `parecido` vira um arbusto. O `id` do bioma escolhe os enfeites automáticos e o tom da grama: com `savana` ou `deserto` no id = seco; com `artico`, `neve`, `gelo` ou `polar` = só pedras; os outros = mata.

**fences** `{ nome, altura, resistencia, custo, desgaste, plataforma?, teto?, fosso? }` — só variações das 4 cercas do base. Mecânica de cerca nova = seção 8.

**species** — todos os campos do base, mais os "campos de DLC" (seção 5):
```js
urso_polar: { nome:'Urso-polar', custo:22000, bioma:'artico', dieta:'Carnívoro', espaco:35,
  barreira:{ altura:3, resistencia:8 },
  tracos:{ pula:false, escala:false, forca:9, perigoso:true, nada:true },
  social:{ min:1, max:3 }, plantas:1, agua:6, aguaFunda:3, apelo:10,
  aguaModo:'anfibio', aguaMax:9,              // anfibio | vadeador | evita
  vida:{ adulto:6, velhice:100, max:130 }, cor:'#f2f0ea',
  // campos de DLC (seção 5)
  velocidade:1.3, raio:1.1, calado:1.2, fezes:0.25,
  dimorfismo:false, filtrador:false, banhoMin:0.3, caminhao:true,
  baixo:{ len:2.0, bh:1.0, bw:0.9, legH:0.7, legR:0.17, neck:[0.4,0.6], head:0.35, headLen:1.3, tail:0.15, color:'#f2f0ea', dark:'#d9d4c8' },
  voz:{ dur:1.8, f0:110, f1:80, formantes:[[400,6,1],[900,6,0.5]], sopro:0.5, peak:0.2, ataque:0.08 },
  pelo:{ len:0.03, den:260 },                 // null = sem pelo em camadas no Ultra
  pele:0,                                     // rugas da pele no Ultra (0 = nada; elefante 0.3)
},
```
- `vida.gestacao` e `vida.cresce` (opcionais, desde a 1.8.7b): dias de jogo da gestação e do crescimento do filhote até adulto. Sem eles: gestação ≈ 0,6 × `vida.adulto` (2 a 8 dias) e crescimento ≈ 2,5 × `vida.adulto` (10 a 30 dias). Casal, filhotes, doações e resgates funcionam sozinhos para qualquer espécie liberada.
- `tocaGrupo` (opcional, desde a 1.8.7g): quantos animais da espécie dividem a mesma toca (sem o campo: 2, ou 1 para os muito grandes e altos). `vigia: true` (opcional, desde a 1.8.7g): de dia, um adulto do grupo fica de sentinela, em pé (o suricato usa). `chanceFilhote` (opcional, desde a 1.8.7g): multiplica a chance de gestação (1 = normal; o panda-gigante usa 0,5). `plural` e `genero: 'f'` acertam os textos ("das capivaras"). As 5 espécies da 1.8.7g são do jogo base, mas usam só campos deste contrato: servem de exemplo completo em `src/content/base.js`.
- `contagio` (opcional, desde a 1.8.7c): facilidade de pegar a gripe que passa no recinto (1 = normal, 0 = não pega). Sem o campo vale 1. Quarentena, animal inquieto, inspeção, VIP, crítico e rádio funcionam sozinhos com qualquer espécie e instalação.
- `libera` (opcional, desde a 1.8.7): `{ est, pesq, cons, lic }` — a espécie começa trancada e abre com estrelas de reputação (`est`), pontos de pesquisa gastos (`pesq`), pontos de conservação acumulados (`cons`) e licença paga uma vez (`lic`, em R$). Todos opcionais. Sem `libera`, a espécie da DLC já vem liberada. Pontos de conservação por dia saem do `status` da Zoopédia da espécie (Lista Vermelha); sem status, use o campo opcional `conservacao` (pontos por animal bem cuidado por dia, 0 a 0,5).
- Escalas: `espaco` em blocos (1 bloco = 2 x 2 m) por animal; `apelo` 1–10; `forca` 1–10; idades em dias de jogo (1 dia = 1 hora real).
- Equilíbrio: custo e apelo coerentes com o base (o rinoceronte custa 18000 com apelo 10; o flamingo 1200 com apelo 6).
- `bioma` precisa existir (base ou a própria DLC).

**facilities** `{ nome, w, h, custo, cor, manut, venda?, custoVenda?, parecido, comportamento, obraMin? }`
- `obraMin` (opcional, desde a 1.8.3): minutos reais de obra. Sem ele a duração sai do custo (3 a 12 min; abaixo de R$ 1.000 fica instantâneo). Recintos, tocas e ampliações calculam a duração sozinhos (pelo tamanho), sem campo novo.
- `vagas` e `atende` (opcionais, desde a 1.8.6, para `comida`, `compras` e `banheiro`): quantos visitantes são atendidos ao mesmo tempo e quantos minutos de jogo leva cada atendimento. Sem eles valem os do base (lanchonete 3 e 6 min, banheiro 4 e 3 min, loja 4 e 5 min). Com mais gente que isso, forma-se fila na porta. Nada mais muda para as DLCs: rede social, jornal, emojis e o jeito dos animais funcionam sozinhos com qualquer espécie e instalação.
- `desgaste` (opcional, desde a 1.8.7): `0` = o prédio não envelhece; `1` = envelhece como os do base. Sem ele, envelhece se custar R$ 1.000 ou mais. Prédio velho incomoda os visitantes e pode ser reformado (30% do preço, obra curta); nada mais a fazer na DLC.
- `parecido`: id de instalação do base cujo desenho será reaproveitado (`lanchonete`, `banheiro`, `banheiro_familiar`, `loja`, `mesas`, `playground`, `banco`, `placa`, `centro`, `clinica`, `estacionamento`). Desde a 1.8.7d os desenhos são novos (`src/render/predios.js`) e o campo funciona igual: o telhado, o toldo e as portas usam a `cor` da instalação da DLC, o desenho se ajusta a `w` e `h`, e as luzes da noite, o vento e o desgaste funcionam sozinhos. Sem `parecido`, a instalação vira um quiosque simples na `cor` dela.
- `comportamento`: `comida` (como lanchonete, usa `venda`/`custoVenda` dela) | `compras` (como loja) | `banheiro` | `lazer` (como playground) | `mesas` | `descanso` (como banco) | `clinica` (desde a 1.7.2c: interna os casos graves; use `vagas`, padrão 2). Sem `comportamento` = só decoração.

**roles** `{ nome, salario, cor }` — só função que repete o trabalho de uma do base. Profissão com trabalho novo = seção 8.

**furniture** `{ nome, custo, base, padrao }` — mobiliário de caminho.

## 5. Campos de DLC (exigidos em toda espécie nova)

O núcleo (desde a 1.7.2a) lê estes campos do pacote; sem eles a espécie nova anda, colide, boia e soa errado. O Gemini só preenche.

| Campo | O que é | Referência no base |
|---|---|---|
| `velocidade` | m/s andando | leão 1.6, elefante 1.1, tartaruga 0.25 |
| `raio` | raio do corpo (m), colisão | leão 0.8, elefante 1.4, macaco 0.35 |
| `calado` | quanto do corpo afunda ao boiar (m) | hipopótamo 1.0, elefante 1.95 |
| `fezes` | sujeira por dia | elefante 0.35, flamingo 0.08 |
| `baixo` | medidas do modelo low-poly (gráfico Baixo) | `DEF` em `src/render/models.js` |
| `voz` | parâmetros da voz sintetizada | `src/audio/sound.js` (função `voz`) |
| `pelo` | pelo em camadas no Ultra ou `null` | `FUR` em `src/render/ultra.js` |
| `pele` | rugas da pele no Ultra (0–0.35) | `SKIN` em `src/render/ultra.js` |

Opcionais: `dimorfismo: true` (macho e fêmea com modelo diferente; o JSON precisa de variantes `M` e `F`), `filtrador: true` (come filtrando na água rasa, como o flamingo), `banhoMin` (profundidade mínima do banho, m), `caminhao: true` (captura com caminhão; sem o campo, vale `raio >= 0.9`).
Desde a 1.7.2b (vida selvagem), também opcionais: `perigo` (0 a 5, modo selvagem; desde a 1.7.2c vale para os funcionários: a partir de 3 o animal é recolhido na toca ou sedado antes dos serviços e pode atacar quem entra; abaixo de 3 se afasta da equipe; sem o campo vale 3 se `tracos.perigoso`, senão 0; leão 4, elefante 3, zebra 1, flamingo 0), `rotina: { acorda, dorme, janelas: [[início, fim, atividade]], dormeEm, descanso }` (horas do jogo; atividade `pastar | descanso | banho | social | filtrar`; `dormeEm` `toca | arvore | agua`; `descanso` `deitado | empe | umaperna`; sem o campo a espécie dorme das 20 h às 6 h, como antes), `poeira: true` (toma banho de poeira na janela `banho`) e `alto: true` (tocas do habitat ficam mais altas, como para a girafa). Tocas (`estruturas`) são mecânica do núcleo: DLC não cria estrutura nova.
`baixo`: medidas iguais ao `DEF` de `models.js`, mais `dark` (cor escura), `tex: 'listras' | 'manchas'` e `ave: true` (usa o corpo de ave do flamingo).

## 6. Zoopédia e modelos

- `zoopedia.js`: `export const ZOOPEDIA = { urso_polar: { cientifico:'Ursus maritimus', status:'Vulnerável', curiosidades:['...', '...', '...'] } }`. Fatos reais, 3 curiosidades, status da IUCN.
- Modelo `src/content/modelos/<especie>.json`: copiar o modelo existente mais parecido e ajustar. Quadrúpede: `zebra`, `leao`, `elefante`, `hipopotamo`, `gorila`; ave: `flamingo`. Manter `tipo` e os **nomes dos ossos** (as animações dependem deles); mudar posições, raios, `cores` e `padrao` (`listras` | `manchas` | nenhum). `id` igual ao nome do arquivo, `versao: 1`, `aspereza` (0.7–0.95; pele grossa 0.95, pelo 0.86). JSON válido, sem comentários. Sem o JSON, a espécie usa o modelo `baixo` também no Alto/Ultra.
- Gráfico Ultra (desde a 1.8.2): o JSON pode ter o bloco opcional `ultra` com `celula`, `ossos` (mesmos nomes do Alto), `formas`, `extras`, `cores` e `camadas`. O jeito mais seguro é copiar o bloco `ultra` inteiro da espécie mais parecida e ajustar só `cores` (cores realistas, não saturadas: base, `dorso`, `ventre`, `sujeira`, `casco`, `unha`...) e, se precisar, posições e raios. Formas com `"op": "sub"` cavam (vincos, narinas). `camadas`: `{ "dorso": { "forca": 0.3 }, "sujeira": { "altura": 0.3, "forca": 0.45 }, "variacao": 0.07 }` (opcional `manchas` de lama). Sem o bloco, o Ultra gera sozinho a partir das formas do Alto: tira o ruído, marca as juntas das pernas, alarga o casco e aplica dorso mais escuro, poeira nas pernas e variação de tom. Nunca mudar o Alto por causa do Ultra.
- Animação do Ultra (desde a 1.8.4): nenhum campo novo. A espécie de DLC anda com passo, trote e galope padrão (`PADRAO` em `src/render/animUltra.js`), usando os ossos `pernaFE/FD/TE/TD 1–3`, `quadril`, `coluna`, `peito`, `pescoco`, `pescoco2`, `cabeca` e `cauda1–3` (os mesmos do Alto). Para um jeito próprio de andar, o Claude acrescenta a espécie em `SP` no núcleo (não é campo do pacote).
- Desde a 1.8.7f, as 10 espécies do jogo base e a equipe são desenhadas por código em `src/render/bichos/` (não usam mais as `formas` do JSON, só `ossos` e `anim`). Espécie de DLC continua funcionando pelo JSON do mesmo jeito, com ou sem os blocos `ultra` e `estilo`. Quem quiser o desenho novo numa DLC cria a função da espécie e registra em `FORMAS` e `variantes` (`src/render/bichos/index.js`), mantendo o JSON com o bloco `ultra.ossos`. Desde a 1.8.7g são 15 espécies assim; `tools/ossos-novos.mjs` e `src/render/bichos/novos.js` mostram o caminho completo (JSON só com `ossos` e `anim`).
- Gráfico único (desde a 1.8.4b): Baixo/Alto/Ultra viraram um gráfico só com 3 perfis (Leve/Equilibrado/Máximo), todos com a malha do bloco `ultra` (ou a gerada sozinha sem ele) no estilo novo: cabeça 15% maior, olhos 30% maiores com brilho, pernas 8% mais grossas, cor viva e luz de borda. Campo opcional `estilo` no JSON do modelo para trocar esses números: `{ "cabeca": 1.15, "olho": 1.3, "perna": 1.08, "escala": 1 }` (`escala` = tamanho só no desenho, ex.: macaco 1.4). Sem o campo, vale o padrão. As cores do bloco `ultra` podem ser as naturais do animal (o jogo já deixa mais vivas). Nenhum campo obrigatório novo; o modelo `baixo` (`models.js`) continua só como reserva enquanto a malha é gerada e para espécie sem JSON.

## 7. Save e desinstalação

- Instalar = `state.packs[id] = versao`. Desinstalar = os itens da DLC ficam no save e ficam inativos; voltam ao reinstalar (biomas e cercas continuam conhecidos para os habitats prontos não quebrarem). Por isso a DLC não pode exigir migração nem campo novo no save.
- Exemplo pronto de pacote mínimo funcionando: `tests/v1721.test.js` (DLC "teste" com urso, pinheiro e quiosque).
- Nada de `localStorage`, IndexedDB ou rede dentro da DLC.

## 8. O que NÃO cabe numa DLC só de dados (vai para o LEIA.md)

Mecânicas novas precisam de núcleo e são feitas pelo Claude: estoque/compras, energia elétrica, hóspedes que dormem no parque, pontos de pesquisa, clima, domos com HDRI 360°, terreno novo, cerca com regra nova, profissão com tarefa nova, animações novas, telas novas.
Para cada uma, escrever no LEIA.md: o que o jogador vê, regras e números, o que fica no save, como desliga no Modo Tranquilo. Sem código.

## 9. Textos

Português do Brasil, para 13+ anos, frases curtas. Sem violência gráfica. Modo Tranquilo: sem mortes e sem fugas.

## 10. Entrega

1. Branch `dlc/<id>` no GitHub (nunca `main`). Se não der para fazer push, subir os arquivos na pasta do Drive `Zoo_Tycoon/DLCs_Gemini/<id>/` com a mesma estrutura de pastas.
2. Antes de entregar, conferir:
   - `node -e "import('./src/content/dlc/<id>/pack.js').then(m=>console.log(Object.keys(m.PACK)))"` roda sem erro;
   - nenhum id repetido com o base; toda referência (bioma, plantas, parecido) existe;
   - todo `.json` abre com `JSON.parse`;
   - `git diff --stat main` mostra só arquivos novos;
   - `npm test` passa.
3. No LEIA.md: lista de ids, pendências da seção 8, dúvidas para o Henrique.

## Prompt para colar no Gemini

> Leia o arquivo contrato-dlc.md (anexo) e o `src/content/base.js` do repositório henrikmalakias/zoologico. Crie a DLC `<id>` seguindo o contrato à risca: só arquivos novos, branch `dlc/<id>`, nunca a main. Conteúdo desejado: <descrever>. Se algo exigir mudar o núcleo, não implemente: descreva no LEIA.md. Ao terminar, rode a checagem da seção 10 e me mostre o resultado.
