# KiboMon: A Jornada dos Guardiões

Aventura 2.5D 100% no navegador, no espírito dos clássicos de Game Boy Advance, mas com universo **100% original**.

Você acorda em **Madureira, na Rua Firmino Fragoso**, no Rio de Janeiro, cria seu próprio treinador no **Espelho do Treinador**, ganha seu primeiro parceiro com o **Professor Cedro**, enfrenta seu Rival, coleta as **8 insígnias** viajando pelo Brasil, impede a **Equipe Eclipse** de acordar os Guardiões Lendários e disputa a **Liga dos Campeões no Maracanã**. Vencida a Liga, a **Região 2** se abre com mais 8 ginásios, uma segunda liga (a Liga Suprema, no Pão de Açúcar) e o restante da KiboDex.

São 16 ginásios e 2 ligas, com rotas de grama alta entre as cidades. O avanço é travado por insígnias: a porta sul de cada cidade só abre depois de vencer o ginásio dela, a Estrada da Vitória exige 8 insígnias, a Região 2 exige o Campeão e a Estrada Suprema exige as 16.

## O que tem no jogo

- **251 criaturas originais** na KiboDex (#001 a #251). A Região 1 vai até #152 (3 iniciais, trio lendário, dragão pseudo-lendário, Guardião Supremo #150 e 2 míticos #151 e #152). A Região 2 soma #153 a #251, com novos iniciais de estágio, um segundo trio lendário (#245 a #247), uma nova linha pseudo-lendária (#248 a #250) e o mítico Cruzeiro (#251). Todas podem ser obtidas jogando: nas grama das rotas, por evolução, nos iniciais ou na busca dos míticos. Um validador (`npm run validate`) confere isso.
- **Sprites procedurais** em pixel art gerados em Canvas (frente, costas e ícone). Nenhuma imagem externa.
- **Mundo 2.5D** em Three.js: casas, laboratório, Centro Kibo, ginásios, pontes, árvores, água e cavernas, com câmera inclinada e personagens em billboard 2D.
- **Parceiro seguidor** estilo Yellow, com balões de humor.
- **Batalhas por turnos** com tabela de efetividade, captura com KiboOrbe, XP, níveis, evoluções (por nível e por Pedras Elementais), itens e dinheiro.
- **Criação de personagem (Espelho do Treinador)**: escolha Menino ou Menina, digite seu nome (com sugestão divertida, até 12 letras), 7 penteados, 8 cores de cabelo, 5 tons de pele, 6 cores de olhos, 6 estilos de roupa e 8 cores de roupa, com prévia em pixel art ao vivo. O visual escolhido vira o sprite do jogador no mapa 2.5D. Dá para trocar depois no Espelho do quarto ou no menu.
- **16 ginásios com puzzles jogáveis**. Os 8 da Região 1: empurrar pedras (Rocha), pedras no caminho (Cascata), ordem de interruptores (Relâmpago), espelhos e cores (Prisma), ventilar canos (Tóxica), teletransporte (Psíquica), atravessar a lava (Vulcão) e chão que se move (Terra). Os 8 da Região 2 têm puzzles próprios (vagalumes, correntes de vento, troncos no pântano, lamparinas, toque do berimbau, esteira, cristais e as cinco luzes), todos com um treinador intermediário antes do líder. Puzzles também no mundo: Torre dos Ecos, Usina de Vaz Lobo, Cavernas do Eco e Pedras do Caminho.
- **45 quests** no diário. As da Região 1 têm cadeias, entregas, resgates e a investigação da Equipe Eclipse; as 5 novas da Região 2 acompanham os marcos (ginásios, liga e míticos) e são concluídas automaticamente.
- **KiboCubo**: o sistema de armazenamento dos KiboMons. A KiboOrbe captura, o KiboCubo guarda. Equipe ativa de no máximo 6; quando está cheia, o novo parceiro vai automaticamente para o KiboCubo. Acesse no Centro Kibo ou no PC do quarto: 3 caixas, depositar, retirar, trocar e soltar, com nome, nível, tipo e ícone de cada um.
- **Vício e progressão**: % da KiboDex no HUD e no menu, KiboMon Brilhante raro (1 em 32) com brilho e fanfarra, sequência de capturas seguidas e dica "Quase lá!" com o próximo KiboMon da KiboDex.
- **Quests** com diário, recompensas, bicicleta, vara de pescar, fósseis e a Flauta Mágica (ver acima: 45 quests).
- **Modo Guiado para crianças**: seta luminosa no chão, banner de objetivo narrado e dicas em batalha (golpe super eficaz em verde, hora de capturar, hora de usar Poção).
- **Narração em pt-BR** via Web Speech API, com botão "Narração: LIGADA / DESLIGADA" na tela e no menu, e legendas visuais como fallback.
- **Trilha e efeitos** sintetizados via Web Audio API, com controle de volume.
- **Save automático e manual** em `localStorage`, com exportar/importar save em `.json`.

## Controles

- **WASD / Setas**: andar
- **Z / Enter**: confirmar / falar / interagir
- **X / Esc**: cancelar / abrir o menu
- **M**: menu
- **Celular/tablet**: controles virtuais na tela (D-pad + botões A/B)

## Como rodar localmente

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (geralmente http://localhost:5173).

Para gerar a versão de produção:

```bash
npm run build
```

## Deploy automático

A cada push na branch `main`, o workflow `.github/workflows/deploy.yml` roda `npm install`, `npm run build` e publica a pasta `dist` no GitHub Pages.

No repositório, ative em **Settings → Pages → Build and deployment → GitHub Actions**.

## Nota de originalidade

KiboMon é um universo 100% original criado para este projeto. Não utiliza nomes, criaturas, cidades, golpes ou personagens registrados de nenhuma franquia existente. Os termos do jogo são KiboMon, KiboOrbe, KiboDex e Centro Kibo, com nomes inventados para regiões, líderes, golpes e todas as 251 criaturas.

## Região 1: as 8 cidades, do Rio ao Brasil

| # | Cidade | Região de referência | Ginásio / Líder |
|---|--------|----------------------|-----------------|
| 1 | Cascadura — Cidade Pedra | Madureira / Rio (RJ) | Rocha — Rui Pedregulho |
| 2 | Parque Madureira — Cidade Cascata | Madureira / Rio (RJ) | Água — Marina Cascata |
| 3 | Estação Madureira — Cidade Relâmpago | Madureira / Rio (RJ) | Elétrico — Faísca Volt |
| 4 | Mercadão de Madureira — Cidade Prisma | Madureira / Rio (RJ) | Planta — Íris do Mercadão |
| 5 | Cidade Vapor | São Paulo (SP) | Venenoso — Vera Vapor |
| 6 | Cidade do Ouro | Minas Gerais (MG) | Psíquico — Sábio Onírico do Ouro |
| 7 | Cidade Brasa do Sertão | Nordeste | Fogo — Brasa do Sertão |
| 8 | Cidade do Pampa | Rio Grande do Sul (RS) | Terra — Gaia do Pampa |

O ponto inicial é a **Rua Firmino Fragoso, em Madureira (RJ)**, com referências estilizadas a Madureira Shopping, Oswaldo Cruz, Méier, Parque Madureira, Mercadão de Madureira e Estação de Madureira. A Liga fica no **Maracanã**.

## Região 2: 8 cidades e a Liga Suprema

| # | Cidade | Ginásio / Líder |
|---|--------|-----------------|
| 9 | Floresta Verde (Amazônia, AM) | Inseto, Dona Mata |
| 10 | Cidade das Nuvens (Brasília, DF) | Voador, Aviador Cirrus |
| 11 | Pantanal Dourado (MS) | Normal, Dona Pantaneira |
| 12 | Cidade das Lendas (Paraty, RJ) | Fantasma, Mãe Assombra |
| 13 | Cidade da Capoeira (Salvador, BA) | Lutador, Mestre Berimbau |
| 14 | Cidade do Aço (Volta Redonda, RJ) | Metálico, Capitão Forja |
| 15 | Neblina (Campos do Jordão, SP) | Gelo, Frida Geada |
| 16 | Cidade das Cataratas (Foz do Iguaçu, PR) | Dragão, Mestre Iguaçu |

Depois dos 16 ginásios vem a Elite dos 4 da Liga Suprema e a Campeã Dandara.

## Limitações conhecidas

- As cidades e rotas da Região 2 são geradas por código a partir de uma semente fixa, com paleta própria por bioma. Os mapas da Região 1 são desenhados à mão e têm mais detalhe.
- Não há treinadores de rota na Região 2, só encontros selvagens, ginásios e a liga.
- O equilíbrio dos níveis e das batalhas da Região 2 não foi testado com jogadores. Espere ajustes.
- Boa parte das missões novas é de acompanhamento automático, sem diálogos próprios.

## Testes

`npm run validate` confere mapas, portas, travas, ginásios e a obtenção de toda a KiboDex.
