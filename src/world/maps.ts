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
    id: 'quarto', name: 'Quarto — Vila Aurora', w: 10, h: 8, ground: 0x7ec850,
    rows: ['##########', '#...P....#', '#........#', '#..F.....#', '#........#', '#...H....#', '#........#', '####D#####',
  ],
  },
  'vila-aurora': {
    id: 'vila-aurora', name: 'Vila Aurora', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '####################',
      '#TF....F.....F....T#',
      '#................F.#',
      '#...H.....L....H...#',
      '#.F.p..F..p..F.p.F.#',
      '#..pppppppppppppp..#',
      '#T.pppppppppppppp.T#',
      '#........pp........#',
      '#.wwF.ff.ppFgggggg.#',
      '#.ww...F.pp......g.#',
      '#F...C...pp....H.gF#',
      '#....ppppppppppp.g.#',
      '#T.F...S.pp.....FTT#',
      '#########D##########',
    ],
  },
  'rota-1': {
    id: 'rota-1', name: 'Rota 1 — Bosque Musgoso', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#TT....TSss......TT#',
      '#.ggggg..ss.Fggggg.#',
      '#.ggggg.Fss..ggggg.#',
      '#.ggggg..ss..ggggg.#',
      '#T.....T.ss.T.....T#',
      '#.FwwwF..ssssssggg.#',
      '#..wwwF..ssssssggg.#',
      '#T.....T.ss.T.....T#',
      '#.ggggg..ss..ggggg.#',
      '#.ggggg..ssF.ggggg.#',
      '#.ggggg.Fss..ggggg.#',
      '#TTF.....ss.T...FTT#',
      '#########D##########',
    ],
  },
  'cidade-pedra': {
    id: 'cidade-pedra', name: 'Cidade Pedrivale', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#TF....F.pp.F....FT#',
      '#........pp........#',
      '#...G....pp.#.C....#',
      '#T..p..F.pp.F.p...T#',
      '#...p....pp...p....#',
      '#.pppppppppppppppp.#',
      '#.pppppppppppppppp.#',
      '#.F..ff..pp..ff..F.#',
      '#.#....#.pp.#....#.#',
      '#...H....pp....H...#',
      '#...pppppppppppp...#',
      '#T...F.S.pp..F....T#',
      '#########D##########',
    ],
  },
  'cidade-cascata': {
    id: 'cidade-cascata', name: 'Cidade Cascália', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#TF......ss.ww....T#',
      '#........ss.ww.....#',
      '#...G....ss.ww.C...#',
      '#...s...FssFww.s...#',
      '#...s....ss.ww.s...#',
      '#.ssssssssssBBssss.#',
      '#.ssssssssssBBssss.#',
      '#.F......ss.ww.F..T#',
      '#.....wwFss.wwF....#',
      '#...H.ww.ss.ww..H..#',
      '#...sssssss.ww.....#',
      '#T.....S.ss.ww..FFT#',
      '#########D##########',
    ],
  },
  'torre-ecos': {
    id: 'torre-ecos', name: 'Torre dos Ecos', w: 16, h: 12, ground: 0x7ec850,
    rows: [
      '########D#######',
      '#T......pp....T#',
      '#..E....pp..E..#',
      '#....#..pp.#...#',
      '#.F.....pp.S.F.#',
      '#..pppppppppp..#',
      '#..pppppppppp..#',
      '#.......pp...F.#',
      '#...E...pp.....#',
      '#....#..pp..#..#',
      '#T....F.pp.F..T#',
      '########D#######',
    ],
  },
  'estrada-vitoria': {
    id: 'estrada-vitoria', name: 'Estrada da Vitória', w: 20, h: 14, ground: 0x7ec850,
    rows: [
      '#########D##########',
      '#T.......ss.....F.T#',
      '#.ggggg#.ss..gggg..#',
      '#.ggggg..ss..gggg..#',
      '#.ggggg..ss.#......#',
      '#.......Fss.....#..#',
      '#..#.....ss........#',
      '#T.....#.ss.#.....T#',
      '#........ss..ggggg.#',
      '#.gggg...ssF.ggggg.#',
      '#.gggg...ss.Sggggg.#',
      '#.gggg.#.ss.#......#',
      '#T.F.....ss.....F.T#',
      '#########D##########',
    ],
  },
  'liga': {
    id: 'liga', name: 'Liga dos Campeões — Planalto Coroa', w: 16, h: 12, ground: 0x7ec850,
    rows: [
      '########D#######',
      '#T...F..pp.....#',
      '#.......pp.....#',
      '#..F....pp..G..#',
      '#.......pp..p..#',
      '#.......ppppp..#',
      '#.......pp.....#',
      '#..F....pp.....#',
      '#.......pp..F..#',
      '#.......pp.S...#',
      '#T...F..pp...FT#',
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
  'quarto': { label: 'Vila Aurora', wild: 'Vila Aurora', region: 1, kind: 'special' },
  'vila-aurora': { label: 'Vila Aurora', wild: 'Vila Aurora', region: 1, kind: 'city' },
  'rota-1': { label: 'Bosque Musgoso', wild: 'Vila Aurora', region: 1, kind: 'route' },
  'cidade-pedra': { label: 'Cidade Pedrivale', wild: 'Cidade Pedrivale', gym: 1, needBadges: 1, region: 1, kind: 'city' },
  'cidade-cascata': { label: 'Cidade Cascália', wild: 'Cidade Cascália', gym: 2, needBadges: 2, region: 1, kind: 'city' },
  'torre-ecos': { label: 'Torre dos Ecos', wild: 'Cidade Faiscária', region: 1, kind: 'special' },
  'estrada-vitoria': { label: 'Estrada da Vitória', wild: 'Cidade Terravela', needBadges: 8, region: 1, kind: 'route' },
  'liga': { label: 'Liga dos Campeões — Planalto Coroa', wild: 'Cidade Terravela', needFlag: { flag: 'champion', msg: 'O caminho para o Norte só abre para quem é Campeão da Liga. Vença o Campeão do Planalto Coroa primeiro!' }, region: 1, kind: 'league' },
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
  'quarto': { sign: 'Placa: Vila Aurora. Sua casa fica aqui, e o Laboratório do Professor Cedro é logo ao sul.', from: 'Quarto — Vila Aurora', to: 'Vila Aurora' },
  'vila-aurora': { sign: 'Placa: Vila Aurora → Laboratório do Professor Cedro, ao norte. O Centro Kibo fica no meio da vila.', from: 'Quarto — Vila Aurora', to: 'Vila Aurora' },
  'rota-1': { sign: 'Placa: Bosque Musgoso → Cidade Pedrivale. Cuidado com a grama alta, tem KiboMon selvagem!', from: 'Vila Aurora', to: 'Rota do Parque — Floresta de Musgo' },
  'cidade-pedra': { sign: 'Placa: Pedrivale → Cidade Cascália. O ginásio de Rocha é logo ali, esculpido na pedreira.', from: 'Rota do Parque', to: 'Cidade Pedrivale' },
  'cidade-cascata': { sign: 'Placa: Cidade Cascália → Cidade Faiscária. O lago e as cascatas ficam ao norte do parque.', from: 'Cidade Pedrivale', to: 'Cidade Cascália' },
  'torre-ecos': { sign: 'Placa: Torre dos Ecos. Dizem que a torre canta quando o vento passa.', from: 'Cidade Cascália', to: 'Torre dos Ecos' },
  'estrada-vitoria': { sign: 'Placa: Estrada da Vitória → Liga dos Campeões — Planalto Coroa. Só os 8 insígnias passam daqui!', from: 'Torre dos Ecos', to: 'Estrada da Vitória — Estrada da Vitória' },
  'liga': { sign: 'Placa: Liga dos Campeões — Planalto Coroa. A Elite dos 4 e o Campeão esperam por você.', from: 'Estrada da Vitória', to: 'Liga dos Campeões — Planalto Coroa' },
};
MAP_ORDER.forEach((id, i) => {
  const n = GENERATED_NODES[id]; if (!n) return;
  const prev = MAP_ORDER[i - 1];
  ROUTE_INFO[id] = { sign: n.sign, from: prev ? (MAP_META[prev]?.label || prev) : n.name, to: n.name };
});

/** Tiles cobertos pelo desenho dos prédios (bloco de 3x2 em volta da letra): são sólidos. */
export function buildingFootprint(map: { id?: string; rows: string[] }): Set<string> {
  const out = new Set<string>();
  if (map.id === 'quarto') return out;
  map.rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== 'H' && c !== 'L' && c !== 'C' && c !== 'G') return;
    for (let yy = Math.max(0, y - 1); yy <= y; yy++) for (let xx = x - 1; xx <= x + 1; xx++) out.add(`${xx},${yy}`);
  }));
  return out;
}
