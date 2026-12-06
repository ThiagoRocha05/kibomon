// Gerador procedural de sprites pixel art, padrão Luzaria:
// rampa de 5 tons por cor, contorno escuro #241a30 de 1px, luz de
// cima-esquerda, sombra embaixo, olhos com brilho. Zero imagens externas.
//
// v5.1 (crítica do Thiago: "os bichos quase não dá pra identifica, eles
// tem que se parecer com pets, animaizinhos reais"): cada KiboMon agora é
// desenhado a partir do seu animal de base, como um pet de verdade: corpo
// e cabeça separados, orelhas, focinho ou bico, olhos grandes com brilho,
// patas, rabo, asas ou barbatanas, casco, espinhos ou chifres conforme o
// arquétipo. A tabela ANIMAL abaixo mapeia cada uma das 152 criaturas
// para o seu arquétipo, com base no nome e na descrição da KiboDex.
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
    if (!d) return;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const a = ((x - x3) * (y2 - y3) - (x2 - x3) * (y - y3)) / d;
      const b = ((x1 - x3) * (y - y3) - (x - x3) * (y1 - y3)) / d;
      if (a >= 0 && b >= 0 && a + b <= 1) this.set(x, y, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c);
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

// ---------------------------------------------------------------------------
// Arquétipos de pet. Cada criatura da KiboDex usa um deles.
// plan 'pet': cabeça redonda em cima + corpo embaixo (gato, cachorro, urso...)
// plan 'single': um corpo só, com o rosto nele (peixe, fantasma, pedra...)
// plan 'robo': cabeça e corpo quadrados, antena e olhos de luz.
// ---------------------------------------------------------------------------
type Ear = 'pointy' | 'round' | 'long' | 'floppy' | 'horn' | 'fin' | 'none';
type Tail = 'long' | 'curly' | 'up' | 'flame' | 'fin' | 'feather' | 'none';
interface PetSpec {
  plan: 'pet' | 'single' | 'robo';
  ears?: Ear;
  snout?: boolean;
  beak?: boolean;
  tail?: Tail;
  wings?: boolean;
  belly?: boolean;
  spots?: boolean;
  stripes?: boolean;
  antennae?: boolean;
  shell?: boolean;
  spikes?: boolean;
  crest?: boolean;
  leaf?: boolean;
  legs?: 0 | 2 | 4;
  bigEye?: boolean;
  wideMouth?: boolean;
  wool?: boolean;
  trunk?: boolean;
  fins?: boolean;
  ghost?: boolean;
}

const P: Record<string, PetSpec> = {
  gato:     { plan: 'pet', ears: 'pointy', snout: true, tail: 'up', belly: true, legs: 4 },
  cachorro: { plan: 'pet', ears: 'floppy', snout: true, tail: 'curly', belly: true, legs: 4 },
  urso:     { plan: 'pet', ears: 'round', snout: true, belly: true, legs: 4 },
  rato:     { plan: 'pet', ears: 'round', snout: true, tail: 'long', belly: true, legs: 4 },
  lobo:     { plan: 'pet', ears: 'pointy', snout: true, tail: 'up', belly: true, legs: 4 },
  raposa:   { plan: 'pet', ears: 'pointy', snout: true, tail: 'up', belly: true, legs: 4 },
  coelho:   { plan: 'pet', ears: 'long', snout: true, tail: 'curly', belly: true, legs: 4 },
  macaco:   { plan: 'pet', ears: 'round', tail: 'curly', belly: true, legs: 2 },
  tatu:     { plan: 'pet', ears: 'round', snout: true, shell: true, tail: 'long', legs: 4 },
  dragao:   { plan: 'pet', ears: 'horn', crest: true, snout: true, wings: true, tail: 'long', belly: true, legs: 4 },
  lagarto:  { plan: 'pet', crest: true, snout: true, tail: 'long', belly: true, legs: 4 },
  passaro:  { plan: 'pet', beak: true, wings: true, tail: 'feather', belly: true, legs: 2 },
  coruja:   { plan: 'pet', ears: 'pointy', beak: true, wings: true, belly: true, legs: 2 },
  pinguim:  { plan: 'pet', beak: true, belly: true, legs: 2 },
  morcego:  { plan: 'pet', ears: 'pointy', wings: true, snout: true, tail: 'none', legs: 0 },
  fada:     { plan: 'pet', ears: 'pointy', wings: true, belly: true, legs: 2 },
  ourico:   { plan: 'pet', ears: 'round', snout: true, spikes: true, legs: 4 },
  inseto:   { plan: 'pet', antennae: true, wings: true, stripes: true, legs: 4 },
  abelha:   { plan: 'pet', antennae: true, wings: true, stripes: true, legs: 4 },
  planta:   { plan: 'pet', leaf: true, belly: true, legs: 2 },
  sapo:     { plan: 'single', wideMouth: true, legs: 2 },
  peixe:    { plan: 'single', tail: 'fin', fins: true },
  golfinho: { plan: 'single', tail: 'fin', fins: true, snout: true },
  fantasma: { plan: 'single', tail: 'none', ghost: true },
  pedra:    { plan: 'single', tail: 'none' },
  estrela:  { plan: 'single', tail: 'none', wings: true },
  olho:     { plan: 'single', bigEye: true, tail: 'none' },
  gosma:    { plan: 'single', tail: 'none', wideMouth: true },
  robo:     { plan: 'robo', antennae: true, tail: 'none', legs: 2 },
  ovelha:   { plan: 'pet', ears: 'floppy', snout: true, wool: true, tail: 'curly', legs: 4 },
  porco:    { plan: 'pet', ears: 'pointy', snout: true, tail: 'curly', belly: true, legs: 4 },
  cavalo:   { plan: 'pet', ears: 'pointy', crest: true, snout: true, tail: 'long', belly: true, legs: 4 },
  elefante: { plan: 'pet', ears: 'round', trunk: true, tail: 'long', legs: 4 },
};

// Animal de base de cada uma das 152 criaturas (por nome e descrição).
// Grupos compactos: [primeiroId, últimoId, arquétipo] ou [id, arquétipo].
const ANIMAL_GROUPS: [number, number, string][] = [
  [1, 3, 'planta'], [4, 5, 'gato'], [6, 6, 'passaro'], [7, 8, 'peixe'], [9, 9, 'golfinho'],
  [10, 12, 'tatu'], [13, 15, 'dragao'], [16, 18, 'macaco'], [19, 21, 'fantasma'],
  [22, 22, 'peixe'], [23, 23, 'sapo'], [24, 24, 'peixe'], [25, 25, 'robo'], [26, 27, 'fada'],
  [28, 30, 'passaro'], [31, 32, 'planta'], [33, 33, 'dragao'], [34, 34, 'rato'],
  [35, 35, 'fantasma'], [36, 36, 'rato'], [37, 39, 'olho'], [40, 42, 'pedra'],
  [43, 43, 'robo'], [44, 44, 'peixe'], [45, 45, 'dragao'], [46, 48, 'fantasma'],
  [49, 49, 'gato'], [50, 50, 'cachorro'], [51, 51, 'pedra'], [52, 53, 'ourico'],
  [54, 54, 'passaro'], [55, 57, 'estrela'], [58, 59, 'gosma'], [60, 60, 'inseto'],
  [61, 62, 'abelha'], [63, 63, 'inseto'], [64, 64, 'robo'], [65, 65, 'peixe'],
  [66, 66, 'robo'], [67, 67, 'macaco'], [68, 68, 'dragao'], [69, 69, 'robo'],
  [70, 70, 'rato'], [71, 71, 'robo'], [72, 72, 'inseto'], [73, 73, 'pinguim'],
  [74, 74, 'fada'], [75, 75, 'pinguim'], [76, 77, 'pedra'], [78, 78, 'fada'],
  [79, 79, 'gato'], [80, 80, 'coruja'], [81, 81, 'planta'], [82, 83, 'robo'],
  [84, 84, 'dragao'], [85, 86, 'passaro'], [87, 87, 'fantasma'], [88, 88, 'peixe'],
  [89, 89, 'fantasma'], [90, 90, 'passaro'], [91, 93, 'dragao'], [94, 95, 'peixe'],
  [96, 96, 'passaro'], [97, 97, 'passaro'], [98, 98, 'urso'], [99, 99, 'inseto'],
  [100, 102, 'dragao'], [103, 105, 'inseto'], [106, 108, 'morcego'], [109, 109, 'lagarto'],
  [110, 110, 'fantasma'], [111, 111, 'lagarto'], [112, 113, 'raposa'],
  [114, 114, 'dragao'], [115, 115, 'robo'], [116, 116, 'coruja'], [117, 117, 'passaro'],
  [118, 118, 'dragao'], [119, 119, 'fantasma'], [120, 120, 'lagarto'], [121, 122, 'inseto'],
  [123, 123, 'fada'], [124, 124, 'pedra'], [125, 125, 'peixe'], [126, 126, 'inseto'],
  [127, 127, 'peixe'], [128, 128, 'fada'], [129, 129, 'sapo'], [130, 130, 'passaro'],
  [131, 131, 'pedra'], [132, 132, 'pinguim'], [133, 133, 'coruja'], [134, 134, 'pinguim'],
  [135, 135, 'fada'], [136, 136, 'peixe'], [137, 137, 'fada'], [138, 138, 'gato'],
  [139, 139, 'rato'], [140, 141, 'dragao'], [142, 142, 'fada'], [143, 143, 'fantasma'],
  [144, 146, 'passaro'], [147, 149, 'dragao'], [150, 150, 'estrela'],
  [151, 151, 'fada'], [152, 152, 'fantasma'],
];
// Exceções pontuais (id → arquétipo) que fogem do grupo.
const ANIMAL_SINGLE: Record<number, string> = { 112: 'robo', 113: 'robo' };

export function animalOf(id: number): PetSpec {
  const single = ANIMAL_SINGLE[id];
  if (single) return P[single];
  for (const [a, b, key] of ANIMAL_GROUPS) if (id >= a && id <= b) return P[key];
  return P.gato;
}

type Ramp = [string, string, string, string, string];

function drawEyes(p: Pix, x1: number, x2: number, y: number, iris: string, big = false) {
  // Olhos grandes, estilo Luzaria: na batalha o sprite é grande e o rosto
  // precisa ler de longe. `big` é para os iniciais e evoluções finais.
  const rx = big ? 1.5 : 1.3, ry = big ? 1.8 : 1.6;
  for (const ex of [x1, x2]) {
    p.ellipse(ex, y, rx, ry, '#ffffff'); // esclera
    p.ellipse(ex, y + 0.3, rx * 0.75, ry * 0.7, iris); // íris
    p.ellipse(ex, y + 0.2, 0.55, 0.8, '#241a30'); // pupila
    p.set(ex, y - 1, '#ffffff'); p.set(ex, y, '#ffffff'); // brilho
  }
}

function drawPet(p: Pix, spec: PetSpec, body: Ramp, dark: Ramp, light: Ramp, iris: string, stage: number, back: boolean, rnd: () => number, starter = false) {
  const cx = 8;
  const big = stage === 3;
  const bw = (stage === 3 ? 4.4 : stage === 2 ? 3.9 : 3.3);
  const bh = (stage === 3 ? 3.4 : stage === 2 ? 3.1 : 2.7);
  const bcy = 11;

  // ---- atrás do corpo: rabo, asas, espinhos ----
  if (spec.tail === 'long') { p.ellipse(cx + bw + 0.6, bcy - 0.4, 1.3, 0.8, body[2]); p.ellipse(cx + bw + 1.4, bcy - 1, 0.9, 0.7, light[1]); }
  if (spec.tail === 'curly') { p.ellipse(cx + bw + 0.5, bcy - 0.5, 1, 1, body[1]); p.ellipse(cx + bw + 0.9, bcy - 1.2, 0.7, 0.7, body[0]); }
  if (spec.tail === 'up') { p.ellipse(cx + bw + 0.4, bcy - 1.2, 0.9, 1.4, body[2]); p.ellipse(cx + bw + 0.4, bcy - 2.2, 0.7, 0.8, light[1]); }
  if (spec.tail === 'flame') {
    // Rabo de chama do gatinho de fogo: maior no inicial, para ler de costas.
    const tip = starter ? 4 : 3;
    p.tri(cx + bw, bcy - 1, cx + bw + 1.4, bcy - tip, cx + bw + 0.2, bcy, '#f97316'); p.tri(cx + bw, bcy - 1, cx + bw + 0.8, bcy - 2, cx + bw, bcy, '#facc15');
    if (starter) p.tri(cx + bw + 0.4, bcy - 1, cx + bw + 1, bcy - tip - 0.8, cx + bw + 0.6, bcy, '#fde047');
  }
  if (spec.tail === 'feather') { p.tri(cx - 2.4, bcy + 1, cx - 4.4, bcy + 2.4, cx - 2.2, bcy + 2.2, dark[1]); p.tri(cx - 1.4, bcy + 1.4, cx - 3.4, bcy + 2.8, cx - 1.2, bcy + 2.6, body[2]); }
  if (spec.wings) {
    p.ellipse(cx - bw - 0.6, bcy - 1.2, 1.7, 1.2, dark[1]); p.ellipse(cx + bw + 0.6, bcy - 1.2, 1.7, 1.2, dark[1]);
    p.ellipse(cx - bw - 0.6, bcy - 1.2, 1, 0.7, light[1]); p.ellipse(cx + bw + 0.6, bcy - 1.2, 1, 0.7, light[1]);
  }
  if (spec.spikes) {
    for (let i = 0; i < 3; i++) p.tri(cx - 2 + i * 2, bcy - 2, cx - 1 + i * 2, bcy - 3.6, cx + i * 2, bcy - 2, dark[2]);
  }

  // ---- corpo ----
  p.shadedEllipse(cx, bcy, bw, bh, body);
  if (spec.belly) { p.ellipse(cx, bcy + 0.9, bw - 1.5, bh - 1.7, body[0]); }
  if (spec.shell) {
    p.shadedEllipse(cx, bcy - 0.4, bw - 0.4, bh - 0.9, dark);
    p.line(cx - bw + 1, bcy - 1, cx + bw - 1, bcy - 1, dark[3]);
    p.line(cx, bcy - 3, cx, bcy + 1, dark[3]);
    p.ellipse(cx - 1.6, bcy - 1.6, 0.7, 0.6, light[1]); p.ellipse(cx + 1.6, bcy - 1.6, 0.7, 0.6, light[1]);
  }
  if (spec.stripes) {
    p.line(cx - 2, bcy - 2, cx - 2, bcy + 1, dark[2]); p.line(cx, bcy - 2.4, cx, bcy + 1, dark[2]); p.line(cx + 2, bcy - 2, cx + 2, bcy + 1, dark[2]);
  }
  if (spec.wool) { p.ellipse(cx - 2, bcy - 1.6, 1.2, 1, '#f8fafc'); p.ellipse(cx + 2, bcy - 1.6, 1.2, 1, '#f8fafc'); p.ellipse(cx, bcy - 2.2, 1.2, 1, '#f8fafc'); }
  if (spec.spots) for (let i = 0; i < 3; i++) if (rnd() > 0.4) p.ellipse(cx - bw + 1 + rnd() * (bw * 2 - 2), bcy - 1 + rnd() * 2.2, 0.7, 0.6, dark[2]);
  // patas
  const legs = spec.legs ?? 4;
  if (legs >= 2) { p.ellipse(cx - bw + 1, bcy + bh - 0.7, 1, 0.8, dark[2]); p.ellipse(cx + bw - 1, bcy + bh - 0.7, 1, 0.8, dark[2]); }
  if (legs === 4) { p.ellipse(cx - bw + 1.8, bcy + bh - 0.4, 0.8, 0.6, dark[2]); p.ellipse(cx + bw - 1.8, bcy + bh - 0.4, 0.8, 0.6, dark[2]); }

  // ---- cabeça ----
  const hcy = 5.4, hrx = big ? 3.9 : 3.4, hry = 2.6;
  p.shadedEllipse(cx, hcy, hrx, hry, body);
  // orelhas (atrás da cabeça, por cima do corpo)
  const earY = hcy - 2.4;
  if (spec.ears === 'pointy') {
    p.tri(cx - hrx + 0.4, hcy - 1.4, cx - hrx + 1, hcy - 3.6, cx - hrx + 2, hcy - 1.4, body[1]);
    p.tri(cx + hrx - 0.4, hcy - 1.4, cx + hrx - 1, hcy - 3.6, cx + hrx - 2, hcy - 1.4, body[1]);
    p.tri(cx - hrx + 0.8, hcy - 1.6, cx - hrx + 1.1, hcy - 2.8, cx - hrx + 1.6, hcy - 1.6, '#ffb0c4');
    p.tri(cx + hrx - 0.8, hcy - 1.6, cx + hrx - 1.1, hcy - 2.8, cx + hrx - 1.6, hcy - 1.6, '#ffb0c4');
  }
  if (spec.ears === 'round') {
    p.ellipse(cx - hrx + 0.6, earY, 1.1, 1.1, body[1]); p.ellipse(cx + hrx - 0.6, earY, 1.1, 1.1, body[1]);
    p.ellipse(cx - hrx + 0.6, earY, 0.6, 0.6, '#ffb0c4'); p.ellipse(cx + hrx - 0.6, earY, 0.6, 0.6, '#ffb0c4');
  }
  if (spec.ears === 'long') {
    p.ellipse(cx - hrx + 0.8, earY - 1.2, 0.9, 2, body[1]); p.ellipse(cx + hrx - 0.8, earY - 1.2, 0.9, 2, body[1]);
    p.ellipse(cx - hrx + 0.8, earY - 1.2, 0.5, 1.4, '#ffb0c4'); p.ellipse(cx + hrx - 0.8, earY - 1.2, 0.5, 1.4, '#ffb0c4');
  }
  if (spec.ears === 'floppy') {
    p.ellipse(cx - hrx - 0.2, hcy - 0.4, 1, 1.8, dark[1]); p.ellipse(cx + hrx + 0.2, hcy - 0.4, 1, 1.8, dark[1]);
  }
  if (spec.ears === 'horn') {
    p.tri(cx - hrx + 0.6, hcy - 1.6, cx - hrx + 1, hcy - 3.8, cx - hrx + 1.8, hcy - 1.6, '#facc15');
    p.tri(cx + hrx - 0.6, hcy - 1.6, cx + hrx - 1, hcy - 3.8, cx + hrx - 1.8, hcy - 1.6, '#facc15');
  }
  if (spec.ears === 'fin') {
    p.tri(cx - hrx, hcy - 1, cx - hrx - 1.4, hcy - 2.4, cx - hrx + 0.6, hcy - 2, '#38bdf8');
    p.tri(cx + hrx, hcy - 1, cx + hrx + 1.4, hcy - 2.4, cx + hrx - 0.6, hcy - 2, '#38bdf8');
  }
  if (spec.crest) { p.tri(cx - 1.4, hcy - 2.2, cx, hcy - 4, cx + 1.4, hcy - 2.2, dark[1]); p.tri(cx - 0.7, hcy - 2.2, cx, hcy - 3.2, cx + 0.7, hcy - 2.2, light[1]); }
  if (spec.leaf) {
    // Folha na cabeça do brotinho: maior no inicial, para ler de frente e de costas.
    const lr = starter ? 1.9 : 1.5, ly = starter ? 3.2 : 2.6;
    p.ellipse(cx - 1.8, hcy - ly, lr, 0.9, light[1]); p.ellipse(cx + 1.8, hcy - ly, lr, 0.9, light[1]);
    p.ellipse(cx, hcy - (starter ? 3.6 : 3), starter ? 1.5 : 1.2, starter ? 1.3 : 1, '#22c55e');
  }
  // Topete de chama na testa do gatinho de fogo (só o inicial de Fogo):
  // de frente, ele se lê como "gato de fogo" à primeira vista.
  if (starter && spec.tail === 'flame') {
    p.tri(cx - 0.9, hcy - 2, cx, hcy - 3.8, cx + 0.9, hcy - 2, '#f97316');
    p.tri(cx - 0.4, hcy - 2, cx, hcy - 3, cx + 0.4, hcy - 2, '#facc15');
  }
  if (spec.antennae) {
    p.line(cx - 1.4, hcy - 2.4, cx - 2.2, hcy - 4, dark[2]); p.line(cx + 1.4, hcy - 2.4, cx + 2.2, hcy - 4, dark[2]);
    p.ellipse(cx - 2.2, hcy - 4.2, 0.5, 0.5, '#facc15'); p.ellipse(cx + 2.2, hcy - 4.2, 0.5, 0.5, '#facc15');
  }
  if (back) return; // de costas: sem rosto, só corpo, cabeça e rabo

  // ---- rosto: olhos grandes, focinho/bico, bochechas, boca ----
  const ey = Math.round(hcy - 0.4);
  drawEyes(p, Math.round(cx - 1.9), Math.round(cx + 1.9), ey, iris, big || starter);
  // bochechas
  p.ellipse(cx - hrx + 0.8, hcy + 1.3, 0.9, 0.6, '#ff8fae');
  p.ellipse(cx + hrx - 0.8, hcy + 1.3, 0.9, 0.6, '#ff8fae');
  if (spec.beak) {
    p.tri(cx - 1.1, hcy + 0.8, cx + 1.1, hcy + 0.8, cx, hcy + 2.4, '#f59e0b');
    p.tri(cx - 0.6, hcy + 0.8, cx + 0.6, hcy + 0.8, cx, hcy + 1.6, '#fbbf24');
  } else if (spec.snout) {
    p.ellipse(cx, hcy + 1.2, 1.5, 1, body[0]); // focinho claro
    p.ellipse(cx, hcy + 0.8, 0.7, 0.5, '#241a30'); // nariz
    if (spec.trunk) { p.rect(cx - 0.5, hcy + 1.4, 1, 2.4, body[1]); p.ellipse(cx, hcy + 3.6, 0.8, 0.6, body[1]); }
    // boquinha "w" de gato, embaixo do focinho
    p.set(cx - 1, hcy + 2, '#7a2238'); p.set(cx, hcy + 2, '#7a2238'); p.set(cx + 1, hcy + 2, '#7a2238');
  } else {
    // boquinha sorridente simples
    p.set(cx - 1, hcy + 2, '#7a2238'); p.set(cx, hcy + 2, '#7a2238'); p.set(cx + 1, hcy + 2, '#7a2238');
    p.set(cx - 1, hcy + 1, '#7a2238'); p.set(cx + 1, hcy + 1, '#7a2238');
  }
  // bigodes (gato, rato, raposa)
  if (spec.ears === 'pointy' || spec.ears === 'round') {
    p.line(cx - hrx + 0.4, hcy + 1, cx - hrx - 0.8, hcy + 0.6, '#241a30');
    p.line(cx + hrx - 0.4, hcy + 1, cx + hrx + 0.8, hcy + 0.6, '#241a30');
  }
  // chifres de evolução final
  if (stage === 3 && spec.ears !== 'horn') {
    p.tri(cx - 2.4, hcy - 2, cx - 1.8, hcy - 3.6, cx - 1.2, hcy - 2, '#facc15');
    p.tri(cx + 2.4, hcy - 2, cx + 1.8, hcy - 3.6, cx + 1.2, hcy - 2, '#facc15');
  }
}

/** Corpo único (peixe, fantasma, pedra, estrela, gosma, olho, sapo). */
function drawSingle(p: Pix, spec: PetSpec, body: Ramp, dark: Ramp, light: Ramp, iris: string, stage: number, back: boolean, rnd: () => number, starter = false) {
  const cx = 8, cy = 8.5;
  const isFish = spec.tail === 'fin';
  const isGhost = !!spec.ghost;
  if (isFish) {
    // peixe: corpo oval, rabo em leque atrás, barbatana em cima, bolhas
    p.tri(cx - 4, cy - 0.5, cx - 6.4, cy - 2.4, cx - 6.4, cy + 1.4, dark[1]);
    p.tri(cx - 4, cy + 0.5, cx - 6.2, cy + 2.2, cx - 6.2, cy - 0.4, body[2]);
    // Leque do rabo maior no inicial: de costas, é o que identifica o peixe.
    if (starter) p.tri(cx - 4, cy - 0.2, cx - 7, cy - 1.2, cx - 7, cy + 1, body[1]);
    p.shadedEllipse(cx, cy, 4.6, 3.2, body);
    p.ellipse(cx - 0.4, cy + 1, 2.6, 1.4, body[0]); // barriga clara
    p.tri(cx - 1, cy - 2.8, cx + 1, cy - 2.8, cx, cy - 4.4, dark[1]); // barbatana dorsal
    p.ellipse(cx + 1, cy - 3.4, 0.6, 0.6, light[1]);
    p.line(cx - 1.6, cy - 1, cx - 1.6, cy + 1.6, dark[2]); // guelra
    p.ellipse(cx + 0.5, cy + 1.3, 1.3, 0.8, dark[1]); // barbatana peitoral
    p.ellipse(cx + 0.5, cy + 1.1, 0.7, 0.4, light[1]);
    if (!back) {
      // DOIS olhos separados e visíveis (antes os dois estavam no mesmo x,
      // então só aparecia um). Olhos grandes no inicial.
      drawEyes(p, cx + 1, cx + 3.4, Math.round(cy - 0.6), iris, starter);
      p.ellipse(cx + 3.6, cy + 0.8, 0.7, 0.6, '#7a2238'); // boquinha de peixe
      p.ellipse(cx + 4.6, cy - 2.4, 0.5, 0.5, '#bae6fd'); // bolha
      p.ellipse(cx + 5.4, cy - 3.4, 0.4, 0.4, '#e0f2fe');
    }
    return;
  }
  if (spec.bigEye) {
    // olho gigante: corpo redondo + um olho só, enorme, com brilho
    p.shadedEllipse(cx, cy, 4.4, 4.2, body);
    if (!back) {
      p.ellipse(cx, cy - 0.4, 2.6, 3, '#ffffff');
      p.ellipse(cx, cy + 0.2, 1.9, 2.2, iris);
      p.ellipse(cx, cy + 0.2, 1, 1.4, '#241a30');
      p.ellipse(cx - 0.8, cy - 1.6, 0.8, 0.9, '#ffffff');
      p.set(cx - 1, cy + 2.6, '#7a2238'); p.set(cx, cy + 2.6, '#7a2238'); p.set(cx + 1, cy + 2.6, '#7a2238');
    }
    return;
  }
  // estrela: 5 pontas; pedra: corpo anguloso com rachadura; gosma/sapo/fantasma: blob
  if (spec.wings && !isGhost) {
    // estrela com asinhas (Estrelinha, Estrelão, Estrelamar, Genocosmo)
    p.tri(cx, cy - 6, cx - 1.6, cy - 2, cx + 1.6, cy - 2, body[1]);
    p.tri(cx - 5.4, cy - 2.4, cx - 2, cy - 1, cx - 3.4, cy + 1.4, body[2]);
    p.tri(cx + 5.4, cy - 2.4, cx + 2, cy - 1, cx + 3.4, cy + 1.4, body[2]);
    p.tri(cx - 3.6, cy + 5.4, cx - 1.4, cy + 1.6, cx - 0.4, cy + 3.4, body[1]);
    p.tri(cx + 3.6, cy + 5.4, cx + 1.4, cy + 1.6, cx + 0.4, cy + 3.4, body[1]);
    p.shadedEllipse(cx, cy, 3, 2.8, body);
    if (!back) {
      drawEyes(p, cx - 1.6, cx + 1.6, Math.round(cy - 0.4), iris);
      p.set(cx - 1, cy + 1.4, '#7a2238'); p.set(cx, cy + 1.4, '#7a2238'); p.set(cx + 1, cy + 1.4, '#7a2238');
      p.ellipse(cx - 2.4, cy + 1, 0.7, 0.5, '#ff8fae'); p.ellipse(cx + 2.4, cy + 1, 0.7, 0.5, '#ff8fae');
    }
    return;
  }
  // blob base (fantasma, gosma, sapo, pedra arredondada)
  p.shadedEllipse(cx, cy, 4.4, 4.2, body);
  if (isGhost) {
    // fantasma: base ondulada, sem pernas, bracinhos
    p.ellipse(cx - 3.4, cy + 3.6, 1.2, 1, body[2]); p.ellipse(cx - 1.2, cy + 4, 1.2, 1, body[2]); p.ellipse(cx + 1.2, cy + 4, 1.2, 1, body[2]); p.ellipse(cx + 3.4, cy + 3.6, 1.2, 1, body[2]);
    p.ellipse(cx - 5.4, cy + 0.4, 0.9, 1.2, body[1]); p.ellipse(cx + 5.4, cy + 0.4, 0.9, 1.2, body[1]);
  } else {
    // sapo/gosma/pedra: patinhas embaixo
    p.ellipse(cx - 3.2, cy + 4, 1.2, 0.8, dark[2]); p.ellipse(cx + 3.2, cy + 4, 1.2, 0.8, dark[2]);
  }
  if (spec.wideMouth) {
    // sapo: olhos no topo da cabeça; gosma: boca larga
    p.ellipse(cx - 2.2, cy - 4.4, 1.2, 1.2, body[1]); p.ellipse(cx + 2.2, cy - 4.4, 1.2, 1.2, body[1]);
  }
  if (back) return;
  if (spec.wideMouth) {
    drawEyes(p, cx - 2.2, cx + 2.2, Math.round(cy - 4.4), iris);
    p.line(cx - 2.4, cy + 1.6, cx + 2.4, cy + 1.6, '#7a2238'); // bocarra
    p.ellipse(cx, cy + 2, 1.4, 0.7, '#ff7a9a');
  } else if (isGhost) {
    drawEyes(p, cx - 1.9, cx + 1.9, Math.round(cy - 0.6), iris);
    p.ellipse(cx, cy + 1.6, 1, 1.2, '#241a30'); // boca de susto
  } else {
    // pedra: olhos fundos + rachadura
    drawEyes(p, cx - 1.9, cx + 1.9, Math.round(cy - 0.6), iris);
    p.line(cx - 1, cy - 3.4, cx + 0.4, cy - 1.4, dark[3]);
    p.line(cx + 0.4, cy - 1.4, cx - 0.6, cy + 0.6, dark[3]);
    p.set(cx - 1, cy + 2, '#7a2238'); p.set(cx, cy + 2, '#7a2238'); p.set(cx + 1, cy + 2, '#7a2238');
  }
  p.ellipse(cx - 3.2, cy + 1, 0.8, 0.5, '#ff8fae'); p.ellipse(cx + 3.2, cy + 1, 0.8, 0.5, '#ff8fae');
}

/** Robô: cabeça e corpo quadrados, antena, olhos de luz, parafusos. */
function drawRobo(p: Pix, body: Ramp, dark: Ramp, light: Ramp, iris: string, back: boolean) {
  const cx = 8;
  p.rect(cx - 1, 1, 2, 2, dark[2]); // antena
  p.ellipse(cx, 0.6, 0.6, 0.6, '#facc15');
  p.rect(cx - 3.4, 3, 6.8, 4.4, body[2]); // cabeça
  p.rect(cx - 3.4, 3, 6.8, 1, body[0]); // brilho no topo
  p.rect(cx - 2.4, 8.4, 4.8, 4.6, body[2]); // corpo
  p.rect(cx - 2.4, 8.4, 4.8, 1, body[1]);
  p.rect(cx - 1.6, 9.6, 3.2, 2, light[1]); // painel no peito
  p.ellipse(cx - 3.4, 12.6, 0.9, 0.7, dark[2]); p.ellipse(cx + 3.4, 12.6, 0.9, 0.7, dark[2]); // pés
  p.rect(cx - 4.4, 9, 1, 3.4, dark[1]); p.rect(cx + 3.4, 9, 1, 3.4, dark[1]); // braços
  if (back) return;
  p.rect(cx - 2.4, 4.6, 1.8, 1.8, '#ffffff'); p.rect(cx + 0.6, 4.6, 1.8, 1.8, '#ffffff');
  p.rect(cx - 2.1, 4.9, 1.2, 1.2, iris); p.rect(cx + 0.9, 4.9, 1.2, 1.2, iris);
  p.set(cx - 2, 5, '#ffffff'); p.set(cx + 1, 5, '#ffffff');
  p.rect(cx - 1, 6.6, 2, 0.6, '#241a30'); // boca reta
  p.set(cx - 3, 3.4, '#facc15'); p.set(cx + 3, 3.4, '#facc15'); // parafusos
}

export function makeSprite(id: number, view: 'front' | 'back' | 'icon' = 'front', size = 96): string {
  const def = getKiboMon(id);
  const p = new Pix();
  const rnd = seeded(id, view === 'back' ? 7 : view === 'icon' ? 3 : 1);
  const [c1, c2, c3] = def.palette;
  const body = ramp(c1);
  const dark = ramp(c2);
  const light = ramp(c3);
  const stage = def.stage;
  const spec = animalOf(id);
  const iris = TYPE_EYE[def.types[0]] || '#2b2340';
  const back = view === 'back';
  // detalhe de fogo na cauda dos de Fogo (Brasinha e família)
  const fireTail = def.types.includes('Fogo') && spec.plan === 'pet' && spec.tail !== 'flame';
  const s2: PetSpec = fireTail ? { ...spec, tail: 'flame' } : spec;
  // Os 3 iniciais (Folhinho #1, Brasinha #4, Aguinho #7) ganham olhos
  // maiores e marcadores mais fortes, para se lerem à primeira vista na batalha.
  const starter = id === 1 || id === 4 || id === 7;
  if (s2.plan === 'robo') drawRobo(p, body, dark, light, iris, back);
  else if (s2.plan === 'single') drawSingle(p, s2, body, dark, light, iris, stage, back, rnd, starter);
  else drawPet(p, s2, body, dark, light, iris, stage, back, rnd, starter);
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
  // pernas e sapatos
  p.rect(6, 11, 2, 2, '#1f2937'); p.rect(8, 11, 2, 2, '#1f2937');
  p.rect(6, 10, 2, 1, skin[2]); p.rect(8, 10, 2, 1, skin[2]);
  // corpo e braços
  p.shadedEllipse(8, 9, 3, 2.4, cloth);
  p.rect(4, 8, 1, 3, skin[2]); p.rect(11, 8, 1, 3, skin[2]);
  p.ellipse(8, 8.4, 2, 0.7, cloth[0]);
  // cabeça maior, com cabelo cobrindo o topo
  p.shadedEllipse(8, 5, 2.6, 2.6, skin);
  p.ellipse(8, 3.2, 2.8, 1.6, hair[2]);
  p.rect(5, 3, 1, 2, hair[2]); p.rect(10, 3, 1, 2, hair[2]);
  // olhos com brilho e boca
  p.ellipse(6.4, 5, 0.6, 0.8, '#111827'); p.ellipse(9.6, 5, 0.6, 0.8, '#111827');
  p.set(6, 4, '#ffffff'); p.set(9, 4, '#ffffff');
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
  // sapatos e pernas
  p.rect(6, 12, 2, 2, dark); p.rect(8, 12, 2, 2, dark);
  p.rect(6, 10, 2, 2, skin[2]); p.rect(8, 10, 2, 2, skin[2]);
  // corpo / roupa com rampa e luz de cima
  p.shadedEllipse(8, 9, 3, 2.4, cloth);
  p.ellipse(8, 8.2, 2, 0.8, shade(a.outfitColor, 18));
  if (a.outfit === 4) { p.rect(4, 8, 1, 4, cloth[3]); p.rect(11, 8, 1, 4, cloth[3]); }
  if (a.outfit === 5) { p.rect(7, 8, 2, 3, '#ffffff'); }
  if (a.outfit === 3) { p.rect(6, 8, 4, 1, '#facc15'); }
  // braços ao lado do corpo
  p.rect(4, 8, 1, 3, skin[2]); p.rect(11, 8, 1, 3, skin[2]);
  // cabeça maior, com olhos grandes e brilho (padrão Luzaria)
  p.shadedEllipse(8, 5, 2.6, 2.6, skin);
  p.ellipse(6.4, 5, 0.7, 0.9, a.eyeColor); p.ellipse(9.6, 5, 0.7, 0.9, a.eyeColor);
  p.ellipse(6.4, 5, 0.4, 0.5, '#241a30'); p.ellipse(9.6, 5, 0.4, 0.5, '#241a30');
  p.set(6, 4, '#ffffff'); p.set(9, 4, '#ffffff');
  p.ellipse(6, 6.4, 0.6, 0.4, '#ff8fae'); p.ellipse(10, 6.4, 0.6, 0.4, '#ff8fae');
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
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, Math.PI * 2); ctx.fillStyle = '#84cc16'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI); ctx.fillStyle = '#f8fafc'; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, Math.PI * 2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(size * 0.08, size * 0.46, size * 0.84, size * 0.08);
  ctx.beginPath(); ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx - r * 0.35, cy - r * 0.45, r * 0.18, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
  return canvas.toDataURL('image/png');
}
