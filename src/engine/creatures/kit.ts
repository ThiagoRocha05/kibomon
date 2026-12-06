// Contexto de desenho compartilhado pelos arquétipos e atalhos de rosto.
import { Grid, Ramp, eyes, blush, mouth, mkRamp, eyeSize } from './core';

export interface Colors {
  main: Ramp; sec: Ramp; acc: Ramp; belly: Ramp; elem: Ramp; inner: Ramp; horn: Ramp; dark: Ramp;
  elemHex: string;
}

export interface Ctx {
  g: Grid;
  back: boolean;
  stage: number;     // 1, 2 ou 3
  st: number;        // crescimento 0 (filhote) .. 1 (forma final)
  legend: boolean;
  c: Colors;
  iris: string;
  p: Record<string, any>;  // parâmetros do arquétipo vindos da família
  rnd: () => number;
  id: number;
}

export type Draw = (x: Ctx) => void;

/** Executa fn para os dois lados (s = -1 esquerda, +1 direita), espelhando em x=16. */
export function sym(fn: (s: number) => void) { fn(-1); fn(1); }
export const sx = (s: number, dx: number) => 16 + s * dx;

/** Escolhe o tamanho do padrão de olho pela escala atual. */
export function eyeKind(x: Ctx, want: string): string {
  const k = x.g.k;
  if (k < 0.6) return want === 'led' || want === 'glow' ? 'tiny' : want === 'closed' || want === 'happy' ? 'tiny' : 'bead';
  if (want === 'cute') return k < 0.82 ? 'cuteS' : k < 1.12 ? 'cute' : 'bigL';
  if (want === 'fierce') return k < 0.82 ? 'fierceS' : 'fierce';
  if (want === 'round') return k < 0.82 ? 'cuteS' : 'round';
  return want;
}

/** Olhos + bochechas + boca num rosto centrado em (cx, cy). gap em unidades de desenho. */
export function face(x: Ctx, cy: number, gap: number, opt: { kind?: string; mouth?: Parameters<typeof mouth>[3] | 'none'; mouthY?: number; blush?: boolean; cx?: number; lid?: Ramp } = {}) {
  if (x.back) return;
  const g = x.g;
  const want = opt.kind ?? (x.st >= 1 ? 'fierce' : 'cute');
  const kind = eyeKind(x, want);
  const e = eyes(g, cy, Math.max(1, Math.round(gap * g.k)), kind, x.iris, opt.lid ?? x.c.main, opt.cx ?? 16);
  if (opt.blush !== false && g.k >= 0.6) {
    const by = e.y + eyeSize(kind)[1];
    blush(g, e.left - 1, by, 2); blush(g, e.right + e.w - 1, by, 2);
  }
  const m = opt.mouth ?? 'smile';
  if (m !== 'none' && g.k >= 0.6) mouth(g, opt.cx ?? 16, opt.mouthY ?? cy + 4.2, m);
}

export const ramp = mkRamp;
