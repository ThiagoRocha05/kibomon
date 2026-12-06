// Cenário em pixel art de 16 px por tile, no método do Luzaria: tudo é
// pintado uma vez em canvas pequenos com retângulos inteiros (nada de meio
// pixel), com rampa de 5 tons, dithering Bayer, contorno de 1 px e luz vinda
// de cima à esquerda. O renderer só carimba esses canvas e amplia em número
// inteiro, então a imagem fica nítida em qualquer tela.
import { ramp, mixHex, hash2, vnoise, OUTLINE, type Biome } from './palette';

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

/** Contorno de 1 px nos pixels transparentes vizinhos de pixels opacos (precisa de margem). */
function outline(c: HTMLCanvasElement, col = OUTLINE, light?: string) {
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
  void light;
}

// ------------------------------------------------------------------ chão --
const isPathCh = (ch: string) => ch === 'p' || ch === 's' || ch === 'D' || ch === 'B';
const isWaterCh = (ch: string) => ch === 'w' || ch === 'B';

export interface BakeMap { id: string; w: number; h: number; rows: string[]; }

/** Pinta o mapa inteiro (só o chão) em um canvas de w*16 x h*16. */
export function bakeGround(map: BakeMap, b: Biome, seed: number): Layer {
  const { c, x } = mk(map.w * TS, map.h * TS);
  const at = (tx: number, ty: number) => (map.rows[ty]?.[tx] ?? '#');
  const indoor = map.id === 'quarto';
  if (indoor) { bakeIndoorFloor(x, map, b); return c; }

  const gLight = mixHex(b.ground[1], b.ground[2], 0.55), gDark = mixHex(b.ground[1], b.ground[0], 0.5);
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    const ch = at(tx, ty);
    const X = tx * TS, Y = ty * TS;
    if (ch === 'w') { bakeWater(x, tx, ty, b, seed, at); continue; }
    if (ch === 'B') { bakeWater(x, tx, ty, b, seed, at); bakeBridge(x, tx, ty, b, at); continue; }
    // grama base: duas escalas de ruído, dithering Bayer entre tons vizinhos
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const gx = X + i, gy = Y + j;
      const n = vnoise(gx, gy, 9, seed) * 0.62 + vnoise(gx, gy, 4, seed + 3) * 0.38;
      const t = bayer(gx, gy);
      let col = b.ground[1];
      if (n > 0.6 + (t - 0.5) * 0.16) col = gLight;
      else if (n < 0.34 + (t - 0.5) * 0.16) col = gDark;
      R(x, col, gx, gy);
    }
    if (ch === 'g') { bakeTallGrass(x, tx, ty, b, seed); continue; }
    if (isPathCh(ch)) { bakePath(x, tx, ty, ch, b, seed, at); continue; }
    // detalhes soltos: tufo, pedrinha, florzinha
    const h1 = hash2(tx, ty, 5);
    const ox = 2 + Math.floor(hash2(tx, ty, 6) * 11), oy = 4 + Math.floor(hash2(tx, ty, 7) * 9);
    if (h1 < 0.34) {
      R(x, b.ground[0], X + ox, Y + oy, 1, 2); R(x, b.ground[3], X + ox - 1, Y + oy - 1, 1, 2);
      R(x, b.ground[0], X + ox + 2, Y + oy + 1, 1, 2); R(x, b.ground[3], X + ox + 1, Y + oy, 1, 2);
    } else if (h1 < 0.4) {
      R(x, b.cliff[3], X + ox, Y + oy + 1, 3, 1); R(x, b.cliff[2], X + ox, Y + oy, 3, 1); R(x, lite(b.cliff[2], 0.4), X + ox, Y + oy, 1, 1);
    } else if (h1 < 0.5 || ch === 'F') {
      const f = b.flower[Math.floor(hash2(tx, ty, 9) * b.flower.length) % b.flower.length];
      R(x, b.ground[0], X + ox, Y + oy + 2, 1, 2);
      R(x, dark(f, 0.25), X + ox - 1, Y + oy, 3, 3); R(x, f, X + ox - 1, Y + oy, 2, 2); R(x, '#fff7c0', X + ox, Y + oy + 1, 1, 1);
      if (ch === 'F') for (let k = 0; k < 3; k++) {
        const fx = X + 2 + Math.floor(hash2(tx, ty, 20 + k) * 11), fy = Y + 3 + Math.floor(hash2(tx, ty, 30 + k) * 10);
        const f2 = b.flower[(k + 1) % b.flower.length];
        R(x, dark(f2, 0.3), fx, fy + 1, 2, 2); R(x, f2, fx, fy, 2, 2); R(x, '#ffffff', fx, fy, 1, 1);
      }
    }
  }
  return c;
}

function bakeIndoorFloor(x: Ctx, map: BakeMap, b: Biome) {
  const base = b.ground[2];
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    const X = tx * TS, Y = ty * TS;
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const gx = X + i, gy = Y + j;
      const row = Math.floor(gy / 8); const off = (row % 2) * 8;
      const seam = (gy % 8 === 7) || ((gx + off) % 16 === 15);
      const lightTop = gy % 8 === 0;
      const grain = vnoise(gx, gy, 3, 11) > 0.62;
      R(x, seam ? b.ground[0] : lightTop ? b.ground[3] : grain ? mixHex(base, b.ground[0], 0.2) : base, gx, gy);
    }
  }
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
  // marolas estáticas (as que brilham são animadas no renderer)
  for (let k = 0; k < 3; k++) {
    const wx = X + 1 + Math.floor(hash2(tx, ty, 40 + k) * 10), wy = Y + 2 + Math.floor(hash2(tx, ty, 50 + k) * 12);
    R(x, b.water[2], wx, wy, 4, 1); R(x, b.water[3], wx + 1, wy, 2, 1);
  }
  // margem: sombra no alto, espuma embaixo, bordas laterais escuras
  const land = (cx: number, cy: number) => !isWaterCh(at(cx, cy));
  if (land(tx, ty - 1)) { R(x, b.water[0], X, Y, TS, 2); R(x, dark(b.water[0], 0.35), X, Y, TS, 1); }
  if (land(tx, ty + 1)) { R(x, b.water[3], X, Y + TS - 2, TS, 1); R(x, lite(b.water[3], 0.5), X, Y + TS - 1, TS, 1); }
  if (land(tx - 1, ty)) { R(x, b.water[0], X, Y, 2, TS); }
  if (land(tx + 1, ty)) { R(x, b.water[0], X + TS - 2, Y, 2, TS); }
}

function bakeBridge(x: Ctx, tx: number, ty: number, b: Biome, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  const wood = ramp('#a8743e');
  for (let j = 0; j < TS; j += 4) {
    R(x, wood[2], X, Y + j, TS, 3); R(x, wood[1], X, Y + j, TS, 1); R(x, wood[4], X, Y + j + 3, TS, 1);
    R(x, wood[3], X + 3 + ((j >> 2) * 5) % 9, Y + j + 1, 1, 1);
  }
  const waterSide = (cx: number, cy: number) => at(cx, cy) === 'w';
  if (waterSide(tx - 1, ty)) { R(x, wood[4], X, Y, 3, TS); R(x, wood[2], X + 1, Y, 1, TS); }
  if (waterSide(tx + 1, ty)) { R(x, wood[4], X + TS - 3, Y, 3, TS); R(x, wood[2], X + TS - 2, Y, 1, TS); }
}

function bakePath(x: Ctx, tx: number, ty: number, ch: string, b: Biome, seed: number, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  const sand = ch === 's';
  const p = sand ? b.path.map((c) => lite(c, 0.28)) : b.path;
  const nb = { u: !isPathCh(at(tx, ty - 1)), d: !isPathCh(at(tx, ty + 1)), l: !isPathCh(at(tx - 1, ty)), r: !isPathCh(at(tx + 1, ty)) };
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const gx = X + i, gy = Y + j;
    // distância à borda aberta + serrilhado por coluna/linha: borda irregular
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
  if (ch === 'D') bakeGate(x, tx, ty, b, at);
}

/** Porta de mapa: sem cerca de tijolos, só duas colunas de madeira e um batente. */
function bakeGate(x: Ctx, tx: number, ty: number, b: Biome, at: (x: number, y: number) => string) {
  const X = tx * TS, Y = ty * TS;
  const wood = ramp('#8a5a34');
  const wallL = at(tx - 1, ty) === '#', wallR = at(tx + 1, ty) === '#';
  if (wallL) { R(x, OUTLINE, X, Y, 3, TS); R(x, wood[2], X, Y, 2, TS); R(x, wood[1], X, Y, 1, TS); }
  if (wallR) { R(x, OUTLINE, X + TS - 3, Y, 3, TS); R(x, wood[3], X + TS - 2, Y, 2, TS); R(x, wood[2], X + TS - 3, Y, 1, TS); }
  if (wallL || wallR) { R(x, wood[4], X, Y, TS, 3); R(x, wood[2], X, Y, TS, 2); R(x, wood[1], X, Y, TS, 1); }
  else { R(x, wood[3], X + 2, Y + 11, TS - 4, 4); R(x, wood[2], X + 3, Y + 12, TS - 6, 2); R(x, wood[1], X + 4, Y + 12, TS - 8, 1); }
}

function bakeTallGrass(x: Ctx, tx: number, ty: number, b: Biome, seed: number) {
  const X = tx * TS, Y = ty * TS;
  // fundo escuro de mato
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const t = bayer(X + i, Y + j);
    R(x, t < 0.45 ? b.ground[0] : dark(b.ground[0], 0.18), X + i, Y + j);
  }
  const base = dark(b.ground[0], 0.45);
  const blades: [number, number, number][] = [[2, 13, 5], [7, 14, 6], [12, 13, 5], [4, 7, 5], [10, 8, 6], [14, 6, 4], [0, 5, 4], [8, 2, 4]];
  blades.forEach(([bx, by, hh], k) => {
    const jx = Math.floor(hash2(tx, ty, 70 + k) * 3) - 1;
    const px = X + Math.max(0, Math.min(TS - 3, bx + jx)), py = Y + Math.min(TS - 1, by);
    // três folhas em leque: luz na esquerda, sombra na direita, ponta clara
    R(x, base, px + 1, py - hh + 1, 1, hh); R(x, base, px, py - hh + 2, 1, hh - 1); R(x, base, px + 2, py - hh + 2, 1, hh - 1);
    R(x, b.ground[1], px + 1, py - hh + 2, 1, hh - 1);
    R(x, b.ground[2], px, py - hh + 3, 1, hh - 2);
    R(x, mixHex(b.ground[1], base, 0.4), px + 2, py - hh + 3, 1, hh - 2);
    R(x, b.ground[3], px + 1, py - hh + 1, 1, 1);
    R(x, b.ground[3], px, py - hh + 2, 1, 1);
    R(x, dark(b.ground[0], 0.55), px, py, 3, 1);
  });
  void seed;
}

// ------------------------------------------------------------- objetos --
const treeCache = new Map<string, Layer>();
/** Árvore 24x30: copa em cachos com luz de cima, tronco com sombra, contorno. */
export function treeSprite(b: Biome, variant: number): Layer {
  const key = `${b.tree}-${b.treeDark}-${variant}`;
  const hit = treeCache.get(key); if (hit) return hit;
  const { c, x } = mk(26, 32);
  const g = ramp(b.tree);
  const tall = variant === 0, fruity = variant === 2;
  // tronco
  const trunk = ramp('#7a4a28');
  R(x, trunk[2], 11, 21, 4, 9); R(x, trunk[1], 11, 21, 1, 9); R(x, trunk[3], 14, 21, 1, 9); R(x, trunk[4], 11, 29, 4, 1);
  R(x, trunk[3], 9, 29, 2, 1); R(x, trunk[3], 15, 29, 2, 1); R(x, trunk[2], 10, 28, 1, 1); R(x, trunk[2], 15, 28, 1, 1);
  // sombra no chão
  x.globalAlpha = 0.22; x.fillStyle = '#000'; x.fillRect(6, 29, 14, 2); x.globalAlpha = 1;
  // copa: união de círculos pintada por pixel com luz de cima-esquerda e dithering
  const circles: [number, number, number][] = tall
    ? [[13, 10, 9], [8, 14, 6], [18, 14, 6.5], [13, 5, 6], [13, 17, 7]]
    : [[13, 12, 9], [7, 15, 6], [19, 15, 6.5], [13, 8, 7], [13, 18, 6.5]];
  const inside = (i: number, j: number) => circles.some(([cx, cy, r]) => (i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r);
  for (let j = 0; j < 26; j++) for (let i = 0; i < 26; i++) {
    if (!inside(i, j)) continue;
    // luz: distância ao ponto de luz (alto-esquerda) normalizada, mais ruído de folhagem
    const lx = 9, ly = 6;
    const d = Math.hypot(i - lx, j - ly) / 20;
    const leaf = vnoise(i + variant * 7, j, 3, 91) - 0.5;
    const v = d + leaf * 0.5 + (bayer(i, j) - 0.5) * 0.18;
    const col = v < 0.16 ? g[0] : v < 0.34 ? g[1] : v < 0.6 ? g[2] : v < 0.82 ? g[3] : g[4];
    R(x, col, i, j);
  }
  // cachos: arcos escuros curtos marcando as folhas
  for (let k = 0; k < 7; k++) {
    const i = 4 + Math.floor(hash2(variant, k, 3) * 17), j = 6 + Math.floor(hash2(variant, k, 4) * 14);
    if (inside(i, j) && inside(i + 2, j + 1)) { R(x, g[3], i, j, 3, 1); R(x, g[1], i, j - 1, 2, 1); }
  }
  if (fruity) {
    const fr = b.flower[0];
    for (const [fx, fy] of [[7, 13], [18, 11], [12, 17], [16, 18]]) { R(x, dark(fr, 0.3), fx, fy + 1, 2, 1); R(x, fr, fx, fy, 2, 1); R(x, '#fff', fx, fy, 1, 1); }
  }
  outline(c, dark(b.treeDark, 0.65));
  treeCache.set(key, c);
  return c;
}

const rockCache = new Map<string, Layer>();
/** Penhasco: topo de grama, face de pedra em estratos, sombra na base. Continuo em x pelo tile. */
export function wallSprite(b: Biome, tx: number, ty: number, indoor: boolean, wallAbove: boolean): Layer {
  const key = `${b.cliff[1]}-${tx % 4}-${ty % 3}-${indoor}-${wallAbove}`;
  const hit = rockCache.get(key); if (hit) return hit;
  const { c, x } = mk(TS, TS + 2);
  if (indoor) {
    const paper = ramp('#e8c9a0');
    for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
      const stripe = ((i + tx * TS) % 8) < 4;
      R(x, stripe ? paper[2] : paper[1], i, j);
    }
    R(x, paper[3], 0, TS - 5, TS, 1); R(x, '#7a4a28', 0, TS - 4, TS, 4); R(x, '#a8743e', 0, TS - 4, TS, 1); R(x, '#4a2c14', 0, TS - 1, TS, 1);
    R(x, paper[0], 0, 0, TS, 1);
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
  // lábio de grama sobre a pedra e fissuras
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

export function fenceSprite(): Layer {
  const { c, x } = mk(TS, TS);
  const w = ramp('#f1ead8');
  // trilhos contínuos de lado a lado
  R(x, OUTLINE, 0, 6, TS, 3); R(x, w[1], 0, 7, TS, 1); R(x, w[3], 0, 8, TS, 1);
  R(x, OUTLINE, 0, 10, TS, 3); R(x, w[1], 0, 11, TS, 1); R(x, w[3], 0, 12, TS, 1);
  // um poste por tile, centrado
  R(x, OUTLINE, 6, 3, 5, 12); R(x, w[2], 7, 4, 3, 10); R(x, w[0], 7, 4, 1, 10); R(x, w[3], 9, 4, 1, 10); R(x, w[0], 7, 4, 3, 1);
  x.globalAlpha = 0.2; x.fillStyle = '#000'; x.fillRect(0, 15, TS, 1); x.globalAlpha = 1;
  return c;
}

export function signSprite(): Layer {
  const { c, x } = mk(TS + 2, TS + 2);
  const w = ramp('#b98a52'); const post = ramp('#7a4a28');
  R(x, post[2], 8, 9, 3, 7); R(x, post[1], 8, 9, 1, 7); R(x, post[4], 10, 9, 1, 7);
  R(x, w[2], 2, 2, 14, 8); R(x, w[0], 2, 2, 14, 1); R(x, w[1], 2, 3, 14, 1); R(x, w[3], 2, 9, 14, 1);
  R(x, w[4], 4, 5, 10, 1); R(x, w[4], 4, 7, 8, 1);
  outline(c);
  return c;
}

export function pcSprite(): Layer {
  const { c, x } = mk(TS + 2, TS + 3);
  const m = ramp('#8896ab');
  R(x, m[2], 2, 3, 14, 11); R(x, m[0], 2, 3, 14, 1); R(x, m[1], 2, 4, 1, 9); R(x, m[3], 15, 4, 1, 9);
  R(x, '#10222e', 4, 5, 10, 6); R(x, '#3ad0a0', 5, 6, 8, 4); R(x, '#a8ffe0', 5, 6, 3, 1); R(x, '#1a7a60', 5, 9, 8, 1);
  R(x, m[3], 7, 12, 4, 2); R(x, '#e84a4a', 13, 12, 1, 1);
  outline(c);
  return c;
}

export function bedSprite(): Layer {
  const { c, x } = mk(TS + 2, TS + 3);
  const wood = ramp('#8a5a34'); const sheet = ramp('#5aa0e8');
  R(x, wood[2], 2, 2, 14, 14); R(x, wood[0], 2, 2, 14, 1);
  R(x, '#f4f4ee', 3, 3, 12, 4); R(x, '#ffffff', 3, 3, 12, 1); R(x, '#d0d4de', 3, 6, 12, 1);
  R(x, sheet[2], 3, 8, 12, 7); R(x, sheet[1], 3, 8, 12, 1); R(x, sheet[3], 3, 14, 12, 1); R(x, sheet[0], 4, 10, 3, 1);
  outline(c);
  return c;
}

export function towerSprite(): Layer {
  const { c, x } = mk(26, 52);
  const s = ramp('#9aa3b2');
  for (let j = 8; j < 50; j++) for (let i = 3; i < 23; i++) {
    const brick = ((Math.floor(j / 4) % 2) ? (i + 4) : i) % 8 === 0 || j % 4 === 3;
    const side = i < 8 ? 1 : i > 17 ? 3 : 2;
    R(x, brick ? s[4] : s[side] , i, j);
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
/** Casa de 32x32 (telhado de telhas em 3 tons, beiral, chaminé, janelas com batente, porta com degrau). */
export function buildingSprite(kind: BuildingKind): Layer {
  const hit = bCache.get(kind); if (hit) return hit;
  const conf = {
    H: { wall: '#f1e2c0', roof: '#d8473f' },
    L: { wall: '#dcecf6', roof: '#3c8ad6' },
    C: { wall: '#fbf0d0', roof: '#3fae5e' },
    G: { wall: '#e4e8ee', roof: '#e0a020' },
  }[kind];
  const W = 38, H = 44;
  const { c, x } = mk(W, H);
  const wall = ramp(conf.wall), roof = ramp(conf.roof), wood = ramp('#8a5a34');
  const wx0 = 3, wx1 = 35, wy0 = 22, wy1 = 40; // parede
  // parede: tábuas horizontais com junta, luz à esquerda, sombra à direita
  for (let j = wy0; j < wy1; j++) for (let i = wx0; i < wx1; i++) {
    const seam = (j - wy0) % 5 === 4;
    const n = vnoise(i, j, 2, 7);
    let col = seam ? wall[3] : n > 0.78 ? wall[1] : wall[2];
    if (!seam && (j - wy0) % 5 === 0) col = wall[1];
    if (i < wx0 + 2) col = seam ? wall[3] : wall[1];
    if (i >= wx1 - 3) col = seam ? wall[4] : wall[3];
    R(x, col, i, j);
  }
  // fundação de pedra
  for (let i = wx0; i < wx1; i++) { R(x, ((i >> 2) % 2) ? '#8a8f9a' : '#a2a8b4', i, wy1 - 2, 1, 2); }
  R(x, '#5a5f6a', wx0, wy1 - 1, wx1 - wx0, 1);
  // telhado: trapézio com 3 águas de telha e beiral projetado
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
      R(x, col, i, j);
    }
  }
  // cumeeira e beiral
  R(x, roof[0], 12, rTop, 14, 1); R(x, roof[4], 3, rBot, 32, 2); R(x, roof[3], 3, rBot - 1, 32, 1);
  // sombra do beiral na parede
  x.globalAlpha = 0.28; x.fillStyle = '#000'; x.fillRect(wx0, rBot + 2, wx1 - wx0, 2); x.globalAlpha = 1;
  // chaminé
  if (kind === 'H' || kind === 'L') {
    const br = ramp('#a85a48');
    R(x, br[2], 25, 1, 6, 9); R(x, br[1], 25, 1, 1, 9); R(x, br[3], 30, 1, 1, 9); R(x, br[4], 24, 0, 8, 2); R(x, br[0], 24, 0, 8, 1);
    R(x, br[3], 26, 4, 4, 1); R(x, br[3], 26, 7, 4, 1);
  }
  // janelas (batente claro, vidro com reflexo, travessas, peitoril, floreira)
  const win = (wx: number) => {
    const wy = 26;
    R(x, OUTLINE, wx - 1, wy - 1, 10, 10);
    R(x, '#f4f0e0', wx, wy, 8, 8);
    R(x, '#3a2a30', wx + 1, wy + 1, 6, 6);
    R(x, '#8ad0f0', wx + 1, wy + 1, 6, 6);
    R(x, '#fff6b0', wx + 1, wy + 1, 6, 3); R(x, '#fff', wx + 1, wy + 1, 2, 1);
    R(x, '#f4f0e0', wx + 3, wy + 1, 1, 6); R(x, '#f4f0e0', wx + 1, wy + 4, 6, 1);
    R(x, roof[2], wx - 2, wy + 2, 2, 4); R(x, roof[2], wx + 8, wy + 2, 2, 4);
    R(x, roof[4], wx - 2, wy + 2, 1, 4); R(x, roof[3], wx + 9, wy + 2, 1, 4);
    R(x, '#c8b890', wx - 1, wy + 9, 10, 1);
  };
  win(7); win(23);
  // porta com batente e degrau
  const dx = 15, dy = 29;
  R(x, OUTLINE, dx - 1, dy - 1, 10, 12);
  R(x, wood[4], dx, dy, 8, 11); R(x, wood[2], dx + 1, dy + 1, 6, 10); R(x, wood[1], dx + 1, dy + 1, 1, 10); R(x, wood[3], dx + 6, dy + 1, 1, 10);
  R(x, wood[0], dx + 1, dy + 1, 6, 1); R(x, wood[4], dx + 4, dy + 1, 1, 10);
  R(x, '#ffd84a', dx + 2, dy + 6, 1, 1); R(x, '#ffd84a', dx + 5, dy + 6, 1, 1);
  R(x, '#b8bcc6', dx - 2, wy1 - 1, 12, 2); R(x, '#d8dce4', dx - 2, wy1 - 1, 12, 1);
  // acessório por tipo
  if (kind === 'C') {
    R(x, OUTLINE, 15, 23, 8, 8); R(x, '#ffffff', 16, 24, 6, 6); R(x, '#e84a4a', 18, 25, 2, 4); R(x, '#e84a4a', 17, 26, 4, 2);
  } else if (kind === 'G') {
    R(x, OUTLINE, 16, 23, 6, 6); R(x, '#ffd84a', 17, 24, 4, 4); R(x, '#fff3a0', 17, 24, 2, 2); R(x, '#a86a10', 19, 26, 2, 2);
  } else if (kind === 'L') {
    R(x, OUTLINE, 16, 23, 6, 6); R(x, '#f4f0e0', 17, 24, 4, 4); R(x, '#4aa8ff', 18, 25, 2, 2);
  } else {
    for (let i = 0; i < 8; i++) { R(x, ((i * 7) % 3) ? '#f2d14a' : '#e86a8a', 4 + i, 36 + ((i % 2) ? 0 : 0), 1, 1); R(x, '#2e7d32', 4 + i, 37, 1, 1); }
    for (let i = 0; i < 8; i++) { R(x, ((i * 5) % 3) ? '#ffffff' : '#9a7ae8', 24 + i, 36, 1, 1); R(x, '#2e7d32', 24 + i, 37, 1, 1); }
  }
  outline(c);
  bCache.set(kind, c);
  return c;
}

/** Cercado de sombra elíptica suave sob personagens (em pixels inteiros). */
export function drawShadow(ctx: Ctx, cx: number, cy: number, rx: number) {
  ctx.fillStyle = 'rgba(20,16,40,0.28)';
  ctx.fillRect(Math.round(cx - rx + 1), Math.round(cy - 1), Math.round(rx * 2 - 2), 1);
  ctx.fillRect(Math.round(cx - rx), Math.round(cy), Math.round(rx * 2), 1);
  ctx.fillRect(Math.round(cx - rx + 1), Math.round(cy + 1), Math.round(rx * 2 - 2), 1);
}
