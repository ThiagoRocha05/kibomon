// Núcleo do gerador de sprites das criaturas.
// Grade de pixels com "partes" (cada forma é uma parte com grupo e rampa de
// 5 tons). Sombreamento por normal (luz de cima-esquerda), linhas internas
// seletivas entre peças sobrepostas e contorno externo seletivo:
// mais claro no lado iluminado, quase preto no lado da sombra.
// As formas são descritas num espaço de desenho 32x32 (centro x=16, chão y=30)
// e uma transformação (escala por estágio) leva para a grade real.
import { hexToHsl, hsl, mixHex, OUTLINE } from '../palette';

export type Ramp = [string, string, string, string, string];

/** Rampa de 5 tons com deslocamento de matiz: luz puxa para o amarelo, sombra para o azul/roxo. */
export function mkRamp(hex: string, opt: { sat?: number; lit?: number } = {}): Ramp {
  let [h, s, l] = hexToHsl(hex);
  if (opt.sat !== undefined) s = opt.sat;
  if (opt.lit !== undefined) l = opt.lit;
  const toward = (a: number, t: number, amt: number) => { const d = ((t - a + 540) % 360) - 180; return a + Math.sign(d) * Math.min(amt, Math.abs(d)); };
  const rows: [number, number, number][] = [
    [toward(h, 55, 14), s - 14, Math.min(95, l + 25)],
    [toward(h, 55, 7), s - 4, Math.min(90, l + 12)],
    [h, s, l],
    [toward(h, 260, 14), s + 6, l - 14],
    [toward(h, 260, 24), Math.max(20, s - 4), Math.max(8, l - 29)],
  ];
  return rows.map(([H, S, L]) => toHex(hsl(H, S, L))) as Ramp;
}

/** Converte "hsl(h,s%,l%)" para #rrggbb (para poder misturar cores depois). */
export function toHex(c: string): string {
  if (c.startsWith('#')) return c;
  const m = c.match(/hsl\(([-\d.]+),([-\d.]+)%,([-\d.]+)%\)/);
  if (!m) return '#000000';
  const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100;
  const f = (n: number) => { const k = (n + h * 12) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

/** Ajusta uma cor de dado (às vezes neon ou quase preta) para uma faixa agradável. */
export function tame(hex: string, minS = 28, maxS = 78, minL = 36, maxL = 66): string {
  const [h, s, l] = hexToHsl(hex);
  return toHex(hsl(h, Math.max(minS, Math.min(maxS, s)), Math.max(minL, Math.min(maxL, l))));
}

export const WHITE: Ramp = ['#ffffff', '#ffffff', '#f4f1ff', '#cfc8e6', '#8f86ad'];
export const INK = '#1c1428';

interface Part { group: number; lines: boolean; bevel: boolean; fixed: boolean }

export type Shade = 'round' | 'flat' | 'bevel';
export interface ShapeOpt { erase?: boolean; shade?: Shade; tone?: number; paint?: boolean; part?: number; group?: number; lines?: boolean; gloss?: boolean; rot?: number; light?: number }

const LX = -0.45, LY = -0.66, LZ = 0.6;
const LN = Math.hypot(LX, LY, LZ);
const lx = LX / LN, ly = LY / LN, lz = LZ / LN;

export class Grid {
  readonly W: number; readonly H: number;
  ramp: (Ramp | null)[]; tone: Int8Array; part: Int16Array;
  parts: Part[] = [];
  /** Transformação do espaço de desenho para a grade. */
  k = 1; ox = 16; oy = 30;
  flip = false;
  groupSeq = 0;
  curGroup = 0;
  constructor(W: number, H = W) {
    this.W = W; this.H = H;
    this.ramp = new Array(W * H).fill(null);
    this.tone = new Int8Array(W * H);
    this.part = new Int16Array(W * H).fill(-1);
  }
  /** Define a escala e onde ficam o centro e o chão na grade real. */
  frame(k: number, ox: number, oy: number) { this.k = k; this.ox = ox; this.oy = oy; }
  X(x: number) { const d = (x - 16) * this.k; return this.ox + (this.flip ? -d : d); }
  Y(y: number) { return this.oy + (y - 30) * this.k; }
  R(r: number) { return r * this.k; }
  /** Nova peça com grupo próprio (gera linha interna onde encosta em outras). */
  group(): number { this.curGroup = ++this.groupSeq; return this.curGroup; }
  private newPart(o: ShapeOpt): number {
    if (o.part !== undefined) return o.part;
    this.parts.push({ group: o.group ?? this.curGroup, lines: o.lines ?? true, bevel: o.shade === 'bevel', fixed: false });
    return this.parts.length - 1;
  }
  private put(x: number, y: number, r: Ramp, t: number, pid: number, paint: boolean) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    const i = y * this.W + x;
    if (pid === -2) { this.ramp[i] = null; this.part[i] = -1; return; }
    if (paint) { if (this.part[i] < 0 || this.parts[this.part[i]].fixed) return; this.ramp[i] = r; if (t >= 0) this.tone[i] = t; return; }
    this.ramp[i] = r; this.tone[i] = t < 0 ? 2 : t; this.part[i] = pid;
  }
  filled(x: number, y: number) { return x >= 0 && y >= 0 && x < this.W && y < this.H && this.part[y * this.W + x] >= 0; }
  private toneFor(nx: number, ny: number, o: ShapeOpt) {
    if (o.tone !== undefined) return o.tone;
    if (o.shade === 'flat' || o.shade === 'bevel') return 2;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const I = nx * lx + ny * ly + nz * lz + (o.light ?? 0);
    if (o.gloss && I > 0.93) return 0;
    if (I > 0.66) return 1;
    if (I > 0.12) return 2;
    return 3;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, r: Ramp, o: ShapeOpt = {}) {
    const X = this.X(cx), Y = this.Y(cy), RX = Math.max(0.5, this.R(rx)), RY = Math.max(0.5, this.R(ry));
    const rot = (o.rot ?? 0) * (this.flip ? -1 : 1);
    const ca = Math.cos(rot), sa = Math.sin(rot);
    const pid = o.erase ? -2 : o.paint ? -1 : this.newPart(o);
    const ext = Math.max(RX, RY) + 1;
    let any = false;
    for (let y = Math.floor(Y - ext); y <= Math.ceil(Y + ext); y++)
      for (let x = Math.floor(X - ext); x <= Math.ceil(X + ext); x++) {
        const px = x + 0.5 - X, py = y + 0.5 - Y;
        const u = (px * ca + py * sa) / RX, v = (-px * sa + py * ca) / RY;
        const d = u * u + v * v;
        if (d <= 1) {
          any = true;
          // normal de volta ao espaço da tela
          const nx = u * ca - v * sa, ny = u * sa + v * ca;
          this.put(x, y, r, o.paint && o.tone === undefined && !o.shade ? -1 : this.toneFor(nx, ny, o), pid, !!o.paint);
        }
      }
    if (!any && !o.erase) this.put(Math.floor(X), Math.floor(Y), r, this.toneFor(0, 0, o), pid, !!o.paint);
  }

  /** Membro afunilado: segmento de (x0,y0) raio r0 até (x1,y1) raio r1. */
  capsule(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, r: Ramp, o: ShapeOpt = {}) {
    const pid = o.paint ? -1 : this.newPart(o);
    this.capsuleInto(pid, x0, y0, r0, x1, y1, r1, r, o);
  }
  private capsuleInto(pid: number, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, r: Ramp, o: ShapeOpt) {
    const ax = this.X(x0), ay = this.Y(y0), bx = this.X(x1), by = this.Y(y1);
    const ra = Math.max(0.5, this.R(r0)), rb = Math.max(0.5, this.R(r1));
    const ext = Math.max(ra, rb) + 1;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6;
    for (let y = Math.floor(Math.min(ay, by) - ext); y <= Math.ceil(Math.max(ay, by) + ext); y++)
      for (let x = Math.floor(Math.min(ax, bx) - ext); x <= Math.ceil(Math.max(ax, bx) + ext); x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
        const qx = ax + dx * t, qy = ay + dy * t, rr = ra + (rb - ra) * t;
        const ddx = px - qx, ddy = py - qy, d = Math.hypot(ddx, ddy);
        if (d <= rr) this.put(x, y, r, o.paint && o.tone === undefined && !o.shade ? -1 : this.toneFor(ddx / rr * 0.95, ddy / rr * 0.95, o), pid, !!o.paint);
      }
  }
  /** Corrente de cápsulas (rabo, pescoço, cobra). pts: [x,y,raio][] */
  chain(pts: [number, number, number][], r: Ramp, o: ShapeOpt = {}) {
    const pid = o.paint ? -1 : this.newPart(o);
    for (let i = 0; i < pts.length - 1; i++) this.capsuleInto(pid, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2], r, o);
  }

  poly(pts: [number, number][], r: Ramp, o: ShapeOpt = {}) {
    const P = pts.map(([x, y]) => [this.X(x), this.Y(y)] as [number, number]);
    const pid = o.paint ? -1 : this.newPart({ shade: 'bevel', ...o });
    const minX = Math.floor(Math.min(...P.map((p) => p[0]))), maxX = Math.ceil(Math.max(...P.map((p) => p[0])));
    const minY = Math.floor(Math.min(...P.map((p) => p[1]))), maxY = Math.ceil(Math.max(...P.map((p) => p[1])));
    let any = false;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5;
      let ins = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i], [xj, yj] = P[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ins = !ins;
      }
      if (ins) { any = true; this.put(x, y, r, o.tone ?? (o.paint ? -1 : 2), pid, !!o.paint); }
    }
    if (!any && !o.paint) { const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; this.put(Math.floor(cx), Math.floor(cy), r, o.tone ?? 2, pid, false); }
  }
  tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, r: Ramp, o: ShapeOpt = {}) { this.poly([[x1, y1], [x2, y2], [x3, y3]], r, o); }

  /** Pixel solto em coordenada de grade real (para olhos, brilhos, detalhes). */
  dot(gx: number, gy: number, r: Ramp, t: number, paint = false) {
    if (paint) { this.put(gx, gy, r, t, -1, true); return; }
    this.parts.push({ group: this.curGroup, lines: false, bevel: false, fixed: true });
    this.put(gx, gy, r, t, this.parts.length - 1, false);
  }
  /** Pixel fixo de cor sólida (não recebe sombra nem linha). */
  solid(gx: number, gy: number, color: string) { this.dot(gx, gy, [color, color, color, color, color], 2); }
  /** Linha de 1px em coordenadas de desenho, só pintando sobre o que já existe. */
  line(x0: number, y0: number, x1: number, y1: number, r: Ramp, t: number, paintOnly = true) {
    const ax = this.X(x0), ay = this.Y(y0), bx = this.X(x1), by = this.Y(y1);
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
    for (let i = 0; i <= n; i++) {
      const gx = Math.floor(ax + (bx - ax) * i / n), gy = Math.floor(ay + (by - ay) * i / n);
      if (paintOnly) this.put(gx, gy, r, t, -1, true); else this.dot(gx, gy, r, t);
    }
  }
  /**
   * Carimba um desenho feito à mão (linhas de caracteres) em coordenadas de grade.
   * Cada caractere aponta para uma rampa e um grupo; grupos viram peças com
   * sombreamento de chanfro. tone fixo deixa o pixel sem sombra (olhos, brilhos).
   */
  stamp(x0: number, y0: number, rows: string[], map: Record<string, { r: Ramp; g: string; tone?: number }>) {
    const pids = new Map<string, number>();
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c]; const m = map[ch]; if (!m) continue;
      let pid = pids.get(m.g);
      if (pid === undefined) {
        const fixed = m.tone !== undefined;
        this.parts.push({ group: ++this.groupSeq, lines: !fixed, bevel: !fixed, fixed });
        pid = this.parts.length - 1; pids.set(m.g, pid);
      }
      this.put(x0 + c, y0 + r, m.r, m.tone ?? 2, pid, false);
    }
  }
  gx(x: number) { return Math.floor(this.X(x)); }
  gy(y: number) { return Math.floor(this.Y(y)); }

  /** Sombreamento por chanfro, linhas internas e contorno seletivo. */
  finish(): (string | null)[] {
    const { W, H } = this;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : this.part[y * W + x]);
    // chanfro para polígonos: borda de cima-esquerda clara, de baixo-direita escura
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = at(x, y); if (p < 0 || !this.parts[p].bevel) continue;
      const i = y * W + x; if (this.tone[i] !== 2) continue;
      const g = this.parts[p].group;
      const same = (xx: number, yy: number) => { const q = at(xx, yy); return q >= 0 && this.parts[q].group === g; };
      if (!same(x, y - 1) || !same(x - 1, y)) this.tone[i] = 1;
      else if (!same(x, y + 1) || !same(x + 1, y)) this.tone[i] = 3;
    }
    // linhas internas: a peça da frente desenha seu contorno sobre a de trás
    const line = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = at(x, y); if (p < 0) continue;
      const P = this.parts[p];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = at(x + dx, y + dy); if (q < 0 || q <= p) continue;
        const Q = this.parts[q];
        if (Q.group !== P.group && P.lines && !P.fixed && !Q.fixed) line[y * W + x] = 1;
      }
    }
    const out: (string | null)[] = new Array(W * H).fill(null);
    for (let i = 0; i < W * H; i++) {
      const r = this.ramp[i]; if (!r) continue;
      out[i] = line[i] ? mixHex(r[4], r[3], 0.25) : r[Math.max(0, Math.min(4, this.tone[i]))];
    }
    // contorno externo seletivo
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (at(x, y) >= 0) continue;
      let best: Ramp | null = null; let lit = false;
      for (const [dx, dy, l] of [[1, 0, true], [0, 1, true], [-1, 0, false], [0, -1, false]] as [number, number, boolean][]) {
        const q = at(x + dx, y + dy);
        if (q >= 0) { const r = this.ramp[(y + dy) * W + x + dx]!; if (!best || !l) { best = r; lit = l; } }
      }
      if (best) out[y * W + x] = lit ? mixHex(best[4], OUTLINE, 0.45) : mixHex(best[4], OUTLINE, 0.8);
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Olhos e bocas: padrões de pixel fixos, independentes da escala, para o rosto
// sempre ler bem (olho grande = fofo; olho estreito = imponente).
// ---------------------------------------------------------------------------
// k contorno, w branco, i íris, d íris escura, p pupila, h brilho, l pálpebra (cor do corpo)
const EYES: Record<string, string[]> = {
  cute: ['.kk.', 'khik', 'kiik', 'kddk', '.kk.'],
  cuteS: ['kk.', 'hik', 'kdk', '.k.'],
  round: ['.kk.', 'kwhk', 'kwik', 'kidk', '.kk.'],
  fierce: ['kkk.', 'lkhk', 'kiik', 'kddk', '.kk.'],
  fierceS: ['kkk', 'khk', 'kdk'],
  bead: ['kk', 'hk'],
  tiny: ['k'],
  sleepy: ['....', 'kkkk', 'kiik', '.kk.'],
  closed: ['....', 'k..k', '.kk.'],
  happy: ['.kk.', 'k..k'],
  glow: ['.hh.', 'hwwh', 'hwwh', '.hh.'],
  bigL: ['.kkk.', 'khhik', 'khiik', 'kiidk', 'kdddk', '.kkk.'],
  led: ['hhh', 'hwh', 'hhh'],
  hollow: ['.kk.', 'kkkk', 'kkhk', 'kkkk', '.kk.'],
};

export function eye(g: Grid, gx: number, gy: number, kind: keyof typeof EYES | string, iris: string, mirror: boolean, lid?: Ramp) {
  const pat = EYES[kind] || EYES.cute;
  const ir = mkRamp(iris);
  const w = pat[0].length;
  for (let r = 0; r < pat.length; r++) for (let c = 0; c < w; c++) {
    const ch = pat[r][mirror ? w - 1 - c : c];
    if (ch === '.') continue;
    const x = gx + c, y = gy + r;
    if (ch === 'k') g.solid(x, y, INK);
    else if (ch === 'w') g.solid(x, y, '#ffffff');
    else if (ch === 'h') g.solid(x, y, kind === 'glow' || kind === 'led' ? ir[0] : '#ffffff');
    else if (ch === 'i') g.solid(x, y, ir[1]);
    else if (ch === 'd') g.solid(x, y, ir[3]);
    else if (ch === 'p') g.solid(x, y, INK);
    else if (ch === 'l' && lid) g.solid(x, y, lid[3]);
  }
}
export function eyeSize(kind: string): [number, number] { const p = EYES[kind] || EYES.cute; return [p[0].length, p.length]; }

/** Par de olhos centrado em x=16 (espaço de desenho), separados por `gap` pixels de grade. */
export function eyes(g: Grid, cy: number, gap: number, kind: string, iris: string, lid?: Ramp, cx = 16) {
  const [w] = eyeSize(kind);
  const mid = g.X(cx);
  const y = Math.round(g.Y(cy));
  const left = Math.round(mid - gap / 2 - w);
  const right = Math.round(mid + gap / 2);
  eye(g, left, y, kind, iris, false, lid);
  eye(g, right, y, kind, iris, true, lid);
  return { left, right, y, w };
}

export function blush(g: Grid, gx: number, gy: number, w = 2) {
  for (let i = 0; i < w; i++) g.dot(gx + i, gy, ['#ffb3c7', '#ff9fb8', '#ff8aa8', '#e86a8c', '#a83a5c'], 2, true);
}

/** Bocas pequenas. */
export function mouth(g: Grid, cx: number, cy: number, kind: 'w' | 'smile' | 'open' | 'fang' | 'line' | 'o' | 'grin' | 'frown') {
  const x = Math.round(g.X(cx)), y = Math.round(g.Y(cy));
  const D = '#5a1830', T = '#ff7a9a';
  const S = (dx: number, dy: number, c: string) => g.solid(x + dx, y + dy, c);
  if (kind === 'w') { S(-2, 0, D); S(-1, 1, D); S(0, 0, D); S(1, 1, D); S(2, 0, D); }
  else if (kind === 'smile') { S(-2, 0, D); S(-1, 1, D); S(0, 1, D); S(1, 0, D); }
  else if (kind === 'open') { S(-1, 0, D); S(0, 0, D); S(1, 0, D); S(-1, 1, D); S(0, 1, T); S(1, 1, D); S(0, 2, D); }
  else if (kind === 'fang') { S(-2, 0, D); S(-1, 0, D); S(0, 0, D); S(1, 0, D); S(2, 0, D); S(-1, 1, '#ffffff'); S(1, 1, '#ffffff'); S(0, 1, D); }
  else if (kind === 'grin') { S(-2, 0, D); S(-1, 0, D); S(0, 0, D); S(1, 0, D); S(2, 0, D); S(-1, 1, D); S(0, 1, T); S(1, 1, D); S(-2, -1, D); S(2, -1, D); }
  else if (kind === 'line') { S(-1, 0, D); S(0, 0, D); }
  else if (kind === 'frown') { S(-1, 0, D); S(0, 0, D); S(-2, 1, D); S(1, 1, D); }
  else if (kind === 'o') { S(0, 0, D); S(-1, 0, D); S(0, 1, D); S(-1, 1, D); }
}

/** Converte a grade finalizada num canvas nativo (1 px por célula) com sombra no chão. */
export function toCanvas(px: (string | null)[], W: number, H: number, shadow: { cx: number; cy: number; rx: number } | null): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const d = img.data;
  if (shadow) {
    const ry = Math.max(1, shadow.rx * 0.28);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5 - shadow.cx) / shadow.rx, v = (y + 0.5 - shadow.cy) / ry;
      if (u * u + v * v <= 1) { const i = (y * W + x) * 4; d[i] = 22; d[i + 1] = 12; d[i + 2] = 40; d[i + 3] = 70; }
    }
  }
  for (let i = 0; i < W * H; i++) {
    const col = px[i]; if (!col) continue;
    const n = parseInt(col.slice(1), 16);
    d[i * 4] = (n >> 16) & 255; d[i * 4 + 1] = (n >> 8) & 255; d[i * 4 + 2] = n & 255; d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function scaleCanvas(src: HTMLCanvasElement, scale: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = src.width * scale; c.height = src.height * scale;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export { mixHex };
