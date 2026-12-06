// Ponte para o desenho de mundo do Luzaria: converte o mapa do KiboMon para as letras
// do Luzaria e usa o mesmo "assador" de tiles (chão, caminhos, árvores com tronco,
// casas em bloco, água, flores e grama alta animadas). A colisão continua no mapa original.
import '../vendor/luzaria/hash.js';
import '../vendor/luzaria/gfx.js';
import '../vendor/luzaria/tiles.js';
import type { Biome } from './palette';
import type { WorldStyle } from './pixelworld';

export interface LuzBaked { base: HTMLCanvasElement; over: HTMLCanvasElement; live: unknown[]; B: unknown; chimneys: { x: number; y: number }[]; trees: unknown[]; glints: unknown[] }
export interface LuzScreen { map: string[]; biome: string; B?: Record<string, unknown>; det?: string | null; seed: number; autoDoor: boolean; emblems: Record<string, string>; roofs: number[] }
interface TilesAPI {
  BIOMES: Record<string, Record<string, unknown>>;
  bake(s: LuzScreen): LuzBaked;
  drawLive(ctx: CanvasRenderingContext2D, b: LuzBaked, s: LuzScreen, t: number, ox: number, oy: number): void;
  drawTallGrass(ctx: CanvasRenderingContext2D, B: unknown, x: number, y: number, tx: number, ty: number, t: number): void;
}
export const Tiles = (window as unknown as { Tiles: TilesAPI }).Tiles;

const TREE: Record<string, string> = { round: 'round', jungle: 'big', pine: 'pine', snowpine: 'pine', palm: 'palm', cerrado: 'round' };
const AMB: Record<string, string | null> = { petala: 'petal', folha: 'firefly', neve: 'snow', brilho: 'sparkle', faisca: 'ember', poeira: null, nenhum: null };

/** Bioma do Luzaria para o mapa: o "vale" original nos mapas verdes; nos outros, as cores do próprio mapa. */
function luzBiome(mapId: string, b: Biome, st: WorldStyle): { key: string; B?: Record<string, unknown>; det: string | null } {
  if (mapId === 'quarto') return { key: 'casa', det: null };
  const base = Tiles.BIOMES.vale;
  const tree = TREE[st.tree] || 'round';
  const path = st.city && st.floor !== 'dirt' && st.floorCols ? st.floorCols : null;
  // só a vila inicial e a primeira rota usam o verde original do vale; o resto tem a cor da própria cidade
  if ((mapId === 'vila-aurora' || mapId === 'rota-1') && !path) return { key: 'vale', det: 'clover' };
  const fl = b.flower;
  return {
    key: 'vale', det: st.tree === 'snowpine' ? 'ice' : st.tree === 'palm' ? 'shell' : 'clover',
    B: {
      ...base,
      g: softGround(b.ground), p: softPath(path || b.path), cliff: b.cliff, water: b.water, sky: b.sky,
      acc: [fl[0] || '#f2d14a', fl[1] || '#e86a8a', '#ffffff', fl[2] || '#9a7ae8'],
      leaf: leafRamp(b.tree, b.treeDark), tree, amb: st.tree === 'snowpine' ? 'snow' : (AMB[b.particle] ?? 'petal'),
    },
  };
}

function mixHex(a: string, b: string, k: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map(i => Math.round(p(a, i) * (1 - k) + p(b, i) * k).toString(16).padStart(2, '0')).join('');
}
/** Suaviza uma cor para o olho das crianças: sem saturação gritante e sem claro ofuscante. */
function soft(hex: string, maxS: number, minL: number, maxL: number): string {
  const m = hex.match(/\w\w/g); if (!m) return hex;
  let [r, g, b] = m.slice(0, 3).map(v => parseInt(v, 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let l = (mx + mn) / 2, sat = 0, h = 0; const d = mx - mn;
  if (d) { sat = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
  // chão azul/roxo ou vermelho cansa a vista: esses tons ficam ainda mais suaves
  const cool = h > 195 && h < 300, hot = h < 18 || h > 340;
  sat = Math.min(sat, maxS * (cool ? 0.55 : hot ? 0.75 : 1)); l = Math.max(minL, Math.min(maxL, l));
  const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m0 = l - c / 2;
  [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m0) * 255).toString(16).padStart(2, '0')).join('');
}
/** Rampa de chão confortável: tons escuros contidos e o claro sem estourar. */
const softGround = (g: string[]) => [soft(g[0], 0.4, 0.18, 0.38), soft(g[1], 0.38, 0.3, 0.52), soft(g[2], 0.36, 0.38, 0.62), soft(g[3], 0.34, 0.48, 0.76)];
const softPath = (p: string[]) => [soft(p[0], 0.34, 0.2, 0.42), soft(p[1], 0.34, 0.32, 0.54), soft(p[2], 0.32, 0.42, 0.64), soft(p[3], 0.3, 0.52, 0.78)];
const leafRamp = (t: string, d: string) => [mixHex(d, '#000000', 0.15), t, mixHex(t, '#ffffff', 0.25), mixHex(t, '#fff7b0', 0.5)];

const ROOF: Record<string, number> = { L: 205, C: 2, G: 42 };
function hue(hex: string): number {
  const m = hex.match(/\w\w/g); if (!m) return 0;
  const [r, g, b] = m.slice(0, 3).map(v => parseInt(v, 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 30;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
}
/** Telhados da cidade: a cor do estilo e as das flores do bioma, para cada cidade ter sua paleta. */
function cityHues(mapId: string, b: Biome, st: WorldStyle): number[] {
  if (mapId === 'vila-aurora') return [8, 200, 140, 30, 280];
  const hs = [st.roof, ...b.flower, b.path[1]].filter((c): c is string => !!c && c !== '#ffffff').map(hue);
  return hs.length ? hs : [8, 200, 140, 30, 280];
}

/** Converte as letras do KiboMon para as do Luzaria (só para o desenho). */
export function toLuzScreen(map: { id: string; w: number; h: number; rows: string[] }, b: Biome, st: WorldStyle): LuzScreen {
  const W = map.w, H = map.h;
  const src = (x: number, y: number) => map.rows[y]?.[x] ?? '#';
  const out: string[][] = Array.from({ length: H }, () => Array(W).fill('.'));
  const indoor = map.id === 'quarto';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = src(x, y);
    const border = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    let o = '.';
    if (indoor) o = c === '#' ? '#' : '.';
    else if (c === '#') o = border ? 'T' : 'o';
    else if (c === 'T') o = 'T';
    else if (c === 'p' || c === 's' || c === 'D') o = ',';
    else if (c === 'g') o = '"';
    else if (c === 'F') o = 'f';
    else if (c === 'w') o = '~';
    else if (c === 'B') o = '=';
    else if (c === 'f') o = src(x - 1, y) === 'f' || src(x + 1, y) === 'f' ? 'h' : '%';
    out[y][x] = o;
  }
  if (indoor) {
    // tapete no meio do quarto, como na casa da Vovó
    const cx = Math.floor(W / 2), cy = Math.floor(H / 2);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 1; x++) if (out[y]?.[x] === '.') out[y][x] = ',';
  }
  // prédios: cada letra vira um bloco de casa 3x2 em volta (o desenho do KiboMon já ocupava essa área)
  const emblems: Record<string, string> = {};
  const roofs: number[] = [];
  const blocks: { x: number; y: number; k: string }[] = [];
  if (!indoor) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = src(x, y);
    if (c === 'H' || c === 'L' || c === 'C' || c === 'G') blocks.push({ x: x - 1, y: Math.max(0, y - 1), k: c });
  }
  blocks.sort((a, b) => a.y - b.y || a.x - b.x);
  const HUES = cityHues(map.id, b, st);
  blocks.forEach((bk, i) => {
    for (let yy = bk.y; yy <= bk.y + 1; yy++) for (let xx = bk.x; xx <= bk.x + 2; xx++) if (out[yy] && xx >= 0 && xx < W) out[yy][xx] = 'H';
    if (bk.k !== 'H') emblems[`${Math.max(0, bk.x)},${bk.y}`] = bk.k;
    roofs.push(ROOF[bk.k] ?? HUES[(bk.x * 7 + bk.y + i) % HUES.length]);
  });
  const lb = luzBiome(map.id, b, st);
  return { map: out.map(r => r.join('')), biome: lb.key, B: lb.B, det: lb.det, seed: (map.id.length * 13 + 5) % 97 + 1, autoDoor: true, emblems, roofs };
}

const cache = new Map<string, { screen: LuzScreen; baked: LuzBaked }>();
export function bakeLuz(map: { id: string; w: number; h: number; rows: string[] }, b: Biome, st: WorldStyle) {
  const key = map.id + ':' + map.rows.join('');
  let hit = cache.get(key);
  if (!hit) {
    const screen = toLuzScreen(map, b, st);
    // bake consome a lista de telhados; guarda uma cópia para não perder em rebakes
    const baked = Tiles.bake({ ...screen, roofs: screen.roofs.slice() });
    hit = { screen, baked };
    cache.set(key, hit);
  }
  return hit;
}
