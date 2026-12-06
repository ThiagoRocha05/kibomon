// Mundo 2D puro em Canvas 2D, estilo top-down do Nintendo DS (referência do
// Thiago para a v6): tiles de 32px com textura e florzinhas, caminho de
// pedra/areia, cerca branca, placa, árvores densas em cachos, casas com
// telhado de duas águas, água com ondas e câmera mostrando ~13x9 tiles.
// Sem Three.js, sem céu, sem perspectiva: o jogador tem ~1 tile de altura e
// nunca fica gigante nem por cima do telhado. A profundidade vem da ordem de
// desenho por Y: chão primeiro, depois objetos e personagens ordenados pela
// base (pés), como no DS.
import { sprite, makeTrainerSprite, makePlayerSprite } from './sprites';
import type { Appearance } from '../data/customization';
import { biomeFor, hash2, vnoise, mixHex, type Biome } from './palette';

export interface MapDef { id: string; name: string; w: number; h: number; rows: string[]; ground: number; waterColor?: number; }
export type Tile = '.' | '#' | 'T' | 'g' | 'w' | 'H' | 'L' | 'C' | 'G' | 'B' | 'F' | 'P' | 'D' | 'E' | 'p' | 's' | 'f' | 'S';

/** Tile base em px. A escala por viewport é calculada em resize(). */
const BASE_TILE = 32;
/** Cache de Image por data URL de sprite (evita recarregar a cada quadro). */
const imgCache = new Map<string, HTMLImageElement>();
function imgFor(url: string): HTMLImageElement {
  let img = imgCache.get(url);
  if (!img) { img = new Image(); img.src = url; imgCache.set(url, img); }
  return img;
}
function clamp(v: number, a: number, b: number): number { return Math.max(a, Math.min(b, v)); }

interface NpcDraw { x: number; y: number; url: string; }
interface Particle { x: number; y: number; vx: number; vy: number; size: number; phase: number; }
interface Drawable { sortY: number; x: number; y: number; draw: (sx: number, sy: number) => void; }

export class WorldRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private map: MapDef | null = null;
  private biome: Biome = biomeFor('vila-aurora');
  private seed = 5;
  private tile = BASE_TILE;
  private vw = 0;
  private vh = 0;
  private dpr = 1;
  private playerUrl: string | null = null;
  private followerUrl: string | null = null;
  private npcs: NpcDraw[] = [];
  private px = 5; private py = 5;
  private fx = 5; private fy = 6;
  private bob = 0;
  /** Câmera em coordenadas de tile (centro do tile do jogador = x + 0,5). */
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
    this.ctx.imageSmoothingEnabled = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.vw = w; this.vh = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(w * this.dpr));
    this.canvas.height = Math.max(1, Math.round(h * this.dpr));
    // ~12 colunas por ~9 linhas no celular (390px -> tile 32, jogador ~1 tile,
    // nunca gigante); no desktop o tile trava em 44px e o mapa inteiro cabe.
    this.tile = clamp(Math.floor(Math.min(w / 12, h / 9)), 28, 44);
  }

  loadMap(map: MapDef, playerId: number | null, followerId: number | null, npcs: { x: number; y: number; color: string; label: string }[], appearance?: Appearance | null) {
    this.backdropMode = false;
    this.map = map;
    this.biome = biomeFor(map.id);
    this.seed = map.id.length * 13 + 5;
    this.arrow.visible = false;
    this.playerUrl = appearance
      ? makePlayerSprite(appearance)
      : playerId !== null ? sprite(playerId, 'front') : null;
    this.followerUrl = followerId !== null ? sprite(followerId, 'front') : null;
    this.npcs = npcs.map((n) => ({ x: n.x, y: n.y, url: makeTrainerSprite(n.color) }));
    this.spawnParticles();
    // câmera começa no centro do mapa; setPositions() desliza até o jogador.
    this.camTX = map.w / 2; this.camTY = map.h / 2;
    this.camInit = true;
  }

  private spawnParticles() {
    this.particles = [];
    const b = this.biome;
    if (!this.map || b.particle === 'nenhum') return;
    const N = 48;
    for (let i = 0; i < N; i++) {
      const p: Particle = {
        x: Math.random() * this.map.w, y: Math.random() * this.map.h,
        vx: 0, vy: 0, size: 1.6 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2,
      };
      if (b.particle === 'petala') { p.vx = 0.12; p.vy = 0.35; }
      else if (b.particle === 'folha') { p.vx = -0.1; p.vy = 0.3; }
      else if (b.particle === 'poeira') { p.vx = 0.18; p.vy = 0.04; }
      else if (b.particle === 'neve') { p.vx = 0.05; p.vy = 0.4; }
      else if (b.particle === 'faisca') { p.vx = 0.05; p.vy = -0.5; }
      else { p.vx = 0.03; p.vy = -0.12; } // brilho: sobe devagar
      this.particles.push(p);
    }
  }

  /** Cenário de fundo da tela de título: Vila Aurora com panorama lento. */
  loadTitleBackdrop(map: MapDef) {
    this.loadMap(map, null, null, [], undefined);
    this.backdropMode = true;
    this.backdropT = 0;
  }

  /**
   * Posiciona jogador e seguidor (posições contínuas, em tiles, com fração)
   * e move a câmera com lerp exponencial por dt (sem tremor e sem depender
   * da taxa de frames). `bob` é a altura do balanço do passo (0 a ~0,18 tile).
   */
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

  /** Abertura "saindo de casa": a câmera começa ao norte e desliza até o jogador. */
  beginPan(px: number, py: number) {
    this.camTX = px + 0.5;
    this.camTY = Math.max(0.5, py + 0.5 - 5);
    this.camInit = true;
    this.clampCamera();
  }

  setArrow(x: number, y: number, visible: boolean) {
    this.arrow.x = x; this.arrow.y = y; this.arrow.visible = visible;
  }

  /** Trava a câmera nas bordas; quando o mapa cabe na tela, centraliza ele. */
  private clampCamera() {
    if (!this.map) return;
    const vwT = this.vw / this.tile, vhT = this.vh / this.tile;
    this.camTX = this.map.w <= vwT ? this.map.w / 2 : clamp(this.camTX, vwT / 2, this.map.w - vwT / 2);
    this.camTY = this.map.h <= vhT ? this.map.h / 2 : clamp(this.camTY, vhT / 2, this.map.h - vhT / 2);
  }

  // ------------------------------------------------------------------ chão --
  private drawGroundTile(x: number, y: number, ch: string, sx: number, sy: number) {
    const T = this.tile, b = this.biome, ctx = this.ctx;
    const indoor = this.map?.id === 'quarto';
    if (indoor) {
      // piso de madeira do quarto: tábuas com juntas desencontradas
      ctx.fillStyle = b.ground[2]; ctx.fillRect(sx, sy, T, T);
      ctx.fillStyle = b.ground[0];
      ctx.fillRect(sx, sy + T / 2 - 0.5, T, 1);
      ctx.fillRect(sx, sy + T - 0.5, T, 1);
      const off = hash2(x, y, 61) < 0.5 ? 0 : T / 2;
      ctx.fillRect(sx + off, sy, 1, T / 2);
      ctx.fillRect(sx + ((off + T / 2) % T), sy + T / 2, 1, T / 2);
      return;
    }
    if (ch === 'w') { this.drawWater(x, y, sx, sy); return; }
    // grama base com ruído determinístico em duas escalas (nunca chapada)
    const n = vnoise(x, y, 4, this.seed) * 0.65 + vnoise(x, y, 2, this.seed + 7) * 0.35;
    const idx = n < 0.32 ? 1 : n < 0.58 ? 2 : n < 0.82 ? 1 : 3;
    ctx.fillStyle = b.ground[idx]; ctx.fillRect(sx, sy, T, T);
    // detalhe determinístico por tile: tufinho, pedrinha ou florzinha
    const h1 = hash2(x, y, 5);
    if (h1 < 0.4) {
      ctx.fillStyle = b.ground[3];
      ctx.fillRect(sx + T * 0.25, sy + T * 0.6, 1.5, T * 0.2);
      ctx.fillRect(sx + T * 0.35, sy + T * 0.55, 1.5, T * 0.25);
      ctx.fillStyle = b.ground[0];
      ctx.fillRect(sx + T * 0.3, sy + T * 0.7, 1.5, T * 0.15);
    } else if (h1 < 0.5) {
      ctx.fillStyle = b.cliff[2]; ctx.fillRect(sx + T * 0.6, sy + T * 0.3, 3, 2);
      ctx.fillStyle = b.cliff[1]; ctx.fillRect(sx + T * 0.6, sy + T * 0.3 + 2, 3, 1);
    } else if (h1 < 0.56) {
      const f = b.flower[Math.floor(hash2(x, y, 9) * b.flower.length) % b.flower.length];
      ctx.fillStyle = f; ctx.fillRect(sx + T * 0.6, sy + T * 0.55, 3, 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + T * 0.6, sy + T * 0.55, 1, 1);
      ctx.fillStyle = b.ground[0]; ctx.fillRect(sx + T * 0.6 + 1, sy + T * 0.55 + 3, 1, 2);
    }
    if (ch === 'p') this.drawStonePath(x, y, sx, sy);
    else if (ch === 's') this.drawSandPath(x, y, sx, sy);
    else if (ch === 'g') this.drawTallGrass(x, y, sx, sy);
    else if (ch === 'F') this.drawFlower(x, y, sx, sy);
    else if (ch === 'B') this.drawBridge(sx, sy);
    else if (ch === 'D') this.drawDoorMat(sx, sy);
  }

  private drawWater(x: number, y: number, sx: number, sy: number) {
    const T = this.tile, b = this.biome, ctx = this.ctx;
    ctx.fillStyle = b.water[1]; ctx.fillRect(sx, sy, T, T);
    // ondas claras animadas pelo tempo, deslocadas por tile
    ctx.fillStyle = b.water[3];
    for (let k = 0; k < 2; k++) {
      const wy = sy + T * (0.3 + k * 0.35) + Math.sin(this.clock * 2 + x * 1.3 + y * 0.7 + k * 2) * 1.5;
      const off = hash2(x, y, 11 + k * 3) * T * 0.5;
      ctx.fillRect(sx + off, wy, T * 0.28, 1.5);
      ctx.fillRect(sx + T * 0.55 - off * 0.4, wy + T * 0.12, T * 0.2, 1.5);
    }
    ctx.fillStyle = b.water[0];
    ctx.fillRect(sx + hash2(x, y, 13) * T * 0.7, sy + T * 0.75, 2, 2);
    // borda escura onde a água encontra a terra
    const m = this.map!;
    const nb = (dx: number, dy: number) => m.rows[y + dy]?.[x + dx] !== 'w';
    ctx.fillStyle = b.water[0];
    if (nb(0, -1)) ctx.fillRect(sx, sy, T, 2);
    if (nb(0, 1)) ctx.fillRect(sx, sy + T - 2, T, 2);
    if (nb(-1, 0)) ctx.fillRect(sx, sy, 2, T);
    if (nb(1, 0)) ctx.fillRect(sx + T - 2, sy, 2, T);
  }

  private drawStonePath(x: number, y: number, sx: number, sy: number) {
    const T = this.tile, b = this.biome, ctx = this.ctx;
    ctx.fillStyle = b.cliff[1]; ctx.fillRect(sx, sy, T, T);
    const shade = hash2(x, y, 53);
    ctx.fillStyle = shade < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(sx, sy, T, T);
    // lajes 2x2 com junta escura e brilho no topo
    ctx.fillStyle = b.cliff[3];
    ctx.fillRect(sx + T / 2 - 0.5, sy, 1, T);
    ctx.fillRect(sx, sy + T / 2 - 0.5, T, 1);
    ctx.fillStyle = b.cliff[2];
    ctx.fillRect(sx + 1, sy + 1, T / 2 - 1, 1);
    ctx.fillRect(sx + T / 2 + 1, sy + 1, T / 2 - 2, 1);
    if (shade < 0.3) { ctx.fillStyle = b.cliff[3]; ctx.fillRect(sx + T * 0.3, sy + T * 0.2, 1, T * 0.3); }
  }

  private drawSandPath(x: number, y: number, sx: number, sy: number) {
    const T = this.tile, b = this.biome, ctx = this.ctx;
    ctx.fillStyle = b.path[2]; ctx.fillRect(sx, sy, T, T);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? b.path[1] : b.path[3];
      ctx.fillRect(sx + hash2(x, y, 31 + i) * (T - 3), sy + hash2(x, y, 37 + i) * (T - 3), 2, 2);
    }
    // pegadas claras no caminho
    ctx.fillStyle = b.path[3];
    ctx.fillRect(sx + T * 0.3, sy + T * 0.3, 4, 2);
    ctx.fillRect(sx + T * 0.55, sy + T * 0.6, 4, 2);
  }

  private drawTallGrass(x: number, y: number, sx: number, sy: number) {
    const T = this.tile, b = this.biome, ctx = this.ctx;
    // base mais escura e tufos que balançam de leve com o tempo
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(sx, sy, T, T);
    const sway = Math.sin(this.clock * 1.8 + x * 1.7 + y * 0.9) * 1.2;
    for (let i = 0; i < 5; i++) {
      const bx = sx + T * (0.14 + i * 0.18) + sway * (i % 2 === 0 ? 1 : -0.6);
      const hgt = T * (0.34 + hash2(x, y, 17 + i) * 0.22);
      ctx.fillStyle = i % 2 === 0 ? b.ground[3] : b.ground[2];
      ctx.fillRect(bx, sy + T - hgt, 2, hgt);
      ctx.fillStyle = b.ground[0];
      ctx.fillRect(bx, sy + T - 3, 2, 3);
    }
  }

  private drawFlower(x: number, y: number, sx: number, sy: number) {
    const T = this.tile, b = this.biome, ctx = this.ctx;
    const f = b.flower[Math.floor(hash2(x, y, 23) * b.flower.length) % b.flower.length];
    ctx.fillStyle = b.ground[0];
    ctx.fillRect(sx + T * 0.48, sy + T * 0.5, 2, T * 0.32);
    ctx.fillStyle = f;
    ctx.fillRect(sx + T * 0.38, sy + T * 0.32, 3, 3);
    ctx.fillRect(sx + T * 0.56, sy + T * 0.32, 3, 3);
    ctx.fillRect(sx + T * 0.47, sy + T * 0.24, 3, 3);
    ctx.fillRect(sx + T * 0.47, sy + T * 0.4, 3, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + T * 0.47, sy + T * 0.32, 3, 3);
  }

  private drawBridge(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(sx, sy, T, T);
    ctx.fillStyle = '#a8703e';
    for (let i = 0; i < 4; i++) ctx.fillRect(sx + 1, sy + 1 + i * (T / 4), T - 2, T / 4 - 2);
    ctx.fillStyle = '#3a2618';
    ctx.fillRect(sx + 2, sy + 2, 1.5, 1.5); ctx.fillRect(sx + T - 4, sy + 2, 1.5, 1.5);
    ctx.fillRect(sx + 2, sy + T - 4, 1.5, 1.5); ctx.fillRect(sx + T - 4, sy + T - 4, 1.5, 1.5);
  }

  private drawDoorMat(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(sx + T * 0.18, sy + T * 0.12, T * 0.64, T * 0.76);
    ctx.fillStyle = '#3a2618'; ctx.fillRect(sx + T * 0.26, sy + T * 0.2, T * 0.48, T * 0.6);
    ctx.fillStyle = '#c8a060'; ctx.fillRect(sx + T * 0.2, sy + T * 0.82, T * 0.6, T * 0.1);
  }

  // --------------------------------------------------------------- objetos --
  /** Sombra elíptica suave no chão, sob personagens, árvores e prédios. */
  private shadow(sx: number, sy: number, rx: number, ry: number, alpha = 0.2) {
    const ctx = this.ctx;
    ctx.fillStyle = `rgba(20,32,15,${alpha})`;
    ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }

  private drawTree(x: number, y: number): Drawable {
    const T = this.tile, b = this.biome;
    const v = hash2(x, y, 31);
    const tall = v < 0.25, fruity = v >= 0.65 && v < 0.9;
    return {
      sortY: (y + 1) * T, x, y,
      draw: (sx, sy) => {
        const ctx = this.ctx;
        this.shadow(sx + T / 2, sy + T * 0.96, T * 0.42, T * 0.1, 0.18);
        // tronco
        ctx.fillStyle = '#6b4423'; ctx.fillRect(sx + T * 0.42, sy + T * 0.45, T * 0.16, T * 0.52);
        ctx.fillStyle = '#4a2c14'; ctx.fillRect(sx + T * 0.52, sy + T * 0.45, T * 0.06, T * 0.52);
        // copa em cachos: 3 círculos densos, luz de cima-esquerda
        const cy = sy + (tall ? T * 0.18 : T * 0.3);
        const r = tall ? T * 0.44 : T * 0.4;
        ctx.fillStyle = b.treeDark;
        ctx.beginPath(); ctx.arc(sx + T * 0.24, sy + T * 0.44, T * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + T * 0.78, sy + T * 0.42, T * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = b.tree;
        ctx.beginPath(); ctx.arc(sx + T * 0.5, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = mixHex(b.tree, '#ffffff', 0.25);
        ctx.beginPath(); ctx.arc(sx + T * 0.38, cy - r * 0.3, r * 0.45, 0, Math.PI * 2); ctx.fill();
        if (fruity) {
          ctx.fillStyle = b.flower[(x + y) % b.flower.length];
          ctx.fillRect(sx + T * 0.3, sy + T * 0.42, 3, 3);
          ctx.fillRect(sx + T * 0.66, sy + T * 0.3, 3, 3);
        }
      },
    };
  }

  private drawWall(sx: number, sy: number) {
    // muro baixo de pedra (1 tile, sem ocupar a tela como os blocos 3D)
    const T = this.tile, b = this.biome, ctx = this.ctx;
    this.shadow(sx + T / 2, sy + T * 0.96, T * 0.4, T * 0.08, 0.15);
    ctx.fillStyle = b.cliff[1]; ctx.fillRect(sx + 1, sy + T * 0.34, T - 2, T * 0.62);
    ctx.fillStyle = b.cliff[2]; ctx.fillRect(sx + 1, sy + T * 0.16, T - 2, T * 0.2);
    ctx.fillStyle = b.cliff[3]; ctx.fillRect(sx + 1, sy + T * 0.16, T - 2, 2);
    ctx.fillStyle = b.cliff[3];
    ctx.fillRect(sx + T / 2 - 0.5, sy + T * 0.36, 1, T * 0.6);
    ctx.fillRect(sx + 1, sy + T * 0.64, T - 2, 1);
    ctx.fillStyle = b.cliff[0]; ctx.fillRect(sx + 1, sy + T * 0.94, T - 2, 2);
  }

  private drawFence(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    this.shadow(sx + T / 2, sy + T * 0.96, T * 0.36, T * 0.07, 0.15);
    ctx.fillStyle = '#f8fafc';
    for (const px of [0.18, 0.44, 0.7]) {
      ctx.fillRect(sx + T * px, sy + T * 0.34, T * 0.13, T * 0.62);
      // pontinha do mourão
      ctx.beginPath();
      ctx.moveTo(sx + T * px, sy + T * 0.34);
      ctx.lineTo(sx + T * (px + 0.065), sy + T * 0.22);
      ctx.lineTo(sx + T * (px + 0.13), sy + T * 0.34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(sx + T * 0.06, sy + T * 0.56, T * 0.88, T * 0.09);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(sx + T * 0.06, sy + T * 0.56 + T * 0.09, T * 0.88, 1);
  }

  private drawSign(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    this.shadow(sx + T / 2, sy + T * 0.96, T * 0.3, T * 0.07, 0.15);
    ctx.fillStyle = '#6b4423'; ctx.fillRect(sx + T * 0.46, sy + T * 0.42, T * 0.08, T * 0.54);
    ctx.fillStyle = '#2e7d32'; ctx.fillRect(sx + T * 0.1, sy + T * 0.06, T * 0.8, T * 0.42);
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
    ctx.strokeRect(sx + T * 0.1 + 1, sy + T * 0.06 + 1, T * 0.8 - 2, T * 0.42 - 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + T * 0.22, sy + T * 0.16, T * 0.56, 2);
    ctx.fillRect(sx + T * 0.22, sy + T * 0.28, T * 0.4, 2);
  }

  private drawPC(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    if (this.map?.id === 'quarto') {
      // PC do quarto: mesa de madeira + monitor aceso
      ctx.fillStyle = '#6b4423'; ctx.fillRect(sx + T * 0.06, sy + T * 0.58, T * 0.88, T * 0.32);
      ctx.fillStyle = '#1f2937'; ctx.fillRect(sx + T * 0.2, sy + T * 0.08, T * 0.6, T * 0.48);
      ctx.fillStyle = '#67e8f9'; ctx.fillRect(sx + T * 0.24, sy + T * 0.12, T * 0.52, T * 0.4);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + T * 0.3, sy + T * 0.16, T * 0.2, 2);
      return;
    }
    // terminal do Centro Kibo: balcão claro com tela ciano
    this.shadow(sx + T / 2, sy + T * 0.96, T * 0.3, T * 0.07, 0.15);
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(sx + T * 0.22, sy + T * 0.3, T * 0.56, T * 0.66);
    ctx.fillStyle = '#0ea5e9'; ctx.fillRect(sx + T * 0.28, sy + T * 0.36, T * 0.44, T * 0.3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + T * 0.32, sy + T * 0.4, T * 0.16, 2);
    ctx.fillStyle = '#1f2937'; ctx.fillRect(sx + T * 0.42, sy + T * 0.72, T * 0.16, T * 0.1);
  }

  private drawBed(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    ctx.fillStyle = '#8b5a2b'; ctx.fillRect(sx + T * 0.04, sy + T * 0.1, T * 0.92, T * 0.86);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(sx + T * 0.1, sy + T * 0.16, T * 0.8, T * 0.3);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(sx + T * 0.1, sy + T * 0.44, T * 0.8, T * 0.46);
    ctx.fillStyle = '#16a34a'; ctx.fillRect(sx + T * 0.1, sy + T * 0.44, T * 0.8, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + T * 0.16, sy + T * 0.2, T * 0.3, T * 0.18);
  }

  private drawTower(sx: number, sy: number) {
    const T = this.tile, ctx = this.ctx;
    this.shadow(sx + T / 2, sy + T * 0.97, T * 0.44, T * 0.1, 0.2);
    // corpo de pedra escura, 1,8 tile de altura, com ameias e ponta clara
    ctx.fillStyle = '#2a2440'; ctx.fillRect(sx + T * 0.16, sy - T * 0.72, T * 0.68, T * 1.68);
    ctx.fillStyle = '#3e3658'; ctx.fillRect(sx + T * 0.16, sy - T * 0.72, T * 0.68, T * 0.14);
    ctx.fillStyle = '#2a2440';
    for (const px of [0.16, 0.44, 0.72]) ctx.fillRect(sx + T * px, sy - T * 0.9, T * 0.12, T * 0.18);
    ctx.fillStyle = '#8ae8ff';
    ctx.beginPath();
    ctx.moveTo(sx + T * 0.1, sy - T * 0.9);
    ctx.lineTo(sx + T * 0.5, sy - T * 1.25);
    ctx.lineTo(sx + T * 0.9, sy - T * 0.9);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6a8'; ctx.fillRect(sx + T * 0.42, sy - T * 0.4, T * 0.16, T * 0.22);
    ctx.fillStyle = '#5a5078'; ctx.fillRect(sx + T * 0.16, sy + T * 0.5, T * 0.68, 2);
  }

  private drawBuilding(x: number, y: number, kind: 'H' | 'L' | 'C' | 'G'): Drawable {
    const T = this.tile;
    const conf = {
      H: { wall: '#f5ead0', wallDark: '#d9c9a3', roof: '#ef4444', roofDark: '#7f1d1d' },
      L: { wall: '#e0f2fe', wallDark: '#b3d9f2', roof: '#0ea5e9', roofDark: '#0c4a6e' },
      C: { wall: '#fef3c7', wallDark: '#ecd9a0', roof: '#22c55e', roofDark: '#14532d' },
      G: { wall: '#e2e8f0', wallDark: '#bcc6d4', roof: '#f59e0b', roofDark: '#78350f' },
    }[kind];
    return {
      sortY: (y + 1) * T, x, y,
      draw: (sx, sy) => {
        const ctx = this.ctx;
        const cx = sx + T / 2; // centro do tile-base
        const bottom = sy + T; // base do prédio = base do tile
        const wallH = T * 1.0;
        const eavesY = bottom - wallH;
        const ridgeY = eavesY - T * 0.72;
        const halfW = T; // prédio com 2 tiles de largura, centrado no tile
        this.shadow(cx, bottom - 1, T * 0.95, T * 0.12, 0.18);
        // parede
        ctx.fillStyle = conf.wall;
        ctx.fillRect(cx - halfW, eavesY, halfW * 2, wallH);
        ctx.fillStyle = conf.wallDark;
        ctx.fillRect(cx - halfW, bottom - 3, halfW * 2, 3);
        ctx.fillRect(cx + halfW - 3, eavesY, 3, wallH);
        // telhado de duas águas: triângulo com beiral e linhas de telha
        ctx.fillStyle = conf.roof;
        ctx.beginPath();
        ctx.moveTo(cx - halfW - 3, eavesY);
        ctx.lineTo(cx, ridgeY);
        ctx.lineTo(cx + halfW + 3, eavesY);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = conf.roofDark;
        ctx.fillRect(cx - halfW - 3, eavesY - 1, halfW * 2 + 6, 2);
        const midY = eavesY - (eavesY - ridgeY) * 0.45;
        const midHalf = halfW * 0.55;
        ctx.fillRect(cx - midHalf, midY, midHalf * 2, 1.5);
        const topY = eavesY - (eavesY - ridgeY) * 0.8;
        const topHalf = halfW * 0.22;
        ctx.fillRect(cx - topHalf, topY, topHalf * 2, 1.5);
        // janelas com brilho quente
        for (const wx of [-0.62, 0.62]) {
          const jx = cx + T * wx - T * 0.17, jy = eavesY + T * 0.2;
          ctx.fillStyle = '#fff6a8'; ctx.fillRect(jx, jy, T * 0.34, T * 0.34);
          ctx.fillStyle = '#7a6a3a';
          ctx.fillRect(jx + T * 0.16, jy, 1.5, T * 0.34);
          ctx.fillRect(jx, jy + T * 0.16, T * 0.34, 1.5);
        }
        // porta na fachada
        ctx.fillStyle = '#5a3418';
        ctx.fillRect(cx - T * 0.18, bottom - T * 0.55, T * 0.36, T * 0.55);
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(cx + T * 0.11, bottom - T * 0.28, 1.8, 0, Math.PI * 2); ctx.fill();
        if (kind === 'C') {
          // cruz verde do Centro Kibo acima da porta
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(cx - 1.5, eavesY + T * 0.08, 3, T * 0.2);
          ctx.fillRect(cx - T * 0.07, eavesY + T * 0.13, T * 0.14, 3);
        }
        if (kind === 'G') {
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath(); ctx.arc(cx, eavesY + T * 0.16, T * 0.09, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#78350f';
          ctx.beginPath(); ctx.arc(cx, eavesY + T * 0.16, T * 0.05, 0, Math.PI * 2); ctx.fill();
        }
      },
    };
  }

  /** Desenha um sprite (jogador, seguidor ou NPC) com sombra elíptica. */
  private drawSpriteAt(url: string, pxTile: number, pyTile: number, sizeMul: number, bobPx: number) {
    const T = this.tile, ctx = this.ctx;
    const img = imgFor(url);
    if (!img.complete || !img.naturalWidth) return;
    const ox = (this.camTX * T - this.vw / 2);
    const oy = (this.camTY * T - this.vh / 2);
    const cx = (pxTile + 0.5) * T - ox;
    const feetY = (pyTile + 1) * T - oy;
    const s = T * sizeMul;
    const shrink = Math.max(0.7, 1 - (bobPx / T) * 1.6);
    this.shadow(cx, feetY - 1, T * 0.3 * shrink, T * 0.09 * shrink, 0.26);
    ctx.drawImage(img, cx - s / 2, feetY - s - bobPx, s, s);
  }

  // ---------------------------------------------------------------- render --
  render() {
    const now = performance.now();
    const dt = this.lastNow ? Math.min(0.05, (now - this.lastNow) / 1000) : 0.016;
    this.lastNow = now;
    this.clock += dt;
    if (this.backdropMode) this.backdropT += dt;
    const ctx = this.ctx;
    // o canvas pode ter mudado de tamanho (rotação do celular): reajusta
    if (this.canvas.clientWidth !== this.vw || this.canvas.clientHeight !== this.vh) this.resize();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    // fora do mapa é grama escura do bioma, nunca céu vazio
    ctx.fillStyle = this.biome.ground[0];
    ctx.fillRect(0, 0, this.vw, this.vh);
    const map = this.map;
    if (!map) return;
    const T = this.tile;
    if (this.backdropMode) {
      // panorama lento da Vila Aurora, sem jogador
      this.camTX = map.w / 2 + Math.sin(this.backdropT * 0.1) * 1.6;
      this.camTY = map.h / 2 + Math.cos(this.backdropT * 0.07) * 1.0;
      this.clampCamera();
    }
    const ox = this.camTX * T - this.vw / 2;
    const oy = this.camTY * T - this.vh / 2;
    const x0 = Math.max(0, Math.floor(ox / T));
    const x1 = Math.min(map.w - 1, Math.ceil((ox + this.vw) / T));
    const y0 = Math.max(0, Math.floor(oy / T));
    const y1 = Math.min(map.h - 1, Math.ceil((oy + this.vh) / T));

    // 1) chão por tile (grama, água, caminhos, grama alta, flores, ponte, porta)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = (map.rows[y]?.[x] || '.') as Tile;
      this.drawGroundTile(x, y, ch, x * T - ox, y * T - oy);
    }

    // 2) objetos e personagens ordenados pela base Y (depth sort DS):
    // quem está atrás da casa some atrás do telhado; quem está na frente
    // aparece por cima dela. O jogador nunca fica por cima do telhado.
    const items: Drawable[] = [];
    // varredura 2 linhas acima: telhado da torre e copa das árvores passam do tile
    const oy0 = Math.max(0, y0 - 2);
    for (let y = oy0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const ch = (map.rows[y]?.[x] || '.') as Tile;
      if (ch === 'T') items.push(this.drawTree(x, y));
      else if (ch === 'H' && this.map?.id === 'quarto') items.push({ sortY: (y + 1) * T, x, y, draw: (sx, sy) => this.drawBed(sx, sy) });
      else if (ch === 'H' || ch === 'L' || ch === 'C' || ch === 'G') items.push(this.drawBuilding(x, y, ch));
      else if (ch === '#') items.push({ sortY: (y + 1) * T, x, y, draw: (sx, sy) => this.drawWall(sx, sy) });
      else if (ch === 'f') items.push({ sortY: (y + 1) * T, x, y, draw: (sx, sy) => this.drawFence(sx, sy) });
      else if (ch === 'S') items.push({ sortY: (y + 1) * T, x, y, draw: (sx, sy) => this.drawSign(sx, sy) });
      else if (ch === 'P') items.push({ sortY: (y + 1) * T, x, y, draw: (sx, sy) => this.drawPC(sx, sy) });
      else if (ch === 'E') items.push({ sortY: (y + 1) * T, x, y, draw: (sx, sy) => this.drawTower(sx, sy) });
    }
    // personagens entram na mesma ordenação, pela base (pés)
    const bobPx = this.bob * T;
    if (this.followerUrl) {
      const sY = (this.fy + 1) * T;
      items.push({ sortY: sY, x: 0, y: 0, draw: () => this.drawSpriteAt(this.followerUrl!, this.fx, this.fy, 0.85, bobPx * 0.8) });
    }
    for (const n of this.npcs) {
      items.push({ sortY: (n.y + 1) * T, x: 0, y: 0, draw: () => this.drawSpriteAt(n.url, n.x, n.y, 1, 0) });
    }
    if (this.playerUrl) {
      const sY = (this.py + 1) * T;
      items.push({ sortY: sY, x: 0, y: 0, draw: () => this.drawSpriteAt(this.playerUrl!, this.px, this.py, 1, bobPx) });
    }
    items.sort((a, b) => a.sortY - b.sortY);
    for (const it of items) it.draw(it.x * T - ox, it.y * T - oy);
    // 3) seta do Modo Guiado: seta verde flutuante sobre o tile alvo
    if (this.arrow.visible) {
      const cx = (this.arrow.x + 0.5) * T - ox;
      const tipY = (this.arrow.y + 0.5) * T - oy - T * 0.55 + Math.sin(this.clock * 4) * 3;
      ctx.fillStyle = '#a3e635';
      ctx.strokeStyle = '#365314'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, tipY);
      ctx.lineTo(cx - T * 0.26, tipY - T * 0.42);
      ctx.lineTo(cx - T * 0.1, tipY - T * 0.42);
      ctx.lineTo(cx - T * 0.1, tipY - T * 0.72);
      ctx.lineTo(cx + T * 0.1, tipY - T * 0.72);
      ctx.lineTo(cx + T * 0.1, tipY - T * 0.42);
      ctx.lineTo(cx + T * 0.26, tipY - T * 0.42);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // 4) partículas do bioma (pontinhos 2D animados)
    this.drawParticles(ox, oy, dt);
  }

  private drawParticles(ox: number, oy: number, dt: number) {
    const T = this.tile, ctx = this.ctx, map = this.map;
    if (!map || !this.particles.length) return;
    const b = this.biome;
    for (const p of this.particles) {
      p.x += p.vx * dt + Math.sin(this.clock * 1.5 + p.phase) * 0.008;
      p.y += p.vy * dt;
      if (p.y > map.h + 0.5) { p.y = -0.5; p.x = Math.random() * map.w; }
      if (p.y < -0.5) { p.y = map.h + 0.5; p.x = Math.random() * map.w; }
      if (p.x < -0.5) p.x = map.w + 0.5;
      if (p.x > map.w + 0.5) p.x = -0.5;
      const sx = p.x * T - ox, sy = p.y * T - oy;
      if (sx < -6 || sx > this.vw + 6 || sy < -6 || sy > this.vh + 6) continue;
      const tw = b.particle === 'brilho' ? 0.45 + 0.4 * Math.sin(this.clock * 3 + p.phase) : 0.75;
      ctx.globalAlpha = tw;
      ctx.fillStyle = b.particleColor;
      if (b.particle === 'petala' || b.particle === 'folha') {
        ctx.fillRect(sx - p.size / 2, sy - p.size / 4, p.size, p.size / 2);
      } else {
        ctx.beginPath(); ctx.arc(sx, sy, p.size / 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}
