// Mundo 2.5D em Three.js, linguagem visual do Luzaria aplicada ao 3D:
// chão com textura procedural (ruído em duas escalas + tufos/flores),
// paleta por bioma, céu em gradiente, sol quente com sombras, blobs de
// sombra, árvores/casas com volume e rampa de tons, água e grama animadas,
// partículas ambiente por mapa e câmera suave com lerp.
import * as THREE from 'three';
import { sprite, makeTrainerSprite, makePlayerSprite } from './sprites';
import type { Appearance } from '../data/customization';
import {
  biomeFor, groundTexture, waterTexture, stoneTexture, roofTexture,
  skyTexture, mixHex, type Biome,
} from './palette';

export interface MapDef { id: string; name: string; w: number; h: number; rows: string[]; ground: number; waterColor?: number; }
export type Tile = '.' | '#' | 'T' | 'g' | 'w' | 'H' | 'L' | 'C' | 'G' | 'B' | 'F' | 'P' | 'D' | 'E';

function canvasTex(c: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  return t;
}
function dataUrlTex(url: string): THREE.Texture {
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  img.onload = () => { tex.needsUpdate = true; };
  img.src = url;
  tex.needsUpdate = true;
  return tex;
}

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
  private camTarget = new THREE.Vector3(0, 12, 9);
  private camLook = new THREE.Vector3(0, 0, 0);
  private waterTex: THREE.CanvasTexture | null = null;
  private waterMats: THREE.MeshLambertMaterial[] = [];
  private grassMeshes: THREE.Mesh[] = [];
  private particles: THREE.Points | null = null;
  private particleVel: Float32Array | null = null;
  private clock = 0;
  private backdropMode = false;
  private backdropAngle = 0;
  private sun: THREE.DirectionalLight;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    const hemi = new THREE.HemisphereLight(0xfff6d8, 0x3d6b4a, 1.05); this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffe9a8, 1.6);
    this.sun.position.set(14, 24, 8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.left = -24; this.sun.shadow.camera.right = 24;
    this.sun.shadow.camera.top = 24; this.sun.shadow.camera.bottom = -24;
    this.sun.shadow.camera.far = 80;
    this.scene.add(this.sun);
    this.scene.add(this.group);
    this.setSky(biomeFor('vila-aurora'));
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  private setSky(b: Biome) {
    const tex = canvasTex(skyTexture(b));
    this.scene.background = tex;
    this.scene.fog = new THREE.Fog(new THREE.Color(b.sky[1]), 34, 78);
  }
  resize() { const w = window.innerWidth, h = window.innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  private spriteFrom(url: string, scale = 2.1): THREE.Sprite {
    const mat = new THREE.SpriteMaterial({ map: dataUrlTex(url), transparent: true });
    const s = new THREE.Sprite(mat); s.scale.set(scale, scale, 1); return s;
  }
  /** Sombra suave em forma de elipse no chão, sob personagens e árvores. */
  private blobShadow(x: number, y: number, r: number): THREE.Mesh {
    const geo = new THREE.CircleGeometry(r, 20);
    const mat = new THREE.MeshBasicMaterial({ color: 0x14200f, transparent: true, opacity: 0.28, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x * this.tileSize, 0.06, y * this.tileSize);
    this.group.add(m); return m;
  }

  loadMap(map: MapDef, playerId: number | null, followerId: number | null, npcs: { x: number; y: number; color: string; label: string }[], appearance?: Appearance | null) {
    this.backdropMode = false;
    while (this.group.children.length) { const c = this.group.children.pop()!; this.group.remove(c); }
    this.npcSprites = []; this.waterMats = []; this.grassMeshes = [];
    this.particles = null; this.particleVel = null;
    const b = biomeFor(map.id);
    this.setSky(b);
    const t = this.tileSize;
    const groundTex = canvasTex(groundTexture(b, map.id.length * 13 + 5), Math.max(2, Math.round(map.w / 4)));
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(map.w * t, map.h * t),
      new THREE.MeshLambertMaterial({ map: groundTex }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((map.w * t) / 2 - 1, 0, (map.h * t) / 2 - 1);
    ground.receiveShadow = true;
    this.group.add(ground);
    const stoneTex = canvasTex(stoneTexture(b));
    const waterTex = canvasTex(waterTexture(b), 1);
    this.waterTex = waterTex;
    const lam = (color: number, map?: THREE.Texture) => new THREE.MeshLambertMaterial({ color, map });
    const box = (x: number, y: number, w: number, h: number, d: number, color: number, map?: THREE.Texture) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color, map));
      m.position.set(x * t, h / 2, y * t); m.castShadow = true; m.receiveShadow = true; this.group.add(m); return m;
    };
    const trunkMat = lam(0x6b4423);
    const tree = (x: number, y: number) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.6, 6), trunkMat);
      trunk.position.set(x * t, 0.8, y * t); trunk.castShadow = true; this.group.add(trunk);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.4, 7), lam(parseInt(b.tree.slice(1), 16)));
      c1.position.set(x * t, 2.6, y * t); c1.castShadow = true; this.group.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.8, 7), lam(parseInt(mixHex(b.tree, '#ffffff', 0.25).slice(1), 16)));
      c2.position.set(x * t, 3.8, y * t); c2.castShadow = true; this.group.add(c2);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 7, 6), lam(parseInt(mixHex(b.tree, '#ffffff', 0.45).slice(1), 16)));
      c3.position.set(x * t, 4.6, y * t); this.group.add(c3);
      this.blobShadow(x, y, 1.1);
    };
    const roofTex = (base: string, dark: string) => canvasTex(roofTexture(base, dark));
    const building = (x: number, y: number, w: number, h: number, d: number, wall: number, roofBase: string, roofDark: string) => {
      box(x, y, w, h, d, wall);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 1.5, 4), new THREE.MeshLambertMaterial({ map: roofTex(roofBase, roofDark) }));
      roof.position.set(x * t, h + 0.7, y * t); roof.rotation.y = Math.PI / 4; roof.castShadow = true; this.group.add(roof);
      // janelas com brilho
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xfff6a8 }));
      win.position.set(x * t - w / 4, h * 0.55, y * t + d / 2 + 0.02); this.group.add(win);
      const win2 = win.clone(); win2.position.x = x * t + w / 4; this.group.add(win2);
      // porta na fachada
      const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.4), new THREE.MeshBasicMaterial({ color: 0x5a3418 }));
      door.position.set(x * t, 0.7, y * t + d / 2 + 0.02); this.group.add(door);
      this.blobShadow(x, y, Math.max(w, d) * 0.6);
    };
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
      const ch = map.rows[y]?.[x] || '.';
      if (ch === 'T') tree(x, y);
      else if (ch === 'g') {
        const g = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), lam(parseInt(mixHex(b.ground[2], '#ffffff', 0.1).slice(1), 16)));
        g.position.set(x * t, 0.55, y * t); g.castShadow = true; this.group.add(g); this.grassMeshes.push(g);
        const g2 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 4), lam(parseInt(b.ground[1].slice(1), 16)));
        g2.position.set(x * t + 0.5, 0.45, y * t + 0.4); this.group.add(g2); this.grassMeshes.push(g2);
      } else if (ch === 'w') {
        const wm = new THREE.MeshLambertMaterial({ map: waterTex, color: 0xffffff, transparent: true, opacity: 0.92 });
        this.waterMats.push(wm);
        const wmesh = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.25, 1.9), wm);
        wmesh.position.set(x * t, 0.12, y * t); this.group.add(wmesh);
      } else if (ch === 'H') building(x, y, 3, 2.2, 3, 0xf5ead0, '#ef4444', '#7f1d1d');
      else if (ch === 'L') building(x, y, 4, 2.4, 3, 0xe0f2fe, '#0ea5e9', '#0c4a6e');
      else if (ch === 'C') building(x, y, 3.5, 2.6, 3, 0xfef3c7, '#22c55e', '#14532d');
      else if (ch === 'G') { building(x, y, 4, 2.8, 3, 0xe2e8f0, '#f59e0b', '#78350f'); }
      else if (ch === 'B') box(x, y, 1.8, 0.4, 4, 0x92400e, stoneTex);
      else if (ch === 'F') {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.7, 5), lam(0x22c55e));
        stem.position.set(x * t, 0.35, y * t); this.group.add(stem);
        const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), lam(parseInt(b.flower[(x + y) % b.flower.length].slice(1), 16)));
        bloom.position.set(x * t, 0.85, y * t); this.group.add(bloom);
      } else if (ch === '#') box(x, y, 1.8, 1.5, 1.8, 0xffffff, stoneTex);
      else if (ch === 'E') {
        box(x, y, 2.5, 3, 2.5, 0x2a2440);
        const top = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.8, 4), lam(0x8ae8ff));
        top.position.set(x * t, 3.9, y * t); top.rotation.y = Math.PI / 4; this.group.add(top);
        this.blobShadow(x, y, 1.8);
      } else if (ch === 'P') box(x, y, 1.2, 1, 1, 0x67e8f9);
    }
    // partículas ambiente do bioma
    if (b.particle !== 'nenhum') this.spawnParticles(b, map);
    // seta luminosa do Modo Guiado
    const arrowGeo = new THREE.ConeGeometry(0.7, 1.6, 4);
    this.arrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: 0xa3e635 }));
    this.arrow.rotation.x = Math.PI; this.arrow.visible = false; this.group.add(this.arrow);
    // jogador / seguidor / NPCs como billboards, com sombra no chão
    if (appearance) { this.playerSprite = this.spriteFrom(makePlayerSprite(appearance)); this.group.add(this.playerSprite); }
    else if (playerId !== null) { this.playerSprite = this.spriteFrom(sprite(playerId, 'front')); this.group.add(this.playerSprite); }
    if (followerId !== null) { this.followerSprite = this.spriteFrom(sprite(followerId, 'front'), 1.6); this.group.add(this.followerSprite); }
    for (const n of npcs) {
      const s = this.spriteFrom(makeTrainerSprite(n.color)); s.position.set(n.x * this.tileSize, 1.1, n.y * this.tileSize);
      this.group.add(s); this.npcSprites.push(s); this.blobShadow(n.x, n.y, 0.8);
    }
  }
  private spawnParticles(b: Biome, map: MapDef) {
    const N = 60;
    const pos = new Float32Array(N * 3);
    this.particleVel = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = Math.random() * map.w * this.tileSize;
      pos[i * 3 + 1] = 1 + Math.random() * 6;
      pos[i * 3 + 2] = Math.random() * map.h * this.tileSize;
      this.particleVel[i * 3] = (Math.random() - 0.5) * 0.4;
      this.particleVel[i * 3 + 1] = b.particle === 'neve' ? -0.5 : b.particle === 'faisca' ? 0.6 : -0.15;
      this.particleVel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: new THREE.Color(b.particleColor), size: 0.22, transparent: true, opacity: 0.85, sizeAttenuation: true });
    this.particles = new THREE.Points(geo, mat);
    this.group.add(this.particles);
  }
  /** Cenário de fundo da tela de título: Vila Aurora vista de longe, câmera lenta. */
  loadTitleBackdrop(map: MapDef) {
    this.loadMap(map, null, null, [], undefined);
    this.backdropMode = true;
    this.backdropAngle = 0;
  }
  setPositions(px: number, py: number, fx?: number, fy?: number) {
    const t = this.tileSize;
    if (this.playerSprite) this.playerSprite.position.set(px * t, 1.2, py * t);
    if (this.followerSprite && fx !== undefined && fy !== undefined) this.followerSprite.position.set(fx * t, 1.0, fy * t);
    // câmera com lerp: segue suave, sem tremor, um pouco mais próxima
    const tx = px * t, tz = py * t;
    this.camTarget.lerp(new THREE.Vector3(tx, 11.5, tz + 9.5), 0.12);
    this.camLook.lerp(new THREE.Vector3(tx, 0, tz - 1), 0.12);
    this.camera.position.copy(this.camTarget);
    this.camera.lookAt(this.camLook);
    if (this.sun) { this.sun.position.set(tx + 14, 24, tz + 8); this.sun.target.position.set(tx, 0, tz); this.sun.target.updateMatrixWorld(); }
  }
  setArrow(x: number, y: number, visible: boolean) { if (!this.arrow) return; this.arrow.visible = visible; this.arrow.position.set(x * this.tileSize, 2.2 + Math.sin(Date.now() / 300) * 0.25, y * this.tileSize); this.arrow.rotation.y = Date.now() / 500; }
  render() {
    this.clock += 0.016;
    if (this.waterTex) { this.waterTex.offset.x = Math.sin(this.clock * 0.5) * 0.08; this.waterTex.offset.y = this.clock * 0.02; }
    for (let i = 0; i < this.grassMeshes.length; i++) {
      const g = this.grassMeshes[i];
      g.rotation.z = Math.sin(this.clock * 1.6 + i * 0.7) * 0.12;
    }
    if (this.particles && this.particleVel) {
      const attr = this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + this.particleVel[i * 3 + 1] * 0.016;
        let x = attr.getX(i) + this.particleVel[i * 3] * 0.016 + Math.sin(this.clock + i) * 0.004;
        if (y < 0.5) y = 6.5; if (y > 7) y = 1;
        if (x < 0) x = 38; if (x > 40) x = 0;
        attr.setY(i, y); attr.setX(i, x);
      }
      attr.needsUpdate = true;
    }
    if (this.backdropMode) {
      this.backdropAngle += 0.0012;
      const r = 16;
      this.camera.position.set(Math.sin(this.backdropAngle) * r, 13, 10 + Math.cos(this.backdropAngle) * r * 0.5);
      this.camera.lookAt(18, 0, 12);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
