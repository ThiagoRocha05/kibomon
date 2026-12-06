// Cenário de batalha em pixel art, no padrão do Luzaria e dos RPGs de monstrinhos de portátil:
// céu em faixas com pontilhado, nuvens, morros ao fundo, linha de árvores e campo listrado em
// perspectiva. Também gera as plataformas de chão onde os bichos ficam. Tudo desenhado por código,
// em baixa resolução, e ampliado com image-rendering: pixelated. Resultado em cache.

export type ArenaTheme = 'floresta' | 'pedra' | 'agua' | 'noite' | 'sertao' | 'neve' | 'praia';

interface Pal {
  sky: [string, string, string]; cloud: string; cloudSh: string;
  far: string; mid: string; near: string;
  g1: string; g2: string; g3: string; tuft: string;
  pTop: string; pLite: string; pRim: string; pDirt: string;
  stars?: boolean; sea?: string; seaLite?: string;
}

const PAL: Record<ArenaTheme, Pal> = {
  floresta: { sky: ['#5cb4ec', '#8fd0f6', '#cdeeff'], cloud: '#ffffff', cloudSh: '#cfe4f4', far: '#9ccdb8', mid: '#5fa86a', near: '#3e8048', g1: '#86cc58', g2: '#74bc4a', g3: '#62a83e', tuft: '#a6e070', pTop: '#9adc66', pLite: '#c4f08e', pRim: '#5aa040', pDirt: '#8a5a34' },
  pedra: { sky: ['#8aa6c4', '#b4c8dc', '#e2eaf2'], cloud: '#f4f6fa', cloudSh: '#c8d0dc', far: '#a8a4b4', mid: '#8a8496', near: '#6c6676', g1: '#bcae8c', g2: '#ac9e7c', g3: '#988a6a', tuft: '#d4c8a8', pTop: '#c8bca0', pLite: '#e4dac0', pRim: '#8e8268', pDirt: '#5e5444' },
  agua: { sky: ['#4aa8ea', '#86ccf6', '#d0f0ff'], cloud: '#ffffff', cloudSh: '#cce6f6', far: '#8ec4d8', mid: '#5aa8c0', near: '#3e8aa8', g1: '#4cb6dc', g2: '#3ea6cc', g3: '#3294bc', tuft: '#8ee0f4', pTop: '#9adc66', pLite: '#c4f08e', pRim: '#5aa040', pDirt: '#8a6a44', sea: '#3a9ad8', seaLite: '#bdeeff' },
  noite: { sky: ['#14143a', '#262660', '#44448a'], cloud: '#5a5a9a', cloudSh: '#3a3a74', far: '#34346a', mid: '#262656', near: '#1a1a40', g1: '#3c4a7c', g2: '#34406e', g3: '#2c3660', tuft: '#5a6aa8', pTop: '#6a78b8', pLite: '#8e9ad6', pRim: '#3e4a82', pDirt: '#262a4a', stars: true },
  sertao: { sky: ['#f0905a', '#f8b878', '#ffe2a8'], cloud: '#fff4dc', cloudSh: '#f4cc9c', far: '#d89a6a', mid: '#c07a48', near: '#9a5a34', g1: '#dcac62', g2: '#cc9a52', g3: '#b88644', tuft: '#f0cc84', pTop: '#e8c07a', pLite: '#f8dca0', pRim: '#b8823e', pDirt: '#7a4a24' },
  neve: { sky: ['#94b4d8', '#bcd2ea', '#eaf2fa'], cloud: '#ffffff', cloudSh: '#d4e0ee', far: '#dce6f2', mid: '#b4c6dc', near: '#5e7a6a', g1: '#eef4fa', g2: '#e0e8f2', g3: '#d0dcea', tuft: '#ffffff', pTop: '#ffffff', pLite: '#ffffff', pRim: '#b8cce0', pDirt: '#7a8ca4' },
  praia: { sky: ['#3eb4ee', '#7ed0f6', '#d4f4ff'], cloud: '#ffffff', cloudSh: '#cce8f6', far: '#5ec4dc', mid: '#3aaccc', near: '#2e94b8', g1: '#f2dca0', g2: '#e8ce90', g3: '#dcc080', tuft: '#fff0c4', pTop: '#fff0c8', pLite: '#fffae4', pRim: '#d8b878', pDirt: '#a8844c', sea: '#2ea6d0', seaLite: '#c8f4ff' },
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function hash(x: number, y: number, s: number): number { let h = x * 374761393 + y * 668265263 + s * 2147483647; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }

const W = 256;
const cache = new Map<string, string>();

/** Fundo da batalha (256 de largura, altura conforme a proporção da cena) como data URL. */
export function battleBackdrop(theme: ArenaTheme, aspect = 16 / 9): string {
  const H = Math.max(96, Math.min(300, Math.round(W / aspect))), HORIZON = Math.round(H * 0.44);
  const key = `bg:${theme}:${H}`; const hit = cache.get(key); if (hit) return hit;
  const p = PAL[theme];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const px = (col: string, X: number, Y: number, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(X, Y, w, h); };
  // céu em três faixas, com transição pontilhada (Bayer)
  for (let y = 0; y < HORIZON; y++) {
    const t = y / HORIZON * 2; const band = Math.min(1, Math.floor(t)); const f = t - band;
    for (let X = 0; X < W; X++) px(f * 16 > BAYER[(y % 4) * 4 + (X % 4)] ? p.sky[band + 1] : p.sky[band], X, y);
  }
  if (p.stars) for (let i = 0; i < 70; i++) { const sx = Math.floor(hash(i, 1, 7) * W), sy = Math.floor(hash(i, 2, 7) * (HORIZON - 14)); px(i % 5 ? '#c8c8ff' : '#ffffff', sx, sy); if (i % 9 === 0) { px('#8888cc', sx - 1, sy); px('#8888cc', sx + 1, sy); } }
  // nuvens em blocos arredondados, com sombra embaixo
  const cloud = (cx: number, cy: number, w: number) => {
    const blobs = [[0, 0, w * 0.5], [-w * 0.32, 2, w * 0.32], [w * 0.34, 2, w * 0.3], [w * 0.12, -3, w * 0.3]];
    for (const [ox, oy, r] of blobs) for (let yy = -r; yy <= r * 0.6; yy++) for (let xx = -r * 1.6; xx <= r * 1.6; xx++) {
      if ((xx / 1.6) ** 2 + yy ** 2 > r * r) continue;
      px(yy > r * 0.25 ? p.cloudSh : p.cloud, Math.round(cx + ox + xx), Math.round(cy + oy + yy));
    }
  };
  if (theme !== 'noite') { cloud(40, 14, 9); cloud(150, 9, 7); cloud(222, 20, 10); cloud(104, 26, 5); }
  else { px('#fff6c0', 206, 10, 8, 8); px('#ffffff', 207, 11, 6, 6); px('#e8e0a0', 209, 13, 2, 2); }
  // mar no horizonte (água e praia)
  if (p.sea) { for (let y = HORIZON - 10; y < HORIZON; y++) for (let X = 0; X < W; X++) px((hash(X >> 2, y, 3) > 0.9) ? p.seaLite! : p.sea, X, y); }
  // morros distantes, morros médios e linha de árvores (ou rochas, ou pinheiros)
  const ridge = (base: number, amp: number, freq: number, seed: number, col: string) => {
    for (let X = 0; X < W; X++) {
      const h = Math.sin(X * freq + seed) * amp + Math.sin(X * freq * 2.3 + seed * 2) * amp * 0.45;
      const top = Math.round(base - amp - h);
      px(col, X, top, 1, HORIZON + 4 - top);
    }
  };
  if (!p.sea) ridge(HORIZON - 12, 8, 0.035, 1.3, p.far);
  if (theme === 'neve' || theme === 'pedra') {
    // picos com neve no topo
    for (let k = 0; k < 5; k++) { const cx = 20 + k * 56 + Math.floor(hash(k, 3, 9) * 20), hgt = 26 + Math.floor(hash(k, 4, 9) * 12);
      for (let yy = 0; yy < hgt; yy++) { const half = Math.floor(yy * 1.1); px(yy < hgt * 0.3 ? '#ffffff' : p.mid, cx - half, HORIZON - hgt + yy, half * 2 + 1, 1); } }
  } else if (!p.sea) ridge(HORIZON - 4, 5, 0.06, 4.1, p.mid);
  // linha de copas
  if (!p.sea) for (let X = -4; X < W + 4; X += 7) {
    const r = 4 + Math.floor(hash(X, 5, 2) * 3), cy = HORIZON - 2 - Math.floor(hash(X, 6, 2) * 3);
    if (theme === 'neve') { for (let yy = 0; yy < r * 2; yy++) { const half = Math.floor(yy / 2); px(yy < 2 ? '#ffffff' : p.near, X - half, cy - r * 2 + yy + 4, half * 2 + 1, 1); } continue; }
    if (theme === 'sertao') { px(p.near, X, cy - 4, 1, 6); px(p.near, X - 2, cy - 4, 5, 1); continue; }
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) px(yy < -r / 3 && xx < 0 ? p.mid : p.near, X + xx, cy + yy);
  }
  // campo em perspectiva: listras que ficam mais largas perto da câmera
  let y = HORIZON, k = 0;
  while (y < H) {
    const hgt = 2 + Math.floor((y - HORIZON) / 9);
    const col = k % 2 ? p.g2 : p.g1;
    px(col, 0, y, W, hgt);
    // pontilhado na borda inferior de cada faixa
    for (let X = 0; X < W; X++) if (BAYER[(y % 4) * 4 + (X % 4)] < 5) px(p.g3, X, y + hgt - 1);
    y += hgt; k++;
  }
  // tufos e brilhos espalhados
  for (let i = 0; i < 120; i++) {
    const tx = Math.floor(hash(i, 8, 4) * W), ty = HORIZON + 3 + Math.floor(hash(i, 9, 4) ** 0.8 * (H - HORIZON - 4));
    const s = ty > 110 ? 2 : 1;
    px(p.tuft, tx, ty, s, 1); px(p.tuft, tx + s, ty - 1, 1, s);
    if (theme === 'floresta' && i % 13 === 0) { px('#ffffff', tx + 3, ty); px('#ffd84a', tx + 3, ty - 1); }
  }
  if (theme === 'agua' || theme === 'praia') for (let i = 0; i < 40; i++) { const tx = Math.floor(hash(i, 11, 5) * W), ty = HORIZON + 4 + Math.floor(hash(i, 12, 5) * (H - HORIZON - 6)); px(theme === 'agua' ? '#d8f8ff' : '#fff8e0', tx, ty, 3 + (i % 3), 1); }
  const url = c.toDataURL(); cache.set(key, url); return url;
}

/** Plataforma de chão (elipse com borda clara, aro e terra embaixo). side 'enemy' é menor. */
export function battlePlatform(theme: ArenaTheme, side: 'enemy' | 'player'): string {
  const key = `pl:${theme}:${side}`; const hit = cache.get(key); if (hit) return hit;
  const p = PAL[theme];
  const w = side === 'enemy' ? 88 : 112, h = side === 'enemy' ? 22 : 28, dirt = side === 'enemy' ? 4 : 5;
  const c = document.createElement('canvas'); c.width = w + 2; c.height = h + dirt + 2;
  const x = c.getContext('2d')!;
  const px = (col: string, X: number, Y: number) => { x.fillStyle = col; x.fillRect(X, Y, 1, 1); };
  const cx = (w + 2) / 2, cy = h / 2 + 1, rx = w / 2, ry = h / 2;
  const inside = (X: number, Y: number, ox = 0) => { const dx = (X + 0.5 - cx) / rx, dy = (Y + 0.5 - cy - ox) / ry; return dx * dx + dy * dy <= 1; };
  // terra embaixo
  for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < c.width; X++) {
    let under = false; for (let o = 1; o <= dirt; o++) if (inside(X, Y, o)) under = true;
    if (under && !inside(X, Y)) px(Y % 2 ? p.pDirt : shadeHex(p.pDirt, -18), X, Y);
  }
  // topo com borda
  for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < c.width; X++) {
    if (!inside(X, Y)) continue;
    const edge = !inside(X, Y - 1) || !inside(X - 1, Y) || !inside(X + 1, Y) || !inside(X, Y + 1);
    const dy = (Y + 0.5 - cy) / ry;
    let col = p.pTop;
    if (edge) col = dy < 0 ? p.pLite : p.pRim;
    else if (dy > 0.45) col = p.pRim;
    else if (dy < -0.5 && BAYER[(Y % 4) * 4 + (X % 4)] < 8) col = p.pLite;
    else if (hash(X, Y, 3) > 0.93) col = p.pLite;
    px(col, X, Y);
  }
  const url = c.toDataURL(); cache.set(key, url); return url;
}

function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}
