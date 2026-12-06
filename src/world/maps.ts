// Mapas em grade. Legenda: . chão, # pedra/muro, T árvore, g grama alta, w água,
// H casa, L laboratório, C Centro Kibo, G ginásio, B ponte, F flor, P PC, D porta/saída,
// E torre, p caminho de pedra, s caminho de areia, f cerca branca, S placa.
// v5 (referências 1 e 2 do Thiago): rotas com caminho, cerca branca, placa e
// árvores densas, como na rota top-down da referência; banner verde de rota
// é mostrado ao trocar de mapa (ver UI.showRouteBanner).
import type { MapDef } from '../engine/renderer';
import { GENERATED_NODES, buildGeneratedMaps, type ChainNode } from './regions';
const HAND_MAPS: Record<string, MapDef> = {
  'quarto': {
    id: 'quarto', name: 'Quarto — Rua Firmino Fragoso, Madureira', w: 10, h: 8, ground: 0x7ec850,
    rows: ['##########', '#...P....#', '#........#', '#..F.....#', '#........#', '#...H....#', '#........#', '####D#####',
  ],
  },
  'vila-aurora': {
    id: 'vila-aurora', name: 'Madureira — Rua Firmino Fragoso', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '####################',
      '#TT..H.....L...TT..#',
      '#T.ppppppppppppp.T.#',
      '#T.p.f..f..f..p..T.#',
      '#..p..g.g.....Fp...#',
      '#..p..g.g.g....pH..#',
      '#..pppppppppppppp..#',
      '#T...F....C...p..T.#',
      '#..g.g........Fp...#',
      '#..g.g.g......p.p..#',
      '#T..........p.p.T..#',
      '#..F........ppp....#',
      '#TT....S.......TT..#',
      '#########D##########',
    ],
  },
  'rota-1': {
    id: 'rota-1', name: 'Rota do Parque — Floresta de Musgo de Madureira', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#TT.ssssss.TT.g....#',
      '#T..s....s..T..g...#',
      '#T..s.S..s...g.....#',
      '#..Ts....s..g.g....#',
      '#..g.ssssss...T....#',
      '#..g.g..s..F..g....#',
      '#..w.w..s..g.g.....#',
      '#..w.w..s....T.....#',
      '#.g...T.s.g.g......#',
      '#..g.g..s..F..g....#',
      '#....g.g.s.........#',
      '#TT......s...TT....#',
      '#########D##########',
    ],
  },
  'cidade-pedra': {
    id: 'cidade-pedra', name: 'Cascadura — Cidade Pedra', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#..H.......G..H....#',
      '#..ppppppppppppp...#',
      '#..p..C....F..p....#',
      '#..p..f..f....pT...#',
      '#.Tp..#.#.....p....#',
      '#..p..#...#...p....#',
      '#..ppppppppppppp...#',
      '#..H....F.....H....#',
      '#.T...........T....#',
      '#..F........F......#',
      '#..p..f..f....p....#',
      '#TT............TT..#',
      '#########D##########',
    ],
  },
  'cidade-cascata': {
    id: 'cidade-cascata', name: 'Parque Madureira — Cidade Cascata', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#..H.G......w.w....#',
      '#..sssssssssssss...#',
      '#..C....B.B...H....#',
      '#..s....w.w...s....#',
      '#.Ts....w.w...sT...#',
      '#..sssssssssssss...#',
      '#..F....w.w...F....#',
      '#..s...........s...#',
      '#..H....B.B...H....#',
      '#.T...........T....#',
      '#..F....w.w...F....#',
      '#TT............TT..#',
      '#########D##########',
    ],
  },
  'torre-ecos': {
    id: 'torre-ecos', name: 'Torre dos Ecos — Viaduto de Madureira', w: 16, h: 12, ground: 0x7ec850,
    rows: [
      '########D#######',
      '#..E....p......#',
      '#.......p......#',
      '#..#..#..p.....#',
      '#.......p..S...#',
      '#.....E.p......#',
      '#.......p......#',
      '#..#....#p.....#',
      '#.......p......#',
      '#......Ep......#',
      '#..F....p..F...#',
      '########D#######',
    ],
  },
  'estrada-vitoria': {
    id: 'estrada-vitoria', name: 'Estrada do Portela — Estrada da Vitória', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#..#....#..s.......#',
      '#..........s.......#',
      '#.#..g..#..s..g....#',
      '#..........s.......#',
      '#..#....#..s.......#',
      '#..........s.......#',
      '#.g....#..s..g.....#',
      '#..........s.......#',
      '#..#....#..s.......#',
      '#..........s..S....#',
      '#.T........s..T....#',
      '#....F.....s.......#',
      '#########D##########',
    ],
  },
  'liga': {
    id: 'liga', name: 'Liga dos Campeões — Maracanã', w: 16, h: 12, ground: 0x7ec850,
    rows: [
      '########D#######',
      '#........p.G...#',
      '#........p.....#',
      '#..F.....p..F..#',
      '#........p.....#',
      '#........p.....#',
      '#........p.....#',
      '#..F.....p..F..#',
      '#........p.....#',
      '#........p..S..#',
      '#........p.....#',
      '########D#######',
    ],
  },
};
/** Todos os mapas: os desenhados à mão (início da Região 1) e os gerados (cidades, rotas e Região 2). */
export const MAPS: Record<string, MapDef> = { ...HAND_MAPS, ...buildGeneratedMaps() };
/** Ordem de viagem, do norte (início do jogo) ao sul. Descer pela porta de baixo leva ao próximo mapa. */
export const MAP_ORDER = [
  'vila-aurora', 'rota-1', 'cidade-pedra', 'rota-2', 'cidade-cascata', 'torre-ecos', 'rota-3', 'cidade-relampago', 'rota-4', 'cidade-prisma',
  'rota-5', 'cidade-toxica', 'rota-6', 'cidade-mente', 'rota-7', 'cidade-vulcao', 'rota-8', 'cidade-terra', 'estrada-vitoria', 'liga',
  'estrada-federal', 'cidade-amazonia', 'rota-9', 'cidade-nuvens', 'rota-10', 'cidade-pantanal', 'rota-11', 'cidade-lendas', 'rota-12', 'cidade-capoeira',
  'rota-13', 'cidade-aco', 'rota-14', 'cidade-neblina', 'rota-15', 'cidade-cataratas', 'estrada-suprema', 'liga-suprema',
];
export interface MapMeta { label: string; wild: string; gym?: number; region: 1 | 2; kind: 'city' | 'route' | 'league' | 'special'; needBadges?: number; needFlag?: { flag: string; msg: string } }
/** Nome exibido, tabela de encontros, ginásio e trava de passagem de cada mapa. */
export const MAP_META: Record<string, MapMeta> = {
  'quarto': { label: 'Madureira — Rua Firmino Fragoso', wild: 'Madureira — Rua Firmino Fragoso', region: 1, kind: 'special' },
  'vila-aurora': { label: 'Madureira — Rua Firmino Fragoso', wild: 'Madureira — Rua Firmino Fragoso', region: 1, kind: 'city' },
  'rota-1': { label: 'Floresta de Musgo do Parque Madureira', wild: 'Madureira — Rua Firmino Fragoso', region: 1, kind: 'route' },
  'cidade-pedra': { label: 'Cascadura — Cidade Pedra', wild: 'Cascadura — Cidade Pedra', gym: 1, needBadges: 1, region: 1, kind: 'city' },
  'cidade-cascata': { label: 'Parque Madureira — Cidade Cascata', wild: 'Parque Madureira — Cidade Cascata', gym: 2, needBadges: 2, region: 1, kind: 'city' },
  'torre-ecos': { label: 'Torre dos Ecos — Viaduto de Madureira', wild: 'Estação Madureira — Cidade Relâmpago', region: 1, kind: 'special' },
  'estrada-vitoria': { label: 'Estrada do Portela — Estrada da Vitória', wild: 'Cidade do Pampa — Rio Grande do Sul (RS)', needBadges: 8, region: 1, kind: 'route' },
  'liga': { label: 'Liga dos Campeões — Maracanã', wild: 'Cidade do Pampa — Rio Grande do Sul (RS)', needFlag: { flag: 'champion', msg: 'O caminho para o Norte só abre para quem é Campeão da Liga. Vença o Campeão do Maracanã primeiro!' }, region: 1, kind: 'league' },
};
Object.values(GENERATED_NODES).forEach((n: ChainNode) => {
  MAP_META[n.id] = { label: n.name, wild: n.wild, gym: n.gym, needBadges: n.id === 'estrada-suprema' ? 16 : n.needBadges, region: n.region, kind: n.kind };
});
/** Faixa de insígnias exigida para sair de um mapa pela porta sul. */
export function exitGate(mapId: string): { badges?: number; flag?: { flag: string; msg: string } } { const m = MAP_META[mapId]; return { badges: m?.needBadges, flag: m?.needFlag }; }
/** Mapa de ginásio da cidade, se houver, e o inverso. */
export function gymOfMap(mapId: string): number | undefined { return MAP_META[mapId]?.gym; }
export function mapOfGym(gymId: number): string | undefined { return Object.keys(MAP_META).find(k => MAP_META[k].gym === gymId); }
export function isWalkable(ch: string): boolean { return ch === '.' || ch === 'g' || ch === 'F' || ch === 'D' || ch === 'B' || ch === 'p' || ch === 's'; }
export function isGrass(ch: string): boolean { return ch === 'g'; }

/** Placas e banner de rota (referência 1): o que a placa diz e de onde para onde vai cada mapa. */
export interface RouteInfo { sign: string; from: string; to: string; }
export const ROUTE_INFO: Record<string, RouteInfo> = {
  'quarto': { sign: 'Placa: Rua Firmino Fragoso, Madureira. Sua casa fica aqui, e o Laboratório do Professor Cedro é logo ao sul.', from: 'Quarto — Rua Firmino Fragoso', to: 'Madureira — Rua Firmino Fragoso' },
  'vila-aurora': { sign: 'Placa: Rua Firmino Fragoso → Laboratório do Professor Cedro, ao norte. O Centro Kibo fica no meio da vila.', from: 'Quarto — Rua Firmino Fragoso', to: 'Madureira — Rua Firmino Fragoso' },
  'rota-1': { sign: 'Placa: Rota do Parque → Cascadura — Cidade Pedra. Cuidado com a grama alta, tem KiboMon selvagem!', from: 'Madureira — Rua Firmino Fragoso', to: 'Rota do Parque — Floresta de Musgo' },
  'cidade-pedra': { sign: 'Placa: Cascadura → Parque Madureira. O ginásio de Rocha é logo ali, esculpido na pedreira.', from: 'Rota do Parque', to: 'Cascadura — Cidade Pedra' },
  'cidade-cascata': { sign: 'Placa: Parque Madureira → Estação Madureira. O lago e as cascatas ficam ao norte do parque.', from: 'Cascadura — Cidade Pedra', to: 'Parque Madureira — Cidade Cascata' },
  'torre-ecos': { sign: 'Placa: Torre dos Ecos — Viaduto de Madureira. Dizem que a torre canta quando o vento passa.', from: 'Parque Madureira', to: 'Torre dos Ecos — Viaduto de Madureira' },
  'estrada-vitoria': { sign: 'Placa: Estrada do Portela → Liga dos Campeões — Maracanã. Só os 8 insígnias passam daqui!', from: 'Torre dos Ecos', to: 'Estrada da Vitória — Estrada do Portela' },
  'liga': { sign: 'Placa: Liga dos Campeões — Maracanã. A Elite dos 4 e o Campeão esperam por você.', from: 'Estrada da Vitória', to: 'Liga dos Campeões — Maracanã' },
};
MAP_ORDER.forEach((id, i) => {
  const n = GENERATED_NODES[id]; if (!n) return;
  const prev = MAP_ORDER[i - 1];
  ROUTE_INFO[id] = { sign: n.sign, from: prev ? (MAP_META[prev]?.label || prev) : n.name, to: n.name };
});
