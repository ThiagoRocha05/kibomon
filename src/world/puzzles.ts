// Puzzles jogáveis do KiboMon: um sistema genérico por grade + um puzzle temático por ginásio
// e puzzles no mundo (Torre dos Ecos, Usina Abandonada, Caverna Ecoante, Pedras do Caminho).
// Tudo em pt-BR. Nenhum puzzle é só texto: todos são jogáveis na tela, com botões grandes.
export type PuzzleKind = 'push' | 'levers' | 'panels' | 'colors' | 'maze' | 'memory' | 'lava';

export interface PuzzleDef {
  id: string;
  title: string;
  kind: PuzzleKind;
  desc: string;
  hint: string;
  reward: string;
  questId?: string;
  grid?: string[];
  order?: number[]; // índices (0-based) na ordem certa, para levers/panels/lava/colors
  labels?: string[]; // rótulos dos botões, para levers/panels/colors
  pairs?: string[]; // pares do jogo da memória (4 emojis)
}

export const GYM_PUZZLES: Record<number, PuzzleDef> = {
  1: {
    id: 'puzzle-rocha', title: 'Puzzle do Ginásio de Rocha: Empurre a Pedra', kind: 'push',
    desc: 'Uma pedra enorme bloqueia a porta do líder. Empurre a pedra até o círculo brilhante para abrir o caminho!',
    hint: 'Use as setas para andar. Empurre a pedra andando contra ela. A pedra só anda se o lugar atrás dela estiver livre.',
    reward: 'Caminho aberto + Poção x2',
    grid: ['######', '#....#', '#.@O.#', '#....#', '#..X.#', '######'],
  },
  2: {
    id: 'puzzle-cascata', title: 'Puzzle do Ginásio de Cascata: As Comportas', kind: 'levers',
    desc: 'Três comportas seguram a cachoeira. A água só passa se você puxar as alavancas na ordem certa!',
    hint: 'Adivinha: a comporta do meio abre primeiro, depois a da esquerda, depois a da direita. Meio, esquerda, direita!',
    reward: 'Caminho aberto + KiboOrbe x2',
    order: [1, 0, 2],
    labels: ['Alavanca da Esquerda', 'Alavanca do Meio', 'Alavanca da Direita'],
  },
  3: {
    id: 'puzzle-relampago', title: 'Puzzle do Ginásio de Relâmpago: Painéis Elétricos', kind: 'panels',
    desc: 'O chão tem painéis que acendem em uma ordem. Decore a ordem e repita pisando nos painéis certos, sem tocar nos errados!',
    hint: 'Assista à sequência piscar e repita igual. Se errar, a sequência mostra de novo.',
    reward: 'Caminho aberto + Poção x2',
    order: [1, 3, 0, 2],
    labels: ['Painel 1', 'Painel 2', 'Painel 3', 'Painel 4'],
  },
  4: {
    id: 'puzzle-prisma', title: 'Puzzle do Ginásio de Prisma: O Arco-Íris', kind: 'colors',
    desc: 'Os espelhos só abrem o caminho quando as cores aparecem na ordem do arco-íris. Toque nas cores na ordem certa!',
    hint: 'A ordem do arco-íris é: vermelho, laranja, amarelo, verde, azul e violeta.',
    reward: 'Caminho aberto + KiboOrbe x2',
    order: [0, 1, 2, 3, 4, 5],
    labels: ['Vermelho', 'Laranja', 'Amarelo', 'Verde', 'Azul', 'Violeta'],
  },
  5: {
    id: 'puzzle-toxica', title: 'Puzzle do Ginásio de Tóxica: Névoa Verde', kind: 'maze',
    desc: 'O ginásio está cheio de névoa. Você só enxerga o que está bem perto. Atravesse o labirinto até a saída, sem pisar nas nuvens de gás!',
    hint: 'As nuvens de gás te mandam de volta ao começo. Ande com calma e decore o caminho.',
    reward: 'Caminho aberto + Antídoto x3',
    grid: [
      '#######',
      '#@...G#',
      '#.###.#',
      '#.#...#',
      '#.#.###',
      '#...G.#',
      '#####E#',
    ],
  },
  6: {
    id: 'puzzle-mente', title: 'Puzzle do Ginásio de Mente: Memória Psíquica', kind: 'memory',
    desc: 'O Líder Psíquico embaralhou os pensamentos. Vire as cartas e encontre os 4 pares iguais. Ache todos para provar sua mente forte!',
    hint: 'Decore onde está cada símbolo. Vire duas cartas por vez.',
    reward: 'Caminho aberto + Poção x3',
    pairs: ['🔮', '🌟', '🧠', '👁️'],
  },
  7: {
    id: 'puzzle-vulcao', title: 'Puzzle do Ginásio de Vulcão: Plataformas de Lava', kind: 'lava',
    desc: 'A lava borbulha embaixo. Só dá para atravessar pisando nas pedras numeradas, na ordem certa: 1, 2, 3, 4 e 5!',
    hint: 'Pise nas pedras em ordem crescente. Se pisar na errada, volta para a primeira pedra.',
    reward: 'Caminho aberto + KiboOrbe x3',
    order: [0, 1, 2, 3, 4],
    labels: ['Pedra 1', 'Pedra 2', 'Pedra 3', 'Pedra 4', 'Pedra 5'],
  },
  8: {
    id: 'puzzle-terra', title: 'Puzzle do Ginásio de Terra: Buracos e Pedras', kind: 'push',
    desc: 'O chão está cheio de buracos. Empurre as duas pedras para dentro dos buracos e o caminho até o líder aparece!',
    hint: 'Empurre uma pedra de cada vez. Cuidado: pedra encostada na parede não sai mais!',
    reward: 'Caminho aberto + Poção x3',
    grid: ['#######', '#.....#', '#.@O..#', '#..X..#', '#..O..#', '#..X..#', '#######'],
  },
};

export const WORLD_PUZZLES: PuzzleDef[] = [
  {
    id: 'puzzle-torre', title: 'Torre dos Ecos: O Eco Perdido', kind: 'panels',
    desc: 'A torre repete todos os sons. Ouça o eco: ele toca 5 notas. Repita as notas na mesma ordem para abrir a porta secreta!',
    hint: 'O eco é: 1, 3, 2, 4, 3. Decore e repita.',
    reward: 'Passagem secreta + 💰 500',
    questId: 'q6',
    order: [0, 2, 1, 3, 2],
    labels: ['Nota 1', 'Nota 2', 'Nota 3', 'Nota 4'],
  },
  {
    id: 'puzzle-usina', title: 'Usina Abandonada: Ligue a Energia', kind: 'levers',
    desc: 'A usina está no escuro e os KiboMons presos precisam de luz. Ligue os 4 interruptores na ordem certa!',
    hint: 'A ordem está rabiscada na parede: 4, 2, 1, 3. Quarto, segundo, primeiro, terceiro!',
    reward: 'KiboMons resgatados + Pedra do Trovão',
    questId: 'q7',
    order: [3, 1, 0, 2],
    labels: ['Interruptor 1', 'Interruptor 2', 'Interruptor 3', 'Interruptor 4'],
  },
  {
    id: 'puzzle-caverna', title: 'Caverna Ecoante: Luz na Escuridão', kind: 'maze',
    desc: 'A caverna é escura e só a sua Técnica Iluminar mostra o caminho. Atravesse até a saída sem cair nas poças de gás!',
    hint: 'Você só vê um passo ao redor. As poças de gás mandam você de volta.',
    reward: 'Fóssil misterioso',
    questId: 'q10',
    grid: ['######', '#@...#', '#.##.#', '#.#G.#', '#....#', '####E#'],
  },
  {
    id: 'puzzle-pedras', title: 'Pedras do Caminho: Empurre com Força', kind: 'push',
    desc: 'Duas pedras bloqueiam a trilha antiga. Empurre as duas até os círculos e libere a passagem secreta!',
    hint: 'Empurre devagar, uma de cada vez.',
    reward: 'Passagem secreta + KiboOrbe x2',
    questId: 'q9',
    grid: ['#######', '#.....#', '#.@O..#', '#..X..#', '#..O..#', '#..X..#', '#######'],
  },
];

export function gymPuzzle(gymId: number): PuzzleDef { return GYM_PUZZLES[gymId] || GYM_PUZZLES[1]; }

// ---- Região 2: puzzles dos ginásios 9 a 16 ----
Object.assign(GYM_PUZZLES, {
  9: {
    id: 'puzzle-copa', title: 'Puzzle do Ginásio Copa: Vagalumes', kind: 'panels',
    desc: 'A ponte de cipó só se firma quando os vagalumes acendem na ordem certa. Assista à sequência e repita!',
    hint: 'Os vagalumes piscam em uma ordem. Repita igual, sem pressa.',
    reward: 'Caminho aberto + Poção x3',
    order: [2, 0, 3, 1],
    labels: ['Vagalume 1', 'Vagalume 2', 'Vagalume 3', 'Vagalume 4'],
  },
  10: {
    id: 'puzzle-planalto', title: 'Puzzle do Ginásio Planalto: Correntes de Vento', kind: 'memory',
    desc: 'As correntes de vento escondem pares de símbolos. Encontre os 4 pares iguais para abrir a porta da torre!',
    hint: 'Vire duas cartas por vez e decore onde cada símbolo está.',
    reward: 'Caminho aberto + KiboOrbe x3',
    pairs: ['🌬️', '☁️', '🪁', '🦅'],
  },
  11: {
    id: 'puzzle-pantanal', title: 'Puzzle do Ginásio Pantanal: Troncos Seguros', kind: 'lava',
    desc: 'O pântano engole quem pisa errado. Só os troncos numerados seguram, e só na ordem certa!',
    hint: 'A ordem está riscada no tronco da entrada: 3, 1, 4, 2, 5.',
    reward: 'Caminho aberto + Poção x3',
    order: [2, 0, 3, 1, 4],
    labels: ['Tronco 1', 'Tronco 2', 'Tronco 3', 'Tronco 4', 'Tronco 5'],
  },
  12: {
    id: 'puzzle-lenda', title: 'Puzzle do Ginásio Lenda: As Lamparinas', kind: 'levers',
    desc: 'O casarão dorme. Acenda as quatro lamparinas na ordem da história, sem acordar ninguém!',
    hint: 'A história começa pela última lamparina, depois a primeira, a terceira e a segunda.',
    reward: 'Caminho aberto + Antídoto x3',
    order: [3, 0, 2, 1],
    labels: ['Lamparina 1', 'Lamparina 2', 'Lamparina 3', 'Lamparina 4'],
  },
  13: {
    id: 'puzzle-roda', title: 'Puzzle do Ginásio Roda: O Toque do Berimbau', kind: 'panels',
    desc: 'A roda só abre quando você repete o toque dos instrumentos. Ouça o ritmo e responda no mesmo compasso!',
    hint: 'O ritmo tem 6 toques. Preste atenção em quais instrumentos repetem.',
    reward: 'Caminho aberto + KiboOrbe x3',
    order: [0, 2, 1, 3, 2, 0],
    labels: ['Atabaque', 'Pandeiro', 'Agogô', 'Berimbau'],
  },
  14: {
    id: 'puzzle-aco', title: 'Puzzle do Ginásio Aço: A Esteira', kind: 'push',
    desc: 'Dois blocos de aço travam a esteira. Empurre cada um até a marca para ligar a máquina!',
    hint: 'Empurre um bloco de cada vez. Cuidado para não encostar o bloco na parede.',
    reward: 'Caminho aberto + Poção x4',
    grid: ['########', '#......#', '#.@O.X.#', '#......#', '#.O..X.#', '#......#', '########'],
  },
  15: {
    id: 'puzzle-geada', title: 'Puzzle do Ginásio Geada: Cristais', kind: 'panels',
    desc: 'Seis cristais brilham em sequência pelo chalé. Repita a ordem sem pisar no gelo fino!',
    hint: 'Os cristais acendem em ondas. Respire e repita.',
    reward: 'Caminho aberto + Poção x4',
    order: [1, 4, 0, 5, 2, 3],
    labels: ['Cristal 1', 'Cristal 2', 'Cristal 3', 'Cristal 4', 'Cristal 5', 'Cristal 6'],
  },
  16: {
    id: 'puzzle-catarata', title: 'Puzzle do Ginásio Catarata: As Cinco Luzes', kind: 'lava',
    desc: 'Atrás da maior queda d’água há cinco pedras de luz. Pise nelas na ordem em que acenderam!',
    hint: 'A ordem é: segunda, quarta, primeira, quinta e terceira.',
    reward: 'Caminho aberto + KiboOrbe x4',
    order: [1, 3, 0, 4, 2],
    labels: ['Luz 1', 'Luz 2', 'Luz 3', 'Luz 4', 'Luz 5'],
  },
} as Record<number, PuzzleDef>);
