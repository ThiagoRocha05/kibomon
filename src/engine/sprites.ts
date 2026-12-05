// Gerador procedural de sprites pixel art em HTML5 Canvas. Zero imagens externas.
import { getKiboMon } from '../data/kibomons';

function hash(n: number): number { let x = n * 2654435761; x ^= x >> 15; x = (x * 2246822519) >>> 0; return x / 4294967295; }
function seeded(id: number, salt: number): () => number { let s = id * 1000 + salt * 77 + 13; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }

export function makeSprite(id: number, view: 'front' | 'back' | 'icon' = 'front', size = 96): string {
  const def = getKiboMon(id);
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const rnd = seeded(id, view === 'back' ? 7 : view === 'icon' ? 3 : 1);
  const [c1, c2, c3] = def.palette;
  const px = size / 16;
  const draw = (x: number, y: number, w: number, h: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x * px), Math.round(y * px), Math.max(1, Math.round(w * px)), Math.max(1, Math.round(h * px))); };
  // sombra
  draw(4, 14, 8, 1, 'rgba(0,0,0,0.25)');
  const bodyH = def.stage === 3 ? 7 : def.stage === 2 ? 6 : 5;
  const bodyW = def.stage === 3 ? 8 : 6;
  const bx = 8 - bodyW / 2, by = 13 - bodyH;
  // orelhas / chifres conforme tipo
  const isFire = def.types.includes('Fogo');
  const isWater = def.types.includes('Água');
  const isPlant = def.types.includes('Planta');
  // corpo
  draw(bx, by, bodyW, bodyH, c1);
  draw(bx, by, bodyW, 1, c3);
  draw(bx, by + bodyH - 1, bodyW, 1, c2);
  // barriga
  draw(bx + 1, by + 2, bodyW - 2, bodyH - 2, '#ffffff');
  ctx.globalAlpha = 0.35; draw(bx + 1, by + 2, bodyW - 2, bodyH - 2, c3); ctx.globalAlpha = 1;
  // cabeça
  const hw = bodyW + 2, hx = 8 - hw / 2, hy = by - 4;
  draw(hx, hy, hw, 4, c1);
  draw(hx, hy, hw, 1, c3);
  // olhos
  if (view === 'front') {
    draw(hx + 1, hy + 1, 1, 2, '#111827'); draw(hx + hw - 2, hy + 1, 1, 2, '#111827');
    draw(hx + 1, hy + 1, 1, 1, '#ffffff'); draw(hx + hw - 2, hy + 1, 1, 1, '#ffffff');
    draw(7, hy + 3, 2, 1, '#111827');
  } else {
    draw(hx + 1, hy + 1, hw - 2, 1, c2);
  }
  // detalhes por tipo
  if (isFire) { draw(6, hy - 2, 1, 2, '#facc15'); draw(9, hy - 2, 1, 2, '#f97316'); draw(bx + bodyW - 1, by + 1, 2, 1, '#facc15'); }
  if (isWater) { draw(hx - 1, hy + 1, 1, 2, '#38bdf8'); draw(hx + hw, hy + 1, 1, 2, '#38bdf8'); }
  if (isPlant) { draw(7, hy - 2, 2, 2, '#4ade80'); draw(6, hy - 1, 1, 1, '#22c55e'); }
  if (def.types.includes('Elétrico')) { draw(5, hy - 1, 1, 2, '#facc15'); draw(10, hy - 1, 1, 2, '#facc15'); }
  if (def.types.includes('Voador') || def.types.includes('Dragão')) { draw(bx - 2, by + 1, 2, 3, c2); draw(bx + bodyW, by + 1, 2, 3, c2); }
  if (def.stage === 3) { draw(hx + 2, hy - 1, hw - 4, 1, '#facc15'); }
  // patinhas / cauda
  draw(bx, by + bodyH, 2, 1, c2); draw(bx + bodyW - 2, by + bodyH, 2, 1, c2);
  draw(bx + bodyW, by + bodyH - 2, 2, 1, c1);
  // manchas aleatórias determinísticas
  for (let i = 0; i < 5; i++) { if (rnd() > 0.5) draw(bx + Math.floor(rnd() * bodyW), by + Math.floor(rnd() * bodyH), 1, 1, c2); }
  // borda pixel
  ctx.strokeStyle = 'rgba(15,23,42,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
  return canvas.toDataURL('image/png');
}

const cache = new Map<string, string>();
export function sprite(id: number, view: 'front' | 'back' | 'icon' = 'front'): string {
  const k = `${id}-${view}`;
  if (!cache.has(k)) cache.set(k, makeSprite(id, view, view === 'icon' ? 48 : 96));
  return cache.get(k)!;
}
export function makeTrainerSprite(color: string, size = 96): string {
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!; ctx.imageSmoothingEnabled = false; const px = size / 16;
  const d = (x: number, y: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(x * px, y * px, w * px, h * px); };
  d(4, 14, 8, 1, 'rgba(0,0,0,0.25)');
  d(6, 3, 4, 4, '#f2c89b'); d(5, 2, 6, 2, '#1f2937'); d(6, 4, 1, 1, '#111827'); d(9, 4, 1, 1, '#111827');
  d(5, 7, 6, 5, color); d(5, 7, 6, 1, '#ffffff'); d(4, 8, 1, 3, '#f2c89b'); d(11, 8, 1, 3, '#f2c89b');
  d(6, 12, 2, 2, '#1f2937'); d(8, 12, 2, 2, '#1f2937');
  return canvas.toDataURL('image/png');
}
export function kiboOrbeSprite(size = 96): string {
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2); ctx.fillStyle = '#a3e635'; ctx.fill();
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI); ctx.fillStyle = '#f8fafc'; ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(size * 0.08, size * 0.46, size * 0.84, size * 0.08);
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.14, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a'; ctx.stroke();
  return canvas.toDataURL('image/png');
}
