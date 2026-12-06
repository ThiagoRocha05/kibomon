// Cenário em pixel art de 16 px por tile, no método do Luzaria: tudo é
// pintado uma vez em canvas pequenos com retângulos inteiros (nada de meio
// pixel), com rampa de tons, dithering Bayer, contorno de 1 px e luz vinda
// de cima à esquerda. O renderer só carimba esses canvas e amplia em número
// inteiro, então a imagem fica nítida em qualquer tela.
//
// v8: cada mapa tem um "estilo de mundo" (piso da cidade, tipo de árvore,
// chão do bioma, decoração e clima), para as cidades e rotas das duas regiões
// ficarem diferentes entre si. Os dados dos mapas não mudam: só o desenho.
import { mixHex, hash2, vnoise, OUTLINE, type Biome } from './palette';

export const TS = 16;
type Ctx = CanvasRenderingContext2D;
export type Layer = HTMLCanvasElement;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bayer = (x: number, y: number) => (BAYER[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

function mk(w: number, h: number): { c: HTMLCanvasElement; x: Ctx } {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
  return { c, x };
}
const R = (x: Ctx, col: string, px: number, py: number, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
const dark = (hex: string, k: number) => mixHex(hex, '#000000', k);
const lite = (hex: string, k: number) => mixHex(hex, '#ffffff', k);
/** Rampa de 5 tons em hexadecimal: [brilho, luz, base, sombra, fundo]. */
export function rampHex(hex: string): [string, string, string, string, string] {
  return [lite(hex, 0.42), lite(hex, 0.2), hex, mixHex(dark(hex, 0.26), '#2a1e5a', 0.12), mixHex(dark(hex, 0.52), '#1a1240', 0.18)];
}

/** Contorno de 1 px nos pixels transparentes vizinhos de pixels opacos (precisa de margem). */
function outline(c: HTMLCanvasElement, col = OUTLINE) {
  const x = c.getContext('2d')!; const w = c.width, h = c.height;
  const img = x.getImageData(0, 0, w, h); const d = img.data;
  const a = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h) ? 0 : d[(j * w + i) * 4 + 3];
  const out: [number, number][] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (a(i, j) > 0) continue;
    if (a(i - 1, j) > 200 || a(i + 1, j) > 200 || a(i, j - 1) > 200 || a(i, j + 1) > 200) out.push([i, j]);
  }
  x.fillStyle = col;
  for (const [i, j] of out) x.fillRect(i, j, 1, 1);
}

// ------------------------------------------------------- estilo do mundo --
export type FloorKind = 'cobble' | 'tile' | 'brick' | 'dirt' | 'plank' | 'flag';
export type TreeKind = 'round' | 'pine' | 'snowpine' | 'palm' | 'jungle' | 'cerrado';
export type DecorKind = 'lamp' | 'mailbox' | 'pot' | 'crate' | 'barrel' | 'lantern' | 'snowman' | 'buoy';
export interface WorldStyle {
  /** Cidade: o caminho de areia também vira piso da cidade e há decoração. */
  city: boolean;
  floor: FloorKind;
  /** Cores do piso [rejunte, sombra, base, luz]; sem isso, sai do caminho do bioma. */
  floorCols?: [string, string, string, string];
  /** Segunda cor do piso (ladrilho em xadrez, pedras alternadas). */
  floorAlt?: string;
  tree: TreeKind;
  decor: DecorKind[];
  /** Sombras de nuvem passando no chão. */
  clouds: boolean;
  /** Neblina/névoa clara passando (serra, cataratas). */
  fog: boolean;
  /** Cores da grama alta [fundo, base, luz, ponta] (neve e areia usam outra planta). */
  grass?: [string, string, string, string];
  /** Telhado e parede das casas da cidade. */
  roof?: string; wall?: string;
  /** Ajustes de paleta do bioma (sem mexer nos dados de palette.ts). */
  biome?: Partial<Biome>;
}

const SNOW: Partial<Biome> = {
  ground: ['#8fa6c8', '#cfdbec', '#e9f0f8', '#ffffff'], tree: '#2f6a58', treeDark: '#173a32',
  flower: ['#ffffff', '#bfe3ff', '#ff9ab8'], cliff: ['#5a6a80', '#8a9ab0', '#b8c6d8', '#36404e'],
  water: ['#2a5a8a', '#4a8ac0', '#8ac4e8', '#e0f6ff'], path: ['#6a7a8e', '#9aa8b8', '#c0ccd8', '#e4ecf4'],
};
const SNOW_GRASS: [string, string, string, string] = ['#2e4e58', '#4e7a78', '#7aa8a0', '#f4fbff'];
const DEFAULT_STYLE: WorldStyle = { city: false, floor: 'dirt', tree: 'round', decor: [], clouds: true, fog: false };
const ST: Record<string, Partial<WorldStyle>> = {
  'quarto': { clouds: false },
  'vila-aurora': { city: true, floor: 'dirt', decor: ['mailbox', 'lamp', 'pot'] },
  'rota-1': { tree: 'round' },
  'cidade-pedra': {
    city: true, floor: 'cobble', floorCols: ['#4a4650', '#7a7484', '#a49eaa', '#cbc6d0'], floorAlt: '#b4a690', decor: ['lamp', 'mailbox', 'pot'],
    roof: '#9a5a48', wall: '#e8dcc4',
    biome: { ground: ['#3a5a34', '#5a7e44', '#84a458', '#b4c87a'], flower: ['#f2d14a', '#ffffff', '#e86a8a'] },
  },
  'cidade-cascata': { city: true, floor: 'flag', floorCols: ['#8a7a5a', '#c0a878', '#dcc89a', '#f4e6c0'], decor: ['lamp', 'pot', 'mailbox'] },
  'torre-ecos': { clouds: false, fog: true, floor: 'flag' },
  'rota-2': { tree: 'round' },
  'rota-3': { tree: 'round' },
  'cidade-relampago': { city: true, floor: 'brick', floorCols: ['#5a4a48', '#8a4a3a', '#b0603e', '#d88a5a'], decor: ['lamp', 'crate', 'barrel'], roof: '#e0a020' },
  'cidade-prisma': { city: true, floor: 'tile', floorCols: ['#6a5a7a', '#d8b0d8', '#f4d0f0', '#fff0ff'], floorAlt: '#bfe8f4', decor: ['pot', 'lamp', 'crate'], roof: '#d85aa0' },
  'cidade-toxica': { city: true, floor: 'brick', floorCols: ['#3a3a40', '#5a5a64', '#76767e', '#9a9aa4'], decor: ['barrel', 'crate', 'lamp'], roof: '#6a7a4a', wall: '#d8d4c8' },
  'rota-5': { tree: 'round' },
  'cidade-mente': { city: true, floor: 'cobble', floorCols: ['#3a3450', '#6a6488', '#8e88aa', '#b8b2d0'], floorAlt: '#a8a0c0', decor: ['lantern', 'pot'], roof: '#5a4ab0' },
  'rota-7': { tree: 'cerrado' },
  'cidade-vulcao': { city: true, floor: 'dirt', tree: 'cerrado', decor: ['barrel', 'pot'], roof: '#c8502a', wall: '#f0d8b0' },
  'rota-8': { tree: 'round' },
  'cidade-terra': { city: true, floor: 'dirt', decor: ['barrel', 'mailbox', 'lamp'], roof: '#a8502e' },
  'estrada-vitoria': { tree: 'cerrado' },
  'liga': { city: true, floor: 'tile', floorCols: ['#8a7a5a', '#d8c088', '#f0dca8', '#fff4d0'], floorAlt: '#e8cc90', decor: ['lamp'] },
  // ---- Região 2: cada bioma com cara própria ----
  'estrada-federal': { tree: 'cerrado' },
  'cidade-amazonia': {
    city: true, floor: 'plank', floorCols: ['#3a2414', '#7a4e2a', '#9a6838', '#c08a52'], tree: 'jungle', decor: ['pot', 'lantern', 'crate'], roof: '#6a8a3a', wall: '#e8d4a8',
  },
  'rota-9': { tree: 'jungle' },
  'cidade-nuvens': { city: true, floor: 'tile', floorCols: ['#7a8aa0', '#c8d4e4', '#e8eef6', '#ffffff'], floorAlt: '#b8d4f0', decor: ['lamp', 'pot', 'mailbox'], roof: '#3c8ad6', wall: '#f4f8fc' },
  'rota-10': {
    tree: 'cerrado',
    biome: { ground: ['#6a5a24', '#a08a3a', '#c4ae56', '#e2d088'], tree: '#6a8a34', treeDark: '#3a4a1a', flower: ['#f0c020', '#e86ab0', '#ffffff'], path: ['#8a4a2a', '#b0683a', '#cc8a52', '#e4ac78'] },
  },
  'cidade-pantanal': {
    city: true, floor: 'plank', floorCols: ['#3a2a18', '#6a5034', '#8a6a44', '#ae8c5e'], tree: 'palm', decor: ['crate', 'buoy', 'pot'], roof: '#c8843a', wall: '#f4e4c0',
    biome: { ground: ['#3e5e34', '#5e8240', '#86a654', '#bcd07c'], tree: '#4a8a3a' },
  },
  'rota-11': { tree: 'palm', biome: { ground: ['#2e4e34', '#4a7044', '#6e9454', '#a8c47a'], tree: '#3e7a3a', treeDark: '#1e3e1e' } },
  'cidade-lendas': { city: true, floor: 'cobble', floorCols: ['#24263a', '#4a4c60', '#6a6c80', '#8e90a4'], floorAlt: '#5e5468', decor: ['lantern', 'pot'], roof: '#5a3a6a', wall: '#d8d0c0' },
  'rota-12': {
    tree: 'palm', clouds: true, grass: ['#6a7a3a', '#8aa04a', '#b0c462', '#e4ec9a'],
    biome: {
      ground: ['#c09a5a', '#e2c488', '#f2dcaa', '#fff2d0'], tree: '#3a9a48', treeDark: '#1e5a28', flower: ['#ff8a8a', '#ffffff', '#ffd84a'],
      water: ['#0a5a7a', '#1898b4', '#48d0d8', '#c4fff4'], path: ['#b08850', '#d0a868', '#e8c890', '#fae4b8'], cliff: ['#7a6a50', '#a8926e', '#ccb490', '#4a3e2c'],
    },
  },
  'cidade-capoeira': { city: true, floor: 'cobble', floorCols: ['#5a3a2a', '#b07a4a', '#d09a62', '#ecc08a'], floorAlt: '#c88a8a', tree: 'palm', decor: ['pot', 'lamp', 'barrel'], roof: '#e85a5a', wall: '#fff0b0' },
  'rota-13': { tree: 'round', biome: { ground: ['#3a4434', '#56624a', '#727e60', '#9aa482'], tree: '#4a6a44', treeDark: '#24341f' } },
  'cidade-aco': {
    city: true, floor: 'brick', floorCols: ['#2e3036', '#54565e', '#6e7078', '#8e9098'], decor: ['crate', 'barrel', 'lamp'], roof: '#5a6070', wall: '#c8ccd4',
    biome: { ground: ['#3a4038', '#566052', '#727c6a', '#9aa28c'], tree: '#46663e', treeDark: '#223220' },
  },
  'rota-14': { tree: 'snowpine', fog: true, clouds: false, biome: SNOW, grass: SNOW_GRASS },
  'cidade-neblina': { city: true, floor: 'cobble', floorCols: ['#4a5466', '#8a96a8', '#aab4c4', '#d4dce8'], floorAlt: '#9aa8ba', tree: 'snowpine', decor: ['lamp', 'snowman', 'mailbox'], clouds: false, fog: true, roof: '#7a4a3a', wall: '#e8d8c0', biome: SNOW, grass: SNOW_GRASS },
  'rota-15': { tree: 'pine', biome: { ground: ['#2a4a3a', '#3e6a4a', '#5a8a5a', '#8ab47a'], tree: '#2a6a4a', treeDark: '#123a28' } },
  'cidade-cataratas': { city: true, floor: 'flag', floorCols: ['#4a5a4a', '#8a9a7a', '#aab89a', '#d0dcc0'], decor: ['lamp', 'pot', 'mailbox'], fog: true, roof: '#2e8a8a' },
  'estrada-suprema': { tree: 'pine' },
  'liga-suprema': { city: true, floor: 'tile', floorCols: ['#7a6a3a', '#e0c070', '#f4dc98', '#fff4cc'], floorAlt: '#d8b860', decor: ['lamp'] },
};
export function styleFor(mapId: string): WorldStyle { return { ...DEFAULT_STYLE, ...(ST[mapId] || {}) }; }
/** Bioma com os ajustes do estilo aplicados (cópia, nunca altera o original). */
export function styledBiome(b: Biome, s: WorldStyle): Biome { return s.biome ? { ...b, ...s.biome } : b; }
/** Bioma usado só para pintar a grama alta (troca as cores do chão pelas da planta). */
export function grassBiome(b: Biome, s: WorldStyle): Biome { return s.grass ? { ...b, ground: s.grass } : b; }

// ------------------------------------------------------------------ chão --
const isPathCh = (ch: string) => ch === 'p' || ch === 's' || ch === 'D' || ch === 'B';
const isWaterCh = (ch: string) => ch === 'w' || ch === 'B';

export interface BakeMap { id: string; w: number; h: number; rows: string[]; }

/** Pinta o mapa inteiro (só o chão) em um canvas de w*16 x h*16. */
export function bakeGround(map: BakeMap, b: Biome, seed: number, st: WorldStyle = DEFAULT_STYLE): Layer {
  const { c, x } = mk(map.w * TS, map.h * TS);
  const at = (tx: number, ty: number) => (map.rows[ty]?.[tx] ?? '#');
  const indoor = map.id === 'quarto';
  if (indoor) { bakeIndoorFloor(x, map, b); return c; }

  const gLight = mixHex(b.ground[1], b.ground[2], 0.3), gDark = mixHex(b.ground[1], b.ground[0], 0.12), gDeep = mixHex(b.ground[1], b.ground[0], 0.32);
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    const ch = at(tx, ty);
    const X = tx * TS, Y = ty * TS;
    if (ch === 'w') { bakeWater(x, tx, ty, b, seed, at); continue; }
    if (ch === 'B') { bakeWater(x, tx, ty, b, seed, at); bakeBridge(x, tx, ty, at); continue; }
    // grama base: duas escalas de ruído, dithering Bayer entre tons vizinhos
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const gx = X + i, gy = Y + j;
      const n = vnoise(gx, gy, 44, seed + 40) * 0.72 + vnoise(gx, gy, 11, seed + 41) * 0.28 + (bayer(gx, gy) - 0.5) * 0.07;
      const t = bayer(gx, gy);
      void t;
      const col = n < 0.3 ? gDeep : n < 0.4 ? gDark : n > 0.68 ? gLight : b.ground[1];
      R(x, col, gx, gy);
    }
    if (ch === 'g') { bakeTallGrassBase(x, tx, ty, grassBiome(b, st)); continue; }
    if (isPathCh(ch)) {
      const useFloor = ch === 'p' || (st.city && ch === 's') || (ch === 'D' && st.city);
      if (useFloor && st.floor !== 'dirt') bakeFloor(x, tx, ty, ch, b, st, seed, at);
      else bakePath(x, tx, ty, ch, b, seed, at, st.city);
      if (ch === 'D') bakeGate(x, tx, ty, at);
      continue;
    }
    // sombra suave da grama encostada no meio-fio do piso
    if (st.city && st.floor !== 'dirt') {
      if (isPathCh(at(tx, ty - 1))) for (let i = 0; i < TS; i++) if (bayer(X + i, Y) < 0.7) R(x, gDark, X + i, Y);
      if (isPathCh(at(tx - 1, ty))) for (let j = 0; j < TS; j++) if (bayer(X, Y + j) < 0.7) R(x, gDark, X, Y + j);
    }
    // detalhes soltos: tufo, pedrinha, florzinha (as flores de F são animadas no renderer)
    const h1 = hash2(tx, ty, 5);
    const ox = 2 + Math.floor(hash2(tx, ty, 6) * 11), oy = 4 + Math.floor(hash2(tx, ty, 7) * 9);
    if (h1 < 0.17) {
      R(x, b.ground[0], X + ox, Y + oy, 1, 2); R(x, b.ground[3], X + ox - 1, Y + oy - 1, 1, 2);
      R(x, b.ground[0], X + ox + 2, Y + oy + 1, 1, 2); R(x, b.ground[3], X + ox + 1, Y + oy, 1, 2);
    } else if (h1 < 0.2) {
      R(x, b.cliff[3], X + ox, Y + oy + 1, 3, 1); R(x, b.cliff[2], X + ox, Y + oy, 3, 1); R(x, lite(b.cliff[2], 0.4), X + ox, Y + oy, 1, 1);
    } else if (h1 < 0.255 && ch !== 'F') {
      const f = b.flower[Math.floor(hash2(tx, ty, 9) * b.flower.length) % b.flower.length];
      R(x, b.ground[0], X + ox, Y + oy + 2, 1, 2);
      R(x, dark(f, 0.25), X + ox - 1, Y + oy, 3, 3); R(x, f, X + ox - 1, Y + oy, 2, 2); R(x, '#fff7c0', X + ox, Y + oy + 1, 1, 1);
    }
  }
  // sombras suaves no chão: copa das árvores e base das casas (luz vinda de cima à esquerda)
  x.save();
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    const ch = at(tx, ty), X = tx * TS, Y = ty * TS;
    const border = tx === 0 || ty === 0 || tx === map.w - 1 || ty === map.h - 1;
    if (ch === 'T' && !border) {
      x.globalAlpha = 0.2; x.fillStyle = '#0b1a14';
      x.beginPath(); x.ellipse(X + 11, Y + 14, 12, 5, 0, 0, Math.PI * 2); x.fill();
    } else if (ch === 'H' || ch === 'L' || ch === 'C' || ch === 'G') {
      x.globalAlpha = 0.24; x.fillStyle = '#0b1a14';
      x.beginPath(); x.ellipse(X + 11, Y + TS + 2, 22, 4.5, 0, 0, Math.PI * 2); x.fill();
    }
  }
  x.restore();
  return c;
}

function bakeIndoorFloor(x: Ctx, map: BakeMap, b: Biome) {
  // assoalho de tábuas compridas, com emendas desencontradas e veio da madeira
  const wood = rampHex('#b07a46');
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    const X = tx * TS, Y = ty * TS;
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const gx = X + i, gy = Y + j;
      const board = Math.floor(gy / 5);
      const seamX = (gx + Math.floor(hash2(board, 1, 9) * 40)) % 40 === 0;
      const seam = gy % 5 === 4 || seamX;
      const grain = vnoise(gx * 0.5, gy * 3, 4, 11 + board);
      const tone = hash2(board, Math.floor((gx + Math.floor(hash2(board, 1, 9) * 40)) / 40), 3) < 0.5 ? wood[2] : mixHex(wood[2], wood[1], 0.35);
      R(x, seam ? wood[4] : gy % 5 === 0 ? wood[1] : grain > 0.68 ? wood[3] : tone, gx, gy);
    }
  }
  // tapete redondo no centro do quarto
  const cx = map.w * TS / 2, cy = map.h * TS / 2 + 6, rx = 34, ry = 20;
  for (let gy = cy - ry; gy <= cy + ry; gy++) for (let gx = cx - rx; gx <= cx + rx; gx++) {
    const d = ((gx - cx) / rx) ** 2 + ((gy - cy) / ry) ** 2;
    if (d > 1) continue;
    const ring = d > 0.82 ? '#3a5aa8' : d > 0.7 ? '#f4e6c0' : d > 0.42 ? '#5a86e0' : d > 0.32 ? '#f0c040' : '#7aa4f0';
    R(x, ring, gx, gy);
  }
  // sombra do rodapé sob a parede de cima
  for (let tx = 0; tx < map.w; tx++) { x.globalAlpha = 0.25; R(x, '#000', tx * TS, TS + 2, TS, 2); x.globalAlpha = 1; }
  void b;
}

function bakeWater(x: Ctx, tx: number, ty: number, b: Biome, seed: number, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const gx = X + i, gy = Y + j;
    const n = vnoise(gx, gy, 7, seed + 11);
    const t = bayer(gx, gy);
    let col = b.water[1];
    if (n > 0.64 + (t - 0.5) * 0.14) col = mixHex(b.water[1], b.water[2], 0.55);
    else if (n < 0.3 + (t - 0.5) * 0.14) col = mixHex(b.water[1], b.water[0], 0.45);
    R(x, col, gx, gy);
  }
  // margem: sombra da borda no alto e bordas laterais escuras (a espuma é animada no renderer)
  const land = (cx: number, cy: number) => !isWaterCh(at(cx, cy));
  if (land(tx, ty - 1)) { R(x, b.water[0], X, Y, TS, 3); R(x, dark(b.water[0], 0.35), X, Y, TS, 1); R(x, b.cliff[1], X, Y, TS, 1); }
  if (land(tx - 1, ty)) { R(x, mixHex(b.water[0], b.water[1], 0.4), X, Y, 2, TS); R(x, b.water[0], X, Y, 1, TS); }
  if (land(tx + 1, ty)) { R(x, mixHex(b.water[0], b.water[1], 0.4), X + TS - 2, Y, 2, TS); R(x, b.water[0], X + TS - 1, Y, 1, TS); }
  if (land(tx, ty + 1)) { R(x, mixHex(b.water[1], b.water[2], 0.5), X, Y + TS - 2, TS, 2); }
  // quinas externas arredondadas: a margem de terra avança 2 px na diagonal
  const g = b.ground[1], gd = b.ground[0];
  const round = (u: boolean, l: boolean, px: number, py: number, sx: number, sy: number) => {
    if (!u || !l) return;
    R(x, g, X + px, Y + py, 3, 1); R(x, g, X + px + (sx < 0 ? 1 : 0), Y + py + sy, 2, 1); R(x, g, X + px + (sx < 0 ? 2 : 0), Y + py + 2 * sy, 1, 1);
    R(x, gd, X + px + (sx < 0 ? 0 : 2), Y + py + sy, 1, 1);
  };
  round(land(tx, ty - 1), land(tx - 1, ty), 0, 0, 1, 1);
  round(land(tx, ty - 1), land(tx + 1, ty), TS - 3, 0, -1, 1);
  round(land(tx, ty + 1), land(tx - 1, ty), 0, TS - 1, 1, -1);
  round(land(tx, ty + 1), land(tx + 1, ty), TS - 3, TS - 1, -1, -1);
}

function bakeBridge(x: Ctx, tx: number, ty: number, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  const wood = rampHex('#a8743e');
  for (let j = 0; j < TS; j += 4) {
    R(x, wood[2], X, Y + j, TS, 3); R(x, wood[1], X, Y + j, TS, 1); R(x, wood[4], X, Y + j + 3, TS, 1);
    R(x, wood[3], X + 3 + ((j >> 2) * 5) % 9, Y + j + 1, 1, 1);
  }
  const waterSide = (cx: number, cy: number) => at(cx, cy) === 'w';
  if (waterSide(tx - 1, ty)) { R(x, wood[4], X, Y, 3, TS); R(x, wood[1], X + 1, Y, 1, TS); }
  if (waterSide(tx + 1, ty)) { R(x, wood[4], X + TS - 3, Y, 3, TS); R(x, wood[1], X + TS - 2, Y, 1, TS); }
}

/** Trilha de terra batida, com borda irregular comida pela grama. */
function bakePath(x: Ctx, tx: number, ty: number, ch: string, b: Biome, seed: number, at: (x: number, y: number) => string, city: boolean) {
  const X = tx * TS, Y = ty * TS;
  const sand = ch === 's' && !city;
  const p = sand ? b.path.map((c) => lite(c, 0.28)) : b.path;
  const nb = { u: !isPathCh(at(tx, ty - 1)), d: !isPathCh(at(tx, ty + 1)), l: !isPathCh(at(tx - 1, ty)), r: !isPathCh(at(tx + 1, ty)) };
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const gx = X + i, gy = Y + j;
    let d = 99;
    if (nb.u) d = Math.min(d, j - Math.floor(hash2(gx, 1, seed) * 3));
    if (nb.d) d = Math.min(d, TS - 1 - j - Math.floor(hash2(gx, 2, seed) * 3));
    if (nb.l) d = Math.min(d, i - Math.floor(hash2(gy, 3, seed) * 3));
    if (nb.r) d = Math.min(d, TS - 1 - i - Math.floor(hash2(gy, 4, seed) * 3));
    if (d < 0) continue; // grama aparece
    const n = vnoise(gx, gy, 5, seed + 21);
    let col = p[2];
    const t = bayer(gx, gy);
    if (n > 0.62 + (t - 0.5) * 0.18) col = p[3];
    else if (n < 0.34 + (t - 0.5) * 0.18) col = p[1];
    if (d === 0) col = p[0];
    else if (d === 1 && (nb.d || nb.r)) col = p[1];
    R(x, col, gx, gy);
  }
  // pedrinhas e marcas de roda
  for (let k = 0; k < 2; k++) {
    if (hash2(tx, ty, 60 + k) < 0.55) {
      const sx = X + 3 + Math.floor(hash2(tx, ty, 62 + k) * 9), sy = Y + 3 + Math.floor(hash2(tx, ty, 64 + k) * 9);
      R(x, p[0], sx, sy + 1, 2, 1); R(x, lite(p[3], 0.2), sx, sy, 2, 1);
    }
  }
}

/** Piso de cidade: paralelepípedo, ladrilho, tijolo, laje ou tábuas, com meio-fio nas bordas. */
function bakeFloor(x: Ctx, tx: number, ty: number, ch: string, b: Biome, st: WorldStyle, seed: number, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  const fc = st.floorCols || [b.path[0], b.path[1], b.path[2], b.path[3]];
  const [mortar, sh, base, hi] = fc;
  const alt = st.floorAlt || mixHex(base, sh, 0.35);
  const open = (cx: number, cy: number) => !isPathCh(at(cx, cy));
  const nb = { u: open(tx, ty - 1), d: open(tx, ty + 1), l: open(tx - 1, ty), r: open(tx + 1, ty) };
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const gx = X + i, gy = Y + j;
    let col = base;
    if (st.floor === 'cobble') {
      // paralelepípedos 6x5 em fiada desencontrada, cada pedra com tom próprio
      const row = Math.floor(gy / 5), off = (row % 2) * 3;
      const col6 = Math.floor((gx + off) / 6);
      const lx = (gx + off) % 6, ly = gy % 5;
      const hs = hash2(col6, row, seed + 7);
      const stone = hs < 0.22 ? alt : hs < 0.5 ? mixHex(base, hi, 0.25) : base;
      if (lx === 5 || ly === 4) col = mortar;
      else if ((lx === 0 && ly === 0) || (lx === 4 && ly === 3)) col = mortar; // quina arredondada
      else if (ly === 0 || lx === 0) col = mixHex(stone, hi, 0.55);
      else if (ly === 3 || lx === 4) col = mixHex(stone, sh, 0.5);
      else col = stone;
    } else if (st.floor === 'tile') {
      // ladrilhos 8x8 em xadrez com bisel claro em cima/esquerda
      const lx = gx & 7, ly = gy & 7;
      const chk = ((gx >> 3) + (gy >> 3)) % 2 === 0;
      const t0 = chk ? base : alt;
      if (lx === 7 || ly === 7) col = mortar;
      else if (lx === 0 || ly === 0) col = mixHex(t0, hi, 0.6);
      else if (lx === 6 || ly === 6) col = mixHex(t0, sh, 0.45);
      else col = (lx === 2 && ly === 2) ? mixHex(t0, hi, 0.4) : t0;
    } else if (st.floor === 'brick') {
      // tijolos 8x4 em fiada desencontrada, rejunte escuro
      const row = Math.floor(gy / 4), off = (row % 2) * 4;
      const lx = (gx + off) % 8, ly = gy % 4;
      const hs = hash2(Math.floor((gx + off) / 8), row, seed + 9);
      const brick = hs < 0.3 ? mixHex(base, sh, 0.35) : hs > 0.8 ? mixHex(base, hi, 0.3) : base;
      if (lx === 7 || ly === 3) col = mortar;
      else if (ly === 0) col = mixHex(brick, hi, 0.45);
      else col = brick;
    } else if (st.floor === 'flag') {
      // lajes grandes 8x8 desencontradas, quinas cortadas
      const row = Math.floor(gy / 8), off = (row % 2) * 4;
      const lx = (gx + off) % 8, ly = gy % 8;
      const hs = hash2(Math.floor((gx + off) / 8), row, seed + 13);
      const slab = hs < 0.33 ? mixHex(base, sh, 0.25) : hs > 0.75 ? mixHex(base, hi, 0.3) : base;
      const corner = (lx === 0 || lx === 6) && (ly === 0 || ly === 6);
      if (lx === 7 || ly === 7 || corner) col = mortar;
      else if (ly === 0 || lx === 0) col = mixHex(slab, hi, 0.5);
      else if (ly === 6 || lx === 6) col = mixHex(slab, sh, 0.4);
      else col = vnoise(gx, gy, 3, seed) > 0.72 ? mixHex(slab, sh, 0.2) : slab;
    } else if (st.floor === 'plank') {
      // passarela de tábuas (palafitas): tábuas na vertical, pregos
      const lx = gx % 5;
      const boardId = Math.floor(gx / 5);
      const endY = Math.floor(hash2(boardId, 2, seed) * 16);
      const hs = hash2(boardId, Math.floor((gy + endY) / 16), seed + 5);
      const plank = hs < 0.3 ? mixHex(base, sh, 0.3) : hs > 0.78 ? mixHex(base, hi, 0.3) : base;
      if (lx === 4) col = mortar;
      else if ((gy + endY) % 16 === 0) col = sh;
      else if (lx === 0) col = mixHex(plank, hi, 0.45);
      else col = vnoise(gx * 3, gy * 0.6, 4, seed) > 0.7 ? mixHex(plank, sh, 0.35) : plank;
      if (lx === 2 && (gy + endY) % 16 === 2) col = '#2a1e18';
    }
    R(x, col, gx, gy);
  }
  // meio-fio: faixa de pedra clara com contorno escuro onde o piso encontra a grama
  const curb = st.floor === 'plank' ? sh : mixHex(hi, '#ffffff', 0.25);
  const curbDk = st.floor === 'plank' ? mortar : dark(mortar, 0.25);
  if (nb.u) { R(x, curbDk, X, Y, TS, 1); R(x, curb, X, Y + 1, TS, 1); }
  if (nb.d) { R(x, curb, X, Y + TS - 2, TS, 1); R(x, curbDk, X, Y + TS - 1, TS, 1); }
  if (nb.l) { R(x, curbDk, X, Y, 1, TS); R(x, curb, X + 1, Y, 1, TS); }
  if (nb.r) { R(x, curb, X + TS - 2, Y, 1, TS); R(x, curbDk, X + TS - 1, Y, 1, TS); }
  // quinas internas (piso nos dois lados, grama na diagonal)
  const corner = (dx: number, dy: number, px: number, py: number) => {
    if (!open(tx + dx, ty) && !open(tx, ty + dy) && open(tx + dx, ty + dy)) { R(x, curbDk, X + px, Y + py, 1, 1); }
  };
  corner(-1, -1, 0, 0); corner(1, -1, TS - 1, 0); corner(-1, 1, 0, TS - 1); corner(1, 1, TS - 1, TS - 1);
  void ch;
}

/** Porta de mapa: duas colunas de madeira e um batente. */
function bakeGate(x: Ctx, tx: number, ty: number, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  const wood = rampHex('#8a5a34');
  const wallL = at(tx - 1, ty) === '#', wallR = at(tx + 1, ty) === '#';
  if (wallL) { R(x, OUTLINE, X, Y, 3, TS); R(x, wood[2], X, Y, 2, TS); R(x, wood[1], X, Y, 1, TS); }
  if (wallR) { R(x, OUTLINE, X + TS - 3, Y, 3, TS); R(x, wood[3], X + TS - 2, Y, 2, TS); R(x, wood[2], X + TS - 3, Y, 1, TS); }
  if (wallL || wallR) { R(x, wood[4], X, Y, TS, 3); R(x, wood[2], X, Y, TS, 2); R(x, wood[1], X, Y, TS, 1); }
  else { R(x, wood[3], X + 2, Y + 11, TS - 4, 4); R(x, wood[2], X + 3, Y + 12, TS - 6, 2); R(x, wood[1], X + 4, Y + 12, TS - 8, 1); }
}

/** Fundo escuro da grama alta (as folhas são desenhadas e animadas pelo renderer). */
function bakeTallGrassBase(x: Ctx, tx: number, ty: number, b: Biome) {
  const X = tx * TS, Y = ty * TS;
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const t = bayer(X + i, Y + j);
    R(x, t < 0.5 ? b.ground[0] : dark(b.ground[0], 0.2), X + i, Y + j);
  }
}

// --------------------------------------------- grama alta e flores vivas --
const BLADES: [number, number, number][] = [[1, 15, 6], [6, 16, 7], [11, 15, 6], [3, 9, 6], [9, 10, 7], [13, 8, 5], [0, 5, 4], [7, 4, 5]];
const grassCache = new Map<string, Layer>();
/** Moita de grama alta 16x20 (sobe 4 px acima do tile). lean: -1, 0 ou 1. */
export function grassSprite(b: Biome, lean: number, part: 'all' | 'front' = 'all'): Layer {
  const key = `${b.ground.join()}|${lean}|${part}`;
  const hit = grassCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS, TS + 4);
  const base = dark(b.ground[0], 0.45);
  BLADES.forEach(([bx, by, hh], k) => {
    if (part === 'front' && by < 12) return;
    const px = bx, py = by + 4;
    const tip = lean * (hh > 5 ? 2 : 1);
    // três folhas em leque: luz na esquerda, sombra na direita, ponta clara inclinada
    for (let r = 0; r < hh; r++) {
      const sx = Math.round(tip * (r / hh) ** 2);
      const y = py - r;
      R(x, base, px + 1 - sx, y, 1, 1);
      if (r < hh - 1) { R(x, base, px - sx, y, 1, 1); R(x, base, px + 2 - sx, y, 1, 1); }
      if (r > 0 && r < hh - 1) R(x, b.ground[1], px + 1 - sx, y, 1, 1);
      if (r > 1 && r < hh - 2) { R(x, b.ground[2], px - sx, y, 1, 1); R(x, mixHex(b.ground[1], base, 0.4), px + 2 - sx, y, 1, 1); }
    }
    const tx = Math.round(tip);
    R(x, b.ground[3], px + 1 - tx, py - hh + 1, 1, 1);
    R(x, dark(b.ground[0], 0.55), px, py, 3, 1);
    void k;
  });
  grassCache.set(key, c);
  return c;
}

const flowerCache = new Map<string, Layer>();
/** Canteiro de flores do tile F em 2 quadros (as flores balançam com o vento). */
export function flowerSprite(b: Biome, variant: number, frame: number): Layer {
  const key = `${b.flower.join()}|${b.ground[0]}|${variant}|${frame}`;
  const hit = flowerCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS, TS);
  const spots: [number, number][] = [[3, 4], [10, 3], [6, 9], [12, 10], [2, 12]];
  spots.forEach(([fx, fy], k) => {
    if ((variant + k) % 5 === 4) return;
    const f = b.flower[(variant + k) % b.flower.length];
    const sway = frame === 1 ? (k % 2 ? 1 : -1) : 0;
    R(x, dark(b.ground[0], 0.2), fx + 1, fy + 3, 1, 3);
    R(x, b.ground[2], fx + 2, fy + 4, 1, 1);
    const hx = fx + sway;
    R(x, dark(f, 0.35), hx, fy + 1, 3, 2);
    R(x, f, hx, fy, 3, 2); R(x, f, hx + 1, fy - 1, 1, 1); R(x, lite(f, 0.5), hx, fy, 1, 1);
    R(x, '#ffe06a', hx + 1, fy + 1, 1, 1);
  });
  flowerCache.set(key, c);
  return c;
}

/** Espuma animada da margem: 4 quadros por combinação de bordas (máscara u,d,l,r).
 * Pontilhado irregular que cintila, em vez de tracejado regular. */
const foamCache = new Map<string, Layer>();
export function foamSprite(b: Biome, mask: number, frame: number): Layer {
  const key = `${b.water[3]}|${mask}|${frame}`;
  const hit = foamCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS, TS);
  const f1 = b.water[3], f2 = mixHex(b.water[2], b.water[3], 0.5);
  const dot = (i: number, j: number, side: number) => {
    const h = hash2(i * 7 + side * 31, j * 3 + frame, 77);
    if (h < 0.18) R(x, f1, i, j); else if (h < 0.55) R(x, f2, i, j);
  };
  for (let i = 0; i < TS; i++) {
    const wob = (k: number) => Math.round(Math.sin((i + frame * 2) * 0.9 + k) * 0.7);
    if (mask & 1) { dot(i, 3 + wob(1), 1); if (hash2(i, frame, 5) < 0.3) R(x, f2, i, 4 + wob(1)); }
    if (mask & 2) { dot(i, TS - 3 + wob(2), 2); dot(i, TS - 2, 6); }
    if (mask & 4) { dot(2 + wob(3), i, 3); }
    if (mask & 8) { dot(TS - 3 + wob(4), i, 4); }
  }
  foamCache.set(key, c);
  return c;
}

// ------------------------------------------------------------- objetos --
const treeCache = new Map<string, Layer>();
/** Árvore do bioma. O canvas tem a base (pé) na última linha e o tronco centrado. */
export function treeSprite(b: Biome, variant: number, kind: TreeKind = 'round'): Layer {
  const key = `${kind}-${b.tree}-${b.treeDark}-${b.flower[0]}-${variant}`;
  const hit = treeCache.get(key); if (hit) return hit;
  let c: Layer;
  if (kind === 'pine' || kind === 'snowpine') c = pineTree(b, variant, kind === 'snowpine');
  else if (kind === 'palm') c = palmTree(b, variant);
  else if (kind === 'cerrado') c = cerradoTree(b, variant);
  else if (kind === 'jungle') c = roundTree(b, variant, true);
  else c = roundTree(b, variant, false);
  treeCache.set(key, c);
  return c;
}

function crown(x: Ctx, w: number, h: number, circles: [number, number, number][], g: string[], lx: number, ly: number, seedV: number, span = 20) {
  const inside = (i: number, j: number) => circles.some(([cx, cy, r]) => (i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!inside(i, j)) continue;
    const d = Math.hypot(i - lx, j - ly) / span;
    const leaf = vnoise(i + seedV * 7, j, 3, 91) - 0.5;
    const v = d + leaf * 0.5 + (bayer(i, j) - 0.5) * 0.18;
    R(x, v < 0.16 ? g[0] : v < 0.34 ? g[1] : v < 0.6 ? g[2] : v < 0.82 ? g[3] : g[4], i, j);
  }
  return inside;
}

function roundTree(b: Biome, variant: number, jungle: boolean): Layer {
  const W = jungle ? 32 : 26, H = jungle ? 36 : 32;
  const { c, x } = mk(W, H);
  const g = rampHex(jungle ? dark(b.tree, 0.12) : b.tree);
  const cx = W / 2;
  const trunk = rampHex('#7a4a28');
  const ty0 = H - 11;
  R(x, trunk[2], cx - 2, ty0, 4, 9); R(x, trunk[1], cx - 2, ty0, 1, 9); R(x, trunk[3], cx + 1, ty0, 1, 9); R(x, trunk[4], cx - 2, H - 3, 4, 1);
  R(x, trunk[3], cx - 4, H - 3, 2, 1); R(x, trunk[3], cx + 2, H - 3, 2, 1);
  if (jungle) { R(x, trunk[2], cx - 5, H - 5, 2, 3); R(x, trunk[2], cx + 3, H - 5, 2, 3); R(x, trunk[1], cx - 5, H - 5, 1, 3); }
  x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(cx - 7, H - 3, 14, 2); x.globalAlpha = 1;
  const tall = variant === 0, fruity = variant === 2;
  const circles: [number, number, number][] = jungle
    ? [[16, 12, 11], [8, 16, 7.5], [24, 16, 8], [16, 6, 7.5], [16, 19, 8]]
    : tall ? [[13, 10, 9], [8, 14, 6], [18, 14, 6.5], [13, 5, 6], [13, 17, 7]]
      : [[13, 12, 9], [7, 15, 6], [19, 15, 6.5], [13, 8, 7], [13, 18, 6.5]];
  const inside = crown(x, W, H - 6, circles, g, jungle ? 11 : 9, jungle ? 5 : 6, variant, jungle ? 24 : 20);
  for (let k = 0; k < (jungle ? 10 : 7); k++) {
    const i = 4 + Math.floor(hash2(variant, k, 3) * (W - 9)), j = 6 + Math.floor(hash2(variant, k, 4) * 14);
    if (inside(i, j) && inside(i + 2, j + 1)) { R(x, g[3], i, j, 3, 1); R(x, g[1], i, j - 1, 2, 1); }
  }
  if (jungle) {
    // cipós pendurados
    for (const vx of [7, 13, 21, 25]) {
      const len = 4 + Math.floor(hash2(vx, variant, 8) * 6);
      let vy = 18; while (vy < 30 && inside(vx, vy)) vy++;
      for (let k = 0; k < len; k++) { R(x, k % 3 === 2 ? g[1] : g[3], vx, vy + k); }
      R(x, g[1], vx - 1, vy + len - 1);
    }
  }
  if (fruity && !jungle) {
    const fr = b.flower[0];
    for (const [fx, fy] of [[7, 13], [18, 11], [12, 17], [16, 18]]) { R(x, dark(fr, 0.3), fx, fy + 1, 2, 1); R(x, fr, fx, fy, 2, 1); R(x, '#fff', fx, fy, 1, 1); }
  }
  outline(c, dark(b.treeDark, 0.65));
  return c;
}

function pineTree(b: Biome, variant: number, snow: boolean): Layer {
  const W = 24, H = 36;
  const { c, x } = mk(W, H);
  const g = rampHex(b.tree);
  const trunk = rampHex('#6a4024');
  const cx = 12;
  R(x, trunk[2], cx - 2, H - 8, 4, 6); R(x, trunk[1], cx - 2, H - 8, 1, 6); R(x, trunk[3], cx + 1, H - 8, 1, 6);
  x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(cx - 6, H - 3, 12, 2); x.globalAlpha = 1;
  const tiers = variant === 0 ? 4 : 3;
  const top = variant === 0 ? 1 : 5;
  const tierH = Math.floor((H - 8 - top) / tiers) + 2;
  for (let t = 0; t < tiers; t++) {
    const y0 = top + t * (tierH - 3);
    const maxHalf = 4 + t * 2.3;
    for (let r = 0; r < tierH; r++) {
      const half = Math.max(1, Math.round((r / (tierH - 1)) * maxHalf));
      for (let i = -half; i <= half; i++) {
        const px = cx + i, py = y0 + r;
        const side = (i + half) / (half * 2 + 1);
        let col = side < 0.3 ? g[1] : side < 0.7 ? g[2] : g[3];
        if (r === tierH - 1) col = g[4];
        else if (r >= tierH - 3 && (px + py) % 2 === 0) col = g[3];
        if (snow && (r < 2 + (i < 0 ? 1 : 0) || (r === tierH - 2 && hash2(px, py, 4) < 0.5))) col = r < 2 ? '#ffffff' : '#dcecf8';
        R(x, col, px, py);
      }
    }
  }
  if (snow) { R(x, '#ffffff', cx - 1, top, 2, 2); }
  outline(c, dark(b.treeDark, 0.65));
  return c;
}

function palmTree(b: Biome, variant: number): Layer {
  const W = 30, H = 38;
  const { c, x } = mk(W, H);
  const g = rampHex(b.tree);
  const bark = rampHex('#9a7044');
  const bend = variant === 1 ? -1 : 1;
  x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(9, H - 3, 12, 2); x.globalAlpha = 1;
  let topX = 15;
  for (let y = H - 2; y >= 12; y--) {
    const k = (H - 2 - y) / (H - 14);
    const tx = 14 + Math.round(Math.sin(k * 1.4) * 4 * bend);
    topX = tx + 1;
    const ring = (y % 3) === 0;
    R(x, ring ? bark[3] : bark[1], tx, y); R(x, ring ? bark[3] : bark[2], tx + 1, y); R(x, bark[3], tx + 2, y);
  }
  const cy = 11;
  // folhas em arco, caindo nas pontas
  const angles = [-2.9, -2.3, -1.6, -0.85, -0.25, 0.35, 2.6];
  angles.forEach((a, k) => {
    const L = 11 + (k % 2) * 2;
    for (let t = 1; t <= L; t++) {
      const px = Math.round(topX + Math.cos(a) * t), py = Math.round(cy + Math.sin(a) * t * 0.7 + t * t * 0.045);
      const col = t < 3 ? g[3] : t > L - 2 ? g[1] : g[2];
      R(x, col, px, py); R(x, t % 2 ? g[3] : g[2], px, py + 1);
      if (t > 2 && t % 2 === 0) R(x, g[1], px, py - 1);
    }
  });
  R(x, '#6a4020', topX - 2, cy + 1, 2, 2); R(x, '#8a5a2c', topX + 1, cy + 2, 2, 2); R(x, '#b07a40', topX - 2, cy + 1, 1, 1);
  outline(c, dark(b.treeDark, 0.65));
  return c;
}

function cerradoTree(b: Biome, variant: number): Layer {
  const W = 28, H = 32;
  const { c, x } = mk(W, H);
  const ipe = variant === 2;
  const g = rampHex(ipe ? (b.flower[0] || '#f0c020') : b.tree);
  const bark = rampHex('#5a3a22');
  x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(8, H - 3, 12, 2); x.globalAlpha = 1;
  // tronco retorcido com galhos
  const pts: [number, number][] = [[14, H - 2], [14, H - 6], [13, H - 9], [15, H - 12], [14, H - 15]];
  for (let k = 0; k < pts.length - 1; k++) {
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1];
    for (let y = y0; y >= y1; y--) { const t = (y0 - y) / Math.max(1, y0 - y1); const px = Math.round(x0 + (x1 - x0) * t); R(x, bark[2], px - 1, y, 3, 1); R(x, bark[1], px - 1, y, 1, 1); R(x, bark[3], px + 1, y, 1, 1); }
  }
  for (let k = 0; k < 6; k++) { R(x, bark[2], 15 + k, H - 14 - Math.floor(k * 0.7)); R(x, bark[2], 12 - k, H - 13 - Math.floor(k * 0.8)); }
  // copa em três tufos achatados
  const clumps: [number, number, number, number][] = [[8, 12, 7, 4.2], [20, 11, 7, 4.2], [14, 7, 8, 4.6]];
  for (const [cx, cy, rx, ry] of clumps) {
    for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) {
      const d = ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2;
      if (d > 1) continue;
      const v = (j - (cy - ry)) / (ry * 2) + (vnoise(i, j, 2, 33 + variant) - 0.5) * 0.5 + (bayer(i, j) - 0.5) * 0.2;
      R(x, v < 0.2 ? g[0] : v < 0.45 ? g[1] : v < 0.75 ? g[2] : g[3], i, j);
    }
  }
  outline(c, dark(b.treeDark, 0.65));
  return c;
}

const rockCache = new Map<string, Layer>();
/** Penhasco da borda: topo de grama, face de pedra em estratos, sombra na base. */
export function wallSprite(b: Biome, tx: number, ty: number, indoor: boolean, wallAbove: boolean): Layer {
  const key = `${b.cliff[1]}-${b.ground[2]}-${tx % 4}-${ty % 3}-${indoor}-${wallAbove}-${indoor ? tx : 0}`;
  const hit = rockCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS, TS + 2);
  if (indoor) {
    // papel de parede listrado, rodapé de madeira, janela em alguns tiles
    const paper = rampHex('#e8c9a0');
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const stripe = ((i + tx * TS) % 8) < 4;
      R(x, stripe ? paper[2] : paper[1], i, j);
      if (((i + tx * TS) % 8) === 2 && j % 4 === 1) R(x, '#d8a8a0', i, j);
    }
    R(x, paper[3], 0, TS - 5, TS, 1); R(x, '#7a4a28', 0, TS - 4, TS, 4); R(x, '#a8743e', 0, TS - 4, TS, 1); R(x, '#4a2c14', 0, TS - 1, TS, 1);
    R(x, paper[0], 0, 0, TS, 1);
    if (!wallAbove && ty === 0 && (tx === 2 || tx === 7)) {
      R(x, OUTLINE, 2, 1, 12, 10); R(x, '#f4f0e0', 3, 2, 10, 8); R(x, '#8ad0f0', 4, 3, 8, 6); R(x, '#d4f2ff', 4, 3, 3, 2);
      R(x, '#f4f0e0', 7, 3, 1, 6); R(x, '#f4f0e0', 4, 5, 8, 1); R(x, '#e86a8a', 2, 1, 2, 9); R(x, '#e86a8a', 12, 1, 2, 9);
    }
    if (!wallAbove && ty === 0 && tx === 5) {
      R(x, OUTLINE, 3, 2, 10, 8); R(x, '#fff8e4', 4, 3, 8, 6); R(x, '#5aa0e8', 5, 4, 3, 3); R(x, '#f0c040', 8, 5, 3, 3); R(x, '#3fae5e', 5, 7, 6, 1);
    }
    if (ty > 0) {
      // laterais e fundo do quarto: tampo da parede visto de cima
      const cap = rampHex('#6a4a5a');
      R(x, cap[2], 0, 0, TS, TS + 2);
      for (let i = 0; i < TS; i++) for (let j = 0; j < TS; j++) if ((i + tx * 3 + j * 5) % 11 === 0) R(x, cap[1], i, j);
      R(x, cap[0], 0, 0, TS, 1); R(x, cap[4], 0, TS - 1, TS, 1);
      rockCache.set(key, c); return c;
    }
    rockCache.set(key, c); return c;
  }
  const rock = b.cliff;
  const topH = wallAbove ? 0 : 5;
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const gx = tx * TS + i, gy = ty * TS + j;
    if (!wallAbove && j < topH + Math.floor(hash2(gx, 5, 3) * 2)) {
      R(x, (bayer(gx, gy) < 0.4) ? b.ground[3] : b.ground[2], i, j);
    } else {
      const strata = Math.floor((j + Math.floor(vnoise(gx, 0, 6, 17) * 4)) / 3);
      const base = strata % 2 ? rock[1] : mixHex(rock[1], rock[2], 0.35);
      const n = vnoise(gx, gy, 3, 29);
      R(x, n > 0.7 ? rock[2] : n < 0.25 ? rock[0] : base, i, j);
    }
  }
  for (let i = 0; i < TS && !wallAbove; i++) {
    const gx = tx * TS + i; const jj = topH + Math.floor(hash2(gx, 5, 3) * 2);
    R(x, b.ground[0], i, jj, 1, 1); R(x, dark(b.ground[0], 0.3), i, jj + 1, 1, 1);
    if (hash2(gx, 8, 3) < 0.25) R(x, b.ground[1], i, jj + 1, 1, 2);
  }
  for (let k = 0; k < 2; k++) {
    const fx = 2 + Math.floor(hash2(tx, ty, 80 + k) * 12), fy = 8 + Math.floor(hash2(tx, ty, 90 + k) * 5);
    R(x, rock[3], fx, fy, 1, 3); R(x, rock[0], fx + 1, fy + 1, 1, 2);
  }
  R(x, rock[3], 0, TS - 2, TS, 2); R(x, dark(rock[3], 0.4), 0, TS, TS, 2);
  rockCache.set(key, c);
  return c;
}

const boulderCache = new Map<string, Layer>();
/** Rochedo solto (muro '#' no meio do mapa): pedra arredondada com musgo ou neve no topo. */
export function boulderSprite(b: Biome, variant: number): Layer {
  const key = `${b.cliff.join()}|${b.ground[2]}|${variant}`;
  const hit = boulderCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS + 2, TS + 4);
  const rock = rampHex(b.cliff[1]);
  const blobs: [number, number, number, number][] = variant % 2
    ? [[9, 12, 7.5, 6.5], [5, 14, 4, 4], [13, 9, 4, 4]]
    : [[9, 11, 7.5, 7.5], [13, 14, 4.5, 4], [5, 13, 4, 4.5]];
  const inside = (i: number, j: number) => blobs.some(([cx, cy, rx, ry]) => ((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1);
  for (let j = 0; j < TS + 4; j++) for (let i = 0; i < TS + 2; i++) {
    if (!inside(i, j)) continue;
    const d = Math.hypot(i - 5, j - 6) / 15 + (vnoise(i, j, 3, 41 + variant) - 0.5) * 0.35 + (bayer(i, j) - 0.5) * 0.15;
    let col = d < 0.25 ? rock[0] : d < 0.45 ? rock[1] : d < 0.7 ? rock[2] : d < 0.9 ? rock[3] : rock[4];
    if (!inside(i, j - 2) && inside(i, j + 1)) col = (bayer(i, j) < 0.6) ? b.ground[2] : b.ground[3];
    R(x, col, i, j);
  }
  R(x, rock[4], 7, 10, 1, 3); R(x, rock[4], 8, 12, 2, 1); R(x, rock[3], 12, 13, 1, 2);
  x.globalAlpha = 0.25; x.fillStyle = '#000'; x.fillRect(3, TS + 2, 12, 1); x.globalAlpha = 1;
  outline(c, dark(b.cliff[3], 0.4));
  boulderCache.set(key, c);
  return c;
}

const hedgeCache = new Map<string, Layer>();
/** Tile 'f': canteiro que emenda com os vizinhos; isolado vira arbusto florido; fileira longa vira cerca. */
export function hedgeSprite(b: Biome, mode: 'bush' | 'bed' | 'fence', left: boolean, right: boolean, variant: number, st: WorldStyle): Layer {
  const key = `${mode}|${left}|${right}|${variant}|${b.tree}|${b.flower.join()}|${st.floor}`;
  const hit = hedgeCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS + 2, TS + 4);
  const O = 1; // margem do contorno
  const leaf = rampHex(b.tree);
  if (mode === 'bush') {
    const blobs: [number, number, number][] = [[9, 12, 6.5], [5, 13, 4.5], [13, 13, 4.5], [9, 8, 5]];
    const inside = (i: number, j: number) => blobs.some(([cx, cy, r]) => (i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r);
    for (let j = 0; j < TS + 4; j++) for (let i = 0; i < TS + 2; i++) {
      if (!inside(i, j)) continue;
      const v = Math.hypot(i - 6, j - 6) / 13 + (vnoise(i, j, 2, 7 + variant) - 0.5) * 0.45 + (bayer(i, j) - 0.5) * 0.2;
      R(x, v < 0.25 ? leaf[0] : v < 0.45 ? leaf[1] : v < 0.7 ? leaf[2] : leaf[3], i, j);
    }
    const f = b.flower[variant % b.flower.length];
    for (const [fx, fy] of [[5, 9], [11, 7], [8, 13], [13, 12], [4, 14]].slice(0, 3 + (variant % 3))) {
      R(x, dark(f, 0.3), fx, fy + 1, 2, 1); R(x, f, fx, fy, 2, 1); R(x, lite(f, 0.6), fx, fy, 1, 1);
    }
    x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(3, TS + 2, 12, 1); x.globalAlpha = 1;
    outline(c, dark(b.treeDark, 0.6));
  } else if (mode === 'bed') {
    // canteiro elevado: borda de tijolo/madeira e flores por cima
    const brick = st.floor === 'plank' || st.floor === 'dirt' ? rampHex('#9a6a3e') : rampHex('#c07a5a');
    const x0 = left ? 0 : O + 1, x1 = right ? TS + 2 : TS + 1 - O;
    for (let i = x0; i < x1; i++) {
      R(x, brick[3], i, 12, 1, 6); R(x, brick[2], i, 12, 1, 4); R(x, brick[1], i, 12, 1, 1);
      if ((i + (left ? 0 : 1)) % 6 === 0) R(x, brick[4], i, 13, 1, 3);
      R(x, brick[4], i, 17, 1, 1);
      R(x, '#5a3a22', i, 10, 1, 2); R(x, '#7a5030', i, 10, 1, 1);
    }
    if (!left) { R(x, brick[1], x0, 10, 1, 8); R(x, OUTLINE, x0 - 1, 10, 1, 8); }
    if (!right) { R(x, brick[3], x1 - 1, 10, 1, 8); R(x, OUTLINE, x1, 10, 1, 8); }
    R(x, OUTLINE, x0, 18, x1 - x0, 1); R(x, OUTLINE, x0, 9, x1 - x0, 1);
    for (let k = 0; k < 4; k++) {
      const fx = x0 + 1 + k * 4 + (variant % 2), fy = 5 + ((k + variant) % 2) * 2;
      if (fx > x1 - 3) continue;
      const f = b.flower[(k + variant) % b.flower.length];
      R(x, leaf[2], fx, fy + 3, 2, 3); R(x, leaf[1], fx - 1, fy + 4, 1, 1); R(x, leaf[3], fx + 2, fy + 4, 1, 1);
      R(x, dark(f, 0.35), fx - 1, fy + 1, 4, 2); R(x, f, fx - 1, fy, 4, 2); R(x, lite(f, 0.6), fx, fy, 1, 1); R(x, '#ffe06a', fx + 1, fy + 1, 1, 1);
    }
    x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(x0, TS + 3, x1 - x0, 1); x.globalAlpha = 1;
  } else {
    // cerca de madeira pintada, com postes e duas travessas que emendam
    const w = rampHex('#f1ead8');
    const x0 = left ? 0 : 7, x1 = right ? TS + 2 : 11;
    R(x, OUTLINE, x0, 8, x1 - x0, 3); R(x, w[1], x0, 9, x1 - x0, 1);
    R(x, OUTLINE, x0, 13, x1 - x0, 3); R(x, w[1], x0, 14, x1 - x0, 1);
    R(x, OUTLINE, 6, 5, 6, 14); R(x, w[2], 7, 6, 4, 12); R(x, w[0], 7, 6, 1, 12); R(x, w[3], 10, 6, 1, 12); R(x, w[0], 7, 6, 4, 1);
    x.globalAlpha = 0.2; x.fillStyle = '#000'; x.fillRect(x0, 19, x1 - x0, 1); x.globalAlpha = 1;
  }
  hedgeCache.set(key, c);
  return c;
}

const decorCache = new Map<string, Layer>();
/** Decoração de cidade: poste, caixa de correio, vaso, caixote, barril, lanterna, boneco de neve, boia. */
export function decorSprite(kind: DecorKind, b: Biome): Layer {
  const key = `${kind}|${b.flower[0]}|${b.tree}`;
  const hit = decorCache.get(key); if (hit) return hit;
  let W = 14, H = 16;
  if (kind === 'lamp' || kind === 'lantern') { W = 10; H = 30; }
  const { c, x } = mk(W, H);
  const shadow = (w: number) => { x.globalAlpha = 0.25; x.fillStyle = '#000'; x.fillRect(Math.floor((W - w) / 2), H - 2, w, 2); x.globalAlpha = 1; };
  if (kind === 'lamp' || kind === 'lantern') {
    const metal = kind === 'lamp' ? rampHex('#3a4a6a') : rampHex('#5a4a3a');
    const glow = kind === 'lamp' ? '#ffe68a' : '#a8f0ff';
    shadow(6);
    R(x, metal[3], 3, H - 4, 4, 2); R(x, metal[2], 3, H - 4, 3, 1);
    R(x, metal[2], 4, 9, 2, H - 12); R(x, metal[1], 4, 9, 1, H - 12);
    R(x, metal[3], 2, 8, 6, 1);
    R(x, metal[2], 2, 2, 6, 6); R(x, glow, 3, 3, 4, 4); R(x, '#ffffff', 3, 3, 2, 1);
    R(x, metal[2], 1, 1, 8, 1); R(x, metal[1], 3, 0, 4, 1);
    if (kind === 'lantern') { R(x, '#c84a3a', 2, 2, 1, 6); R(x, '#c84a3a', 7, 2, 1, 6); }
  } else if (kind === 'mailbox') {
    shadow(8);
    R(x, '#6a4024', 6, 8, 2, 6); R(x, '#8a5a34', 6, 8, 1, 6);
    R(x, '#c83a3a', 2, 3, 10, 6); R(x, '#e85a4a', 2, 3, 10, 1); R(x, '#8a2222', 2, 8, 10, 1); R(x, '#8a2222', 11, 3, 1, 6);
    R(x, '#2a1a20', 2, 4, 1, 4); R(x, '#f0c040', 12, 1, 1, 4); R(x, '#f0c040', 12, 1, 2, 1);
  } else if (kind === 'pot') {
    shadow(8);
    const pot = rampHex('#c8683a');
    R(x, pot[2], 4, 10, 6, 4); R(x, pot[1], 4, 10, 1, 4); R(x, pot[3], 9, 10, 1, 4); R(x, pot[1], 3, 9, 8, 2); R(x, pot[0], 3, 9, 8, 1); R(x, pot[4], 5, 13, 4, 1);
    const g = rampHex(b.tree);
    for (const [lx, ly, w] of [[5, 4, 4], [3, 6, 8], [4, 7, 6]] as [number, number, number][]) { R(x, g[2], lx, ly, w, 2); R(x, g[1], lx, ly, Math.ceil(w / 2), 1); }
    const f = b.flower[0];
    R(x, f, 6, 2, 2, 2); R(x, lite(f, 0.6), 6, 2, 1, 1); R(x, f, 3, 5, 2, 1); R(x, f, 9, 5, 2, 1);
  } else if (kind === 'crate') {
    shadow(12);
    const w = rampHex('#b0844c');
    R(x, w[2], 1, 3, 12, 11); R(x, w[1], 1, 3, 12, 1); R(x, w[3], 1, 13, 12, 1);
    R(x, w[3], 1, 3, 1, 11); R(x, w[3], 12, 3, 1, 11); R(x, w[3], 1, 8, 12, 1);
    for (let k = 0; k < 10; k++) R(x, w[3], 2 + k, 4 + Math.floor(k * 0.9));
    R(x, w[0], 2, 4, 3, 1);
  } else if (kind === 'barrel') {
    shadow(10);
    const w = rampHex('#8a5a34');
    R(x, w[2], 3, 2, 8, 12); R(x, w[1], 4, 2, 2, 12); R(x, w[3], 9, 2, 2, 12); R(x, w[2], 2, 4, 10, 8);
    R(x, '#5a5a66', 2, 4, 10, 1); R(x, '#5a5a66', 2, 10, 10, 1); R(x, '#9a9aa8', 3, 4, 2, 1);
    R(x, w[4], 4, 1, 6, 1); R(x, w[3], 4, 2, 6, 1);
  } else if (kind === 'snowman') {
    shadow(10);
    R(x, '#e8f0fa', 2, 7, 10, 7); R(x, '#ffffff', 3, 7, 6, 3); R(x, '#b8c8dc', 9, 9, 3, 5);
    R(x, '#ffffff', 4, 2, 6, 6); R(x, '#d8e4f0', 8, 4, 2, 4);
    R(x, '#241a30', 5, 4, 1, 1); R(x, '#241a30', 8, 4, 1, 1); R(x, '#f08a2a', 7, 5, 2, 1);
    R(x, '#c83a3a', 4, 7, 6, 1); R(x, '#c83a3a', 9, 8, 1, 2);
  } else if (kind === 'buoy') {
    shadow(10);
    // boia salva-vidas encostada num toco
    R(x, '#7a4a28', 5, 6, 4, 8); R(x, '#9a6a3a', 5, 6, 1, 8);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
      const d = Math.hypot(i - 5.5, j - 5.5);
      if (d > 5.6 || d < 2.4) continue;
      const a = Math.atan2(j - 5.5, i - 5.5);
      const red = Math.floor((a + Math.PI) / (Math.PI / 2) + 0.5) % 2 === 0;
      R(x, red ? (j < 5 ? '#ff6a5a' : '#d8382a') : (j < 5 ? '#ffffff' : '#d8d4c8'), i + 1, j + 1);
    }
  }
  outline(c);
  decorCache.set(key, c);
  return c;
}

export function signSprite(): Layer {
  const { c, x } = mk(TS + 2, TS + 2);
  const w = rampHex('#b98a52'); const post = rampHex('#7a4a28');
  R(x, post[2], 8, 9, 3, 7); R(x, post[1], 8, 9, 1, 7); R(x, post[4], 10, 9, 1, 7);
  R(x, w[2], 2, 2, 14, 8); R(x, w[0], 2, 2, 14, 1); R(x, w[1], 2, 3, 14, 1); R(x, w[3], 2, 9, 14, 1);
  R(x, w[4], 4, 5, 10, 1); R(x, w[4], 4, 7, 8, 1);
  outline(c);
  return c;
}

export function pcSprite(): Layer {
  const { c, x } = mk(TS + 2, TS + 3);
  const m = rampHex('#8896ab');
  R(x, '#7a4a28', 1, 12, 16, 4); R(x, '#a8743e', 1, 12, 16, 1); R(x, '#4a2c14', 1, 15, 16, 1);
  R(x, m[2], 3, 2, 12, 10); R(x, m[0], 3, 2, 12, 1); R(x, m[1], 3, 3, 1, 8); R(x, m[3], 14, 3, 1, 8);
  R(x, '#10222e', 5, 4, 8, 6); R(x, '#3ad0a0', 6, 5, 6, 4); R(x, '#a8ffe0', 6, 5, 3, 1); R(x, '#1a7a60', 6, 8, 6, 1);
  R(x, m[3], 7, 11, 4, 1); R(x, '#e84a4a', 13, 13, 1, 1);
  outline(c);
  return c;
}

export function bedSprite(): Layer {
  const { c, x } = mk(TS + 2, TS + 3);
  const wood = rampHex('#8a5a34'); const sheet = rampHex('#5a8ae0');
  R(x, wood[2], 2, 1, 14, 16); R(x, wood[0], 2, 1, 14, 1); R(x, wood[3], 2, 16, 14, 1);
  R(x, '#f4f4ee', 3, 3, 12, 4); R(x, '#ffffff', 3, 3, 12, 1); R(x, '#d0d4de', 3, 6, 12, 1);
  R(x, sheet[2], 3, 8, 12, 7); R(x, sheet[1], 3, 8, 12, 1); R(x, sheet[3], 3, 14, 12, 1);
  for (let k = 0; k < 4; k++) R(x, sheet[0], 4 + k * 3, 10 + (k % 2) * 2, 1, 1);
  outline(c);
  return c;
}

export function plantSprite(): Layer {
  const { c, x } = mk(TS, TS + 6);
  const pot = rampHex('#d8d4e0'); const g = rampHex('#3fae5e');
  R(x, pot[2], 4, 14, 8, 6); R(x, pot[1], 4, 14, 2, 6); R(x, pot[3], 10, 14, 2, 6); R(x, pot[0], 3, 13, 10, 2);
  for (const [lx, ly, w, h] of [[6, 3, 4, 10], [2, 6, 5, 3], [9, 5, 5, 3], [3, 9, 4, 3], [9, 9, 4, 3]] as [number, number, number, number][]) { R(x, g[2], lx, ly, w, h); R(x, g[1], lx, ly, Math.max(1, w - 2), 1); }
  R(x, g[3], 7, 6, 1, 7);
  outline(c);
  return c;
}

export function towerSprite(): Layer {
  const { c, x } = mk(26, 52);
  const s = rampHex('#9aa3b2');
  for (let j = 8; j < 50; j++) for (let i = 3; i < 23; i++) {
    const brick = ((Math.floor(j / 4) % 2) ? (i + 4) : i) % 8 === 0 || j % 4 === 3;
    const side = i < 8 ? 1 : i > 17 ? 3 : 2;
    R(x, brick ? s[4] : s[side], i, j);
  }
  for (let i = 3; i < 23; i += 5) { R(x, s[4], i, 3, 4, 6); R(x, s[2], i, 3, 3, 5); R(x, s[0], i, 3, 3, 1); }
  R(x, '#10222e', 11, 16, 4, 7); R(x, '#f0c050', 12, 18, 2, 3);
  R(x, '#10222e', 11, 30, 4, 7); R(x, '#f0c050', 12, 32, 2, 3);
  R(x, '#4a2c14', 9, 41, 8, 9); R(x, '#8a5a34', 10, 42, 6, 8);
  outline(c);
  return c;
}

export type BuildingKind = 'H' | 'L' | 'C' | 'G';
const bCache = new Map<string, Layer>();
/** Casa de 38x44 (telhado de telhas, beiral, chaminé, janelas com batente, porta com degrau). */
export function buildingSprite(kind: BuildingKind, roofOverride?: string, wallOverride?: string, snow = false): Layer {
  const ck = `${kind}|${roofOverride || ''}|${wallOverride || ''}|${snow}`;
  const hit = bCache.get(ck); if (hit) return hit;
  const conf = {
    H: { wall: '#f1e2c0', roof: '#d8473f' },
    L: { wall: '#dcecf6', roof: '#3c8ad6' },
    C: { wall: '#fbf0d0', roof: '#e2504a' },
    G: { wall: '#e4e8ee', roof: '#e0a020' },
  }[kind];
  // só as casas comuns trocam de cor por cidade; Centro Kibo, ginásio e laboratório mantêm a identidade
  if (kind === 'H') { if (roofOverride) conf.roof = roofOverride; if (wallOverride) conf.wall = wallOverride; }
  const W = 38, H = 44;
  const { c, x } = mk(W, H);
  const wall = rampHex(conf.wall), roof = rampHex(conf.roof), wood = rampHex('#8a5a34');
  const wx0 = 3, wx1 = 35, wy0 = 22, wy1 = 40;
  for (let j = wy0; j < wy1; j++) for (let i = wx0; i < wx1; i++) {
    const seam = (j - wy0) % 5 === 4;
    const n = vnoise(i, j, 2, 7);
    let col = seam ? wall[3] : n > 0.78 ? wall[1] : wall[2];
    if (!seam && (j - wy0) % 5 === 0) col = wall[1];
    if (i < wx0 + 2) col = seam ? wall[3] : wall[1];
    if (i >= wx1 - 3) col = seam ? wall[4] : wall[3];
    R(x, col, i, j);
  }
  for (let i = wx0; i < wx1; i++) { R(x, ((i >> 2) % 2) ? '#8a8f9a' : '#a2a8b4', i, wy1 - 2, 1, 2); }
  R(x, '#5a5f6a', wx0, wy1 - 1, wx1 - wx0, 1);
  const rTop = 6, rBot = wy0 + 1;
  for (let j = rTop; j <= rBot; j++) {
    const k = (j - rTop) / (rBot - rTop);
    const half = Math.round(8 + k * 11.5);
    const cx = W / 2;
    const row = j - rTop;
    for (let i = Math.round(cx - half); i < Math.round(cx + half); i++) {
      const sh = (row % 4 === 3);
      const notch = ((i + (Math.floor(row / 4) % 2) * 3) % 6 === 0);
      let col = roof[2];
      if (Math.floor(row / 4) % 2) col = roof[1];
      if (sh) col = roof[3];
      else if (notch) col = roof[3];
      if (i < Math.round(cx - half) + 2) col = sh ? roof[2] : roof[0];
      if (i >= Math.round(cx + half) - 2) col = roof[3];
      if (snow && row < 6 + Math.floor(hash2(i, 3, 5) * 3)) col = row === 0 || bayer(i, j) < 0.8 ? '#ffffff' : '#dcecf8';
      R(x, col, i, j);
    }
  }
  R(x, snow ? '#ffffff' : roof[0], 12, rTop, 14, 1); R(x, roof[4], 3, rBot, 32, 2); R(x, roof[3], 3, rBot - 1, 32, 1);
  if (snow) for (let i = 3; i < 35; i += 3) R(x, '#e8f4ff', i, rBot + 2, 1, 1 + (i % 2));
  x.globalAlpha = 0.28; x.fillStyle = '#000'; x.fillRect(wx0, rBot + 2, wx1 - wx0, 2); x.globalAlpha = 1;
  if (kind === 'H' || kind === 'L') {
    const br = rampHex('#a85a48');
    R(x, br[2], 25, 1, 6, 9); R(x, br[1], 25, 1, 1, 9); R(x, br[3], 30, 1, 1, 9); R(x, br[4], 24, 0, 8, 2); R(x, br[0], 24, 0, 8, 1);
    R(x, br[3], 26, 4, 4, 1); R(x, br[3], 26, 7, 4, 1);
    if (snow) R(x, '#ffffff', 24, 0, 8, 1);
  }
  const win = (wx: number) => {
    const wy = 26;
    R(x, OUTLINE, wx - 1, wy - 1, 10, 10);
    R(x, '#f4f0e0', wx, wy, 8, 8);
    R(x, '#8ad0f0', wx + 1, wy + 1, 6, 6);
    R(x, '#fff6b0', wx + 1, wy + 1, 6, 3); R(x, '#fff', wx + 1, wy + 1, 2, 1);
    R(x, '#f4f0e0', wx + 3, wy + 1, 1, 6); R(x, '#f4f0e0', wx + 1, wy + 4, 6, 1);
    R(x, roof[2], wx - 2, wy + 2, 2, 4); R(x, roof[2], wx + 8, wy + 2, 2, 4);
    R(x, roof[4], wx - 2, wy + 2, 1, 4); R(x, roof[3], wx + 9, wy + 2, 1, 4);
    R(x, '#c8b890', wx - 1, wy + 9, 10, 1);
  };
  win(7); win(23);
  const dx = 15, dy = 29;
  R(x, OUTLINE, dx - 1, dy - 1, 10, 12);
  R(x, wood[4], dx, dy, 8, 11); R(x, wood[2], dx + 1, dy + 1, 6, 10); R(x, wood[1], dx + 1, dy + 1, 1, 10); R(x, wood[3], dx + 6, dy + 1, 1, 10);
  R(x, wood[0], dx + 1, dy + 1, 6, 1); R(x, wood[4], dx + 4, dy + 1, 1, 10);
  R(x, '#ffd84a', dx + 2, dy + 6, 1, 1); R(x, '#ffd84a', dx + 5, dy + 6, 1, 1);
  R(x, '#b8bcc6', dx - 2, wy1 - 1, 12, 2); R(x, '#d8dce4', dx - 2, wy1 - 1, 12, 1);
  if (kind === 'C') {
    R(x, OUTLINE, 15, 23, 8, 8); R(x, '#ffffff', 16, 24, 6, 6); R(x, '#e84a4a', 18, 25, 2, 4); R(x, '#e84a4a', 17, 26, 4, 2);
  } else if (kind === 'G') {
    R(x, OUTLINE, 16, 23, 6, 6); R(x, '#ffd84a', 17, 24, 4, 4); R(x, '#fff3a0', 17, 24, 2, 2); R(x, '#a86a10', 19, 26, 2, 2);
  } else if (kind === 'L') {
    R(x, OUTLINE, 16, 23, 6, 6); R(x, '#f4f0e0', 17, 24, 4, 4); R(x, '#4aa8ff', 18, 25, 2, 2);
  } else {
    for (let i = 0; i < 8; i++) { R(x, ((i * 7) % 3) ? '#f2d14a' : '#e86a8a', 4 + i, 36, 1, 1); R(x, '#2e7d32', 4 + i, 37, 1, 1); }
    for (let i = 0; i < 8; i++) { R(x, ((i * 5) % 3) ? '#ffffff' : '#9a7ae8', 24 + i, 36, 1, 1); R(x, '#2e7d32', 24 + i, 37, 1, 1); }
  }
  outline(c);
  bCache.set(ck, c);
  return c;
}

/** Copa de floresta fechada para preencher o que fica fora do mapa: copas
 * arredondadas em células de Voronoi (padrão 64x64 sem emenda), com luz de
 * cima à esquerda em cada copa e vãos escuros entre elas. */
export function canopyPattern(b: Biome, kind: TreeKind): Layer {
  const S = 64, CELL = 16;
  const { c, x } = mk(S, S);
  const g = rampHex(kind === 'jungle' ? dark(b.tree, 0.15) : b.tree);
  const snow = kind === 'snowpine';
  const n = S / CELL;
  const centers: [number, number][] = [];
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    centers.push([cx * CELL + 3 + hash2(cx, cy, 61) * (CELL - 6), cy * CELL + 3 + hash2(cx, cy, 62) * (CELL - 6)]);
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    let d1 = 1e9, d2 = 1e9, bx = 0, by = 0;
    for (const [px, py] of centers) {
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        const dx = i + 0.5 - (px + ox), dy = j + 0.5 - (py + oy);
        const d = dx * dx + dy * dy;
        if (d < d1) { d2 = d1; d1 = d; bx = dx; by = dy; } else if (d < d2) d2 = d;
      }
    }
    const gap = Math.sqrt(d2) - Math.sqrt(d1);
    const r = Math.sqrt(d1) / 11;
    const v = r + (bx + by) * 0.035 + (vnoise(i, j, 3, 77) - 0.5) * 0.3 + (bayer(i, j) - 0.5) * 0.16;
    let col = v < 0.12 ? g[0] : v < 0.38 ? g[1] : v < 0.68 ? g[2] : g[3];
    if (gap < 1.2) col = g[4];
    else if (gap < 2.2 && by > 0) col = g[3];
    if (snow && v < 0.3 && by < 0 && gap > 1.5) col = v < 0.16 ? '#ffffff' : '#dce8f4';
    R(x, col, i, j);
  }
  return c;
}


/** Sombras de nuvem pontilhadas (dithering), em canvas grande que se repete. */
export function cloudLayer(color: string, density: number): Layer {
  const S = 256;
  const { c, x } = mk(S, S);
  x.fillStyle = color;
  // manchas grandes de ruído; o limiar sai do quantil, então "density" é a fração coberta
  const N = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) N[j * S + i] = vnoise(i, j, 40, 501) * 0.72 + vnoise(i, j, 13, 503) * 0.28;
  const sorted = Array.from(N).sort((p, q) => p - q);
  const t = sorted[Math.floor(S * S * (1 - density))], top = sorted[S * S - 1];
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    // some perto da borda do canvas para repetir sem costura
    const edge = Math.min(i, S - 1 - i, j, S - 1 - j);
    const fade = Math.min(1, edge / 28);
    const v = ((N[j * S + i] - t) / Math.max(0.01, (top - t) * 0.35)) * fade;
    if (v > bayer(i, j)) x.fillRect(i, j, 1, 1);
  }
  return c;
}

/** Sombra elíptica suave sob personagens (em pixels inteiros). */
export function drawShadow(ctx: Ctx, cx: number, cy: number, rx: number) {
  ctx.fillStyle = 'rgba(20,16,40,0.28)';
  ctx.fillRect(Math.round(cx - rx + 1), Math.round(cy - 1), Math.round(rx * 2 - 2), 1);
  ctx.fillRect(Math.round(cx - rx), Math.round(cy), Math.round(rx * 2), 1);
  ctx.fillRect(Math.round(cx - rx + 1), Math.round(cy + 1), Math.round(rx * 2 - 2), 1);
}
