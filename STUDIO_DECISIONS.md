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
