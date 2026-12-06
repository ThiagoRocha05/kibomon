// Personagem jogável e treinadores: boneco 16x24 em 3 vistas (frente, costas, lado)
// com 4 quadros de andar, montado por camadas a partir da criação de personagem
// (cabelo, cor da pele, olhos, roupa). Mesma ideia da heroína do Luzaria: corpo,
// roupa, cabelo e acessório são peças separadas, com rampa de 5 tons, luz de
// cima-esquerda e contorno seletivo (Grid do gerador de criaturas).
//
// O parâmetro k multiplica a resolução (k=1 no mundo, k=2 na batalha e na
// criação), então o desenho nunca muda entre as telas.
import { Grid, mkRamp, toCanvas, toHex, Ramp, INK } from './creatures/core';
import { shade, mixHex } from './palette';
import type { Appearance } from '../data/customization';

export type HeroDir = 'down' | 'up' | 'side';
export const HERO_W = 16;
export const HERO_H = 24;

const COAT: Ramp = ['#ffffff', '#f4f6fb', '#e2e8f0', '#b8c2d6', '#7d8aa6'];
const SHOES = mkRamp('#35293f');
const BELT = mkRamp('#6b3f2a');
const BLUSH = mkRamp('#ff9fb8');
const LEAF = mkRamp('#4ade80');
const GOLD = mkRamp('#facc15');
const PACK = mkRamp('#a16207');
const GLASS = mkRamp('#7dd3fc');

type Pt = [number, number];

/** Desenha uma vista e um quadro (0 parado, 1 passo esq., 2 parado, 3 passo dir.). */
function drawHero(a: Appearance, dir: HeroDir, frame: number, k: number): HTMLCanvasElement {
  const g = new Grid(HERO_W * k, HERO_H * k);
  g.frame(k, 16 * k, 30 * k);
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const by = step !== 0 ? 1 : 0;
  const girl = a.gender === 'menina';
  const outfit = a.outfit;
  const skirt = girl && outfit !== 2;

  const skin = mkRamp(a.skin);
  const hair = mkRamp(a.hairColor);
  const cloth = mkRamp(a.outfitColor);
  const cloth2 = mkRamp(toHex(shade(a.outfitColor, -20)));
  const trim = mkRamp(toHex(shade(a.outfitColor, 26)));
  const body: Ramp = outfit === 5 ? COAT : cloth;
  const pants = mkRamp(outfit === 1 ? '#5a6b34' : outfit === 5 ? '#2f3b57' : '#3b4a6b');
  const cape = mkRamp(toHex(shade(a.outfitColor, -12)));
  const lining = mkRamp(toHex(shade(a.outfitColor, 18)));
  const iris = mkRamp(a.eyeColor);

  // pontos (com o balanço do corpo somado ao y)
  const B = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x, y + by]);
  /** Um pixel de desenho (k x k pixels reais). */
  const D = (x: number, y: number, c: string) => {
    const gx = Math.floor(g.X(x)), gy = Math.floor(g.Y(y));
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) g.solid(gx + i, gy + j, c);
  };
  const Dg = (gx: number, gy: number, c: string) => g.solid(gx, gy, c);
  const eye = (x: number, y: number) => {
    // olho de 1x2 pixels de desenho: íris embaixo, pálpebra escura em cima, brilho quando há resolução
    const gx = Math.floor(g.X(x)), gy = Math.floor(g.Y(y));
    for (let j = 0; j < 2 * k; j++) for (let i = 0; i < k; i++) Dg(gx + i, gy + j, j < k ? INK : iris[2]);
    if (k >= 2) { Dg(gx, gy + k, '#ffffff'); Dg(gx + k - 1, gy + 2 * k - 1, iris[3]); }
    else Dg(gx, gy + 1, iris[1]);
  };
  const sway = step !== 0 ? 0.9 * step : 0;

  // ---------- capa (atrás do corpo, na frente e no lado) ----------
  if (outfit === 4 && dir !== 'up') {
    g.group();
    if (dir === 'down') g.poly(B([[3.2, 14], [12.8, 14], [13.8 + sway, 21.6 - by], [2.2 - sway, 21.6 - by]]), cape);
    else g.poly(B([[5.4, 14], [8.4, 14], [6.4 - 2.6 - Math.abs(sway) * 0.8, 21.6 - by], [4.2 - 2.4 - Math.abs(sway) * 0.8, 20.6 - by]]), cape);
  }

  // ---------- adereços de trás (rabo, chiquinhas, curvas) ----------
  const hs = a.hairStyle;
  if (dir === 'down') {
    if (hs === 3) { g.group(); g.chain(B([[11.4, 4.6], [14.2, 7.4], [14.4, 11.8]]).map(([x, y], i) => [x, y, [1.7, 1.5, 1.0][i]] as [number, number, number]), hair, { gloss: true }); }
    if (hs === 2) {
      for (const sd of [-1, 1]) {
        g.group(); g.ellipse(8 + sd * 6, 6.6 + by, 2.2, 2.3, hair, { gloss: true });
        g.chain(B([[8 + sd * 6.1, 7.4], [8 + sd * 6.6, 10.6], [8 + sd * 6.2, 13.2]]).map(([x, y], i) => [x, y, [1.5, 1.3, 0.9][i]] as [number, number, number]), hair);
      }
    }
    if (hs === 4) {
      g.group();
      for (const [x, y, r] of [[2.8, 7.2, 2.3], [13.2, 7.2, 2.3], [4.4, 3.2, 2.5], [11.6, 3.2, 2.5], [8, 1.9, 2.7], [2.6, 4.6, 2.0], [13.4, 4.6, 2.0]] as number[][]) g.ellipse(x, y + by, r, r * 1.05, hair, { gloss: true });
    }
  } else if (dir === 'side') {
    if (hs === 3) { g.group(); g.chain(B([[5.2, 4.8], [2.4, 7.0], [2.2, 12.4]]).map(([x, y], i) => [x, y, [1.7, 1.5, 1.0][i]] as [number, number, number]), hair, { gloss: true }); }
    if (hs === 2) { g.group(); g.ellipse(4.2, 6.4 + by, 2.3, 2.4, hair, { gloss: true }); g.chain(B([[4.0, 7.4], [3.4, 10.6], [3.8, 13.4]]).map(([x, y], i) => [x, y, [1.5, 1.3, 0.9][i]] as [number, number, number]), hair); }
    if (hs === 4) { g.group(); for (const [x, y, r] of [[4.2, 6.6, 2.6], [5.6, 3.0, 2.6], [8.4, 1.8, 2.6], [11.2, 3.0, 2.3], [3.6, 9.4, 2.0]] as number[][]) g.ellipse(x, y + by, r, r * 1.05, hair, { gloss: true }); }
  }

  // ---------- braço de trás (vista de lado) ----------
  const armCol = outfit === 2 ? skin : body;
  const arm = (sx: number, sy: number, hx: number, hy: number, near: boolean) => {
    g.group();
    g.capsule(sx, sy + by, 1.35, (sx + hx) / 2, (sy + hy) / 2 + by * 0.5, 1.2, armCol, { shade: 'round' });
    g.capsule((sx + hx) / 2, (sy + hy) / 2 + by * 0.5, 1.2, hx, hy + by * 0.4, 1.1, armCol, { shade: 'round' });
    g.ellipse(hx, hy + 0.9 + by * 0.4, 1.1, 1.15, skin);
    void near;
  };

  // ---------- pernas ----------
  const legCol = skirt || outfit === 2 ? skin : pants;
  const shoe = (x: number, y: number, fwd = 0) => { g.group(); g.ellipse(x + fwd, y + 0.9, 2.4, 1.35, SHOES, { gloss: true }); };
  if (dir === 'side') {
    const fx = step * 2.5;
    // perna de trás primeiro
    const fy = 20.4;
    g.group(); g.capsule(8, 18.2, 1.7, 8 - fx * 0.9, fy, 1.5, legCol, { shade: 'round' }); shoe(8 - fx * 0.9, fy, 0.8);
    g.group(); g.capsule(8, 18.2, 1.8, 8 + fx, 21.4 - (step === 0 ? 0 : 0), 1.55, legCol, { shade: 'round' }); shoe(8 + fx, 21.4, 0.8);
  } else {
    const yl = step === 1 ? 21.5 : step === -1 ? 20.3 : 21.0;
    const yr = step === -1 ? 21.5 : step === 1 ? 20.3 : 21.0;
    g.group(); g.capsule(6.3, 18.2, 1.85, 6.1, yl, 1.55, legCol, { shade: 'round' }); shoe(6.1, yl);
    g.group(); g.capsule(9.7, 18.2, 1.85, 9.9, yr, 1.55, legCol, { shade: 'round' }); shoe(9.9, yr);
  }

  // ---------- braços de trás (lado): o de longe fica atrás do tronco ----------
  if (dir === 'side') arm(8, 14.9, 8 + step * 1.8, 18.3, false);

  // ---------- tronco e roupa ----------
  g.group();
  if (dir === 'side') {
    g.poly(B([[5.7, 13.8], [10.3, 13.8], [10.6, 19.3 - by], [5.4, 19.3 - by]]), body);
    g.ellipse(8, 15.7 + by, 2.9, 3.3, body, { shade: 'round' });
  } else {
    g.poly(B([[4.6, 13.8], [11.4, 13.8], [12.0, 16], [11.6, 19.3 - by], [4.4, 19.3 - by], [4.0, 16]]), body);
    g.ellipse(8, 16.2 + by, 4.2, 3.4, body, { shade: 'round' });
  }
  if (skirt) { g.group(); g.poly([[4.0, 18.4], [12.0, 18.4], [13.3, 21.4], [2.7, 21.4]], outfit === 5 ? COAT : cloth2); }
  if (outfit === 2 && !girl) { g.group(); g.poly([[4.6, 18.4], [11.4, 18.4], [11.9, 20.8], [8.7, 20.8], [8, 19.7], [7.3, 20.8], [4.1, 20.8]], cloth2); }
  if (outfit === 5 && !skirt) { g.group(); g.poly(dir === 'side' ? [[5.4, 18.6], [10.6, 18.6], [10.8, 21.2], [5.2, 21.2]] : [[4.2, 18.6], [11.8, 18.6], [12.2, 21.2], [3.8, 21.2]], COAT); }

  // detalhes por roupa (pintam por cima do que já existe)
  if (dir === 'down') {
    if (outfit === 0) { g.line(8, 14.8 + by, 8, 18.4, cloth, 4); g.line(5.2, 17.4, 6.9, 17.4, cloth, 4); g.line(9.1, 17.4, 10.8, 17.4, cloth, 4); g.poly([[4.4, 18.3], [11.6, 18.3], [11.6, 19.1], [4.4, 19.1]], BELT, { paint: true, tone: 2 }); D(8, 18.4, '#fbbf24'); }
    if (outfit === 1) { g.line(5.2, 14.4 + by, 7.7, 18.6, PACK, 3); g.line(10.8, 14.4 + by, 8.3, 18.6, PACK, 3); D(6, 15 + by, LEAF[2]); D(6, 16 + by, LEAF[1]); g.poly([[4.4, 18.3], [11.6, 18.3], [11.6, 19.1], [4.4, 19.1]], BELT, { paint: true, tone: 2 }); }
    if (outfit === 2) { g.line(8, 14.4 + by, 8, 15.6 + by, trim, 1); g.poly([[4.4, 13.9 + by], [11.6, 13.9 + by], [11.6, 14.7 + by], [4.4, 14.7 + by]], trim, { paint: true, tone: 1 }); }
    if (outfit === 3) { for (const [x, y] of [[8, 15], [7, 16], [8, 16], [9, 16], [8, 17], [6.5, 15.5], [9.5, 15.5]] as number[][]) D(Math.floor(x), Math.floor(y) + by, y === 16 && x === 8 ? '#fff7c2' : GOLD[2]); g.line(4.4, 14.3 + by, 11.6, 14.3 + by, trim, 0); }
    if (outfit === 4) { g.line(5, 14.2 + by, 11, 14.2 + by, lining, 1); D(8, 14 + by, GOLD[1]); }
    if (outfit === 5) { g.line(8, 14.6 + by, 8, 19.2, COAT, 4); g.poly([[6.6, 14.2 + by], [9.4, 14.2 + by], [8, 16.4 + by]], cloth, { paint: true, tone: 2 }); D(10, 17 + by, '#38bdf8'); }
  } else if (dir === 'side') {
    if (outfit === 0) g.poly([[5.5, 18.3], [10.5, 18.3], [10.5, 19.1], [5.5, 19.1]], BELT, { paint: true, tone: 2 });
    if (outfit === 1) { g.line(6.2, 14.4 + by, 8.2, 18.6, PACK, 3); g.poly([[5.5, 18.3], [10.5, 18.3], [10.5, 19.1], [5.5, 19.1]], BELT, { paint: true, tone: 2 }); }
    if (outfit === 3) { D(9, 16 + by, GOLD[2]); D(9, 15 + by, GOLD[2]); D(10, 16 + by, GOLD[2]); }
    if (outfit === 5) g.line(8, 15 + by, 8, 19.2, COAT, 4);
  } else {
    if (outfit === 1) { g.group(); g.poly(B([[4.8, 14.6], [11.2, 14.6], [11.4, 19.6 - by], [4.6, 19.6 - by]]), PACK); g.line(5, 16.2 + by, 11, 16.2 + by, PACK, 4); }
    if (outfit === 0) g.poly([[4.4, 18.3], [11.6, 18.3], [11.6, 19.1], [4.4, 19.1]], BELT, { paint: true, tone: 2 });
    if (outfit === 3) { D(7, 16 + by, GOLD[2]); D(8, 16 + by, GOLD[1]); D(8, 15 + by, GOLD[2]); D(8, 17 + by, GOLD[2]); }
    if (outfit === 5) g.line(8, 14.6 + by, 8, 19.2, COAT, 4);
  }

  // ---------- braços (frente e costas; no lado, o de perto) ----------
  if (dir === 'side') arm(8, 14.9, 8 - step * 1.8, 18.3, true);
  else {
    arm(3.7, 14.9, 3.2, 18.4 - step * 0.9, true);
    arm(12.3, 14.9, 12.8, 18.4 + step * 0.9, false);
  }

  // ---------- tranças (caem na frente dos ombros) ----------
  if (hs === 6 && dir === 'down') {
    for (const sd of [-1, 1]) {
      g.group();
      for (let i = 0; i < 5; i++) g.ellipse(8 + sd * 5.6, 9.6 + i * 2.1 + by, 1.45, 1.25, hair, { gloss: i === 0 });
      D(8 + sd * 5.6 - 0, 20 + by, cloth[1]);
    }
  }
  if (hs === 6 && dir === 'side') {
    g.group(); for (let i = 0; i < 5; i++) g.ellipse(5.0, 9.8 + i * 2.1 + by, 1.45, 1.25, hair);
    D(5, 20 + by, cloth[1]);
  }

  // ---------- cabeça ----------
  const hx = dir === 'side' ? 8.6 : 8;
  g.group();
  g.ellipse(8, 13.6 + by, 1.9, 1.4, skin, { shade: 'round', light: -0.1 }); // pescoço
  g.group();
  if (dir === 'up') g.ellipse(8, 8.1 + by, 4.9, 5.0, skin, { shade: 'round' });
  else g.ellipse(hx, 8.1 + by, dir === 'side' ? 4.7 : 4.9, 5.0, skin, { shade: 'round' });
  if (dir === 'down') { g.ellipse(3.0, 8.9 + by, 1.0, 1.4, skin); g.ellipse(13.0, 8.9 + by, 1.0, 1.4, skin); }
  if (dir === 'side') g.ellipse(7.2, 8.9 + by, 1.0, 1.5, skin);

  // ---------- cabelo ----------
  g.group();
  if (dir === 'down') {
    g.poly(B([[3.0, 9.4], [2.9, 5.2], [4.6, 2.6], [8, 1.4], [11.4, 2.6], [13.1, 5.2], [13.0, 9.4], [12.0, 7.4], [10.6, 6.4], [9.2, 7.0], [8, 6.0], [6.6, 7.0], [5.4, 6.4], [4.2, 7.4]]), hair);
    g.ellipse(6.0, 3.4 + by, 2.6, 1.1, hair, { paint: true, tone: 0 });
    if (hs === 0) { g.tri(4.6, 3.4 + by, 4.9, 0.4 + by, 6.6, 2.4 + by, hair); g.tri(6.2, 2.4 + by, 8, -0.4 + by, 9.8, 2.4 + by, hair); g.tri(9.4, 2.4 + by, 11.1, 0.4 + by, 11.4, 3.4 + by, hair); }
    if (hs === 1) { g.poly(B([[2.9, 8.4], [4.3, 8.4], [4.4, 11.8], [3.0, 11.4]]), hair); g.poly(B([[11.7, 8.4], [13.1, 8.4], [13.0, 11.4], [11.6, 11.8]]), hair); }
    if (hs === 5) { g.group(); g.ellipse(8, 5.4 + by, 4.7, 3.2, mkRamp(mixHex(a.hairColor, a.skin, 0.55)), { paint: true, tone: 2 }); g.poly(B([[6.4, 6.4], [6.1, 1.4], [7.1, 0.2], [8.9, 0.2], [9.9, 1.4], [9.6, 6.4]]), hair); }
    if (hs === 4) { g.poly(B([[3.4, 8.2], [3.3, 5], [5, 2.8], [8, 1.8], [11, 2.8], [12.7, 5], [12.6, 8.2], [11.4, 7.0], [9.6, 6.4], [8, 6.9], [6.4, 6.4], [4.6, 7.0]]), hair, { gloss: true }); }
  } else if (dir === 'up') {
    g.ellipse(8, 7.8 + by, 5.3, 5.2, hair, { gloss: true });
    g.poly(B([[3.4, 8.6], [12.6, 8.6], [12.0, 11.6], [4.0, 11.6]]), hair);
    if (hs === 0) { g.tri(4.6, 3.4 + by, 4.9, 0.4 + by, 6.6, 2.4 + by, hair); g.tri(6.2, 2.4 + by, 8, -0.4 + by, 9.8, 2.4 + by, hair); g.tri(9.4, 2.4 + by, 11.1, 0.4 + by, 11.4, 3.4 + by, hair); }
    if (hs === 1) g.poly(B([[3.6, 10], [12.4, 10], [12.0, 12.2], [4.0, 12.2]]), hair);
    if (hs === 2) for (const sd of [-1, 1]) { g.group(); g.ellipse(8 + sd * 6, 6.6 + by, 2.2, 2.3, hair, { gloss: true }); g.chain(B([[8 + sd * 6.1, 7.4], [8 + sd * 6.6, 10.6], [8 + sd * 6.2, 13.2]]).map(([x, y], i) => [x, y, [1.5, 1.3, 0.9][i]] as [number, number, number]), hair); }
    if (hs === 3) { g.group(); g.chain(B([[8, 4.4], [8.4, 9.4], [8, 15.2]]).map(([x, y], i) => [x, y, [2.0, 1.8, 1.0][i]] as [number, number, number]), hair, { gloss: true }); D(8, 5 + by, cloth[1]); D(7, 5 + by, cloth[1]); }
    if (hs === 4) { g.group(); for (const [x, y, r] of [[2.8, 7.2, 2.3], [13.2, 7.2, 2.3], [4.4, 3.2, 2.5], [11.6, 3.2, 2.5], [8, 1.9, 2.7], [2.6, 4.6, 2.0], [13.4, 4.6, 2.0], [4.6, 10, 2.0], [11.4, 10, 2.0], [8, 10.6, 2.3]] as number[][]) g.ellipse(x, y + by, r, r * 1.05, hair, { gloss: true }); }
    if (hs === 5) { g.ellipse(8, 5.6 + by, 5.0, 3.6, mkRamp(mixHex(a.hairColor, a.skin, 0.55)), { paint: true, tone: 2 }); g.poly(B([[6.4, 6.8], [6.1, 1.4], [7.1, 0.2], [8.9, 0.2], [9.9, 1.4], [9.6, 11.0]]), hair); }
    if (hs === 6) for (const sd of [-1, 1]) { g.group(); for (let i = 0; i < 5; i++) g.ellipse(8 + sd * 5.2, 10.0 + i * 2.1 + by, 1.5, 1.25, hair); D(8 + sd * 5, 20 + by, cloth[1]); }
  } else {
    g.poly(B([[3.6, 10.8], [3.4, 5.4], [5.4, 2.6], [8.6, 1.4], [11.8, 2.8], [13.0, 5.2], [12.8, 7.0], [10.8, 6.2], [9.0, 6.6], [7.4, 7.6], [6.6, 9.8], [5.6, 11.0]]), hair, { gloss: true });
    if (hs === 0) { g.tri(5.4, 3.4 + by, 5.8, 0.4 + by, 7.4, 2.4 + by, hair); g.tri(7.2, 2.4 + by, 9, -0.4 + by, 10.6, 2.4 + by, hair); g.tri(10.2, 2.4 + by, 12, 0.6 + by, 12.2, 3.6 + by, hair); }
    if (hs === 1) g.poly(B([[3.6, 9.4], [6.2, 9.4], [6.2, 12.2], [3.8, 12.0]]), hair);
    if (hs === 5) { g.group(); g.poly(B([[6.0, 6], [6.0, 1.6], [7.2, 0.2], [10.2, 0.2], [11, 1.6], [10.6, 6]]), hair); }
    if (hs === 4) g.poly(B([[4, 9], [3.6, 5], [5.6, 2.6], [8.6, 1.8], [11.8, 3], [12.8, 5.2], [11, 6.4], [9, 6.8], [7.4, 7.8], [6.8, 10]]), hair, { gloss: true });
  }

  // ---------- rosto ----------
  if (dir === 'down') {
    eye(5, 8 + by); eye(10, 8 + by);
    g.ellipse(4.0, 10.6 + by, 1.2, 0.7, BLUSH, { paint: true, tone: 2 }); g.ellipse(12.0, 10.6 + by, 1.2, 0.7, BLUSH, { paint: true, tone: 2 });
    D(7, 11 + by, '#b4543e'); D(8, 11 + by, '#b4543e');
    D(8, 9 + by, skin[3]);
  } else if (dir === 'side') {
    eye(11, 8 + by);
    g.ellipse(11.2, 10.6 + by, 1.3, 0.7, BLUSH, { paint: true, tone: 2 });
    D(13, 9 + by, skin[1]); D(12, 11 + by, '#b4543e');
  }

  // ---------- acessórios ----------
  if (girl && outfit !== 4) {
    const bx = dir === 'down' ? 11.6 : dir === 'side' ? 8.4 : 11.6;
    const bow = mkRamp('#ec4899');
    g.group(); g.ellipse(bx - 1.2, 3.2 + by, 1.3, 1.1, bow, { gloss: true }); g.ellipse(bx + 1.2, 3.2 + by, 1.3, 1.1, bow, { gloss: true }); D(Math.round(bx), 3 + by, bow[4]);
  }
  if (outfit === 2) {
    const band = mkRamp('#f8fafc');
    g.group();
    if (dir === 'down') g.poly(B([[2.9, 5.8], [13.1, 5.8], [13.1, 7.0], [2.9, 7.0]]), band);
    else if (dir === 'up') g.poly(B([[3.0, 5.8], [13.0, 5.8], [13.0, 7.0], [3.0, 7.0]]), band);
    else g.poly(B([[3.6, 5.6], [12.9, 5.6], [12.9, 6.9], [3.6, 6.9]]), band);
  }
  if (outfit === 5 && dir !== 'up') {
    g.group();
    if (dir === 'down') { g.ellipse(5.8, 4.4 + by, 1.9, 1.4, GLASS, { gloss: true }); g.ellipse(10.2, 4.4 + by, 1.9, 1.4, GLASS, { gloss: true }); g.line(3, 4.6 + by, 13, 4.6 + by, mkRamp('#334155'), 3); }
    else { g.ellipse(10.4, 4.4 + by, 1.9, 1.4, GLASS, { gloss: true }); g.line(3.6, 4.6 + by, 12.6, 4.6 + by, mkRamp('#334155'), 3); }
  }
  if (outfit === 4 && dir === 'up') {
    g.group();
    g.poly(B([[3.4, 14], [12.6, 14], [13.6 + sway, 21.8 - by], [2.4 - sway, 21.8 - by]]), cape);
    g.line(8, 14.6 + by, 8 + sway * 0.4, 21.4, cape, 4);
    g.line(4.6, 14.4 + by, 4.2 - sway * 0.5, 21.2, lining, 1);
  }

  const px = g.finish();
  return toCanvas(px, HERO_W * k, HERO_H * k, null);
}

export interface HeroSheet { down: HTMLCanvasElement[]; up: HTMLCanvasElement[]; side: HTMLCanvasElement[]; }
const sheets = new Map<string, HeroSheet>();

/** Todas as vistas e quadros de andar de um visual (cache por aparência e resolução). */
export function heroSheet(a: Appearance, k = 1): HeroSheet {
  const key = JSON.stringify(a) + '|' + k;
  let s = sheets.get(key);
  if (!s) {
    const mk = (d: HeroDir) => [0, 1, 2, 3].map((f) => drawHero(a, d, f, k));
    s = { down: mk('down'), up: mk('up'), side: mk('side') };
    sheets.set(key, s);
  }
  return s;
}

/** Figura única (parado) de uma vista, na resolução k. */
export function heroFigure(a: Appearance, dir: HeroDir = 'down', k = 2): HTMLCanvasElement {
  return heroSheet(a, k)[dir][0];
}

/** Treinadores e NPCs: mesmo boneco, visual deduzido da cor da roupa. */
const SKIN_POOL = ['#ffdbac', '#f2c89b', '#e0ac69', '#c68642', '#8d5524'];
const HAIR_POOL = ['#1f2937', '#7c4a21', '#facc15', '#ea580c', '#2563eb', '#16a34a'];
export function npcAppearance(color: string, label = ''): Appearance {
  let h = 7;
  for (const ch of color + label) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const girl = /enfermeira|l[ií]der/i.test(label) ? true : /professor|eclipse/i.test(label) ? false : h % 2 === 0;
  return {
    gender: girl ? 'menina' : 'menino', name: label || 'NPC',
    hairStyle: girl ? [1, 3, 6, 2][h % 4] : [1, 0, 4][h % 3],
    hairColor: HAIR_POOL[h % HAIR_POOL.length],
    skin: SKIN_POOL[(h >>> 3) % SKIN_POOL.length],
    eyeColor: '#2f2640',
    outfit: /professor/i.test(label) ? 5 : /l[ií]der/i.test(label) ? 4 : 0,
    outfitColor: color,
  };
}
