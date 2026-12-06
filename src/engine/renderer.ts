// Mundo 2D em Canvas, visão de cima como nos RPGs de DS, desenhado em
// resolução baixa (tile = 16 px) e ampliado em número inteiro, no mesmo
// método do Luzaria: o chão é pintado uma vez por mapa (pixelworld.ts), os
// objetos são sprites prontos e o desenho por profundidade usa a base (pés)
// de cada coisa. Nada de meio pixel, então tudo fica nítido em qualquer tela.
import { sprite, makeTrainerSprite, makePlayerSprite } from './sprites';
import type { Appearance } from '../data/customization';
import { biomeFor, hash2, type Biome } from './palette';
import {
  TS, bakeGround, buildingSprite, bedSprite, drawShadow, fenceSprite, pcSprite, signSprite,
  towerSprite, treeSprite, wallSprite, type Layer,
} from './pixelworld';

export interface MapDef { id: string; name: string; w: number; h: number; rows: string[]; ground: number; waterColor?: number; }
export type Tile = '.' | '#' | 'T' | 'g' | 'w' | 'H' | 'L' | 'C' | 'G' | 'B' | 'F' | 'P' | 'D' | 'E' | 'p' | 's' | 'f' | 'S';

const imgCache = new Map<string, HTMLImageElement>();
function imgFor(url: string): HTMLImageElement {
  let img = imgCache.get(url);
  if (!img) { img = new Image(); img.src = url; imgCache.set(url, img); }
  return img;
}
function clamp(v: number, a: number, b: number): number { return Math.max(a, Math.min(b, v)); }

interface NpcDraw { x: number; y: number; url: string; }
interface Particle { x: number; y: number; vx: number; vy: number; size: number; phase: number; }
interface Drawable { sortY: number; draw: () => void; }

export class WorldRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private map: MapDef | null = null;
  private biome: Biome = biomeFor('vila-aurora');
  private seed = 5;
  /** Tile em pixels internos (sempre 16). */
  private tile = TS;
  /** Tamanho da tela em pixels internos. */
  private vw = 0;
  private vh = 0;
  private cssW = 0; private cssH = 0;
  private scale = 3;
  private ground: Layer | null = null;
  private playerUrl: string | null = null;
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
  }

  loadMap(map: MapDef, playerId: number | null, followerId: number | null, npcs: { x: number; y: number; color: string; label: string }[], appearance?: Appearance | null) {
    this.backdropMode = false;
    this.map = map;
    this.biome = biomeFor(map.id);
    this.seed = map.id.length * 13 + 5;
    this.arrow.visible = false;
    this.ground = bakeGround(map, this.biome, this.seed);
    this.playerUrl = appearance
      ? makePlayerSprite(appearance)
      : playerId !== null ? sprite(playerId, 'front') : null;
    this.followerUrl = followerId !== null ? sprite(followerId, 'front') : null;
    this.npcs = npcs.map((n) => ({ x: n.x, y: n.y, url: makeTrainerSprite(n.color) }));
    this.spawnParticles();
    this.camTX = map.w / 2; this.camTY = map.h / 2;
    this.camInit = true;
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
    ctx.fillStyle = this.biome.ground[0];
    ctx.fillRect(0, 0, this.vw, this.vh);
    const map = this.map;
    if (!map || !this.ground) return;
    if (this.backdropMode) {
      this.camTX = map.w / 2 + Math.sin(this.backdropT * 0.1) * 1.6;
      this.camTY = map.h / 2 + Math.cos(this.backdropT * 0.07) * 1.0;
      this.clampCamera();
    }
    const ox = Math.round(this.camTX * TS - this.vw / 2);
    const oy = Math.round(this.camTY * TS - this.vh / 2);
    const x0 = Math.max(0, Math.floor(ox / TS) - 1), x1 = Math.min(map.w - 1, Math.ceil((ox + this.vw) / TS));
    const y0 = Math.max(0, Math.floor(oy / TS) - 1), y1 = Math.min(map.h - 1, Math.ceil((oy + this.vh) / TS));

    // 1) chão já pintado (um único carimbo)
    ctx.drawImage(this.ground, -ox, -oy);
    const indoor = map.id === 'quarto';
    const b = this.biome;
    const at = (x: number, y: number) => (map.rows[y]?.[x] || '.');

    // 2) brilho animado da água e muros (muros ficam atrás de tudo)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = at(x, y);
      if (ch === 'w') {
        const h = hash2(x, y, 3);
        const wob = Math.sin(this.clock * 1.6 + h * 9);
        if (wob > 0.35) {
          const sx = x * TS - ox + 2 + Math.floor(h * 8), sy = y * TS - oy + 3 + Math.floor(hash2(x, y, 4) * 9);
          ctx.fillStyle = b.water[3]; ctx.fillRect(sx, sy, 3, 1);
          ctx.fillStyle = b.water[2]; ctx.fillRect(sx - 1, sy + 1, 5, 1);
        }
      } else if (ch === '#') {
        this.blit(wallSprite(b, x, y, indoor, at(x, y - 1) === '#'), x * TS - ox, y * TS - oy);
      }
    }

    // 3) objetos e personagens ordenados pela base (pés)
    const items: Drawable[] = [];
    for (let y = Math.max(0, y0 - 3); y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = at(x, y) as Tile;
      const sx = x * TS - ox, sy = y * TS - oy;
      const base = (y + 1) * TS;
      if (ch === 'T') {
        const v = hash2(x, y, 31); const variant = v < 0.28 ? 0 : v < 0.7 ? 1 : 2;
        const spr = treeSprite(b, variant);
        items.push({ sortY: base, draw: () => this.blit(spr, sx + 8 - 13, sy + TS - 31) });
      } else if (ch === 'H' && indoor) {
        items.push({ sortY: base, draw: () => this.blit(bedSprite(), sx - 1, sy - 2) });
      } else if (ch === 'H' || ch === 'L' || ch === 'C' || ch === 'G') {
        const spr = buildingSprite(ch);
        items.push({ sortY: base, draw: () => this.blit(spr, sx + 8 - 19, sy + TS - 41) });
      } else if (ch === 'f') items.push({ sortY: base, draw: () => this.blit(fenceSprite(), sx, sy) });
      else if (ch === 'S') items.push({ sortY: base, draw: () => this.blit(signSprite(), sx - 1, sy - 1) });
      else if (ch === 'P') items.push({ sortY: base, draw: () => this.blit(pcSprite(), sx - 1, sy - 2) });
      else if (ch === 'E') items.push({ sortY: base, draw: () => this.blit(towerSprite(), sx + 8 - 13, sy + TS - 51) });
    }
    const bobPx = this.bob * TS;
    if (this.followerUrl) items.push({ sortY: (this.fy + 1) * TS, draw: () => this.drawSpriteAt(this.followerUrl!, this.fx, this.fy, 12, bobPx * 0.8, ox, oy) });
    for (const n of this.npcs) items.push({ sortY: (n.y + 1) * TS, draw: () => this.drawSpriteAt(n.url, n.x, n.y, 16, 0, ox, oy) });
    if (this.playerUrl) items.push({ sortY: (this.py + 1) * TS, draw: () => this.drawSpriteAt(this.playerUrl!, this.px, this.py, 16, bobPx, ox, oy) });
    items.sort((a, c) => a.sortY - c.sortY);
    for (const it of items) it.draw();

    // 4) seta do Modo Guiado: seta pixelada flutuante sobre o tile alvo
    if (this.arrow.visible) {
      const cx = Math.round((this.arrow.x + 0.5) * TS - ox);
      const tipY = Math.round((this.arrow.y + 0.5) * TS - oy - 6 + Math.sin(this.clock * 4) * 1.5);
      const A = '#a3e635', D = '#365314';
      const rows = [[0, 1], [-1, 3], [-2, 5], [-3, 7], [-1, 3], [-1, 3], [-1, 3]];
      rows.forEach(([off, w], k) => {
        const y = tipY - (rows.length - 1 - k) - 1;
        ctx.fillStyle = D; ctx.fillRect(cx + off - 1 - (w === 1 ? 0 : 0), y, w + 2, 1);
      });
      rows.forEach(([off, w], k) => {
        const y = tipY - (rows.length - 1 - k) - 1;
        ctx.fillStyle = A; ctx.fillRect(cx + off, y, w, 1);
      });
    }
    // 5) partículas do bioma
    this.drawParticles(ox, oy, dt);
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
