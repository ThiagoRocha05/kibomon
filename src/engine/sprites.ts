// Gerador procedural de sprites pixel art, padrão Luzaria:
// rampa de 5 tons por cor, contorno escuro #241a30 de 1px, luz de
// cima-esquerda, sombra embaixo, olhos com brilho. Zero imagens externas.
import { getKiboMon } from '../data/kibomons';
import { ramp, OUTLINE, shade } from './palette';
import type { Appearance } from '../data/customization';

function hash(n: number): number { let x = n * 2654435761; x ^= x >> 15; x = (x * 2246822519) >>> 0; return x / 4294967295; }
function seeded(id: number, salt: number): () => number { let s = id * 1000 + salt * 77 + 13; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }

/** Grade de pixels 16x16 com contorno automático estilo Luzaria. */
class Pix {
  private m = new Map<string, string>();
  set(x: number, y: number, c: string) { if (x >= 0 && x < 16 && y >= 0 && y < 16) this.m.set(`${x},${y}`, c); }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++)
      for (let xx = Math.round(x); xx < Math.round(x + w); xx++) this.set(xx, yy, c);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }
  /** Preenche uma elipse com rampa: claro em cima-esquerda, escuro embaixo-direita. */
  shadedEllipse(cx: number, cy: number, rx: number, ry: number, r: [string, string, string, string, string]) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d <= 1) {
          const li = (1 - dy) * 0.6 + (1 - dx) * 0.4; // luz de cima-esquerda
          const idx = li > 1.35 ? 0 : li > 1.05 ? 1 : li > 0.65 ? 2 : 3;
          this.set(x, y, r[idx]);
        }
      }
  }
  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: string) {
    const minX = Math.floor(Math.min(x1, x2, x3)), maxX = Math.ceil(Math.max(x1, x2, x3));
    const minY = Math.floor(Math.min(y1, y2, y3)), maxY = Math.ceil(Math.max(y1, y2, y3));
    const d = (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const a = ((x - x3) * (y2 - y3) - (x2 - x3) * (y - y3)) / d;
      const b = ((x1 - x3) * (y - y3) - (x - x3) * (y1 - y3)) / d;
      if (a >= 0 && b >= 0 && a + b <= 1) this.set(x, y, c);
    }
  }
  render(size: number, withShadow = true): string {
    const canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const px = size / 16;
    if (withShadow) {
      ctx.fillStyle = 'rgba(20,10,40,0.30)';
      ctx.beginPath(); ctx.ellipse(size / 2, size * 0.92, size * 0.26, size * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    }
    // contorno externo: pixel vazio vizinho de pixel preenchido
    const filled = new Set(this.m.keys());
    const isFilled = (x: number, y: number) => filled.has(`${x},${y}`);
    ctx.fillStyle = OUTLINE;
    for (const k of filled) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!isFilled(x + dx, y + dy)) ctx.fillRect((x + dx) * px, (y + dy) * px, px, px);
      }
    }
    for (const [k, c] of this.m) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = c; ctx.fillRect(x * px, y * px, px, px);
    }
    return canvas.toDataURL('image/png');
  }
}

const TYPE_EYE: Record<string, string> = {
  Fogo: '#e85a1a', Água: '#2a7ad8', Planta: '#2f7a3a', Elétrico: '#b8860b',
  Rocha: '#6a5a3a', Terra: '#8a5a2a', Gelo: '#3a9ad8', Psíquico: '#9a3a9a',
  Venenoso: '#7a3aa8', Inseto: '#4a8a2a', Voador: '#3a7a9a', Normal: '#6a5a4a',
  Lutador: '#a83a2a', Fantasma: '#6a4a9a', Dragão: '#c83a2a', Metálico: '#5a6a7a',
  Fada: '#e86a9a', Sombrio: '#3a2a5a', Cósmico: '#5a3ad8',
};

export function makeSprite(id: number, view: 'front' | 'back' | 'icon' = 'front', size = 96): string {
  const def = getKiboMon(id);
  const p = new Pix();
  const rnd = seeded(id, view === 'back' ? 7 : view === 'icon' ? 3 : 1);
  const [c1, c2, c3] = def.palette;
  const body = ramp(c1);
  const dark = ramp(c2);
  const light = ramp(c3);
  const stage = def.stage;
  // Silhueta por tipo (leve, mas visível de longe): tanque é largo e baixo,
  // voador é esguio; os demais mantêm o corpo padrão. A cor vem depois da forma.
  const isTank = def.types.includes('Rocha') || def.types.includes('Terra') || def.types.includes('Metálico');
  const isSlim = def.types.includes('Voador') || def.types.includes('Dragão');
  const bw = (stage === 3 ? 4.6 : stage === 2 ? 4.0 : 3.4) + (isTank ? 0.7 : 0) - (isSlim ? 0.5 : 0);
  const bh = (stage === 3 ? 3.6 : stage === 2 ? 3.2 : 2.8) - (isTank ? 0.4 : 0);
  const bcx = 8, bcy = 10.6;
  const hw = bw + 1.6, hcx = 8, hcy = 5.6;
  const isFire = def.types.includes('Fogo');
  const isWater = def.types.includes('Água');
  const isPlant = def.types.includes('Planta');
  const isFly = def.types.includes('Voador') || def.types.includes('Dragão');
  const isGhost = def.types.includes('Fantasma') || def.types.includes('Sombrio');
  const isElec = def.types.includes('Elétrico');

  if (view === 'back') {
    // costas: corpo e cabeça vistos de trás, com cauda e detalhe do tipo
    p.shadedEllipse(bcx, bcy, bw, bh, body);
    p.shadedEllipse(hcx, hcy, hw / 2 + 0.6, 2.4, body);
    p.ellipse(bcx + bw - 0.4, bcy + 0.6, 1.2, 0.7, dark[2]); // cauda
    if (isFire) { p.tri(6, 3, 8, 0, 10, 3, '#facc15'); p.tri(7, 3, 8, 1, 9, 3, '#f97316'); }
    if (isPlant) { p.ellipse(6, 3, 1.4, 0.9, light[1]); p.ellipse(10, 3, 1.4, 0.9, light[1]); }
    if (isFly) { p.ellipse(3.4, bcy - 0.5, 1.8, 1.1, dark[1]); p.ellipse(12.6, bcy - 0.5, 1.8, 1.1, dark[1]); }
    p.ellipse(bcx - bw + 0.6, bcy + bh - 0.4, 0.9, 0.7, dark[2]);
    p.ellipse(bcx + bw - 0.6, bcy + bh - 0.4, 0.9, 0.7, dark[2]);
    return p.render(size);
  }

  // ---- detalhes atrás do corpo ----
  if (isFly) { // asas
    p.ellipse(3.2, bcy - 1, 1.9, 1.3, dark[1]); p.ellipse(12.8, bcy - 1, 1.9, 1.3, dark[1]);
    p.ellipse(3.2, bcy - 1, 1.2, 0.8, light[1]); p.ellipse(12.8, bcy - 1, 1.2, 0.8, light[1]);
  }
  if (isGhost) { // fumaça / cauda de fantasma
    p.ellipse(bcx, bcy + 2.6, bw - 1, 1.2, dark[1]);
  }
  // ---- corpo com rampa ----
  p.shadedEllipse(bcx, bcy, bw, bh, body);
  // barriga com a luz da própria rampa, nunca branco chapado (achata o volume)
  p.ellipse(bcx, bcy + 0.7, bw - 1.4, bh - 1.4, body[1]);
  p.ellipse(bcx, bcy + 1.1, bw - 2, bh - 1.8, body[0]);
  // manchas determinísticas com tom escuro
  for (let i = 0; i < 4; i++) {
    if (rnd() > 0.45) p.ellipse(bcx - bw + 1 + rnd() * (bw * 2 - 2), bcy - 1 + rnd() * 2.4, 0.7, 0.6, dark[2]);
  }
  // patinhas
  p.ellipse(bcx - bw + 1, bcy + bh - 0.6, 1, 0.8, dark[2]);
  p.ellipse(bcx + bw - 1, bcy + bh - 0.6, 1, 0.8, dark[2]);
  // cauda
  p.ellipse(bcx + bw + 0.2, bcy + 1, 1.1, 0.7, body[2]);
  p.ellipse(bcx + bw + 0.8, bcy + 0.4, 0.8, 0.6, light[1]);
  // ---- cabeça ----
  p.shadedEllipse(hcx, hcy, hw / 2 + 0.4, 2.6, body);
  // bochechas
  p.ellipse(hcx - hw / 2 + 0.6, hcy + 1.4, 0.9, 0.6, '#ff8fae');
  p.ellipse(hcx + hw / 2 - 0.6, hcy + 1.4, 0.9, 0.6, '#ff8fae');
  // detalhes por tipo na cabeça
  if (isFire) { // chamas
    p.tri(6, 3.4, 7, 0.6, 8, 3.4, '#facc15'); p.tri(8, 3.4, 9, 0.4, 10, 3.4, '#f97316');
    p.tri(7, 3.4, 8, 1.6, 9, 3.4, '#ff6a3a');
  }
  if (isPlant) { // folhas
    p.ellipse(6.2, 2.6, 1.5, 0.9, light[1]); p.ellipse(9.8, 2.6, 1.5, 0.9, light[1]);
    p.ellipse(8, 2.2, 1.2, 1, '#22c55e');
  }
  if (isWater) { // barbatanas
    p.tri(4.6, 4, 3.4, 5.4, 4.6, 6, '#38bdf8'); p.tri(11.4, 4, 12.6, 5.4, 11.4, 6, '#38bdf8');
    p.ellipse(8, 2.8, 1, 0.8, '#7dd3fc');
  }
  if (isElec) { // raios
    p.tri(5, 2.4, 6.4, 2.4, 5.6, 4, '#facc15'); p.tri(11, 2.4, 9.6, 2.4, 10.4, 4, '#facc15');
  }
  if (def.types.includes('Gelo')) { p.tri(6, 3.4, 7, 1, 8, 3.4, '#bae6fd'); p.tri(8, 3.4, 9, 1, 10, 3.4, '#e0f2fe'); }
  if (def.types.includes('Rocha') || def.types.includes('Terra')) { p.ellipse(6, 3.2, 1, 0.8, '#a8a29e'); p.ellipse(10, 3.2, 1, 0.8, '#a8a29e'); }
  if (stage === 3) { // coroa / chifres de evolução final
    p.tri(6, 3.2, 7, 1.4, 8, 3.2, '#facc15'); p.tri(8, 3.2, 9, 1.4, 10, 3.2, '#facc15');
  }
  // orelhas
  const earY = hcy - 2.2;
  p.ellipse(hcx - hw / 2 + 0.4, earY, 0.9, 1.1, body[1]);
  p.ellipse(hcx + hw / 2 - 0.4, earY, 0.9, 1.1, body[1]);
  p.ellipse(hcx - hw / 2 + 0.4, earY, 0.5, 0.7, '#ffb0c4');
  p.ellipse(hcx + hw / 2 - 0.4, earY, 0.5, 0.7, '#ffb0c4');
  // ---- rosto: olhos grandes com brilho, estilo Luzaria ----
  if (view === 'front') {
    const iris = TYPE_EYE[def.types[0]] || '#2b2340';
    const ex1 = Math.round(hcx - 1.9), ex2 = Math.round(hcx + 1.9), ey = Math.round(hcy - 0.2);
    for (const ex of [ex1, ex2]) {
      p.ellipse(ex, ey, 1.15, 1.5, '#ffffff'); // esclera
      p.ellipse(ex, ey + 0.3, 0.9, 1.1, iris); // íris
      p.ellipse(ex, ey + 0.2, 0.55, 0.8, '#241a30'); // pupila
      p.set(ex - 0, ey - 1, '#ffffff'); p.set(ex, ey, '#ffffff'); // brilho
    }
    // boquinha
    p.set(7, 8, '#7a2238'); p.set(8, 8, '#7a2238'); p.set(9, 8, '#7a2238');
    p.set(7, 7, '#7a2238'); p.set(9, 7, '#7a2238');
  }
  return p.render(size);
}

const cache = new Map<string, string>();
export function sprite(id: number, view: 'front' | 'back' | 'icon' = 'front'): string {
  const k = `${id}-${view}`;
  if (!cache.has(k)) cache.set(k, makeSprite(id, view, view === 'icon' ? 48 : 96));
  return cache.get(k)!;
}

/** Treinador/NPC com contorno e rampa, mesma linguagem do herói do Luzaria. */
export function makeTrainerSprite(color: string, size = 96): string {
  const p = new Pix();
  const cloth = ramp(color);
  const skin = ramp('#f2c89b');
  const hair = ramp('#1f2937');
  p.rect(6, 12, 2, 2, '#1f2937'); p.rect(8, 12, 2, 2, '#1f2937'); // sapatos
  p.shadedEllipse(8, 9.5, 3, 2.6, cloth); // corpo
  p.rect(5, 8, 1, 3, skin[2]); p.rect(10, 8, 1, 3, skin[2]); // braços
  p.ellipse(8, 9, 2, 0.7, cloth[0]); // detalhe claro da roupa, na rampa
  p.shadedEllipse(8, 5, 2.2, 2.2, skin); // cabeça
  p.ellipse(8, 3.4, 2.4, 1.4, hair[2]); // cabelo
  p.ellipse(6, 4.6, 0.6, 0.6, '#111827'); p.ellipse(10, 4.6, 0.6, 0.6, '#111827');
  p.set(6, 4, '#ffffff'); p.set(10, 4, '#ffffff');
  p.set(7, 6, '#b45309'); p.set(8, 6, '#b45309');
  return p.render(size);
}

// Sprite do jogador criado na tela de criação de personagem (Espelho do Treinador).
const playerCache = new Map<string, string>();
export function makePlayerSprite(a: Appearance, size = 96): string {
  const key = JSON.stringify(a) + '-' + size;
  const hit = playerCache.get(key);
  if (hit) return hit;
  const p = new Pix();
  const skin = ramp(a.skin);
  const hair = ramp(a.hairColor);
  const cloth = ramp(a.outfitColor);
  const dark = '#111827';
  // sapatos
  p.rect(6, 12, 2, 2, dark); p.rect(8, 12, 2, 2, dark);
  // corpo / roupa com rampa e luz de cima
  p.shadedEllipse(8, 9.5, 3, 2.6, cloth);
  p.ellipse(8, 8.2, 2, 0.8, shade(a.outfitColor, 18));
  if (a.outfit === 4) { p.rect(4, 8, 1, 4, cloth[3]); p.rect(11, 8, 1, 4, cloth[3]); }
  if (a.outfit === 5) { p.rect(7, 8, 2, 3, '#ffffff'); }
  if (a.outfit === 3) { p.rect(6, 8, 4, 1, '#facc15'); }
  // braços
  p.rect(4, 8, 1, 3, skin[2]); p.rect(11, 8, 1, 3, skin[2]);
  // cabeça
  p.shadedEllipse(8, 5, 2.2, 2.2, skin);
  // olhos com brilho
  p.ellipse(6.4, 4.8, 0.6, 0.8, a.eyeColor); p.ellipse(9.6, 4.8, 0.6, 0.8, a.eyeColor);
  p.set(6, 4, '#ffffff'); p.set(9, 4, '#ffffff');
  p.set(7, 6, '#b45309'); p.set(8, 6, '#b45309');
  // cabelo por penteado, com brilho no topo
  const h = hair;
  const top = (x: number, y: number, w: number, hh: number) => { p.rect(x, y, w, hh, h[1]); p.rect(x, y, w, 1, h[0]); };
  if (a.hairStyle === 0) { top(5, 1, 2, 2); top(7, 0, 2, 2); top(9, 1, 2, 2); p.rect(5, 2, 6, 1, h[2]); }
  else if (a.hairStyle === 1) { top(5, 2, 6, 2); }
  else if (a.hairStyle === 2) { p.rect(4, 2, 2, 3, h[2]); p.rect(10, 2, 2, 3, h[2]); top(5, 2, 6, 1); }
  else if (a.hairStyle === 3) { top(5, 2, 6, 1); p.rect(10, 3, 2, 3, h[2]); }
  else if (a.hairStyle === 4) { top(5, 2, 6, 2); p.rect(4, 3, 1, 2, h[2]); p.rect(11, 3, 1, 2, h[2]); p.rect(6, 1, 4, 1, h[0]); }
  else if (a.hairStyle === 5) { p.rect(7, 0, 2, 3, h[1]); top(5, 2, 6, 1); }
  else { top(5, 2, 6, 1); p.rect(4, 3, 1, 4, h[2]); p.rect(11, 3, 1, 4, h[2]); }
  if (a.gender === 'menina') { p.rect(9, 2, 2, 1, '#ec4899'); p.set(9, 2, '#fbcfe8'); }
  const url = p.render(size);
  playerCache.set(key, url);
  return url;
}

export function kiboOrbeSprite(size = 96): string {
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2, cy = size / 2, r = size * 0.42;
  ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, Math.PI * 2); ctx.fillStyle = OUTLINE; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#a3e635'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI); ctx.fillStyle = '#84cc16'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, Math.PI * 2); ctx.fillStyle = '#f8fafc'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI); ctx.fillStyle = '#e2e8f0'; ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(size * 0.08, size * 0.46, size * 0.84, size * 0.08);
  ctx.beginPath(); ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.45, r * 0.18, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  return canvas.toDataURL('image/png');
}
