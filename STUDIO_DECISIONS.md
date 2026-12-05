# STUDIO_DECISIONS.md — KiboMon: A Jornada dos Guardiões

Decisões da gerência de 5 do estúdio KiboMon. Thiago aprovou todas as mudanças. Objetivo: nota 10/10, jogo incrível que abre rápido no navegador.

## D1 — Sem Unreal Engine (decisão do Thiago, 05/12/2026)
- **Quem propôs/decidiu:** Thiago. Avaliado pelo Diretor Técnico.
- **Decisão:** Não usar Unreal Engine. Usar o máximo de recurso que dá para rodar num browser.
- **Por quê:** Unreal Web exige build gigante, Pixel Streaming com servidor e custo, e reconstruir o jogo do zero, perdendo 152 criaturas, 8 ginásios, 40 quests, 12 puzzles, KiboCubo e saves. O objetivo é um jogo que abre rápido no navegador, grátis, no GitHub Pages, leve no celular e no tablet.
- **Impacto:** Seguir com Three.js + WebGL2 no navegador, extraindo o máximo dele (ver D2).

## D2 — Máximo do navegador, sem pesar (decisão da gerência, 05/12/2026)
- **Quem propôs:** Diretor Técnico, Diretora de Arte, Diretor de Game Design.
- **Decisão:** Usar WebGL2, shaders, iluminação e sombras avançadas, pós-processamento leve, partículas, texturas procedurais ricas, céu dinâmico, água e grama animadas, efeitos de batalha, tudo no Three.js.
- **Limite adotado para não pesar:** bundle inicial pequeno com loading imediato, título antes do 3D, cache, texturas geradas uma vez e reutilizadas, sem assets externos, FPS jogável no Galaxy Tab A. Não pode virar pesado nem travar.
- **Impacto:** Overhaul gráfico segue nessa direção, não em migração de motor.

## D3 — Alvo visual: top-down 2D detalhado + 2.5D com volume (referências do Thiago)
- **Quem propôs:** Thiago (referências), Diretora de Arte.
- **Decisão:** Mirar a colagem top-down 2D pixel art (grama detalhada, caminho de pedra, cerca, prédio de telhado verde, água com onda, árvore densa, batalha com caixa de diálogo) e as imagens 2.5D (mundo com profundidade, prédios e árvores com volume, sombras, câmera inclinada).
- **Por quê:** É o visual que o Thiago mostrou como bonito, e combina com o motor 2.5D atual.
- **Impacto:** Tiles detalhados como na colagem, volume e sombra como nas imagens 2.5D, sempre com criaturas, nomes e mundo originais de Madureira. Sem copiar nomes, personagens ou criaturas de outra franquia.

## D4 — Batalha como arena 3D (referência do Thiago)
- **Quem propôs:** Thiago (imagem da arena), Diretora de UI/UX.
- **Decisão:** Batalha em arena 3D na floresta, criaturas pixel art grandes com sombra no chão, HP flutuante com nome e nível, 4 botões grandes em 2x2 em pt-BR (Lutar, Equipe, Itens, Fugir), Capturar em destaque quando o HP inimigo está abaixo de 35%.
- **Impacto:** Redesenho da tela de batalha em `src/ui/ui.ts` (`UI.renderBattle`) e `src/game.ts`.

## D5 — Menu redesenhado do zero, não formulário (prioridade nº 1)
- **Quem propôs:** Diretora de UI/UX (nota atual do menu: 4,0/10).
- **Decisão:** Menu em shell com 5 abas (Jornada, Equipe, KiboDex, KiboCubo, Ajustes), no máximo 2 toques para qualquer ação importante, botões grandes para criança e tablet (mínimo 48 px, primário 64 px), título com cartão de save, criação de personagem em 3 passos, KiboDex e KiboCubo em grade com busca.
- **Impacto:** Maior mudança de código da v4, em `src/ui/ui.ts`, `src/ui/creator.ts` e `src/game.ts` (`Game.openMenu`).

## D6 — Fim da tela branca de 15 segundos (prioridade técnica nº 1)
- **Quem propôs:** Diretor Técnico (nota atual: 4/10).
- **Decisão:** Splash de loading inline no `index.html` (menos de 300 ms), título primeiro e 3D depois (lazy load do Three.js), imports nomeados do Three.js, cache dos assets, correção de `tex()` e `dispose()` no renderer, áudio só após gesto.
- **Impacto:** Título em menos de 1,5 s, bundle inicial menor, segunda visita instantânea.

## D7 — Corrigir a lógica antes de vestir o visual (decisão da QA)
- **Quem propôs:** Produtora / QA (nota atual: 5,5/10, 24 bugs/riscos B01–B24).
- **Decisão:** Corrigir antes do polimento final: mapas das 6 cidades-ginásio que faltam, batalha com equipe do líder e troca de parceiro, fechar o farm infinito de Poção e KiboOrbe no PC, criar pausa e volta em todas as telas, validar o save e o teto do KiboCubo.
- **Por quê:** Maquiar uma luta de uma criatura só ou ginásios no mesmo mapa não chega a 10/10.
- **Impacto:** Mudanças em `src/world/maps.ts`, `src/game.ts`, `src/ui/ui.ts`, `src/engine/save.ts` e `src/engine/state.ts`.

## D8 — Só libera quando a QA disser 10/10
- **Quem propôs:** Thiago ("ainda tem muito que melhorar"), Produtora / QA.
- **Decisão:** Não parar na v3. A v3 foi testada ao vivo pelo Thiago (treinador "Kibo", andou por Madureira, Rua Firmino Fragoso, sem erro visível, título novo com 3 mascotes estável) e ainda falta muito. Só liberar a próxima versão quando a QA aprovar nos 10 critérios objetivos.
- **Impacto:** Ciclo de polimento continua até a aprovação da QA.

## D9 — Fluidez acima de tudo (exigência do Thiago, 05/12/2026)
- **Quem propôs:** Thiago ("Jogo fluido, movimento dos controles fluido").
- **Decisão:** Fluidez é prioridade acima de qualquer efeito visual. Movimento do treinador suave, sem passo travado, câmera que segue com lerp sem tremor, controles WASD/setas e toque responsivos, sem atraso de input, animação de andar com bob e troca de sprite, meta de 60fps.
- **Regra de corte:** Se algum efeito pesar (sombra, partícula, pós-processamento), a QA corta ou otimiza o efeito, nunca a fluidez. Testar no celular e no tablet, com toque e com teclado.
- **Impacto:** Todo efeito novo precisa passar no teste de FPS antes de entrar; o que derrubar frame sai.

## D10 — Fechar a diferença para o Luzaria, de verdade (exigência do Thiago, 05/12/2026)
- **Quem propôs:** Thiago ("Mas o gráfico tem que melhorar, o Luzaria tá com gráficos melhores"). Ele viu a v3 no ar e ainda acha o Luzaria melhor.
- **Decisão:** Comparação lado a lado KiboMon x Luzaria, item por item (detalhe por tile, textura do chão, árvores, casas, água, personagens, cores, sombra e profundidade), e correções com prioridade máxima, usando o máximo do navegador e mantendo o jogo fluido. O padrão é o Luzaria, ou melhor. Não basta melhorar um pouco.
- **Impacto:** Correções de arte virão como v5, após a v4, com base na comparação em `studio/arte-comparacao-luzaria.md`.

## Notas atuais da gerência (05/12/2026)
- Técnico: 4/10 — Performance e carregamento.
- UI/UX e Menu: 4,0/10 — Menu, telas e batalha.
- QA geral: 5,5/10 — Qualidade geral, 2 de 10 critérios aprovados.
- Arte e Game Design: propostas em andamento.
- Meta: 10/10 em todas as áreas, com teste ao vivo no aparelho do Thiago.

## V4 — Resultado (05/12/2026, 22:00)
- Build local verificado pelo coordenador: limpo, 2,15 s. HEAD remoto: 7f6e87cde5e3da4b5ef81c735cfd364595950c12.
- Fluidez: fim do passo travado de 170 ms, movimento contínuo 4,6 tiles/s, câmera com lerp, buffer de input 150 ms, bob ao andar. Autoavaliação do implementador: 8/10.
- Batalha: time inteiro do líder/Elite/Campeão, troca de parceiro (gasta o turno), velocidade decide a ordem, Poção consome o turno, derrota no Centro Kibo mais próximo, arena com HP em balão e 4 botões grandes em pt-BR. Autoavaliação: 7,5/10.
- Fim do farm do PC (uma vez por save), validação do save com backup, teto do KiboCubo 36 avisado.
- Visual v4: barriga na rampa (fim do branco chapado), silhueta por tipo, chão mais detalhado, 3 variantes de árvore, grama alta variada, câmera mais de cima (FOV 50), vinheta de diorama.
- Não feito na v4 (fica para v5): 6 mapas/biomas novos, sprites 32x32, arena 3D no renderer, água com espuma/reflexo, XP compartilhado, golpes de status, code-splitting do Three.js.

## Comparação KiboMon x Luzaria (05/12/2026, studio/arte-comparacao-luzaria.md)
- KiboMon v3: 6,0/10. Luzaria: 8,5/10. Diagnóstico central: o KiboMon copiou as cores do Luzaria (paletas idênticas), mas não o acabamento. Luzaria desenha cada tile de 16px pixel a pixel, com ruído em coordenadas de mundo e oclusão nas bordas. KiboMon estica textura 128x128 repetida a cada 4 tiles.
- Top 5 para a v5: 1) chão sem repetição, variação por tile e oclusão; 2) árvores com copa em cachos e 8 variantes; 3) casas com telhado de duas águas e janelas com moldura; 4) água contínua com espuma e reflexo; 5) personagens com 4 direções e 3 quadros de caminhada.
- Para empatar (8,5): os 5 itens acima. Para passar (9,0+): luz dinâmica por hora, sombras longas, copas com volume real e água com reflexo do céu, coisas que só o 3D dá.

## D11 — Alvo oficial da v5: estilo Diamond DS (decisão do Thiago, 05/12/2026)
- **Quem propôs/decidiu:** Thiago: "Quero assim com essas imagens do diamond".
- **Decisão:** O alvo visual e de gameplay da v5 é o estilo Diamond no DS, das 3 imagens e do vídeo que ele mandou: rotas top-down detalhadas, árvores em cachos, cerca branca, caminho de pedra/areia, placa, banner verde de rota com seta e nome da cidade, batalha com golpes mostrando tipo, nome e PP, e o começo do jogo saindo de casa com aquele ritmo.
- **Por quê:** É o visual que o Thiago mostrou como bonito e é a direção oficial da v5.
- **Impacto:** Aplicado com criaturas, cidades e nomes originais de Madureira, sem copiar nomes, personagens, criaturas ou diálogos de outra franquia.
- **Como cada imagem foi aplicada (v5):**
  - Referência 1 (rota top-down, Rt. 222, banner verde): mapas redesenhados em `src/world/maps.ts` com caminho de pedra (`p`), cerca branca (`f`), placa (`S`) e árvores densas; renderer em `src/engine/renderer.ts` desenha caminho, cerca e placa em 3D; `UI.showRouteBanner` mostra o banner verde com seta e "de onde → para onde" ao trocar de mapa; `ROUTE_INFO` guarda o texto de cada placa.
  - Referência 2 (rota pequena de areia, placa no centro): Rota do Parque (`rota-1`) redesenhada como rota de areia (`s`) com caminho central, placa ao lado do caminho e árvores densas em volta; textura de areia nova em `src/engine/palette.ts` (`sandTexture`).
  - Referência 3 (batalha DS, 4 golpes com tipo, nome e PP, Cancel): `maxPP` em `src/data/moves.ts` (golpe forte tem pouco PP, fraco tem muito); PP por batalha em `src/game.ts` (`battlePP`, decrementa ao usar, bloqueia com 0 PP, reinicia ao trocar de parceiro); tela de golpes em `src/ui/ui.ts` com pergunta "O que {parceiro} vai fazer?", botões 2x2 com chip de tipo colorido, nome e "PP x/y", e botão Cancelar; painéis de HP estilo DS (branco, borda preta, nome + Nv., barra com etiqueta HP).
  - Chão sem repetição (diagnóstico da comparação com o Luzaria): `groundTextureWorld` em `src/engine/palette.ts` gera a textura do mapa inteiro em coordenadas de mundo; renderer usa ela com repeat 1 em vez da textura 128x128 repetida.

## D12 — Ritmo de abertura "saindo de casa" (vídeo de referência, 05/12/2026)
- **Vídeo:** "Pokemon Diamond Version Nintendo DS Gameplay - Heading out" (https://youtu.be/naTHkAKLAqU). Abertura: apresentação do professor, explorar a casa, falar com a mãe, ver TV, salvar e sair para a rota — cada momento no seu tempo, sem pressa, câmera top-down acompanhando o personagem.
- **Decisão:** Aplicar esse ritmo ao começo do KiboMon em Madureira, Rua Firmino Fragoso, com diálogos, personagens e nomes originais.
- **Impacto (v5, `src/game.ts`):** a primeira saída do quarto não é instantânea — há o momento da escada e da despedida da mãe (`flags.leftHome`, diálogo em 3 falas) antes de pisar na rua; ao chegar à vila pela primeira vez, a câmera desce do céu até o jogador (`renderer.beginPan`); o banner de rota apresenta o lugar. O que já existia e foi mantido: acordar no quarto, PC e TV, falar com a mãe, Professor Cedro no laboratório, e o Professor impedindo a saída pela grama alta sem parceiro.

## D13 — Batalha no padrão Luzaria (crítica do Thiago, 05/12/2026)
- **Quem propôs/decidiu:** Thiago: "combates feios, combate tem que ser igual da Luzaria".
- **Estudo:** `js/battle.js` e `js/creatures.js` do repo `ThiagoRocha05/luzaria`. Padrão encontrado: herói de costas embaixo à esquerda (BASE_X 21% da largura, BASE_Y 156), inimigo grande em cima, fundo em camadas com horizonte, chão em perspectiva e plataforma elíptica com espessura sob cada criatura, criatura desenhada por primitivas (corpo + cabeça + orelhas + patas + rabo + rosto, olhos grandes com esclera/íris/brilho, bochecha, boca), ataque = avanço até o rival + tremor + número de dano flutuante + hitstop, balão de grito curto na entrada, HP em painel, menu com botões grandes.
- **Aplicado (v5.1, `src/ui/ui.ts`, `src/style.css`, `src/game.ts`):** arena em coluna — inimigo grande (200px) em cima à direita, parceiro de costas grande (220px) embaixo à esquerda, plataforma elíptica sob cada sprite, balão de HP em cima de cada um, balão de grito por tipo na entrada (ex.: Fogo "Fwoosh!", Dragão "ROAAR!"); animação de avanço (`lunge-player`/`lunge-enemy`, 320 ms) antes do dano cair, tremor + número de dano flutuante (`-12`, dourado se super eficaz); log da batalha corrigido para não acumular o texto do turno anterior (antes, cada turno repetia o log inteiro e o texto crescia sem fim).
- **Não copiado:** nomes, criaturas, golpes e diálogos do Luzaria; só o padrão de apresentação, com os KiboMons e golpes originais.

## D14 — KiboMons como pets de verdade (crítica do Thiago, 05/12/2026)
- **Quem propôs/decidiu:** Thiago: "construção do boneco no kibomons tá ridículo, os bichos quase não dá pra identifica, eles tem que se parecer com pets, animaizinhos reais".
- **Antes:** um borrão oval genérico por tipo (corpo + cabeça fundidos, orelhas iguais para todos, manchas aleatórias). A cor mudava, a forma quase não.
- **Depois (v5.1, `src/engine/sprites.ts` reescrito):** cada criatura é desenhada a partir do animal de base — corpo e cabeça separados, orelhas (pontuda, redonda, comprida, caída, chifre, barbatana), focinho com nariz ou bico, olhos grandes estilo Luzaria (esclera, íris por tipo, pupila, brilho), bochechas, boca, patas, rabo (comprido, enrolado, para cima, chama, pena, barbatana), asas, casco de tatu, espinhos de ouriço, crista de lagarto/dragão, folha de planta, antena de inseto/robô, barriga clara, bigodes. Arquétipos: gato, cachorro, urso, rato, lobo, raposa, coelho, macaco, tatu, dragão, lagarto, pássaro, coruja, pinguim, morcego, fada, ouriço, inseto, abelha, planta, sapo, peixe, golfinho, fantasma, pedra, estrela, olho, gosma, robô, ovelha, porco, cavalo, elefante. Tabela `ANIMAL_GROUPS` cobre as 152 criaturas (verificado por script: 152/152, nenhuma faltando). Treinador e jogador também refeitos: cabeça maior, olhos com brilho, pernas e sapatos visíveis.
- **Antes/depois:** antes, Folhinho/Brasinha/Aguinho se distinguiam quase só pela cor; depois, Folhinho é um broto com folhas na cabeça, Brasinha é um gatinho de fogo com rabo de chama, Aguinho é um peixinho com rabo em leque e bolhas. Cada criatura tem que ser identificável à primeira vista.

## D15 — Menus curtos, jogo para crianças (direção do Thiago, 05/12/2026)
- **Quem propôs/decidiu:** Thiago: "Menus extensos, um jogo voltado muito mais pra crianças, então mais objetividade, igual é o pokemon".
- **Cortado/simplificado (v5.1):**
  - Pausa: 17 itens → 6 botões grandes (KiboDex, Equipe, KiboCubo, Quests, Viajar, Salvar) + Opções. Insígnias viraram uma linha dentro de Quests ("X missões • Y/8 insígnias"); Puzzles do Mundo saíram do menu (só aparecem quando o jogo pede, no ginásio ou na torre); Liga só aparece com 8 insígnias; Míticos só no pós-jogo. Volume, narração, guia, exportar/importar save e voltar ao título foram para o segundo nível "Opções".
  - Criador de personagem: 1 tela longa com 7 seções → 3 passos curtos (1. Quem é você? nome + menino/menina + rival; 2. Cabelo; 3. Visual), com prévia sempre visível e botões Voltar/Próximo.
  - KiboDex: descrição cortada para 45 caracteres por linha.
  - KiboCubo: título e textos encurtados; cabeçalho com 2 números só.
  - PC do quarto: 4 itens com rótulos curtos.
  - HUD: 3 linhas curtas; título com texto curto e botões "Guia: ON" / "Voz: LIGADA".
  - Batalha: já estava no padrão (4 botões grandes: Lutar, Equipe, Itens, Fugir) e foi mantida.
- **Regra:** poucas opções por tela, palavras curtas, botões grandes, no máximo 2 toques para chegar onde quer, sem submenu atrás de submenu.

## D16 — QA: "tudo bugado, não segue um caminho adequado, coisas trepadas" (crítica do Thiago, 05/12/2026)
- **Quem propôs/decidiu:** Thiago: "Tudo muito bugado, não segue um caminho adequado, coisas trepadas". E: "Testem vcs mesmo antes de publicar".
- **Regra nova:** ninguém publica sem playtest completo antes. Roteiro obrigatório (ver "Playtest v5.1" abaixo): título, criação, quarto, laboratório, inicial, rival, rotas, selvagem, captura, KiboCubo, KiboDex, menus, puzzles, no computador e em tela de celular/tablet. Só vai ao GitHub o que passar sem erro visível, sem sobreposição e sem caminho quebrado.
- **Bugs encontrados pela QA na v5.1 e corrigidos:**
  - **B01 — Puzzles sem formatação nenhuma:** `src/ui/puzzle.ts` renderiza classes `pz-grid`, `pz-cell`, `pz-arrows`, `pz-memory`, `mem-card`, mas o `style.css` só tinha as classes antigas `puzzle-grid`/`puzzle-cell`. As grades dos puzzles apareciam como divs sem estilo, empilhadas. Corrigido: CSS completo para `pz-*` e `mem-card` em `src/style.css`.
  - **B02 — Criador sem estilo:** `creator.ts` usa `.creator-ok`, `.creator-input`, `.creator-sub`, `.creator-section`, `.creator-actions`, `.creator-label`, mas o CSS não definia nenhuma delas; o botão de confirmar e os campos de nome apareciam com estilo padrão do navegador. Corrigido: CSS para todas, e o seletor da prévia corrigido (era `.creator-preview img`, mas a classe está na própria `<img>`).
  - **B03 — Banner de objetivo cobrindo o HUD:** `#banner` em `top: 76px` ficava por cima da caixa do HUD (que tem ~110px de altura). Corrigido: `top: 132px` (84px no celular, onde o HUD é menor).
  - **B04 — Toast cobrindo a caixa de diálogo:** `#toast` em `bottom: 190px` caía em cima do diálogo. Corrigido: toast no topo, abaixo do HUD (`top: 150px`, 104px no celular).
  - **B05 — Banner de rota cobrindo os controles de toque:** `#route-banner` em `bottom: 0` tapava o direcional no celular por 4,2 s. Corrigido: `bottom: 108px` no celular.
  - **B06 — Menu por cima do diálogo:** apertar M com o diálogo aberto abria o menu por cima dele (z-index maior). Corrigido: `openMenu()` ignora quando há diálogo aberto.
  - **B07 — Atravessar NPCs:** o jogador andava por cima do Professor, da Enfermeira e dos líderes (o sprite passava por dentro do deles). Corrigido: colisão com NPCs no `tryMove()` (`game.ts`).
  - **B08 — Seta do Modo Guiado fora do mapa:** a seta apontava para (10,1)/(9,13) em qualquer mapa, inclusive dentro do quarto (fora da grade). Corrigido: seta só aparece nos mapas de rota (`MAP_ORDER`).
  - **B09 — Poção desperdiçada:** usar Poção com HP cheio gastava a poção à toa. Corrigido: aviso "HP já está cheio!" e a poção não é gasta.
  - **B10 — Log da batalha crescendo sem fim:** o turno do inimigo prefixava o log inteiro do turno anterior, e o texto acumulava a cada turno. Corrigido: cada turno mostra só o seu golpe (ver D13).
  - **B11 — KiboDex do título travava o jogo (soft-lock):** abrir "Ver KiboDex" no título e clicar em Fechar escondia o `#menu` inteiro — o título sumia e não havia mais botão nenhum na tela. Corrigido: `showKiboDex(state, onClose?)` — do título, fechar volta ao título (`showTitle`); do menu de pausa, só fecha.
  - **B12 — Toques se perdiam com FPS baixo (risco real no Galaxy Tab A):** o buffer de input era de 150 ms e o loop roda a poucos FPS em aparelho fraco, então um toque rápido caía entre dois quadros e o jogador não andava (reproduzido no headless: 2,7 FPS). Corrigido: buffer de 400 ms com consumo único (1 toque = no máximo 1 passo) em `src/engine/input.ts`, `tryMove` limpa o buffer ao iniciar qualquer passo, e o `keyup` agora devolve o movimento para outra tecla que continua segurada.
  - **B13 — Dica do Modo Guiado bloqueava o clique no diálogo durante a batalha:** `.guided-tip` ("Seu parceiro está fraco! Use uma Poção!") ficava por cima da caixa de diálogo e interceptava o clique, travando o avanço do diálogo na derrota. Corrigido: `pointer-events: none` no `.guided-tip` (é só um aviso, não precisa de clique).
  - **B14 — Arena da batalha cortada na tela (parceiro invisível):** o `.battle-card` não tinha altura máxima e a arena (inimigo 200 px + parceiro 220 px + balões) somava mais de 800 px; em tela de 600 px de altura o painel estourava para cima e o parceiro (que estava em `order: 1`, no topo da coluna) ficava fora da tela — só o inimigo aparecia. Corrigido: ordem trocada (inimigo `order: 1` em cima, parceiro `order: 2` embaixo, padrão Luzaria), `.battle-card` com `max-height: calc(100dvh - 24px)` e rolagem, e sprites menores em tela baixa (`@media (max-height: 700px)`: 120/110 px).
  - **B15 — Primeira batalha do Rival impossível para o inicial de Planta:** os iniciais aprendiam o golpe elemental no nível 5, e a batalha do rival é no nível 5 — o rival abria com Brasa (super efetivo + STAB, 13 de dano num HP de 20) enquanto o golpe do jogador era 0,5x (2–3 de dano). Com Folhinho, derrota em 2 turnos sem chance. Corrigido: golpe elemental dos 3 iniciais (e suas evoluções) passa do nível 5 para o nível 6 em `src/data/kibomons.ts` — no nível 5 os dois só conhecem Investida (neutro), como nos clássicos; a batalha fica parelha e vencível, e o golpe elemental chega logo depois, ao subir para o nível 6.
  - **B16 — Diálogo de fim de batalha não podia ser clicado (travava o jogo):** `#dialog` tinha `z-index: 30` e `#battle` `z-index: 35` — o diálogo de vitória/derrota aparecia POR BAIXO do painel de batalha, e o clique caía no `.battle-card`. A batalha só fecha no callback do diálogo (`endBattle` no fim de `showDialog`), então o jogador ficava preso para sempre na tela de batalha. Corrigido: `#dialog` com `z-index: 60`, acima da batalha (35) e do menu (40).
  - **B17 — Primeira batalha do Rival decidida no cara ou coroa:** com os dois no nível 5 e só com Investida (dano 4–5, HP 20), quem rolava pior perdia — o playtest perdeu a luta mesmo com o equilíbrio de B15. Corrigido: o inicial do rival entra no nível 4 (`makePartyMon(rivalId, 4)` em `startRivalBattle`), como nos clássicos; a batalha fica vencível sem poção, e perder continua sendo possível de recuperar (o rival pode ser desafiado de novo no laboratório).
  - **Visual — quarto não parecia quarto:** o tile `H` do quarto renderizava como uma casa inteira no meio do cômodo, e o PC era uma caixa ciano. Corrigido no `renderer.ts`: no mapa `quarto`, `H` vira cama (base de madeira + travesseiro branco + cobertor verde) e `P` vira mesa com monitor aceso.
- **Limitações conhecidas que ficam para depois:** o jogador ainda pode andar na grama alta sem parceiro sem encontrar nada (o Professor só bloqueia a saída D); o renderer não libera geometrias/materiais ao trocar de mapa (vazamento lento de memória); o bundle continua com o aviso de chunk >500 kB (Three.js, code-splitting pendente).

## Playtest v5.1 (obrigatório antes do push — ordem do Thiago)
- **Roteiro:** 1) abrir o jogo local, título aparece sem branco; 2) Novo Jogo, criador em 3 passos, nome + rival; 3) sair do quarto (despedida da mãe), andar até o laboratório; 4) escolher inicial, batalha com o Rival (animação de avanço, dano flutuante, PP); 5) andar pelas rotas, batalha selvagem, capturar com KiboOrbe; 6) abrir KiboCubo (depositar/retirar), KiboDex, menu curto, opções; 7) puzzle de ginásio (grade formatada); 8) repetir em viewport de celular/tablet (controles de toque, sem sobreposição).
- **Resultado (05/12/2026, 20:05 -03): 28/28 checks PASSARAM, zero erros de console/página, exit 0.** Playtest headless com Chromium do sistema (Playwright, rota local servindo o `dist`, 960x600 e 390x844 com toque). Título com 3 mascotes; KiboDex com 152 linhas; criador em 3 passos; save no quarto; diálogo "saindo de casa"; chegada à vila-aurora; diálogo do Professor; escolha de inicial (3 cards); batalha do Rival aberta com arena Luzaria (inimigo em cima, parceiro de costas embaixo), balão de grito e 2 plataformas; batalha do rival terminou em 7 turnos com vitória (`rivalBeaten=true` no save); menu curto com 7 itens; KiboCubo abre; batalha selvagem na grama encontrada e encerrada; captura registrada (`caught=1`); mobile com título, controles de toque e criador. O ambiente headless roda a ~2,7 FPS (SwiftShader), o que expôs B12; em aparelho real o jogo roda mais liso, mas o buffer de input maior protege toques em FPS baixo. Screenshots em `/tmp/playtest/shots/` (01 a 17) e log em `/tmp/playtest/last-run.log`. Bugs achados neste playtest e corrigidos antes da liberação: B11–B17 (ver D16).
