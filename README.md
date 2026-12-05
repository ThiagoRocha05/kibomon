# KiboMon: A Jornada dos Guardiões

Aventura 2.5D 100% no navegador, no espírito dos clássicos de Game Boy Advance, mas com universo **100% original**.

Você acorda em **Madureira, na Rua Firmino Fragoso**, no Rio de Janeiro, cria seu próprio treinador no **Espelho do Treinador**, ganha seu primeiro parceiro com o **Professor Cedro**, enfrenta seu Rival, coleta as **8 insígnias** viajando pelo Brasil, impede a **Equipe Eclipse** de acordar os Guardiões Lendários e disputa a **Liga dos Campeões no Maracanã**. Depois, o pós-jogo esconde 2 criaturas míticas secretas.

Não é um jogo rápido: é uma **jornada longa, de muitas horas**, com rotas longas, treinadores, grama alta, cavernas e áreas opcionais entre cada cidade. O jogador precisa treinar, capturar e evoluir para avançar. A Liga só é alcançável depois das 8 insígnias, com uma Estrada da Vitória longa e a Elite dos 4.

## O que tem no jogo

- **152 criaturas originais** na KiboDex (#001 a #152), com 3 iniciais, trio lendário, dragão pseudo-lendário, Guardião Supremo #150 e 2 míticos secretos #151 e #152.
- **Sprites procedurais** em pixel art gerados em Canvas (frente, costas e ícone). Nenhuma imagem externa.
- **Mundo 2.5D** em Three.js: casas, laboratório, Centro Kibo, ginásios, pontes, árvores, água e cavernas, com câmera inclinada e personagens em billboard 2D.
- **Parceiro seguidor** estilo Yellow, com balões de humor.
- **Batalhas por turnos** com tabela de efetividade, captura com KiboOrbe, XP, níveis, evoluções (por nível e por Pedras Elementais), itens e dinheiro.
- **Criação de personagem (Espelho do Treinador)**: escolha Menino ou Menina, digite seu nome (com sugestão divertida, até 12 letras), 7 penteados, 8 cores de cabelo, 5 tons de pele, 6 cores de olhos, 6 estilos de roupa e 8 cores de roupa, com prévia em pixel art ao vivo. O visual escolhido vira o sprite do jogador no mapa 2.5D. Dá para trocar depois no Espelho do quarto ou no menu.
- **8 ginásios com puzzles jogáveis de verdade** (não só narrados): empurrar pedras (Rocha), pedras no caminho (Cascata), ordem de interruptores (Relâmpago), espelhos e cores (Prisma), ventilar canos (Tóxica), teletransporte (Psíquica), atravessar a lava (Vulcão) e chão que se move (Terra), com um treinador intermediário antes de cada líder. Puzzles também no mundo: Torre dos Ecos, Usina de Vaz Lobo, Cavernas do Eco e Pedras do Caminho.
- **40 quests** no diário (principais + secundárias, com cadeias, recompensas, entregas, resgates, investigação da Equipe Eclipse, fósseis, itens raros e segredos). Cada cidade tem pelo menos 2 quests secundárias próprias.
- **KiboCubo**: o sistema de armazenamento dos KiboMons. A KiboOrbe captura, o KiboCubo guarda. Equipe ativa de no máximo 6; quando está cheia, o novo parceiro vai automaticamente para o KiboCubo. Acesse no Centro Kibo ou no PC do quarto: 3 caixas, depositar, retirar, trocar e soltar, com nome, nível, tipo e ícone de cada um.
- **Vício e progressão**: % da KiboDex no HUD e no menu, KiboMon Brilhante raro (1 em 32) com brilho e fanfarra, sequência de capturas seguidas e dica "Quase lá!" com o próximo KiboMon da KiboDex.
- **Quests** com diário, recompensas, bicicleta, vara de pescar, fósseis e a Flauta Mágica (ver acima: 40 quests).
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

KiboMon é um universo 100% original criado para este projeto. Não utiliza nomes, criaturas, cidades, golpes ou personagens registrados de nenhuma franquia existente. Os termos do jogo são KiboMon, KiboOrbe, KiboDex e Centro Kibo, com nomes inventados para regiões, líderes, golpes e todas as 152 criaturas.

## As 8 cidades — do Rio ao Brasil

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
