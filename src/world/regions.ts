// Geração dos mapas de cidades e rotas das duas regiões do KiboMon.
// Cada cidade e cada rota tem o seu próprio mapa (20x14), com a porta de entrada no alto e a
// de saída embaixo, para encaixar na ordem de viagem. Os layouts saem de gabaritos com
// variação determinística por id: a rua principal e as portas ficam sempre livres, e os
// prédios (Centro Kibo, ginásio, casas) mudam de lugar e de lado entre as cidades.
import type { MapDef } from '../engine/renderer';
import { BIOMES, type Biome } from '../engine/palette';

export type NodeKind = 'city' | 'route' | 'league' | 'special';
export interface ChainNode {
  id: string; kind: NodeKind; name: string;
  /** Nome da cidade (CITIES) cuja tabela de encontros vale neste mapa. */
  wild: string;
  /** Id do ginásio da cidade (1 a 16), se houver. */
  gym?: number;
  /** Insígnias necessárias para seguir para o próximo mapa (saída sul). */
  needBadges?: number;
  /** Flag necessária para seguir para o próximo mapa. */
  needFlag?: { flag: string; msg: string };
  region: 1 | 2;
  /** Texto da placa de rota. */
  sign: string;
}

const N = (n: ChainNode): ChainNode => n;
/** Mapas gerados, em ordem de viagem (norte para sul no jogo). Os mapas desenhados à mão ficam em maps.ts. */
export const GENERATED_NODES: Record<string, ChainNode> = Object.fromEntries([
  N({ id: 'rota-2', kind: 'route', name: 'Rota 2 — Estrada de Cascadura', wild: 'Parque Madureira — Cidade Cascata', region: 1, sign: 'Placa: Rota 2 → Parque Madureira. A grama alta aqui tem KiboMons de Água.' }),
  N({ id: 'rota-3', kind: 'route', name: 'Rota 3 — Linha do Trem', wild: 'Estação Madureira — Cidade Relâmpago', region: 1, sign: 'Placa: Rota 3 → Estação Madureira. Trilhos antigos, faíscas no ar.' }),
  N({ id: 'cidade-relampago', kind: 'city', name: 'Estação Madureira — Cidade Relâmpago', wild: 'Estação Madureira — Cidade Relâmpago', gym: 3, needBadges: 3, region: 1, sign: 'Placa: Estação Madureira. O ginásio Relâmpago fica ao lado da plataforma principal.' }),
  N({ id: 'rota-4', kind: 'route', name: 'Rota 4 — Caminho do Mercadão', wild: 'Mercadão de Madureira — Cidade Prisma', region: 1, sign: 'Placa: Rota 4 → Mercadão de Madureira. Cheiro de tempero e de aventura.' }),
  N({ id: 'cidade-prisma', kind: 'city', name: 'Mercadão de Madureira — Cidade Prisma', wild: 'Mercadão de Madureira — Cidade Prisma', gym: 4, needBadges: 4, region: 1, sign: 'Placa: Mercadão de Madureira. O ginásio Prisma é um labirinto de espelhos entre as barracas.' }),
  N({ id: 'rota-5', kind: 'route', name: 'Rota 5 — Via Anchieta', wild: 'Cidade Vapor — São Paulo (SP)', region: 1, sign: 'Placa: Rota 5 → Cidade Vapor, São Paulo. Fumaça à frente, olho aberto!' }),
  N({ id: 'cidade-toxica', kind: 'city', name: 'Cidade Vapor — São Paulo (SP)', wild: 'Cidade Vapor — São Paulo (SP)', gym: 5, needBadges: 5, region: 1, sign: 'Placa: Cidade Vapor. O ginásio Tóxico está atrás da fábrica velha.' }),
  N({ id: 'rota-6', kind: 'route', name: 'Rota 6 — Estrada Real', wild: 'Cidade do Ouro — Minas Gerais (MG)', region: 1, sign: 'Placa: Rota 6 → Cidade do Ouro, Minas Gerais. Ladeira que não acaba.' }),
  N({ id: 'cidade-mente', kind: 'city', name: 'Cidade do Ouro — Minas Gerais (MG)', wild: 'Cidade do Ouro — Minas Gerais (MG)', gym: 6, needBadges: 6, region: 1, sign: 'Placa: Cidade do Ouro. O Sábio Onírico espera no alto da ladeira.' }),
  N({ id: 'rota-7', kind: 'route', name: 'Rota 7 — Caminho do Sertão', wild: 'Cidade Brasa do Sertão — Nordeste', region: 1, sign: 'Placa: Rota 7 → Brasa do Sertão. Leve água e chapéu.' }),
  N({ id: 'cidade-vulcao', kind: 'city', name: 'Cidade Brasa do Sertão — Nordeste', wild: 'Cidade Brasa do Sertão — Nordeste', gym: 7, needBadges: 7, region: 1, sign: 'Placa: Brasa do Sertão. O ginásio Vulcão fica ao pé da montanha que ronca.' }),
  N({ id: 'rota-8', kind: 'route', name: 'Rota 8 — Coxilha do Sul', wild: 'Cidade do Pampa — Rio Grande do Sul (RS)', region: 1, sign: 'Placa: Rota 8 → Cidade do Pampa. Campo aberto e vento minuano.' }),
  N({ id: 'cidade-terra', kind: 'city', name: 'Cidade do Pampa — Rio Grande do Sul (RS)', wild: 'Cidade do Pampa — Rio Grande do Sul (RS)', gym: 8, needBadges: 8, region: 1, sign: 'Placa: Cidade do Pampa. Última insígnia antes da Liga, no Maracanã.' }),
  // ---- Região 2 ----
  N({ id: 'estrada-federal', kind: 'route', name: 'Estrada Federal — Rumo ao Norte', wild: 'Floresta Verde — Amazônia (AM)', region: 2, sign: 'Placa: Estrada Federal → Floresta Verde, Amazônia. A Segunda Jornada começa aqui!' }),
  N({ id: 'cidade-amazonia', kind: 'city', name: 'Floresta Verde — Amazônia (AM)', wild: 'Floresta Verde — Amazônia (AM)', gym: 9, needBadges: 9, region: 2, sign: 'Placa: Floresta Verde. O ginásio de Inseto fica na copa das árvores.' }),
  N({ id: 'rota-9', kind: 'route', name: 'Rota 9 — Beira do Rio Negro', wild: 'Cidade das Nuvens — Brasília (DF)', region: 2, sign: 'Placa: Rota 9 → Cidade das Nuvens, Brasília. O rio brilha ao sol.' }),
  N({ id: 'cidade-nuvens', kind: 'city', name: 'Cidade das Nuvens — Brasília (DF)', wild: 'Cidade das Nuvens — Brasília (DF)', gym: 10, needBadges: 10, region: 2, sign: 'Placa: Cidade das Nuvens. O ginásio de Voador é a torre mais alta.' }),
  N({ id: 'rota-10', kind: 'route', name: 'Rota 10 — Chapada dos Veadeiros', wild: 'Pantanal Dourado — Mato Grosso do Sul (MS)', region: 2, sign: 'Placa: Rota 10 → Pantanal Dourado. Cerrado e céu aberto.' }),
  N({ id: 'cidade-pantanal', kind: 'city', name: 'Pantanal Dourado — Mato Grosso do Sul (MS)', wild: 'Pantanal Dourado — Mato Grosso do Sul (MS)', gym: 11, needBadges: 11, region: 2, sign: 'Placa: Pantanal Dourado. O ginásio Normal é uma casa de campo sobre palafitas.' }),
  N({ id: 'rota-11', kind: 'route', name: 'Rota 11 — Estrada do Pantanal', wild: 'Cidade das Lendas — Paraty (RJ)', region: 2, sign: 'Placa: Rota 11 → Cidade das Lendas, Paraty. Dizem que a estrada some à noite.' }),
  N({ id: 'cidade-lendas', kind: 'city', name: 'Cidade das Lendas — Paraty (RJ)', wild: 'Cidade das Lendas — Paraty (RJ)', gym: 12, needBadges: 12, region: 2, sign: 'Placa: Cidade das Lendas. O ginásio Fantasma é o casarão do fim da rua.' }),
  N({ id: 'rota-12', kind: 'route', name: 'Rota 12 — Costa Verde', wild: 'Cidade da Capoeira — Salvador (BA)', region: 2, sign: 'Placa: Rota 12 → Cidade da Capoeira, Salvador. Cheiro de mar e de dendê.' }),
  N({ id: 'cidade-capoeira', kind: 'city', name: 'Cidade da Capoeira — Salvador (BA)', wild: 'Cidade da Capoeira — Salvador (BA)', gym: 13, needBadges: 13, region: 2, sign: 'Placa: Cidade da Capoeira. A roda do ginásio Lutador já está formada.' }),
  N({ id: 'rota-13', kind: 'route', name: 'Rota 13 — Vale do Paraíba', wild: 'Cidade do Aço — Volta Redonda (RJ)', region: 2, sign: 'Placa: Rota 13 → Cidade do Aço, Volta Redonda. Chaminés no horizonte.' }),
  N({ id: 'cidade-aco', kind: 'city', name: 'Cidade do Aço — Volta Redonda (RJ)', wild: 'Cidade do Aço — Volta Redonda (RJ)', gym: 14, needBadges: 14, region: 2, sign: 'Placa: Cidade do Aço. O ginásio Metálico é a siderúrgica no centro.' }),
  N({ id: 'rota-14', kind: 'route', name: 'Rota 14 — Serra da Mantiqueira', wild: 'Neblina — Campos do Jordão (SP)', region: 2, sign: 'Placa: Rota 14 → Neblina, Campos do Jordão. A subida é longa e fria.' }),
  N({ id: 'cidade-neblina', kind: 'city', name: 'Neblina — Campos do Jordão (SP)', wild: 'Neblina — Campos do Jordão (SP)', gym: 15, needBadges: 15, region: 2, sign: 'Placa: Neblina. O ginásio de Gelo é o chalé de cristal.' }),
  N({ id: 'rota-15', kind: 'route', name: 'Rota 15 — Estrada das Araucárias', wild: 'Cidade das Cataratas — Foz do Iguaçu (PR)', region: 2, sign: 'Placa: Rota 15 → Cidade das Cataratas, Foz do Iguaçu. Já dá para ouvir as quedas.' }),
  N({ id: 'cidade-cataratas', kind: 'city', name: 'Cidade das Cataratas — Foz do Iguaçu (PR)', wild: 'Cidade das Cataratas — Foz do Iguaçu (PR)', gym: 16, needBadges: 16, region: 2, sign: 'Placa: Cidade das Cataratas. A última insígnia está atrás da maior queda.' }),
  N({ id: 'estrada-suprema', kind: 'route', name: 'Estrada Suprema — Rumo ao Pão de Açúcar', wild: 'Cidade das Cataratas — Foz do Iguaçu (PR)', region: 2, sign: 'Placa: Estrada Suprema → Liga Suprema, Pão de Açúcar. Só quem tem as 16 insígnias passa.' }),
  N({ id: 'liga-suprema', kind: 'league', name: 'Liga Suprema — Pão de Açúcar', wild: 'Cidade das Cataratas — Foz do Iguaçu (PR)', region: 2, sign: 'Placa: Liga Suprema. A Elite dos 4 e a Campeã Dandara esperam no alto do morro.' }),
].map(n => [n.id, n]));

// ---------- gerador de mapas ----------
function rng(seed: string) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
type Grid = string[][];
const W = 20, Hh = 14, DOOR = 9;
function blank(): Grid {
  const g: Grid = Array.from({ length: Hh }, (_, y) => Array.from({ length: W }, (_, x) => (y === 0 || y === Hh - 1 || x === 0 || x === W - 1 ? '#' : '.')));
  g[0][DOOR] = 'D'; g[Hh - 1][DOOR] = 'D';
  return g;
}
const rows = (g: Grid) => g.map(r => r.join(''));
const set = (g: Grid, x: number, y: number, c: string, force = false) => { if (x <= 0 || y <= 0 || x >= W - 1 || y >= Hh - 1) return; if (!force && g[y][x] !== '.') return; g[y][x] = c; };

function buildCity(id: string, idx: number, pathTile: 'p' | 's', pond: boolean): string[] {
  const r = rng(id); const g = blank();
  // rua principal (coluna da porta) e rua transversal, sempre livres
  for (let y = 1; y < Hh - 1; y++) g[y][DOOR] = pathTile;
  for (let x = 2; x < W - 2; x++) g[6][x] = pathTile;
  const left = idx % 2 === 0;
  const gx = left ? 4 : 14, cx = left ? 14 : 4;
  // ginásio e Centro Kibo, com espaço livre à frente e ao lado direito (onde fica o NPC)
  g[3][gx] = 'G'; g[3][cx] = 'C';
  for (let y = 4; y <= 5; y++) { g[y][gx] = '.'; g[y][cx] = '.'; }
  // casas
  const houses: [number, number][] = [[gx + (left ? 5 : -5), 3], [left ? 3 : 15, 9], [left ? 15 : 3, 9], [gx, 10]];
  houses.forEach(([x, y], i) => { if (i < 2 + Math.floor(r() * 3) && g[y][x] === '.' && x !== DOOR && x + 1 !== DOOR) { g[y][x] = 'H'; } });
  if (pond) { for (let y = 9; y <= 11; y++) for (let x = 12; x <= 15; x++) set(g, x, y, 'w', true); }
  // árvores, flores e cercas
  for (let i = 0; i < 26; i++) { const x = 1 + Math.floor(r() * (W - 2)), y = 1 + Math.floor(r() * (Hh - 2)); if (x === DOOR || x === DOOR + 1 || x === DOOR - 1) continue; if (g[y][x] === '.' && (x <= 2 || x >= W - 3 || y >= Hh - 3 || r() < 0.25)) g[y][x] = r() < 0.7 ? 'T' : 'F'; }
  for (let x = 6; x <= 7; x++) set(g, x, 8, 'f'); for (let x = 12; x <= 13; x++) set(g, x, 8, 'f');
  set(g, DOOR - 2, 12, 'S'); set(g, DOOR + 2, 1, 'F');
  // a frente do ginásio e do Centro Kibo nunca fica bloqueada por árvore ou flor
  for (let y = 4; y <= 5; y++) { g[y][gx] = '.'; g[y][cx] = '.'; }
  return rows(g);
}

function buildRoute(id: string, density: number, lake: boolean, trees: number): string[] {
  const r = rng(id); const g = blank();
  for (let y = 1; y < Hh - 1; y++) g[y][DOOR] = r() < 0.5 ? 's' : 's';
  // corredor livre de 3 tiles ao redor do caminho; grama alta e árvores fora dele
  for (let i = 0; i < Math.floor(density * 90); i++) { const x = 1 + Math.floor(r() * (W - 2)), y = 1 + Math.floor(r() * (Hh - 2)); if (Math.abs(x - DOOR) <= 0 && true) continue; set(g, x, y, 'g'); }
  for (let y = 2; y < Hh - 2; y += 3) { const w = 2 + Math.floor(r() * 4); const x0 = r() < 0.5 ? 1 : W - 1 - w; for (let k = 0; k < w; k++) set(g, x0 + k, y, 'g', true); }
  for (let i = 0; i < trees; i++) { const x = 1 + Math.floor(r() * (W - 2)), y = 1 + Math.floor(r() * (Hh - 2)); if (Math.abs(x - DOOR) <= 1) continue; set(g, x, y, 'T', true); }
  if (lake) { const lx = r() < 0.5 ? 2 : 14; for (let y = 5; y <= 8; y++) for (let x = lx; x <= lx + 3; x++) set(g, x, y, 'w', true); }
  set(g, DOOR - 2, 1, 'S'); set(g, DOOR + 1, 11, 'F');
  // caminho sempre livre
  for (let y = 1; y < Hh - 1; y++) g[y][DOOR] = 's';
  return rows(g);
}

const LEAGUE_ROWS = [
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
];

// ---------- biomas (paletas) das cidades e rotas novas ----------
const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
const mix = (a: string, b: string, k: number) => { const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map(i => toHex(p(a, i) * (1 - k) + p(b, i) * k)).join(''); };
const ramp4 = (c: string): [string, string, string, string] => [mix(c, '#000000', 0.42), c, mix(c, '#ffffff', 0.22), mix(c, '#ffffff', 0.5)];
interface BiomeSpec { g: string; p: string; w: string; k: string; tree: string; sky: [string, string]; fl: string[]; particle: Biome['particle']; pc: string }
const B = (s: BiomeSpec): Biome => ({
  ground: ramp4(s.g), path: ramp4(s.p), tree: s.tree, treeDark: mix(s.tree, '#000000', 0.45), flower: s.fl,
  water: ramp4(s.w), cliff: [mix(s.k, '#000000', 0.45), s.k, mix(s.k, '#ffffff', 0.25), mix(s.k, '#000000', 0.65)], sky: s.sky, particle: s.particle, particleColor: s.pc,
});
const SPECS: Record<string, BiomeSpec> = {
  relampago: { g: '#7a8a52', p: '#a49c88', w: '#2a62b8', k: '#6a6a78', tree: '#4a7a3a', sky: ['#6a8ad0', '#f0f4a8'], fl: ['#facc15', '#ffffff'], particle: 'faisca', pc: '#facc15' },
  prisma: { g: '#58a850', p: '#d89a58', w: '#2a8ac8', k: '#a88a6a', tree: '#3a9a4a', sky: ['#5ab0f0', '#fff0c0'], fl: ['#f06aa0', '#ffd84a', '#7ae8ff', '#b07af0'], particle: 'petala', pc: '#f6a8d0' },
  toxica: { g: '#5a7a48', p: '#6a6270', w: '#4a6a3a', k: '#4a4a54', tree: '#4a6a3a', sky: ['#6a7a58', '#c8d89a'], fl: ['#b07ae8', '#9ae85a'], particle: 'poeira', pc: '#a8c870' },
  mente: { g: '#6a7aa8', p: '#8a82b0', w: '#3a4a9a', k: '#5a4a7a', tree: '#5a6ab0', sky: ['#4a3a8a', '#d0b8f0'], fl: ['#f0a8f0', '#ffffff'], particle: 'brilho', pc: '#d0b8f0' },
  vulcao: { g: '#a85a38', p: '#8a4a30', w: '#c8501e', k: '#4a2a22', tree: '#7a5a2a', sky: ['#c8502a', '#ffd89a'], fl: ['#ff9a3a', '#ffe04a'], particle: 'faisca', pc: '#ff8a3a' },
  terra: { g: '#9a6a3a', p: '#c8945a', w: '#2a7aa0', k: '#8a5a38', tree: '#5a7a3a', sky: ['#e0803a', '#ffe0a0'], fl: ['#e85a5a', '#ffffff'], particle: 'poeira', pc: '#d8a868' },
  amazonia: { g: '#2a7a3a', p: '#7a5a38', w: '#1e6a5a', k: '#4a3a28', tree: '#1e7a30', sky: ['#2a8a5a', '#c8f0a8'], fl: ['#ff6a8a', '#ffe04a', '#ffffff'], particle: 'folha', pc: '#8ae850' },
  nuvens: { g: '#78b878', p: '#d8d8c8', w: '#3a8ad8', k: '#a8b0b8', tree: '#4a9a58', sky: ['#4a98f0', '#f0faff'], fl: ['#ffffff', '#f0a8d0'], particle: 'brilho', pc: '#ffffff' },
  pantanal: { g: '#9aa850', p: '#c8a860', w: '#2a8a8a', k: '#8a7a50', tree: '#5a8a3a', sky: ['#f0a050', '#fff0b0'], fl: ['#ffd84a', '#ffffff', '#e85a8a'], particle: 'poeira', pc: '#f0d890' },
  lendas: { g: '#4a6a6a', p: '#7a7a8a', w: '#1e3a6a', k: '#4a4a5a', tree: '#3a5a58', sky: ['#2a2a5a', '#8a78b8'], fl: ['#c8a0f0', '#8ae8e8'], particle: 'brilho', pc: '#c8c0f0' },
  capoeira: { g: '#a8a050', p: '#d8a050', w: '#2a9ac8', k: '#b0703a', tree: '#4a9a3a', sky: ['#f08a3a', '#fff0b0'], fl: ['#ff5a5a', '#ffd84a', '#5ae8a8'], particle: 'petala', pc: '#ffb070' },
  aco: { g: '#6a7068', p: '#7a7a82', w: '#2a5a8a', k: '#5a5e6a', tree: '#4a6a4a', sky: ['#7a8aa0', '#d8e0e8'], fl: ['#e0e0e0', '#ffd84a'], particle: 'poeira', pc: '#c8ccd4' },
  neblina: { g: '#a8c8c0', p: '#c8d0d8', w: '#5a9ac8', k: '#8a98a8', tree: '#3a6a58', sky: ['#9ab8d8', '#f4faff'], fl: ['#ffffff', '#c8e8ff'], particle: 'neve', pc: '#ffffff' },
  cataratas: { g: '#3a9a58', p: '#a89870', w: '#1a8ac0', k: '#6a6a58', tree: '#2a8a40', sky: ['#4ab8e8', '#e8fff8'], fl: ['#ffffff', '#ffd84a', '#f08aa0'], particle: 'brilho', pc: '#b0f0ff' },
  federal: { g: '#b8884a', p: '#d8a868', w: '#2a8aa0', k: '#a8683a', tree: '#6a8a3a', sky: ['#f0904a', '#ffe8b0'], fl: ['#e85a5a', '#ffffff'], particle: 'poeira', pc: '#e8b878' },
  suprema: { g: '#5a7ac8', p: '#d8c890', w: '#2a5ab8', k: '#6a6a9a', tree: '#4a7ab0', sky: ['#4a3ab8', '#f0d8ff'], fl: ['#ffe04a', '#ffffff'], particle: 'brilho', pc: '#ffe04a' },
  ligasup: { g: '#4a9a6a', p: '#e8d090', w: '#2a8ac8', k: '#7a7a9a', tree: '#2e8a4a', sky: ['#f0b030', '#ffe8f0'], fl: ['#ffe04a', '#ffffff', '#ff8aa8'], particle: 'brilho', pc: '#ffd84a' },
};
/** Qual bioma cada mapa gerado usa. As rotas herdam o clima da cidade de destino. */
const BIOME_OF: Record<string, string> = {
  'rota-2': 'cidade-cascata', 'rota-3': 'relampago', 'cidade-relampago': 'relampago', 'rota-4': 'prisma', 'cidade-prisma': 'prisma', 'rota-5': 'toxica', 'cidade-toxica': 'toxica',
  'rota-6': 'mente', 'cidade-mente': 'mente', 'rota-7': 'vulcao', 'cidade-vulcao': 'vulcao', 'rota-8': 'terra', 'cidade-terra': 'terra',
  'estrada-federal': 'federal', 'cidade-amazonia': 'amazonia', 'rota-9': 'amazonia', 'cidade-nuvens': 'nuvens', 'rota-10': 'nuvens', 'cidade-pantanal': 'pantanal', 'rota-11': 'pantanal',
  'cidade-lendas': 'lendas', 'rota-12': 'lendas', 'cidade-capoeira': 'capoeira', 'rota-13': 'capoeira', 'cidade-aco': 'aco', 'rota-14': 'aco',
  'cidade-neblina': 'neblina', 'rota-15': 'neblina', 'cidade-cataratas': 'cataratas', 'estrada-suprema': 'suprema', 'liga-suprema': 'ligasup',
};
Object.entries(BIOME_OF).forEach(([mapId, key]) => { BIOMES[mapId] = BIOMES[key] || B(SPECS[key]); });

const GROUND_COLOR: Record<string, number> = { relampago: 0x7a8a52, prisma: 0x58a850, toxica: 0x5a7a48, mente: 0x6a7aa8, vulcao: 0xa85a38, terra: 0x9a6a3a, amazonia: 0x2a7a3a, nuvens: 0x78b878, pantanal: 0x9aa850, lendas: 0x4a6a6a, capoeira: 0xa8a050, aco: 0x6a7068, neblina: 0xa8c8c0, cataratas: 0x3a9a58, federal: 0xb8884a, suprema: 0x5a7ac8, ligasup: 0x4a9a6a };

/** Constrói todos os MapDef gerados. */
export function buildGeneratedMaps(): Record<string, MapDef> {
  const out: Record<string, MapDef> = {};
  let cityIdx = 0, routeIdx = 0;
  Object.values(GENERATED_NODES).forEach(n => {
    const bk = BIOME_OF[n.id] || 'federal';
    const ground = GROUND_COLOR[bk] ?? 0x7ec850;
    if (n.kind === 'city') {
      const pond = ['cidade-amazonia', 'cidade-pantanal', 'cidade-cataratas', 'cidade-capoeira', 'cidade-prisma'].includes(n.id);
      out[n.id] = { id: n.id, name: n.name, w: W, h: Hh, ground, rows: buildCity(n.id, cityIdx++, n.id.includes('lendas') || n.id.includes('mente') ? 'p' : 's', pond) };
    } else if (n.kind === 'league') {
      out[n.id] = { id: n.id, name: n.name, w: 16, h: 12, ground, rows: LEAGUE_ROWS.slice() };
    } else {
      const lake = ['rota-9', 'rota-10', 'rota-11', 'rota-15', 'rota-12'].includes(n.id);
      out[n.id] = { id: n.id, name: n.name, w: W, h: Hh, ground, rows: buildRoute(n.id, 0.55 + (routeIdx++ % 3) * 0.1, lake, 18 + (routeIdx % 4) * 4) };
    }
  });
  return out;
}
