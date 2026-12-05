// Mundo 2.5D leve em Three.js: low-poly, câmera inclinada fixa, billboards 2D.
import * as THREE from 'three';
import { sprite, makeTrainerSprite, makePlayerSprite } from './sprites';
import type { Appearance } from '../data/customization';

export interface MapDef { id: string; name: string; w: number; h: number; rows: string[]; ground: number; waterColor?: number; }
export type Tile = '.' | '#' | 'T' | 'g' | 'w' | 'H' | 'L' | 'C' | 'G' | 'B' | 'F' | 'P' | 'D' | 'E';

const TILE_COLORS: Record<string, number> = { '.': 0x7ec850, g: 0x4caf50, w: 0x38bdf8, '#': 0x8d6e63 };

export class WorldRenderer {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  playerSprite: THREE.Sprite | null = null;
  followerSprite: THREE.Sprite | null = null;
  npcSprites: THREE.Sprite[] = [];
  arrow: THREE.Mesh | null = null;
  private group = new THREE.Group();
  private tileSize = 2;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    this.scene.background = new THREE.Color(0x87ceeb);
    this.scene.fog = new THREE.Fog(0x87ceeb, 30, 70);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x4a7c59, 1.1); this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff2cc, 1.2); sun.position.set(10, 20, 5); this.scene.add(sun);
    this.scene.add(this.group);
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() { const w = window.innerWidth, h = window.innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  private tex(dataUrl: string): THREE.Texture {
    const t = new THREE.CanvasTexture(new Image());
    const img = new Image(); img.src = dataUrl;
    const tex = new THREE.Texture(img); tex.needsUpdate = true; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }
  private spriteFrom(url: string, scale = 1.8): THREE.Sprite {
    const mat = new THREE.SpriteMaterial({ map: this.tex(url), transparent: true });
    const s = new THREE.Sprite(mat); s.scale.set(scale, scale, 1); return s;
  }
  loadMap(map: MapDef, playerId: number | null, followerId: number | null, npcs: { x: number; y: number; color: string; label: string }[], appearance?: Appearance | null) {
    // limpa grupo
    while (this.group.children.length) { const c = this.group.children.pop()!; this.group.remove(c); }
    this.npcSprites = [];
    const groundColor = TILE_COLORS['.'];
    const ground = new THREE.Mesh(new THREE.BoxGeometry(map.w * this.tileSize, 0.4, map.h * this.tileSize), new THREE.MeshLambertMaterial({ color: groundColor }));
    ground.position.set((map.w * this.tileSize) / 2 - 1, -0.2, (map.h * this.tileSize) / 2 - 1); this.group.add(ground);
    const box = (x: number, y: number, w: number, h: number, d: number, color: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x * this.tileSize, h / 2, y * this.tileSize); this.group.add(m); return m; };
    const cone = (x: number, y: number, color: number) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.2, 4), new THREE.MeshLambertMaterial({ color })); m.position.set(x * this.tileSize, 2.4, y * this.tileSize); m.rotation.y = Math.PI / 4; this.group.add(m); };
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const ch = map.rows[y]?.[x] || '.';
      if (ch === 'T') { box(x, y, 0.5, 2.2, 0.5, 0x6b4423); cone(x, y, 0x2e7d32); }
      else if (ch === 'g') { box(x, y, 1.8, 0.3, 1.8, 0x43a047); }
      else if (ch === 'w') { box(x, y, 1.9, 0.2, 1.9, 0x0284c7); }
      else if (ch === 'H') { box(x, y, 3, 2.2, 3, 0xf5f5dc); const r = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.6, 4), new THREE.MeshLambertMaterial({ color: 0xef4444 })); r.position.set(x * this.tileSize, 3, y * this.tileSize); r.rotation.y = Math.PI / 4; this.group.add(r); }
      else if (ch === 'L') { box(x, y, 4, 2.4, 3, 0xe0f2fe); box(x, y, 4.2, 0.4, 3.2, 0x0ea5e9); }
      else if (ch === 'C') { box(x, y, 3.5, 2.6, 3, 0xfef3c7); box(x, y, 3.7, 0.4, 3.2, 0x22c55e); }
      else if (ch === 'G') { box(x, y, 4, 2.8, 3, 0xd1d5db); box(x, y, 1.2, 2, 0.4, 0x7c2d12); }
      else if (ch === 'B') { box(x, y, 1.8, 0.4, 4, 0x92400e); }
      else if (ch === 'F') { box(x, y, 0.6, 0.8, 0.6, 0xf472b6); }
      else if (ch === '#') { box(x, y, 1.8, 1.6, 1.8, 0x78716c); }
      else if (ch === 'E') { box(x, y, 2.5, 3, 2.5, 0x1f2937); }
    }
    // seta luminosa do Modo Guiado
    const arrowGeo = new THREE.ConeGeometry(0.7, 1.6, 4);
    this.arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xa3e635 }));
    this.arrow.rotation.x = Math.PI; this.arrow.visible = false; this.group.add(this.arrow);
    // jogador / seguidor / NPCs como billboards
    if (appearance) { this.playerSprite = this.spriteFrom(makePlayerSprite(appearance)); this.group.add(this.playerSprite); }
    else if (playerId !== null) { this.playerSprite = this.spriteFrom(sprite(playerId, 'front')); this.group.add(this.playerSprite); }
    if (followerId !== null) { this.followerSprite = this.spriteFrom(sprite(followerId, 'front'), 1.4); this.group.add(this.followerSprite); }
    for (const n of npcs) { const s = this.spriteFrom(makeTrainerSprite(n.color)); s.position.set(n.x * this.tileSize, 1, n.y * this.tileSize); this.group.add(s); this.npcSprites.push(s); }
  }
  setPositions(px: number, py: number, fx?: number, fy?: number) {
    const t = this.tileSize;
    if (this.playerSprite) this.playerSprite.position.set(px * t, 1.1, py * t);
    if (this.followerSprite && fx !== undefined && fy !== undefined) this.followerSprite.position.set(fx * t, 0.9, fy * t);
    // câmera inclinada fixa seguindo o jogador
    this.camera.position.set(px * t + 0, 14, py * t + 11);
    this.camera.lookAt(px * t, 0, py * t - 1);
  }
  setArrow(x: number, y: number, visible: boolean) { if (!this.arrow) return; this.arrow.visible = visible; this.arrow.position.set(x * this.tileSize, 2.2 + Math.sin(Date.now() / 300) * 0.25, y * this.tileSize); this.arrow.rotation.y = Date.now() / 500; }
  render() { this.renderer.render(this.scene, this.camera); }
}