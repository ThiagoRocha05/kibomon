// Mundo 2D em Canvas, visão de cima como nos RPGs de DS, desenhado em
// resolução baixa (tile = 16 px) e ampliado em número inteiro, no mesmo
// método do Luzaria: o chão é pintado uma vez por mapa (pixelworld.ts), os
// objetos são sprites prontos e o desenho por profundidade usa a base (pés)
// de cada coisa. Nada de meio pixel, então tudo fica nítido em qualquer tela.
//
// v8: estilo de mundo por mapa (piso, árvores, decoração e clima), grama alta
// que balança com o vento e quando o jogador passa, flores animadas, espuma
// nas margens, sombras de nuvem ou neblina e floresta fechada fora do mapa.
import { worldSprite } from './sprites';
import { buildingFootprint } from '../world/maps';
import { bakeLuz, Tiles, type LuzBaked, type LuzScreen } from './luzworld';
import { heroSheet, npcAppearance, HeroSheet } from './hero';
import { defaultAppearance } from '../data/customization';
import type { Appearance } from '../data/customization';
import { biomeFor, hash2, type Biome } from './palette';
import {
  TS, bakeGround, boulderSprite, buildingSprite, bedSprite, canopyPattern, cloudLayer, decorSprite, drawShadow,
  flowerSprite, foamSprite, grassBiome, grassSprite, hedgeSprite, pcSprite, plantSprite, signSprite, styleFor, styledBiome,
  towerSprite, treeSprite, wallSprite, type DecorKind, type Layer, type WorldStyle,
} from './pixelworld';

export interface MapDef { id: string; name: string; w: number; h: number; rows: string[]; ground: number; waterColor?: number; }
export type Tile = '.' | '#' | 'T' | 'g' | 'w' | 'H' | 'L' | 'C' | 'G' | 'B' | 'F' | 'P' | 'D' | 'E' | 'p' | 's' | 'f' | 'S';

const imgCache = new Map<string, HTMLImageElement>();
function imgFor(url: string): HTMLImageElement {
  let img = imgCache.get(url);
  if (!img) { img = new Image(); img.src = url; imgCache.set(url, img); }
  return img;
}
const patCache = new Map<string, Layer>();
function patternFor(b: Biome, tree: Parameters<typeof canopyPattern>[1]): Layer {
  const k = b.tree + b.treeDark + tree; let v = patCache.get(k);
  if (!v) { v = canopyPattern(b, tree); patCache.set(k, v); }
  return v;
}
/** Roda uma fila de tarefas só nos intervalos ociosos e com o jogador parado, uma por vez. */
export function whenIdle(jobs: Array<() => void>, busy: () => boolean) {
  const ric = (window as unknown as { requestIdleCallback?: (f: (d: { timeRemaining(): number }) => void, o?: { timeout: number }) => void }).requestIdleCallback;
  const step = (d?: { timeRemaining(): number }) => {
    if (!jobs.length) return;
    if (busy() || (d && d.timeRemaining() < 8)) { window.setTimeout(() => schedule(), 250); return; }
    const j = jobs.shift()!; try { j(); } catch { /* ignora */ }
    schedule();
  };
  const schedule = () => { if (ric) ric(step, { timeout: 4000 }); else window.setTimeout(() => step(), 120); };
  window.setTimeout(schedule, 500);
}
function clamp(v: number, a: number, b: number): number { return Math.max(a, Math.min(b, v)); }

interface NpcDraw { x: number; y: number; sheet: HeroSheet; }
interface Particle { x: number; y: number; vx: number; vy: number; size: number; phase: number; }
interface Drawable { sortY: number; draw: () => void; }
interface Decor { x: number; y: number; kind: DecorKind; }
type HedgeMode = 'bush' | 'bed' | 'fence';

export class WorldRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private map: MapDef | null = null;
  private biome: Biome = biomeFor('vila-aurora');
  private gBiome: Biome = biomeFor('vila-aurora');
  private style: WorldStyle = styleFor('vila-aurora');
  private seed = 5;
  /** Tamanho da tela em pixels internos. */
  private vw = 0;
  private vh = 0;
  private cssW = 0; private cssH = 0;
  private scale = 3;
  private ground: Layer | null = null;
  private playerSheet: HeroSheet | null = null;
  private poseDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private poseFrame = 0;
  private followerUrl: string | null = null;
  private npcs: NpcDraw[] = [];
  private px = 5; private py = 5;
  private fx = 5; private fy = 6;
  private bob = 0;
  private camTX = 5.5; private camTY = 5.5;
  private camInit = false;
  private arrow = { x: 0, y: 0, visible: false };
  private clock = 0;
  private lastNow = 0;
  private backdropMode = false;
  private backdropT = 0;
  private particles: Particle[] = [];
  private decor: Decor[] = [];
  private hedge = new Map<number, { mode: HedgeMode; l: boolean; r: boolean }>();
  private rustle = new Map<number, number>();
  private lastTileKey = -1; private lastFollowKey = -1;
  private voidPattern: CanvasPattern | null = null;
  private voidColor = '#1a1424';
  private cloudPattern: CanvasPattern | null = null;
  private fogPattern: CanvasPattern | null = null;
  private static cloudCanvas: Layer | null = null;
  private static fogCanvas: Layer | null = null;

  private actionMark: { x: number; y: number } | null = null;
  setActionMark(m: { x: number; y: number } | null) { this.actionMark = m; }
  /** true enquanto o jogador anda: o trabalho pesado de fundo espera ele parar. */
  busy = false;
  /** Assa (em tempo ocioso e com o jogador parado) o mapa vizinho e as pessoas dele, para a troca não engasgar. */
  prebake(map: MapDef, npcs: { color: string; label: string }[] = []) {
    const jobs: Array<() => void> = [
      () => { const st = styleFor(map.id); bakeLuz(map, styledBiome(biomeFor(map.id), st), st); },
      () => { const st = styleFor(map.id); patternFor(styledBiome(biomeFor(map.id), st), st.tree); },
      ...npcs.map((n) => () => { heroSheet(npcAppearance(n.color, n.label), 1); }),
    ];
    whenIdle(jobs, () => this.busy);
  }
  private luz: { screen: LuzScreen; baked: LuzBaked } | null = null;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.cssW = w; this.cssH = h;
    // tile na tela entre ~32 e ~48 px: escala inteira 2 ou 3 (pixel nítido)
    const target = clamp(Math.floor(Math.min(w / 12, h / 9)), 28, 48);
    this.scale = Math.max(2, Math.round(target / TS));
    this.vw = Math.ceil(w / this.scale); this.vh = Math.ceil(h / this.scale);
    this.canvas.width = this.vw; this.canvas.height = this.vh;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    // padrões ficam presos ao contexto: recria depois de redimensionar
    this.buildPatterns();
  }

  private buildPatterns() {
    if (!this.map) return;
    const ctx = this.ctx;
    const indoor = this.map.id === 'quarto';
    this.voidPattern = indoor ? null : ctx.createPattern(patternFor(this.biome, this.style.tree), 'repeat');
    this.cloudPattern = null; this.fogPattern = null;
    if (!indoor && this.style.clouds) {
      WorldRenderer.cloudCanvas ||= cloudLayer('rgba(18,22,64,0.13)', 0.3);
      this.cloudPattern = ctx.createPattern(WorldRenderer.cloudCanvas, 'repeat');
    }
    if (!indoor && this.style.fog) {
      WorldRenderer.fogCanvas ||= cloudLayer('rgba(255,255,255,0.22)', 0.38);
      this.fogPattern = ctx.createPattern(WorldRenderer.fogCanvas, 'repeat');
    }
  }

  loadMap(map: MapDef, playerId: number | null, followerId: number | null, npcs: { x: number; y: number; color: string; label: string }[], appearance?: Appearance | null) {
    this.backdropMode = false;
    this.map = map;
    this.style = styleFor(map.id);
    this.biome = styledBiome(biomeFor(map.id), this.style);
    this.gBiome = grassBiome(this.biome, this.style);
    this.seed = map.id.length * 13 + 5;
    this.arrow.visible = false;
    try { this.luz = bakeLuz(map, this.biome, this.style); } catch (e) { console.warn('luz bake', e); this.luz = null; }
    // o chão antigo só é pintado se o motor do Luzaria falhar
    this.ground = this.luz ? (this.luz.baked.base as unknown as typeof this.ground) : bakeGround(map, this.biome, this.seed, this.style);
    this.voidColor = map.id === 'quarto' ? '#1a1424' : this.biome.treeDark;
    this.playerSheet = appearance || playerId !== null ? heroSheet(appearance ?? defaultAppearance(), 1) : null;
    this.followerUrl = followerId !== null ? worldSprite(followerId) : null;
    this.npcs = npcs.map((n) => ({ x: n.x, y: n.y, sheet: heroSheet(npcAppearance(n.color, n.label), 1) }));
    this.rustle.clear(); this.lastTileKey = -1; this.lastFollowKey = -1;
    this.planHedges();
    this.planDecor(npcs);
    this.buildPatterns();
    this.spawnParticles();
    this.camTX = map.w / 2; this.camTY = map.h / 2;
    this.camInit = true;
  }

  private at(x: number, y: number): string { return this.map?.rows[y]?.[x] || '.'; }

  /** Cerca 'f': fileira longa vira cerca; curta, canteiro; isolada, arbusto florido. */
  private planHedges() {
    this.hedge.clear();
    const map = this.map!;
    for (let y = 0; y < map.h; y++) {
      let x = 0;
      while (x < map.w) {
        if (this.at(x, y) !== 'f') { x++; continue; }
        let e = x; while (this.at(e + 1, y) === 'f') e++;
        const run = e - x + 1;
        for (let k = x; k <= e; k++) {
          const vert = this.at(k, y - 1) === 'f' || this.at(k, y + 1) === 'f';
          const mode: HedgeMode = run >= 4 ? 'fence' : run >= 2 || vert ? 'bed' : 'bush';
          this.hedge.set(y * map.w + k, { mode, l: k > x, r: k < e });
        }
        x = e + 1;
      }
    }
  }

  /** Diz se há decoração (poste, vaso, caixote...) no tile; o jogo usa isso como colisão. */
  hasDecor(x: number, y: number): boolean { return this.decor.some((d) => d.x === x && d.y === y); }
  /** Decoração das cidades: caixa de correio ao lado das casas, postes junto ao piso, caixotes nos cantos. */
  private planDecor(npcs: { x: number; y: number }[]) {
    this.decor = [];
    const map = this.map!, st = this.style;
    if (!st.city || !st.decor.length || map.id === 'quarto') return;
    // o NPC e os quatro tiles em volta ficam livres (é de onde o jogador conversa)
    const busy = new Set<number>();
    const foot = buildingFootprint(map);
    npcs.forEach((n) => { for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) busy.add((n.y + dy) * map.w + n.x + dx); });
    const isPath = (c: string) => c === 'p' || c === 's' || c === 'D' || c === 'B';
    const isBld = (c: string) => c === 'H' || c === 'L' || c === 'C' || c === 'G';
    const free = (x: number, y: number) => {
      if (x < 1 || y < 1 || x >= map.w - 1 || y >= map.h - 1) return false;
      if (this.at(x, y) !== '.' || busy.has(y * map.w + x) || foot.has(`${x},${y}`)) return false;
      if (this.at(x, y - 1) === 'D' || this.at(x, y + 1) === 'D' || this.at(x - 1, y) === 'D' || this.at(x + 1, y) === 'D') return false;
      if (y <= 1 || y >= map.h - 2) return false;
      // nunca na frente de uma porta (tile abaixo de prédio) nem colado em outra decoração
      if (isBld(this.at(x, y - 1)) || isBld(this.at(x, y - 2))) return false;
      if (this.at(x, y - 1) === 'f' || this.at(x, y + 1) === 'f') return false;
      // nada no corredor entre pontes nem colado na água
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = this.at(x + dx, y + dy); if (c === 'B' || c === 'w') return false; }
      if (isPath(this.at(x, y - 1)) && isPath(this.at(x, y + 1))) return false;
      return !this.decor.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 3);
    };
    const add = (x: number, y: number, kind: DecorKind) => { if (free(x, y)) { this.decor.push({ x, y, kind }); busy.add(y * map.w + x); } };
    const has = (k: DecorKind) => st.decor.includes(k);
    // ao lado esquerdo de cada prédio
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const c = this.at(x, y); if (!isBld(c)) continue;
      const kind: DecorKind = c === 'H' && has('mailbox') ? 'mailbox' : has('pot') ? 'pot' : st.decor[0];
      // dois tiles à esquerda: o sprite do prédio cobre parte do tile x-1 e esconderia o enfeite (parede invisível)
      add(x - 2, y, kind);
    }
    // postes ao longo do piso
    const light: DecorKind | null = has('lamp') ? 'lamp' : has('lantern') ? 'lantern' : null;
    if (light) {
      let n = 0;
      for (let y = 2; y < map.h - 2 && n < 3; y++) for (let x = 1; x < map.w - 1 && n < 3; x++) {
        if (this.at(x, y) !== '.') continue;
        const besidePath = isPath(this.at(x - 1, y)) || isPath(this.at(x + 1, y)) || isPath(this.at(x, y + 1));
        if (besidePath && hash2(x, y, this.seed + 3) < 0.2) { const before = this.decor.length; add(x, y, light); if (this.decor.length > before) n++; }
      }
    }
    // objetos de canto (caixote, barril, boia, boneco de neve) junto às bordas
    const props = st.decor.filter((k) => k === 'crate' || k === 'barrel' || k === 'buoy' || k === 'snowman' || (k === 'pot' && !light));
    if (props.length) {
      let n = 0;
      for (let y = 2; y < map.h - 2 && n < 4; y++) for (let x = 1; x < map.w - 1 && n < 4; x++) {
        const edge = x <= 2 || x >= map.w - 3 || this.at(x, y + 1) === '#' || this.at(x, y - 1) === '#';
        if (!edge || hash2(x, y, this.seed + 9) > 0.16) continue;
        const before = this.decor.length; add(x, y, props[Math.floor(hash2(x, y, 4) * props.length) % props.length]); if (this.decor.length > before) n++;
      }
    }
  }

  private spawnParticles() {
    this.particles = [];
    const b = this.biome;
    if (!this.map || b.particle === 'nenhum') return;
    for (let i = 0; i < 36; i++) {
      const p: Particle = { x: Math.random() * this.map.w, y: Math.random() * this.map.h, vx: 0, vy: 0, size: 1 + Math.floor(Math.random() * 2), phase: Math.random() * Math.PI * 2 };
      if (b.particle === 'petala') { p.vx = 0.12; p.vy = 0.35; }
      else if (b.particle === 'folha') { p.vx = -0.1; p.vy = 0.3; }
      else if (b.particle === 'poeira') { p.vx = 0.18; p.vy = 0.04; }
      else if (b.particle === 'neve') { p.vx = 0.05; p.vy = 0.4; }
      else if (b.particle === 'faisca') { p.vx = 0.05; p.vy = -0.5; }
      else { p.vx = 0.03; p.vy = -0.12; }
      this.particles.push(p);
    }
  }

  /** Cenário de fundo da tela de título: panorama lento da vila. */
  loadTitleBackdrop(map: MapDef) {
    this.loadMap(map, null, null, [], undefined);
    this.backdropMode = true;
    this.backdropT = 0;
  }

  setPositions(px: number, py: number, fx?: number, fy?: number, dt = 0.016, bob = 0) {
    this.px = px; this.py = py;
    if (fx !== undefined) this.fx = fx;
    if (fy !== undefined) this.fy = fy;
    this.bob = bob;
    if (!this.map) return;
    // grama alta balança quando alguém entra no tile
    const k = Math.round(py) * this.map.w + Math.round(px);
    if (k !== this.lastTileKey) { this.lastTileKey = k; if (this.at(Math.round(px), Math.round(py)) === 'g') this.rustle.set(k, this.clock); }
    const fk = Math.round(this.fy) * this.map.w + Math.round(this.fx);
    if (fk !== this.lastFollowKey) { this.lastFollowKey = fk; if (this.at(Math.round(this.fx), Math.round(this.fy)) === 'g') this.rustle.set(fk, this.clock); }
    const a = 1 - Math.exp(-dt * 7);
    const tx = px + 0.5, ty = py + 0.5;
    if (!this.camInit) { this.camTX = tx; this.camTY = ty; this.camInit = true; }
    else { this.camTX += (tx - this.camTX) * a; this.camTY += (ty - this.camTY) * a; }
    this.clampCamera();
  }

  beginPan(px: number, py: number) {
    this.camTX = px + 0.5;
    this.camTY = Math.max(0.5, py + 0.5 - 5);
    this.camInit = true;
    this.clampCamera();
  }

  setArrow(x: number, y: number, visible: boolean) { this.arrow.x = x; this.arrow.y = y; this.arrow.visible = visible; }

  private clampCamera() {
    if (!this.map) return;
    const vwT = this.vw / TS, vhT = this.vh / TS;
    this.camTX = this.map.w <= vwT ? this.map.w / 2 : clamp(this.camTX, vwT / 2, this.map.w - vwT / 2);
    this.camTY = this.map.h <= vhT ? this.map.h / 2 : clamp(this.camTY, vhT / 2, this.map.h - vhT / 2);
  }

  private blit(layer: Layer, x: number, y: number) { this.ctx.drawImage(layer, Math.round(x), Math.round(y)); }

  private drawSpriteAt(url: string, pxTile: number, pyTile: number, size: number, bobPx: number, ox: number, oy: number) {
    const img = imgFor(url);
    if (!img.complete || !img.naturalWidth) return;
    const cx = Math.round((pxTile + 0.5) * TS - ox);
    const feetY = Math.round((pyTile + 1) * TS - oy);
    drawShadow(this.ctx, cx, feetY - 2, Math.max(3, Math.round(size * 0.3 * (1 - bobPx * 0.06))));
    this.ctx.drawImage(img, cx - size / 2, feetY - size - Math.round(bobPx) + 1, size, size);
  }

  /** Direção e quadro de andar do jogador (o jogo atualiza a cada frame). */
  setPose(dir: 'down' | 'up' | 'left' | 'right', frame: number) { this.poseDir = dir === 'right' ? 'right' : dir; this.poseFrame = frame; }

  /** Boneco 16x24: sombra no chão e pés sobre a base do tile. mirror espelha (olhar para a esquerda). */
  private drawHeroAt(cv: HTMLCanvasElement, mirror: boolean, pxTile: number, pyTile: number, bobPx: number, ox: number, oy: number) {
    const cx = Math.round((pxTile + 0.5) * TS - ox);
    const feetY = Math.round((pyTile + 1) * TS - oy);
    drawShadow(this.ctx, cx, feetY - 2, 5);
    const x = cx - 8, y = feetY - 23 - Math.round(bobPx * 0);
    if (!mirror) { this.ctx.drawImage(cv, x, y); return; }
    this.ctx.save(); this.ctx.translate(cx + 8, 0); this.ctx.scale(-1, 1); this.ctx.drawImage(cv, 0, y); this.ctx.restore();
  }

  /** Inclinação da grama: vento suave e, por meio segundo, sacudida de quem passou. */
  private grassLean(x: number, y: number): number {
    const r = this.rustle.get(y * this.map!.w + x);
    if (r !== undefined) {
      const t = this.clock - r;
      if (t < 0.5) return Math.floor(t * 14) % 2 ? -1 : 1;
      this.rustle.delete(y * this.map!.w + x);
    }
    const wind = Math.sin(this.clock * 1.7 - x * 0.55 - y * 0.25);
    return wind > 0.8 ? 1 : 0;
  }

  render() {
    const now = performance.now();
    const dt = this.lastNow ? Math.min(0.05, (now - this.lastNow) / 1000) : 0.016;
    this.lastNow = now;
    this.clock += dt;
    if (this.backdropMode) this.backdropT += dt;
    if (this.canvas.clientWidth !== this.cssW || this.canvas.clientHeight !== this.cssH) this.resize();
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const map = this.map;
    if (!map || !this.ground) { ctx.fillStyle = '#14101c'; ctx.fillRect(0, 0, this.vw, this.vh); return; }
    if (this.backdropMode) {
      this.camTX = map.w / 2 + Math.sin(this.backdropT * 0.1) * 1.6;
      this.camTY = map.h / 2 + Math.cos(this.backdropT * 0.07) * 1.0;
      this.clampCamera();
    }
    const ox = Math.round(this.camTX * TS - this.vw / 2);
    const oy = Math.round(this.camTY * TS - this.vh / 2);
    const x0 = Math.max(0, Math.floor(ox / TS) - 1), x1 = Math.min(map.w - 1, Math.ceil((ox + this.vw) / TS));
    const y0 = Math.max(0, Math.floor(oy / TS) - 1), y1 = Math.min(map.h - 1, Math.ceil((oy + this.vh) / TS));

    // 0) fora do mapa: floresta fechada (ou escuro, dentro de casa), presa ao mundo
    const outside = ox < 0 || oy < 0 || ox + this.vw > map.w * TS || oy + this.vh > map.h * TS;
    if (outside) {
      if (this.voidPattern) {
        ctx.save(); ctx.translate(-ox, -oy); ctx.fillStyle = this.voidPattern; ctx.fillRect(ox, oy, this.vw, this.vh); ctx.restore();
      } else { ctx.fillStyle = this.voidColor; ctx.fillRect(0, 0, this.vw, this.vh); }
    }

    // 1) chão já pintado (um único carimbo)
    const L = this.luz;
    if (L) { ctx.drawImage(L.baked.base, -ox, -oy); Tiles.drawLive(ctx, L.baked, L.screen, this.clock, -ox, -oy); }
    else ctx.drawImage(this.ground, -ox, -oy);
    const indoor = map.id === 'quarto';
    const b = this.biome, st = this.style;
    const at = (x: number, y: number) => (map.rows[y]?.[x] || '.');
    const foamFrame = Math.floor(this.clock * 4) & 3;
    const isWater = (c: string) => c === 'w' || c === 'B';

    // 2) camada do chão animada: água, grama alta, flores e muros da borda
    if (!L) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = at(x, y);
      const sx = x * TS - ox, sy = y * TS - oy;
      if (ch === 'w') {
        const mask = (isWater(at(x, y - 1)) ? 0 : 1) | (isWater(at(x, y + 1)) ? 0 : 2) | (isWater(at(x - 1, y)) ? 0 : 4) | (isWater(at(x + 1, y)) ? 0 : 8);
        if (mask) ctx.drawImage(foamSprite(b, mask, foamFrame), sx, sy);
        const h = hash2(x, y, 3);
        const wob = Math.sin(this.clock * 1.6 + h * 9);
        if (wob > 0.35) {
          const wx = sx + 3 + Math.floor(h * 7), wy = sy + 4 + Math.floor(hash2(x, y, 4) * 8);
          ctx.fillStyle = b.water[3]; ctx.fillRect(wx, wy, 3, 1);
          ctx.fillStyle = b.water[2]; ctx.fillRect(wx - 1, wy + 1, 5, 1);
        }
      } else if (ch === 'g') {
        ctx.drawImage(grassSprite(this.gBiome, this.grassLean(x, y)), sx, sy - 4);
      } else if (ch === 'F' && !indoor) {
        const frame = Math.sin(this.clock * 2.2 + x * 1.3 + y * 0.7) > 0.4 ? 1 : 0;
        ctx.drawImage(flowerSprite(b, Math.floor(hash2(x, y, 12) * 4), frame), sx, sy);
      } else if (ch === '#') {
        const border = x === 0 || y === 0 || x === map.w - 1 || y === map.h - 1;
        if (border && !indoor && this.voidPattern) {
          // borda de floresta fechada, igual ao Luzaria: a copa continua por fora do mapa
          ctx.save(); ctx.translate(-ox, -oy); ctx.fillStyle = this.voidPattern; ctx.fillRect(x * TS, y * TS, TS, TS); ctx.restore();
          // sombra suave da copa sobre o chão do lado de dentro
          const inX = x === 0 ? 1 : x === map.w - 1 ? -1 : 0, inY = y === 0 ? 1 : y === map.h - 1 ? -1 : 0;
          ctx.fillStyle = 'rgba(8,24,16,0.28)';
          if (inX) ctx.fillRect(inX > 0 ? sx + TS : sx - 3, sy, 3, TS);
          if (inY) ctx.fillRect(sx, inY > 0 ? sy + TS : sy - 3, TS, 3);
        } else if (border || indoor) this.blit(wallSprite(b, x, y, indoor, at(x, y - 1) === '#'), sx, sy);
      }
    }

    // 3) objetos e personagens ordenados pela base (pés)
    const items: Drawable[] = [];
    const bottomOf = (l: Layer, sx: number, sy: number, dx = 0) => () => this.blit(l, sx + 8 - Math.floor(l.width / 2) + dx, sy + TS - (l.height - 1));
    for (let y = Math.max(0, y0 - 3); y <= Math.min(map.h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(map.w - 1, x1 + 1); x++) {
      const ch = at(x, y) as Tile;
      const sx = x * TS - ox, sy = y * TS - oy;
      const base = (y + 1) * TS;
      if (L && !indoor && (ch === 'T' || ch === 'H' || ch === 'L' || ch === 'C' || ch === 'G' || ch === 'f' || ch === '#')) continue;
      if (ch === 'T') {
        const v = hash2(x, y, 31); const variant = v < 0.28 ? 0 : v < 0.7 ? 1 : 2;
        items.push({ sortY: base, draw: bottomOf(treeSprite(b, variant, st.tree), sx, sy) });
      } else if (ch === 'H' && indoor) {
        items.push({ sortY: base, draw: () => this.blit(bedSprite(), sx - 1, sy - 2) });
      } else if (ch === 'H' || ch === 'L' || ch === 'C' || ch === 'G') {
        const spr = buildingSprite(ch, st.roof, st.wall, st.tree === 'snowpine');
        items.push({ sortY: base, draw: () => {
          this.blit(spr, sx + 8 - 19, sy + TS - 41);
          if (ch === 'H' || ch === 'C') this.chimneySmoke(sx + 8 - 19 + 28, sy + TS - 41 + 7);
        } });
      } else if (ch === 'f') {
        const hd = this.hedge.get(y * map.w + x) || { mode: 'bush' as HedgeMode, l: false, r: false };
        const spr = hedgeSprite(b, hd.mode, hd.l, hd.r, Math.floor(hash2(x, y, 17) * 6), st);
        items.push({ sortY: base, draw: () => this.blit(spr, sx - 1, sy + TS - (spr.height - 1)) });
      } else if (ch === '#' && !indoor && !(x === 0 || y === 0 || x === map.w - 1 || y === map.h - 1)) {
        const spr = boulderSprite(b, Math.floor(hash2(x, y, 23) * 4));
        items.push({ sortY: base, draw: () => this.blit(spr, sx - 1, sy + TS - (spr.height - 1)) });
      } else if (ch === 'F' && indoor) items.push({ sortY: base, draw: bottomOf(plantSprite(), sx, sy) });
      else if (ch === 'S') items.push({ sortY: base, draw: () => this.blit(signSprite(), sx - 1, sy - 1) });
      else if (ch === 'P') items.push({ sortY: base, draw: () => this.blit(pcSprite(), sx - 1, sy - 2) });
      else if (ch === 'E') items.push({ sortY: base, draw: () => this.blit(towerSprite(), sx + 8 - 13, sy + TS - 51) });
    }
    for (const d of this.decor) {
      if (d.x < x0 - 1 || d.x > x1 + 1 || d.y < y0 - 2 || d.y > y1 + 2) continue;
      const spr = decorSprite(d.kind, b);
      const dx = d.kind === 'mailbox' || d.kind === 'pot' ? 3 : 0;
      items.push({ sortY: (d.y + 1) * TS - 1, draw: bottomOf(spr, d.x * TS - ox, d.y * TS - oy, dx) });
    }
    const bobPx = this.bob * TS;
    if (this.followerUrl) items.push({ sortY: (this.fy + 1) * TS, draw: () => this.drawSpriteAt(this.followerUrl!, this.fx, this.fy, 12, bobPx * 0.8, ox, oy) });
    for (const n of this.npcs) items.push({ sortY: (n.y + 1) * TS, draw: () => this.drawHeroAt(n.sheet.down[0], false, n.x, n.y, 0, ox, oy) });
    if (this.playerSheet) {
      const sh = this.playerSheet, d = this.poseDir;
      const cv = (d === 'down' ? sh.down : d === 'up' ? sh.up : sh.side)[this.poseFrame & 3];
      items.push({ sortY: (this.py + 1) * TS, draw: () => this.drawHeroAt(cv, d === 'left', this.px, this.py, 0, ox, oy) });
    }
    items.sort((a, c) => a.sortY - c.sortY);
    for (const it of items) it.draw();

    // 3b) grama alta na frente dos pés de quem está dentro dela (como nos jogos de DS)
    const front = (tx: number, ty: number) => {
      const gx = Math.round(tx), gy = Math.round(ty);
      if (at(gx, gy) !== 'g') return;
      if (L) { Tiles.drawTallGrass(ctx, L.baked.B, gx * TS - ox, gy * TS - oy, gx, gy, this.clock); return; }
      ctx.drawImage(grassSprite(this.gBiome, this.grassLean(gx, gy), 'front'), gx * TS - ox, gy * TS - oy - 4);
    };
    if (this.playerSheet && !this.backdropMode) front(this.px, this.py);
    if (this.followerUrl && !this.backdropMode) front(this.fx, this.fy);

    if (L) {
      ctx.drawImage(L.baked.over, -ox, -oy - 40);
      for (const c of L.baked.chimneys) this.chimneySmoke(c.x - ox, c.y - oy);
    }
    // 4) clima: sombras de nuvem e neblina passando devagar, presas ao mundo
    if (this.cloudPattern) {
      ctx.save();
      ctx.translate(Math.round(-ox + this.clock * 5) % 256, Math.round(-oy + this.clock * 2) % 256);
      ctx.fillStyle = this.cloudPattern; ctx.fillRect(-256, -256, this.vw + 512, this.vh + 512);
      ctx.restore();
    }
    if (this.fogPattern) {
      ctx.save();
      ctx.translate(Math.round(-ox * 0.8 - this.clock * 7) % 256, Math.round(-oy * 0.8 + this.clock * 1.5) % 256);
      ctx.fillStyle = this.fogPattern; ctx.fillRect(-256, -256, this.vw + 512, this.vh + 512);
      ctx.restore();
    }

    // 5) seta do Modo Guiado: seta pixelada flutuante sobre o tile alvo
    if (this.arrow.visible) {
      const cx = Math.round((this.arrow.x + 0.5) * TS - ox);
      const tipY = Math.round((this.arrow.y + 0.5) * TS - oy - 6 + Math.sin(this.clock * 4) * 1.5);
      const A = '#a3e635', D = '#365314';
      const rows = [[0, 1], [-1, 3], [-2, 5], [-3, 7], [-1, 3], [-1, 3], [-1, 3]];
      rows.forEach(([off, w], k) => {
        const y = tipY - (rows.length - 1 - k) - 1;
        ctx.fillStyle = D; ctx.fillRect(cx + off - 1, y, w + 2, 1);
      });
      rows.forEach(([off, w], k) => {
        const y = tipY - (rows.length - 1 - k) - 1;
        ctx.fillStyle = A; ctx.fillRect(cx + off, y, w, 1);
      });
    }
    // 5b) balão "!" sobre quem dá para falar ou o que dá para usar
    if (this.actionMark && !this.backdropMode) {
      const bx = Math.round((this.actionMark.x + 0.5) * TS - ox), by = Math.round(this.actionMark.y * TS - oy - 14 + Math.sin(this.clock * 5) * 1.5);
      ctx.fillStyle = '#241a30'; ctx.fillRect(bx - 5, by - 6, 11, 11); ctx.fillRect(bx - 1, by + 5, 3, 2);
      ctx.fillStyle = '#fff6e0'; ctx.fillRect(bx - 4, by - 5, 9, 9); ctx.fillRect(bx, by + 4, 1, 2);
      ctx.fillStyle = '#e83a3a'; ctx.fillRect(bx, by - 4, 1, 5); ctx.fillRect(bx, by + 2, 1, 1);
    }
    // 6) partículas do bioma
    this.drawParticles(ox, oy, dt);
  }

  /** Fumaça subindo da chaminé: 5 baforadas que sobem, abrem e somem. */
  private chimneySmoke(cx: number, cy: number) {
    const ctx = this.ctx;
    for (let i = 0; i < 5; i++) {
      const t = ((this.clock * 0.35 + i / 5) % 1);
      const px = Math.round(cx + t * 7 + Math.sin(this.clock * 1.4 + i * 2) * 1.2), py = Math.round(cy - t * 20);
      const sz = 2 + Math.floor(t * 3);
      ctx.globalAlpha = 0.8 * (1 - t);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(px, py, sz, sz);
      ctx.globalAlpha = 0.25 * (1 - t);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(px + 1, py + 1, sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  private drawParticles(ox: number, oy: number, dt: number) {
    const ctx = this.ctx, map = this.map;
    if (!map || !this.particles.length) return;
    const b = this.biome;
    for (const p of this.particles) {
      p.x += p.vx * dt + Math.sin(this.clock * 1.5 + p.phase) * 0.008;
      p.y += p.vy * dt;
      if (p.y > map.h + 0.5) { p.y = -0.5; p.x = Math.random() * map.w; }
      if (p.y < -0.5) { p.y = map.h + 0.5; p.x = Math.random() * map.w; }
      if (p.x < -0.5) p.x = map.w + 0.5;
      if (p.x > map.w + 0.5) p.x = -0.5;
      const sx = Math.round(p.x * TS - ox), sy = Math.round(p.y * TS - oy);
      if (sx < -2 || sx > this.vw + 2 || sy < -2 || sy > this.vh + 2) continue;
      ctx.globalAlpha = b.particle === 'brilho' ? 0.45 + 0.4 * Math.sin(this.clock * 3 + p.phase) : 0.85;
      ctx.fillStyle = b.particleColor;
      ctx.fillRect(sx, sy, p.size + (b.particle === 'petala' || b.particle === 'folha' ? 1 : 0), p.size);
      ctx.globalAlpha = 1;
    }
  }
}
