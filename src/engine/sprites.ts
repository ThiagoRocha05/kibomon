// Sprites do KiboMon, padrão "RPG de monstros de portátil": grade de 32x32
// (40x40 para formas finais e lendários), rampa de 5 tons por cor, contorno
// seletivo, luz de cima-esquerda, olhos grandes com brilho. Tudo procedural
// em canvas, determinístico por id e com cache em memória.
//
// Cada linha evolutiva tem um arquétipo (plano de corpo) definido em
// creatures/families.ts; os desenhos ficam em creatures/*.ts.
import { getKiboMon } from '../data/kibomons';
import { OUTLINE, shade } from './palette';
import type { Appearance } from '../data/customization';
import { Grid, mkRamp, tame, toCanvas, scaleCanvas, mixHex, Ramp, INK } from './creatures/core';
import { Ctx, Colors } from './creatures/kit';
import { familyOf, Family } from './creatures/families';
import { ARCHETYPES } from './creatures/archetypes';

const TYPE_EYE: Record<string, string> = {
  Fogo: '#e85a1a', Água: '#2a7ad8', Planta: '#2f8a3a', Elétrico: '#d49a0b',
  Rocha: '#8a6a3a', Terra: '#9a5a2a', Gelo: '#3a9ad8', Psíquico: '#b03ab0',
  Venenoso: '#8a3ac8', Inseto: '#5a9a2a', Voador: '#3a8aba', Normal: '#7a5a3a',
  Lutador: '#c83a2a', Fantasma: '#7a4ac8', Dragão: '#d83a3a', Metálico: '#4a7a9a',
  Fada: '#e85a9a', Sombrio: '#c8a83a', Cósmico: '#6a4ae8',
};
const TYPE_ELEM: Record<string, string> = {
  Fogo: '#f97316', Água: '#38bdf8', Planta: '#4ade80', Elétrico: '#facc15', Gelo: '#a5f3fc',
  Psíquico: '#e879f9', Venenoso: '#a855f7', Fantasma: '#8b5cf6', Dragão: '#6366f1', Metálico: '#94a3b8',
  Fada: '#f9a8d4', Sombrio: '#6b5b8b', Cósmico: '#818cf8', Rocha: '#a8a29e', Terra: '#c08a4a',
  Inseto: '#a3e635', Voador: '#bae6fd', Normal: '#e7d7b8', Lutador: '#ef4444',
};

function hash(n: number): number { let x = (n * 2654435761) >>> 0; x ^= x >> 15; x = Math.imul(x, 2246822519) >>> 0; return x / 4294967295; }
function seeded(id: number): () => number { let s = (id * 7919 + 13) & 0x7fffffff; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }

function colorsFor(fam: Family, id: number): Colors {
  const def = getKiboMon(id);
  const root = getKiboMon(fam.ids[0]);
  const [c1, c2, c3] = fam.col ?? root.palette;
  const main = mkRamp(fam.col ? c1 : tame(c1));
  const sec = mkRamp(fam.col ? c2 : tame(c2, 25, 70, 30, 55));
  const acc = mkRamp(fam.col ? c3 : tame(c3, 40, 85, 50, 72));
  const belly = mkRamp(mixHex(main[0], '#fff4dc', 0.6));
  const elemHex = TYPE_ELEM[def.types[0]] || '#e7d7b8';
  return {
    main, sec, acc, belly, elemHex,
    elem: mkRamp(elemHex),
    inner: mkRamp('#f7a1b8'),
    horn: mkRamp('#efe2b8'),
    dark: mkRamp(mixHex(sec[3], '#2a1f3a', 0.35)),
  };
}

/** Descrição de arte da criatura: arquétipo, inspiração e parâmetros. */
export function animalOf(id: number) {
  const { fam, idx } = familyOf(id);
  return { arch: fam.arch, ref: fam.ref, stage: idx + 1, params: { ...(fam.p ?? {}), ...(fam.per?.[idx] ?? {}) } };
}

type View = 'front' | 'back' | 'icon' | 'world';

/** Grade de pixels finalizada (cores ou null) de uma criatura numa vista. */
function drawCreature(id: number, view: View): { px: (string | null)[]; W: number; shadow: { cx: number; cy: number; rx: number } | null } {
  const def = getKiboMon(id);
  const { fam, idx } = familyOf(id);
  const legend = !!(def.legendary || def.mythical);
  // estágio visual: posição na linha evolutiva (mais confiável que o dado)
  const n = fam.ids.length;
  const stage = legend ? 3 : n === 1 ? Math.max(1, def.stage) : n === 2 ? (idx === 0 ? 1 : 3) : idx + 1;
  const st = stage === 1 ? 0 : stage === 2 ? 0.5 : 1;
  const big = (stage === 3 || legend) && view !== 'world' && view !== 'icon';
  const W = view === 'world' ? 16 : big ? 40 : 32;
  const g = new Grid(W);
  let k: number;
  if (view === 'world') k = 0.47;
  else if (view === 'icon') k = stage === 1 ? 0.88 : stage === 2 ? 0.94 : 0.98;
  else k = big ? (legend ? 1.24 : 1.18) : stage === 1 ? 0.84 : 0.97;
  const ground = view === 'world' ? W - 1 : view === 'icon' ? W - 1 : W - 2;
  g.frame(k, W / 2, ground);
  const ctx: Ctx = {
    g, back: view === 'back', stage, st, legend,
    c: colorsFor(fam, id),
    iris: TYPE_EYE[def.types[0]] || '#4a3a6a',
    p: { ...(fam.p ?? {}), ...(fam.per?.[idx] ?? {}) },
    rnd: seeded(fam.ids[0]),
    id,
  };
  const fn = ARCHETYPES[fam.arch] ?? ARCHETYPES.quad;
  fn(ctx);
  const px = g.finish();
  // sem sombra própria: a batalha já desenha a plataforma sob o bicho
  const shadow = null;
  return { px, W, shadow };
}

/** Recorta e centraliza na horizontal (ícones e mundo usam a área toda). */
function render(id: number, view: View, size: number): string {
  const { px, W, shadow } = drawCreature(id, view);
  const native = toCanvas(px, W, W, shadow);
  const scale = Math.max(1, Math.floor(size / W));
  return (scale === 1 ? native : scaleCanvas(native, scale)).toDataURL('image/png');
}

export function makeSprite(id: number, view: 'front' | 'back' | 'icon' = 'front', size = 96): string {
  // ícone: imagem nativa 32x32 (1:1 nas listas de 32 px, nítida em telas 2x)
  if (view === 'icon') return render(id, 'icon', size >= 64 ? 64 : 32);
  return render(id, view, size);
}

const cache = new Map<string, string>();
export function sprite(id: number, view: 'front' | 'back' | 'icon' = 'front'): string {
  const k = `${id}-${view}`;
  let v = cache.get(k);
  if (!v) { v = makeSprite(id, view, view === 'icon' ? 32 : 120); cache.set(k, v); }
  return v;
}

/**
 * Versão do bicho para andar no mapa: grade nativa de 16x16 desenhada para
 * ser lida em 12 a 16 px (o desenho de batalha reduzido perde o contorno).
 */
export function worldSprite(id: number): string {
  const k = `${id}-world`;
  let v = cache.get(k);
  if (!v) { v = render(id, 'world', 16); cache.set(k, v); }
  return v;
}

// ===========================================================================
// Treinadores e jogador: grade 16x16 (o mapa desenha em 16 px; 96 = 16 x 6).
// ===========================================================================
// Personagens: desenho à mão numa grade 16x16, com rampa por material.
function person(build: (g: Grid) => void, size: number): string {
  const g = new Grid(16);
  g.frame(1, 16, 30); // X(x)=x, Y(y)=y
  build(g);
  const px = g.finish();
  const native = toCanvas(px, 16, 16, null);
  return scaleCanvas(native, Math.max(1, Math.round(size / 16))).toDataURL('image/png');
}

// H cabelo, S pele, E olho, w brilho do olho, b bochecha, m boca, C roupa, L detalhe claro da roupa,
// D detalhe escuro, P calça, B sapato, A acessório (boné/laço)
const BODY: string[] = [
  '................',
  '................',
  '................',
  '................',
  '................',
  '...SSSSSSSSSS...',
  '...SSwSSSSwSS...',
  '...SSESSSSESS...',
  '...SbSSSSSSbS...',
  '....SSSSSSSS....',
  '...CCCLLLLCCC...',
  '..SCCCCCCCCCCS..',
  '..SCCCCCCCCCCS..',
  '....PPPPPPPP....',
  '....PPP..PPP....',
  '....BBB..BBB....',
];
const HAIR: string[][] = [
  // 0 espetado
  ['....H.HH.H......', '...HHHHHHHHH....', '..HHHHHHHHHHH...', '..HHHHHHHHHHHH..', '..HHHHHHHHHHHH..', '..HH........HH..', '..H..........H..'],
  // 1 liso curto
  ['................', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHHHHHHHHHHH..', '..HHHHHHHHHHHH..', '..HHH......HHH..', '..H..........H..'],
  // 2 maria chiquinha
  ['................', '.HH.HHHHHHHH.HH.', 'HHHHHHHHHHHHHHHH', 'HHHHHHHHHHHHHHHH', '.HHHHHHHHHHHHHH.', '..HH........HH..', '..H..........H..'],
  // 3 rabo de cavalo
  ['................', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHHHHHHHHHHHH.', '..HHHHHHHHHHHHHH', '..HH.......HHHHH', '..H.........HHH.', '............HH..', '.............H..'],
  // 4 cacheado fofo
  ['...HH.HH.HH.....', '..HHHHHHHHHHHH..', '.HHHHHHHHHHHHHH.', '.HHHHHHHHHHHHHH.', '.HHHHHHHHHHHHHH.', '.HHH........HHH.', '.HH..........HH.', '.HH..........HH.', '..H..........H..'],
  // 5 moicano
  ['......HHHH......', '......HHHH......', '....HHHHHHHH....', '..HHHHHHHHHHHH..', '..HHHHHHHHHHHH..', '..H..........H..', '................'],
  // 6 tranças
  ['................', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHHHHHHHHHHH..', '..HHHHHHHHHHHH..', '..HHH......HHH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '..HH........HH..', '...H........H...'],
];

function personMap(skin: Ramp, hair: Ramp, cloth: Ramp, pants: Ramp, shoes: Ramp, eye: string): Record<string, { r: Ramp; g: string; tone?: number }> {
  const eyeR = mkRamp(eye);
  return {
    H: { r: hair, g: 'hair' }, S: { r: skin, g: 'skin' },
    E: { r: [eyeR[3], eyeR[3], eyeR[3], eyeR[3], eyeR[3]], g: 'eye', tone: 2 },
    w: { r: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], g: 'eyew', tone: 2 },
    b: { r: mkRamp('#ff9fb8'), g: 'blush', tone: 1 },
    m: { r: mkRamp('#e08a7a'), g: 'mouth', tone: 3 },
    C: { r: cloth, g: 'cloth' }, L: { r: cloth, g: 'clothL', tone: 1 }, D: { r: cloth, g: 'clothD', tone: 4 },
    P: { r: pants, g: 'pants' }, B: { r: shoes, g: 'shoes' },
  };
}

/** Pinta o corpo e o cabelo; o cabelo cobre a parte de cima da cabeça. */
function drawPerson(g: Grid, body: string[], hair: string[], map: Record<string, { r: Ramp; g: string; tone?: number }>) {
  // cabelo atrás (as pontas que descem pelos lados entram antes do rosto)
  const merged = body.map((row, y) => {
    const h = hair[y] ?? '';
    let out = '';
    for (let x = 0; x < 16; x++) {
      const hc = h[x] ?? '.';
      out += hc === 'H' && (row[x] === '.' || row[x] === 'S' || row[x] === 'w' || row[x] === 'E' || row[x] === 'b') && y <= 6 ? 'H' : hc === 'H' && row[x] === '.' ? 'H' : row[x];
    }
    return out;
  });
  g.stamp(0, 0, merged, map);
}

/** Treinador/NPC com contorno, rampa e boné colorido. */
export function makeTrainerSprite(color: string, size = 96): string {
  return person((g) => {
    const cloth = mkRamp(color);
    const map = personMap(mkRamp('#f2c89b'), mkRamp('#4a3226'), cloth, mkRamp('#3b4a6b'), mkRamp('#3a2a3a'), '#2b2340');
    map.A = { r: cloth, g: 'cap' }; map.V = { r: cloth, g: 'visor', tone: 3 };
    const cap = ['................', '................', '.....AAAAAA.....', '....AAAAAAAA....', '...AAAAAAAAAA...', '...HVVVVVVVVVV..', '...H........H...'];
    drawPerson(g, BODY, cap.map((r) => r.replace(/A|V/g, 'H')), map);
    // repinta o boné por cima do cabelo
    g.stamp(0, 0, cap.map((r) => r.replace(/H/g, '.')), map);
    g.solid(7, 2, cloth[0]); g.solid(8, 2, cloth[1]);
  }, size);
}

// Sprite do jogador criado na tela de criação de personagem (Espelho do Treinador).
const playerCache = new Map<string, string>();
export function makePlayerSprite(a: Appearance, size = 96): string {
  const key = JSON.stringify(a) + '-' + size;
  const hit = playerCache.get(key);
  if (hit) return hit;
  const url = person((g) => {
    const skin = mkRamp(a.skin);
    const hair = mkRamp(a.hairColor);
    const cloth = mkRamp(a.outfitColor);
    const pants = a.outfit === 2 ? cloth : mkRamp(a.gender === 'menina' && a.outfit === 1 ? shade(a.outfitColor, -18) : '#334155');
    const map = personMap(skin, hair, cloth, pants, mkRamp('#2a2238'), a.eyeColor);
    const body = BODY.slice();
    // variações de roupa
    if (a.outfit === 1) body[10] = '...CCCDDDDCCC...';
    if (a.outfit === 3) { body[11] = '..SCCLLLLLLCCS..'; }
    if (a.outfit === 4) { body[10] = '...DCCLLLLCCD...'; body[11] = '..SDCCCCCCCCDS..'; body[12] = '..SDCCCCCCCCDS..'; }
    if (a.outfit === 5) { body[10] = '...CCCWWWWCCC...'; body[11] = '..SCCCWWWWCCCS..'; body[12] = '..SCCCWWWWCCCS..'; map.W = { r: mkRamp('#f1f5f9'), g: 'shirt' }; }
    if (a.gender === 'menina' && a.outfit !== 2) { body[13] = '...PPPPPPPPPP...'; body[14] = '....SS....SS....'; map.P = { r: mkRamp(a.outfitColor), g: 'skirt' }; }
    drawPerson(g, body, HAIR[a.hairStyle] ?? HAIR[1], map);
    if (a.gender === 'menina') { g.stamp(11, 0, ['AA.', 'AAA', '.A.'], { A: { r: mkRamp('#ec4899'), g: 'bow' } }); }
  }, size);
  playerCache.set(key, url);
  return url;
}

export function kiboOrbeSprite(size = 96): string {
  // orbe em pixel art 24x24 com rampa e brilho
  const g = new Grid(24);
  g.frame(1, 16, 30); // coordenadas diretas da grade
  const top = mkRamp('#84cc16'), bot = mkRamp('#f1f5f9');
  g.group(); g.ellipse(12, 12, 10.5, 10.5, top, { gloss: true });
  g.ellipse(12, 17, 12, 6, bot, { paint: true });
  g.poly([[0, 11], [24, 11], [24, 13.4], [0, 13.4]], mkRamp('#334155'), { paint: true, tone: 3 });
  g.group(); g.ellipse(12, 12.2, 3.6, 3.6, mkRamp('#334155'));
  g.group(); g.ellipse(12, 12.2, 2.3, 2.3, mkRamp('#ffffff'), { gloss: true });
  for (const [x, y] of [[6, 5], [7, 5], [6, 6], [5, 7]]) g.solid(x, y, '#f7fee7');
  const px = g.finish();
  const native = toCanvas(px, 24, 24, null);
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  const s = Math.max(1, Math.floor(size / 24));
  ctx.drawImage(native, Math.floor((size - 24 * s) / 2), Math.floor((size - 24 * s) / 2), 24 * s, 24 * s);
  return c.toDataURL('image/png');
}

void hash; void OUTLINE;
