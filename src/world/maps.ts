// Mapas em grade. Legenda: . chão, # pedra/muro, T árvore, g grama alta, w água, H casa, L laboratório, C Centro Kibo, G ginásio, B ponte, F flor, P PC, D porta/saída, E torre.
import type { MapDef } from '../engine/renderer';
export const MAPS: Record<string, MapDef> = {
  'quarto': {
    id: 'quarto', name: 'Quarto — Rua Firmino Fragoso, Madureira', w: 10, h: 8, ground: 0x7ec850,
    rows: ['##########', '#...P....#', '#........#', '#..F.....#', '#........#', '#...H....#', '#........#', '####D#####'],
  },
  'vila-aurora': {
    id: 'vila-aurora', name: 'Madureira — Rua Firmino Fragoso', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '####################',
      '#T...H.....L....T..#',
      '#..................#',
      '#..F....g.g....F...#',
      '#......g.g.g.......#',
      '#..H.........C.....#',
      '#..................#',
      '#.T...F........T...#',
      '#..................#',
      '#......g.g.g.......#',
      '#.....g.g.g.g......#',
      '#..................#',
      '#..T...........T...#',
      '#########D##########',
    ],
  },
  'rota-1': {
    id: 'rota-1', name: 'Rota do Parque — Floresta de Musgo de Madureira', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#T.g.g....T....g...#',
      '#.g.g.g..F...g.g..#',
      '#..g..T......g....#',
      '#.T....g.g.g...T..#',
      '#....g.......g....#',
      '#..g.g..B.B...g...#',
      '#..w.w..B.B..g.g..#',
      '#..w.w........T...#',
      '#.g...T...g.g.....#',
      '#..g.g.....F..g...#',
      '#....g.g.g........#',
      '#T...........T....#',
      '#########D##########',
    ],
  },
  'cidade-pedra': {
    id: 'cidade-pedra', name: 'Cascadura — Cidade Pedra', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#..H....G......H...#',
      '#..................#',
      '#..C......F....T...#',
      '#..................#',
      '#.T....#.#.....#...#',
      '#.....#...#........#',
      '#..................#',
      '#..H.....F.....H...#',
      '#..................#',
      '#.T...........T....#',
      '#..................#',
      '#....F........F....#',
      '#########D##########',
    ],
  },
  'cidade-cascata': {
    id: 'cidade-cascata', name: 'Parque Madureira — Cidade Cascata', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########', '#..H....G...w.w...#', '#..........w.w.....#', '#..C....B.B...H...#', '#.......w.w........#', '#.T.....w.w...T....#', '#..................#', '#..F....w.w....F...#', '#..................#', '#..H...........H...#', '#..................#', '#.T...........T....#', '#....F........F....#', '#########D##########',
    ],
  },
  'torre-ecos': {
    id: 'torre-ecos', name: 'Torre dos Ecos — Viaduto de Madureira', w: 16, h: 12, ground: 0x7ec850,
    rows: ['################', '#..E..........#', '#..............#', '#..#..#..#.....#', '#..............#', '#.....E........#', '#..............#', '#..#....#..#...#', '#..............#', '#......E.......#', '#..F........F..#', '#######D########'],
  },
  'estrada-vitoria': {
    id: 'estrada-vitoria', name: 'Estrada do Portela — Estrada da Vitória', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########', '#..#....#...#.....#', '#..................#', '#.#..g..#..#..g...#', '#..................#', '#..#....#....#....#', '#..................#', '#.g....#..g....#..#', '#..................#', '#..#....#....#....#', '#..................#', '#.T...........T....#', '#....F........F....#', '#########D##########',
    ],
  },
  'liga': {
    id: 'liga', name: 'Liga dos Campeões — Maracanã', w: 16, h: 12, ground: 0x7ec850,
    rows: ['################', '#......G.......#', '#..............#', '#..F..........F.#', '#..............#', '#......E.......#', '#..............#', '#..F..........F.#', '#..............#', '#......H.......#', '#..............#', '#######D########'],
  },
};
export const MAP_ORDER = ['vila-aurora', 'rota-1', 'cidade-pedra', 'cidade-cascata', 'torre-ecos', 'estrada-vitoria', 'liga'];
export function isWalkable(ch: string): boolean { return ch === '.' || ch === 'g' || ch === 'F' || ch === 'D' || ch === 'B'; }
export function isGrass(ch: string): boolean { return ch === 'g'; }
