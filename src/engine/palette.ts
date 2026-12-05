// Paleta e texturas no padrão Luzaria: rampa de 5 tons [brilho, luz, base,
// sombra, contorno], ruído de valor em duas escalas e dithering Bayer.
// Tudo procedural, em canvas, sem imagem externa.
export const OUTLINE = '#241a30';

export function hexToHsl(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let hue = 0;
  if (max === r) hue = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) hue = ((b - r) / d + 2) * 60;
  else hue = ((r - g) / d + 4) * 60;
  return [Math.round(hue), Math.round(s * 100), Math.round(l * 100)];
}
export function hsl(h: number, s: number, l: number): string {
  return `hsl(${((h % 360) + 360) % 360},${Math.max(0, Math.min(100, Math.round(s)))}%,${Math.max(0, Math.min(100, Math.round(l)))}%)`;
}
const toward = (h: number, t: number, a: number) => {
  const d = ((t - h + 540) % 360) - 180;
  return h + Math.sign(d) * Math.min(a, Math.abs(d));
};
/** Rampa de 5 tons estilo Luzaria a partir de uma cor base. */
export function ramp(hex: string): [string, string, string, string, string] {
  const [h, s, l] = hexToHsl(hex);
  const rows: [number, number, number][] = [
    [toward(h, 55, 16), s - 12, Math.min(96, l + 26)],
    [toward(h, 55, 9), s - 5, l + 13],
    [h, s, l],
    [toward(h, 250, 15), s + 8, l - 15],
    [toward(h, 250, 28), s + 4, Math.max(6, l - 33)],
  ];
  return rows.map(([H, S, L]) => hsl(H, S, L)) as [string, string, string, string, string];
}
export function shade(hex: string, dl: number): string {
  const [h, s, l] = hexToHsl(hex);
  return hsl(h, s, l + dl);
}
export function mixHex(a: string, b: string, k: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
// Ruído de valor determinístico (hash) em duas escalas, como no tiles.js do Luzaria.
export function hash2(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 974634) | 0;
  n = (n ^ (n >> 13)) | 0; n = Math.imul(n, 1274126177);
  n = (n ^ (n >> 16)) >>> 0;
  return n / 4294967295;
}
export function vnoise(x: number, y: number, cell: number, seed: number): number {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
  const fx = x / cell - gx, fy = y / cell - gy;
  const sm = (t: number) => t * t * (3 - 2 * t);
  const u = sm(fx), v = sm(fy);
  const a = hash2(gx, gy, seed), b = hash2(gx + 1, gy, seed);
  const c = hash2(gx, gy + 1, seed), d = hash2(gx + 1, gy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v / 16 - 0.5) * 0.07);

export interface Biome {
  ground: [string, string, string, string]; // escuro, base, claro, destaque
  path: [string, string, string, string];
  tree: string; treeDark: string; flower: string[];
  water: [string, string, string, string];
  cliff: [string, string, string, string];
  sky: [string, string];
  particle: 'petala' | 'poeira' | 'neve' | 'faisca' | 'brilho' | 'folha' | 'nenhum';
  particleColor: string;
}
export const BIOMES: Record<string, Biome> = {
  'vila-aurora': {
    ground: ['#2f6b3a', '#4a9a3c', '#78c24a', '#b4e46a'],
    path: ['#7a4a2c', '#a8743e', '#c8975a', '#e0bc80'],
    tree: '#2e7d32', treeDark: '#1b5e20', flower: ['#f2d14a', '#e86a8a', '#ffffff', '#9a7ae8'],
    water: ['#1e3a7a', '#2a62b8', '#4a9ae0', '#9ad8ff'],
    cliff: ['#5a3e2c', '#8a5a34', '#b07a48', '#3a2618'],
    sky: ['#5aa8f0', '#e8f6ff'], particle: 'petala', particleColor: '#ffb7d5',
  },
  'rota-1': {
    ground: ['#1c3d32', '#2e6040', '#4d8a48', '#86b85a'],
    path: ['#4a3424', '#6a4a30', '#8a6440', '#a88058'],
    tree: '#1e6b34', treeDark: '#123f1e', flower: ['#c84a5a', '#e6f27a', '#f0f0e0'],
    water: ['#123a4a', '#1e5a6a', '#3a8a8a', '#8ad0c0'],
    cliff: ['#3a3a2c', '#5a5440', '#7a7458', '#22201a'],
    sky: ['#2a5a50', '#a8d8a0'], particle: 'folha', particleColor: '#b4e46a',
  },
  'cidade-pedra': {
    ground: ['#6a6258', '#8a8074', '#b0a898', '#d8d0c0'],
    path: ['#5a5148', '#7a7064', '#9a9082', '#c0b8a8'],
    tree: '#3f7a44', treeDark: '#2a522c', flower: ['#f2d14a', '#ffffff'],
    water: ['#1e3a7a', '#2a62b8', '#4a9ae0', '#9ad8ff'],
    cliff: ['#4a4038', '#6a5e50', '#8a7c6c', '#2e2822'],
    sky: ['#7a9ac8', '#e8f0fa'], particle: 'poeira', particleColor: '#d8c8a8',
  },
  'cidade-cascata': {
    ground: ['#2f6b3a', '#4a9a3c', '#78c24a', '#b4e46a'],
    path: ['#c8a060', '#e0c080', '#f0dca0', '#fff2c8'],
    tree: '#2e8a4a', treeDark: '#1b5e20', flower: ['#f08aa0', '#ffffff', '#ffd84a'],
    water: ['#1a5a9a', '#2a8ac8', '#4ac0e8', '#b0f0ff'],
    cliff: ['#7a6a5a', '#a8907a', '#c8b098', '#4a3a30'],
    sky: ['#4ab0f0', '#e0faff'], particle: 'petala', particleColor: '#ffd84a',
  },
  'torre-ecos': {
    ground: ['#3a3450', '#4a4466', '#5a5478', '#6a6488'],
    path: ['#4a4060', '#5a5074', '#6a6088', '#7a709a'],
    tree: '#4a6a8a', treeDark: '#2e4258', flower: ['#8ae8ff', '#ff9ac8', '#ffe04a'],
    water: ['#1a2a5a', '#2a4a8a', '#4a7ac0', '#8ac0f0'],
    cliff: ['#2a2440', '#3e3658', '#5a5078', '#18142a'],
    sky: ['#4a3a7a', '#c8a0e8'], particle: 'brilho', particleColor: '#8ae8ff',
  },
  'estrada-vitoria': {
    ground: ['#a8643a', '#d89a58', '#f0c47a', '#fbe6a8'],
    path: ['#9a5a34', '#c07c48', '#d89a60', '#ecb878'],
    tree: '#4a7a3a', treeDark: '#2e4a22', flower: ['#4a8a5a', '#e85a5a', '#ffffff'],
    water: ['#1a6a8a', '#2a9ab8', '#4ac8d8', '#b0f8f0'],
    cliff: ['#7a4a3a', '#a8603e', '#c8845a', '#4a2a20'],
    sky: ['#f08850', '#ffe8b0'], particle: 'poeira', particleColor: '#f0c47a',
  },
  'liga': {
    ground: ['#3a7a4a', '#5aa45a', '#88c86a', '#bce48a'],
    path: ['#c8a060', '#e0c080', '#f0dca0', '#fff2c8'],
    tree: '#2e7d32', treeDark: '#1b5e20', flower: ['#f2d14a', '#ffffff', '#5ac8d8'],
    water: ['#1a5a9a', '#2a8ac8', '#4ac0e8', '#b0f0ff'],
    cliff: ['#5a5a7a', '#7a7a9a', '#9a9ac0', '#2a2a4a'],
    sky: ['#3a6ad8', '#bce0ff'], particle: 'brilho', particleColor: '#ffe04a',
  },
  'quarto': {
    ground: ['#6a4428', '#8a5a34', '#a8703e', '#c08a52'],
    path: ['#7a3a3a', '#a84a4a', '#c86a5a', '#e8907a'],
    tree: '#2e7d32', treeDark: '#1b5e20', flower: ['#f2d14a', '#e86a8a', '#ffffff'],
    water: ['#1e3a7a', '#2a62b8', '#4a9ae0', '#9ad8ff'],
    cliff: ['#c8b090', '#e0cca8', '#f0e4c8', '#7a6448'],
    sky: ['#2a2a4a', '#5a4a7a'], particle: 'nenhum', particleColor: '#ffffff',
  },
};
export const DEFAULT_BIOME = BIOMES['vila-aurora'];
export function biomeFor(mapId: string): Biome { return BIOMES[mapId] || DEFAULT_BIOME; }

/** Desenha uma textura de chão 128x128 com ruído em duas escalas + detalhes. */
export function groundTexture(b: Biome, seed: number): HTMLCanvasElement {
  const S = 128;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d')!;
  const img = x.createImageData(S, S);
  const cols = b.ground.map((h) => { const m = h.match(/\w\w/g)!; return [parseInt(m[0], 16), parseInt(m[1], 16), parseInt(m[2], 16)]; });
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const n = vnoise(px, py, 18, seed) * 0.65 + vnoise(px, py, 6, seed + 7) * 0.35;
    let idx = n < 0.35 ? 0 : n < 0.55 ? 1 : n < 0.8 ? 2 : 3;
    let col = cols[idx];
    const bay = BAYER[(py & 3) * 4 + (px & 3)];
    if (bay > 0.02 && idx < 3) { const c2 = cols[idx + 1]; col = [Math.round(col[0] + (c2[0] - col[0]) * 0.5), Math.round(col[1] + (c2[1] - col[1]) * 0.5), Math.round(col[2] + (c2[2] - col[2]) * 0.5)]; }
    const o = (py * S + px) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // tufos, pedrinhas e florzinhas (assado uma vez por mapa, sem custo por quadro)
  for (let i = 0; i < 64; i++) {
    const gx = Math.floor(hash2(i, 3, seed) * (S - 8)) + 2;
    const gy = Math.floor(hash2(i, 9, seed) * (S - 8)) + 2;
    const kind = hash2(i, 5, seed);
    if (kind < 0.45) { // tufo de grama
      x.fillStyle = b.ground[3]; x.fillRect(gx, gy, 1, 3); x.fillRect(gx + 2, gy + 1, 1, 2);
      x.fillStyle = b.ground[0]; x.fillRect(gx + 1, gy + 2, 1, 2);
    } else if (kind < 0.75) { // pedrinha
      x.fillStyle = b.cliff[2]; x.fillRect(gx, gy, 3, 2); x.fillStyle = b.cliff[1]; x.fillRect(gx, gy + 1, 3, 1);
    } else { // florzinha
      const f = b.flower[i % b.flower.length];
      x.fillStyle = f; x.fillRect(gx + 1, gy, 2, 2); x.fillStyle = '#ffffff'; x.fillRect(gx + 1, gy, 1, 1);
      x.fillStyle = b.ground[0]; x.fillRect(gx + 1, gy + 2, 1, 2);
    }
  }
  // pontinhos escuros de textura, para o chão nunca parecer chapado
  for (let i = 0; i < 40; i++) {
    const gx = Math.floor(hash2(i, 21, seed) * S), gy = Math.floor(hash2(i, 23, seed) * S);
    x.fillStyle = b.ground[0]; x.fillRect(gx, gy, 1, 1);
  }
  return c;
}
/** Textura de chão do mapa INTEIRO (sem repetição por tile): ruído em
 * coordenadas de mundo, como o Luzaria faz no tiles.js. v5: a textura 128x128
 * repetida a cada 4 tiles deixava o chão com padrão visível; agora cada mapa
 * tem sua textura própria, com tufos/flores espalhados pelo mundo. */
export function groundTextureWorld(b: Biome, seed: number, w: number, h: number): HTMLCanvasElement {
  const S = 16; // pixels por tile
  const W = w * S, H = h * S;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const img = x.createImageData(W, H);
  const cols = b.ground.map((hh) => { const m = hh.match(/\w\w/g)!; return [parseInt(m[0], 16), parseInt(m[1], 16), parseInt(m[2], 16)]; });
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const n = vnoise(px, py, 18 * S / 16, seed) * 0.65 + vnoise(px, py, 6 * S / 16, seed + 7) * 0.35;
    const idx = n < 0.35 ? 0 : n < 0.55 ? 1 : n < 0.8 ? 2 : 3;
    let col = cols[idx];
    const bay = BAYER[(py & 3) * 4 + (px & 3)];
    if (bay > 0.02 && idx < 3) { const c2 = cols[idx + 1]; col = [Math.round(col[0] + (c2[0] - col[0]) * 0.5), Math.round(col[1] + (c2[1] - col[1]) * 0.5), Math.round(col[2] + (c2[2] - col[2]) * 0.5)]; }
    const o = (py * W + px) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // tufos, pedrinhas e florzinhas espalhados pelo mapa inteiro
  const spots = w * h * 2;
  for (let i = 0; i < spots; i++) {
    const gx = Math.floor(hash2(i, 3, seed) * (W - 8)) + 2;
    const gy = Math.floor(hash2(i, 9, seed) * (H - 8)) + 2;
    const kind = hash2(i, 5, seed);
    if (kind < 0.45) {
      x.fillStyle = b.ground[3]; x.fillRect(gx, gy, 1, 3); x.fillRect(gx + 2, gy + 1, 1, 2);
      x.fillStyle = b.ground[0]; x.fillRect(gx + 1, gy + 2, 1, 2);
    } else if (kind < 0.75) {
      x.fillStyle = b.cliff[2]; x.fillRect(gx, gy, 3, 2); x.fillStyle = b.cliff[1]; x.fillRect(gx, gy + 1, 3, 1);
    } else {
      const f = b.flower[i % b.flower.length];
      x.fillStyle = f; x.fillRect(gx + 1, gy, 2, 2); x.fillStyle = '#ffffff'; x.fillRect(gx + 1, gy, 1, 1);
      x.fillStyle = b.ground[0]; x.fillRect(gx + 1, gy + 2, 1, 2);
    }
  }
  return c;
}
/** Textura de caminho de areia 64x64 (referência 2: rota de areia). */
export function sandTexture(b: Biome): HTMLCanvasElement {
  const S = 64;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d')!;
  x.fillStyle = b.path[2]; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 90; i++) {
    const sx = Math.floor(hash2(i, 1, 31) * S), sy = Math.floor(hash2(i, 2, 31) * S);
    x.fillStyle = i % 3 === 0 ? b.path[3] : i % 3 === 1 ? b.path[1] : b.path[0];
    x.fillRect(sx, sy, 2, 2);
  }
  // pegadas claras no caminho
  for (let i = 0; i < 8; i++) {
    const sx = 6 + i * 7, sy = 8 + (i % 2) * 40;
    x.fillStyle = b.path[3]; x.fillRect(sx, sy, 4, 2);
  }
  return c;
}
/** Textura de água 64x64 com ondas claras, animada por offset. */
export function waterTexture(b: Biome): HTMLCanvasElement {
  const S = 64;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d')!;
  x.fillStyle = b.water[1]; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) {
    const wx = Math.floor(hash2(i, 1, 11) * S), wy = Math.floor(hash2(i, 2, 11) * S);
    x.fillStyle = i % 3 === 0 ? b.water[3] : b.water[2];
    x.fillRect(wx, wy, 5 + (i % 3) * 2, 1);
  }
  for (let i = 0; i < 12; i++) {
    const wx = Math.floor(hash2(i, 7, 13) * S), wy = Math.floor(hash2(i, 8, 13) * S);
    x.fillStyle = b.water[0]; x.fillRect(wx, wy, 2, 2);
  }
  return c;
}
/** Textura de pedra/caminho 64x64. */
export function stoneTexture(b: Biome): HTMLCanvasElement {
  const S = 64;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d')!;
  x.fillStyle = b.cliff[1]; x.fillRect(0, 0, S, S);
  for (let py = 0; py < 4; py++) for (let px = 0; px < 4; px++) {
    const n = hash2(px, py, 21);
    x.fillStyle = n < 0.5 ? b.cliff[2] : b.cliff[0];
    x.fillRect(px * 16 + 1, py * 16 + 1, 14, 14);
    x.fillStyle = b.cliff[3]; x.fillRect(px * 16 + 1, py * 16 + 14, 14, 1);
    // brilho no topo do bloco e rachadura escura vertical
    x.fillStyle = b.cliff[3]; x.fillRect(px * 16 + 1, py * 16 + 1, 14, 1);
    if (n < 0.35) { x.fillStyle = b.cliff[3]; x.fillRect(px * 16 + 5 + Math.floor(n * 20) % 6, py * 16 + 3, 1, 8); }
  }
  return c;
}
/** Textura de telhado 64x64 com telhas. */
export function roofTexture(base: string, dark: string): HTMLCanvasElement {
  const S = 64;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d')!;
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  for (let py = 0; py < 8; py++) for (let px = 0; px < 8; px++) {
    x.fillStyle = (px + py) % 2 === 0 ? shade(base, 8) : base;
    x.fillRect(px * 8, py * 8, 7, 7);
    x.fillStyle = dark; x.fillRect(px * 8, py * 8 + 7, 8, 1);
  }
  return c;
}
/** Céu em gradiente vertical, para usar como fundo da cena. */
export function skyTexture(b: Biome): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, b.sky[0]); g.addColorStop(0.55, b.sky[1]); g.addColorStop(1, '#ffffff');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  return c;
}
