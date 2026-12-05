# KiboMon: A Jornada dos Guardiões

Aventura 2.5D 100% no navegador, no espírito dos clássicos de Game Boy Advance, mas com universo **100% original**.

Você acorda em **Vila Aurora**, ganha seu primeiro parceiro com o **Professor Cedro**, enfrenta seu Rival, coleta as **8 insígnias**, impede a **Equipe Eclipse** de acordar os Guardiões Lendários e disputa a **Liga dos Campeões**. Depois, o pós-jogo esconde 2 criaturas míticas secretas.

## O que tem no jogo

- **152 criaturas originais** na KiboDex (#001 a #152), com 3 iniciais, trio lendário, dragão pseudo-lendário, Guardião Supremo #150 e 2 míticos secretos #151 e #152.
- **Sprites procedurais** em pixel art gerados em Canvas (frente, costas e ícone). Nenhuma imagem externa.
- **Mundo 2.5D** em Three.js: casas, laboratório, Centro Kibo, ginásios, pontes, árvores, água e cavernas, com câmera inclinada e personagens em billboard 2D.
- **Parceiro seguidor** estilo Yellow, com balões de humor.
- **Batalhas por turnos** com tabela de efetividade, captura com KiboOrbe, XP, níveis, evoluções (por nível e por Pedras Elementais), itens e dinheiro.
- **8 ginásios** com puzzles, líderes temáticos e Técnicas Ocultas (Cortar, Iluminar, Surfar, Empurrar, Voar).
- **Quests principais e secundárias** com diário, recompensas, bicicleta, vara de pescar, fósseis e a Flauta Mágica.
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
