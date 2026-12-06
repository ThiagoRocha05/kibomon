// KiboMon: A Jornada dos Guardiões — lógica principal do jogo.
import { WorldRenderer } from './engine/renderer';
import { MAPS, buildingFootprint, isWalkable, isGrass, MAP_ORDER, ROUTE_INFO, MAP_META, exitGate, gymOfMap } from './world/maps';
import { getMove, maxPP } from './data/moves';
import { CITIES, GYMS, QUESTS, STORY_INTRO, PROFESSOR_LINES, ELITE_FOUR, ELITE_FOUR_2, CHAMPION, CHAMPION_2, HIDDEN_TECHNIQUES, badgeGoal, type GymDef } from './data/world';
import { getKiboMon, DEX_SIZE } from './data/kibomons';
import { EXTRA_WILD } from './world/encounters';
import { describeAppearance } from './data/customization';
import { makePartyMon, calcDamage, gainXp, movesFor, tryCapture, wildMonFor, trainerTeam, type PartyMon } from './battle/battle';
import { ui, toast } from './ui/ui';
import { input, type Dir } from './engine/input';
import { audio } from './audio/audio';
import { narration } from './audio/narration';
import { saveGame, loadGame, hasSave, exportSave, importSave } from './engine/save';
import { defaultState, migrateState, type GameState } from './engine/state';
import { showCreator } from './ui/creator';
import { puzzleUI } from './ui/puzzle';
import { guide } from './ui/guide';
import { gymPuzzle, WORLD_PUZZLES } from './world/puzzles';


export class Game {
  state: GameState = defaultState();
  renderer: WorldRenderer;
  private lastDir: Dir = 'down';
  // Posição contínua (em tiles, com fração) — D9: movimento em pixel, sem passo travado.
  private fx = 5; private fy = 5;
  private ffx = 5; private ffy = 6;
  private prevTile = { x: 5, y: 6 };
  private footprint = new Set<string>();
  private walkPhase = 0; private bobAmp = 0;
  private moveTarget: { x: number; y: number } | null = null;
  private lastFrameAt = 0;
  private playAccum = 0;
  private inBattle = false;
  private battleLocked = false;
  /** Posição dos NPCs do mapa atual (colisão: não dá para atravessar ninguém). */
  private npcs: { x: number; y: number }[] = [];
  /** PP dos golpes do parceiro atual, só dentro da batalha (referência 3, DS). */
  private battlePP: Record<string, number> = {};
  private initBattlePP() {
    this.battlePP = {};
    for (const mv of movesFor(this.state.party[0])) this.battlePP[mv] = maxPP(mv);
  }
  private battle: { enemy: PartyMon; enemyTeam: PartyMon[]; enemyIdx: number; enemyName: string; isWild: boolean; isTrainer: boolean; gymId?: number; intermediateGymId?: number; eliteIdx?: number; league?: 1 | 2; isChampion?: boolean; isRival?: boolean; log: string } | null = null;
  /** Aviso de parceiro fraco: só uma vez por batalha. */
  private battleWeakWarned = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WorldRenderer(canvas);
    narration.enabled = false;
  }

  start() {
    input.attach();
    input.onConfirm = () => this.onConfirm();
    input.onCancel = () => this.onCancel();
    input.onMenu = () => this.openMenu();
    audio.setVolume(this.state.volume);
    ui.worldBusy = () => this.renderer.busy;
    // direcional: segurar anda; ao soltar depois de segurar, não sobra passo guardado para o lado errado
    let padSince = 0;
    ui.renderTouch({ dir: (d) => { if (d) { padSince = performance.now(); input.pressDir(d); } else { input.pressDir(null); if (performance.now() - padSince > 140) input.clearBuffer(); } }, confirm: () => this.onConfirm(), cancel: () => this.onCancel() });
    this.showTitle();
    this.loop();
  }

  private loop = () => {
    requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, this.lastFrameAt ? (now - this.lastFrameAt) / 1000 : 0.016);
    this.lastFrameAt = now;
    if (!this.inBattle && !ui.isDialogOpen() && !ui.isMenuOpen() && this.state.started) {
      this.tryMove(dt);
      // autosave por intervalo real (30 s), não por resto de relógio
      this.playAccum += dt;
      if (this.playAccum >= 30) { this.playAccum = 0; this.state.playtimeMin += 0.5; this.save(); }
    }
    // bob do passo: some suavemente quando o jogador para
    const moving = !!input.dir || !!input.bufferedDir();
    const wantBob = moving && this.state.started && !this.inBattle ? 1 : 0;
    this.bobAmp += (wantBob - this.bobAmp) * (1 - Math.exp(-dt * 10));
    const bob = Math.abs(Math.sin(this.walkPhase)) * 0.18 * this.bobAmp;
    this.renderer.setPositions(this.fx, this.fy, this.ffx, this.ffy, dt, bob);
    // pose: direção do último passo; quadros 1 e 3 só durante o passo (alterna perna a cada tile)
    {
      const cyc = ((this.walkPhase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const q = Math.floor(cyc / (Math.PI / 2));
      this.renderer.setPose(this.lastDir, this.moveTarget ? [1, 0, 3, 0][q] : 0);
      this.refreshActionHint();
      this.renderer.busy = !!this.moveTarget || !!input.dir || this.transitioning;
    }
    if (this.state.guided && this.state.started && MAP_ORDER.includes(this.state.mapId)) { const t = this.guidedTarget(); this.renderer.setArrow(t.x, t.y, true); } else this.renderer.setArrow(0, 0, false);
    this.renderer.render();
  };

  private guidedTarget(): { x: number; y: number } {
    const s = this.state; const map = MAPS[s.mapId]; const meta = MAP_META[s.mapId];
    if (!map) return { x: 9, y: 13 };
    const find = (ch: string, fromBottom = false): { x: number; y: number } | null => {
      const ys = [...Array(map.h).keys()]; if (fromBottom) ys.reverse();
      for (const y of ys) { const x = map.rows[y]?.indexOf(ch); if (x !== undefined && x >= 0) return { x, y }; }
      return null;
    };
    const inFront = (p: { x: number; y: number }) => ({ x: p.x, y: Math.min(map.h - 2, p.y + 1) });
    if (!s.starterChosen && s.mapId === 'vila-aurora') { const l = find('L'); if (l) return inFront(l); }
    // cidade com ginásio ainda não vencido: aponta para a porta do ginásio
    if (meta?.gym && !s.badges.includes(meta.gym)) { const g = find('G'); if (g) return inFront(g); }
    // mapa de Liga: aponta para o portão da Liga enquanto o campeão daquela região não foi vencido
    if (s.mapId === 'liga' && s.badges.length >= 8 && !s.flags.champion) { const g = find('G'); if (g) return inFront(g); }
    if (s.mapId === 'liga-suprema' && s.badges.length >= 16 && !s.flags.champion2) { const g = find('G'); if (g) return inFront(g); }
    const d = find('D', true); // porta de baixo: segue a viagem
    return d || { x: 9, y: 13 };
  }

  // ---------- Título / intro ----------
  showTitle() {
    audio.playTrack('town');
    // cenário 3D de Vila Aurora ao fundo do título, câmera lenta
    try { this.renderer.loadTitleBackdrop(MAPS['vila-aurora']); } catch { /* sem WebGL, o título DOM continua */ }
    ui.showTitle(this.state, hasSave(), {
      onNew: () => this.newGame(),
      onContinue: () => { const s = loadGame(); if (s) { this.state = migrateState(s); this.afterLoad(); } },
      onToggleGuided: () => { this.state.guided = !this.state.guided; guide.enabled = this.state.guided; },
      onToggleNarration: () => { this.state.narrationOn = !this.state.narrationOn; narration.setEnabled(this.state.narrationOn); },
    });
  }
  private afterLoad() {
    this.state.started = true; narration.setEnabled(this.state.narrationOn); audio.setVolume(this.state.volume);
    { const i = MAP_ORDER.indexOf(this.state.mapId); for (let k = 0; k <= i; k++) this.state.flags[`v_${MAP_ORDER[k]}`] = true; }
    this.loadCurrentMap(); this.refreshHUD(); toast('Aventura carregada. Boa jornada!');
    if (this.state.guided) ui.showBanner(`Objetivo: ${this.currentQuestHint()}`);
  }
  private newGame() {
    this.state = defaultState();
    this.state.started = true;
    narration.setEnabled(this.state.narrationOn);
    ui.showGuideAsk((guided) => { this.state.guided = guided; guide.enabled = guided; this.openCreator(); }, (t) => narration.speak(t));
  }
  private openCreator() {
    // Espelho do Treinador: criação de personagem (menino/menina, nome, cabelo, roupa e cores)
    showCreator({
      initial: this.state.appearance, rivalName: this.state.rivalName,
      onConfirm: ({ appearance, rivalName }) => {
        this.state.appearance = appearance;
        this.state.playerName = appearance.name;
        this.state.rivalName = rivalName;
        this.state.introDone = true;
        this.loadCurrentMap(); this.refreshHUD();
        this.narrate(STORY_INTRO.join(' '));
        ui.showDialog([...STORY_INTRO, PROFESSOR_LINES.welcome, describeAppearance(appearance), PROFESSOR_LINES.kiboCubo], 'Professor Cedro', () => this.beginAdventure());
      },
      narrate: (text) => this.narrate(text),
    });
  }
  private beginAdventure() {
    ui.showDialog([`Ótimo, ${this.state.playerName}! E o seu Rival se chama ${this.state.rivalName}.`, PROFESSOR_LINES.mother, 'Você acordou no seu quarto, na Vila Aurora. O PC pisca no canto. A TV fala de KiboMons raros. Desça e fale com sua mãe!'], 'Professor Cedro', () => { this.save(); this.refreshHUD(); if (this.state.guided) ui.showBanner('Desça e siga para o Norte até o Laboratório do Professor Cedro'); });
    this.narrate(`Bem-vindo, ${this.state.playerName}! Sua jornada começa agora, na Vila Aurora.`);
    this.walkHint();
  }
  /** Em tela de toque, a mãozinha ensina a arrastar o direcional até o primeiro passo. */
  private walkHint() {
    if (!this.state.guided || guide.isDone('walk') || !window.matchMedia('(pointer: coarse)').matches) return;
    window.setTimeout(() => { if (!guide.isDone('walk')) guide.show('walk', document.getElementById('dpad'), 'Arraste aqui para andar.'); }, 6000);
  }

  // ---------- Mapa ----------
  /** Pessoas fixas de um mapa (professor, enfermeira, líder, recruta), ao lado das portas. */
  private npcsFor(map: { rows: string[] }) {
    const npcs: { x: number; y: number; color: string; label: string }[] = [];
    map.rows.forEach((row, y) => { [...row].forEach((ch, x) => { if (ch === 'L') npcs.push({ x: x + 2, y, color: '#22c55e', label: 'Professor Cedro' }); if (ch === 'C') npcs.push({ x: x + 2, y, color: '#f472b6', label: 'Enfermeira' }); if (ch === 'G') npcs.push({ x: x + 2, y, color: '#f97316', label: 'Líder' }); if (ch === 'E') npcs.push({ x, y: y + 1, color: '#1f2937', label: 'Eclipse' }); }); });
    return npcs;
  }
  private loadCurrentMap() {
    const map = MAPS[this.state.mapId] || MAPS['vila-aurora'];
    this.state.currentCity = MAP_META[this.state.mapId]?.label || map.name;
    this.state.flags[`v_${this.state.mapId}`] = true;
    const npcs = this.npcsFor(map);
    this.npcs = npcs.map(n => ({ x: n.x, y: n.y }));
    this.footprint = buildingFootprint(map);
    const first = this.state.party[0];
    this.renderer.loadMap(map, first ? first.id : null, first ? first.id : null, npcs, this.state.appearance);
    // sincroniza a posição contínua com o tile lógico
    this.fx = this.state.x; this.fy = this.state.y;
    this.ffx = this.state.x; this.ffy = this.state.y + 1;
    this.prevTile = { x: this.state.x, y: this.state.y + 1 };
    audio.playTrack(MAP_META[this.state.mapId]?.kind === 'city' || MAP_META[this.state.mapId]?.kind === 'league' ? 'town' : 'route');
    const cityW = CITIES.find(c => c.name === MAP_META[this.state.mapId]?.wild);
    { const i = MAP_ORDER.indexOf(this.state.mapId); const nb = this.state.mapId === 'quarto' ? ['vila-aurora'] : [MAP_ORDER[i + 1], MAP_ORDER[i - 1]]; nb.forEach(id => { if (id && MAPS[id]) this.renderer.prebake(MAPS[id], this.npcsFor(MAPS[id])); }); }
    ui.prewarmBattle(this.state.mapId, first?.id, cityW ? cityW.wild.concat(EXTRA_WILD[this.state.mapId] || []).map((w: { id: number }) => w.id) : [], this.state.appearance);
  }
  private tileAt(x: number, y: number): string { const map = MAPS[this.state.mapId]; return map.rows[y]?.[x] || '#'; }
  /**
   * D9 — movimento contínuo em pixel com colisão em grade: o jogador desliza
   * em direção ao centro do próximo tile (4,6 tiles/s) e só "entra" no tile
   * ao chegar ao centro. Encontro na grama e troca de mapa disparam na
   * entrada do tile, como antes. Resposta imediata: o input é lido todo frame.
   */
  private tryMove(dt: number) {
    // o seguidor persegue, suave, o último tile ocupado pelo jogador
    const ft = 1 - Math.exp(-dt * 6);
    this.ffx += (this.prevTile.x - this.ffx) * ft;
    this.ffy += (this.prevTile.y - this.ffy) * ft;
    // passo em andamento: termina até o centro do tile antes de aceitar outra direção (sem cortar diagonal)
    if (this.transitioning) return;
    if (this.moveTarget) {
      // voltar atrás no meio do passo responde na hora (o resto espera o centro do tile)
      const d0 = input.dir;
      const mdx = Math.sign(this.moveTarget.x - this.state.x), mdy = Math.sign(this.moveTarget.y - this.state.y);
      const ddx = d0 === 'left' ? -1 : d0 === 'right' ? 1 : 0, ddy = d0 === 'up' ? -1 : d0 === 'down' ? 1 : 0;
      if (d0 && ddx === -mdx && ddy === -mdy && (mdx || mdy)) { this.moveTarget = { x: this.state.x, y: this.state.y }; this.lastDir = d0; }
      const left = this.advanceStep(dt);
      if (left > 0 && !this.moveTarget && !this.transitioning && !this.inBattle && !ui.isDialogOpen()) this.tryMove(left / 4.6);
      return;
    }
    // direção: tecla segurada, ou toque guardado no buffer (consumido ao usar)
    let d = input.dir;
    if (!d) d = input.bufferedDir();
    input.clearBuffer(); // 1 toque = 1 passo; segurar usa `dir`, não o buffer
    if (!d) return;
    this.lastDir = d;
    const dx = d === 'left' ? -1 : d === 'right' ? 1 : 0; const dy = d === 'up' ? -1 : d === 'down' ? 1 : 0;
    const tx = this.state.x + dx, ty = this.state.y + dy;
    const ch = this.tileAt(tx, ty);
    if (!isWalkable(ch) || this.footprint.has(`${tx},${ty}`)) return; // parede ou prédio: fica parado, virado para o lado
    if (this.npcs.some(n => n.x === tx && n.y === ty)) return; // NPC: não atravessa ninguém
    if (this.renderer.hasDecor(tx, ty)) return; // poste, vaso e caixote são sólidos
    // trava por insígnia: a porta sul de cada cidade só abre com a insígnia dela
    if (ch === 'D' && d === 'down') { const g = this.gateMessage(); if (g) { ui.showDialog([g], 'Guarda'); return; } }
    // Professor bloqueia a saída antes do inicial
    if (this.state.mapId === 'vila-aurora' && ch === 'D' && !this.state.starterChosen) { this.professorStops(); return; }
    this.moveTarget = { x: tx, y: ty }; if (!guide.isDone('walk')) guide.complete('walk');
    this.advanceStep(dt);
  }
  /** Desliza em pixel até o centro do tile de destino (4,6 tiles/s). */
  private advanceStep(dt: number): number {
    const t = this.moveTarget; if (!t) return 0;
    const step = 4.6 * dt;
    const distX = t.x - this.fx, distY = t.y - this.fy;
    const dist = Math.hypot(distX, distY);
    if (dist <= step) {
      // chegou ao centro do novo tile
      this.prevTile = { x: this.state.x, y: this.state.y };
      this.fx = t.x; this.fy = t.y;
      this.state.x = t.x; this.state.y = t.y;
      this.walkPhase += Math.PI;
      this.moveTarget = null;
      audio.footstep();
      this.onEnterTile(this.tileAt(t.x, t.y));
      return step - dist;
    } else {
      this.fx += (distX / dist) * step;
      this.fy += (distY / dist) * step;
      this.walkPhase += step * Math.PI;
    }
    return 0;
  }
  /** O que acontece ao entrar num tile novo: porta de mapa ou grama alta. */
  private onEnterTile(ch: string) {
    // "Saindo de casa" (vídeo de referência): a primeira saída do quarto não é
    // instantânea — mãe se despede, e só então o jogador pisa na rua.
    if (ch === 'D' && this.state.mapId === 'quarto' && !this.state.flags.leftHome) {
      this.state.flags.leftHome = true;
      ui.showDialog(['Você desce a escada devagar. A casa cheira a café da manhã.', 'Mãe: "Vai com calma, meu amor! E não esquece: o Professor Cedro está esperando no laboratório, ao norte!"', 'Você abre a porta... e a Vila Aurora te recebe.'], '—', () => { this.save(); this.changeMap(); });
      return;
    }
    if (ch === 'D') { this.fadeTo(() => this.changeMap()); return; }
    if (isGrass(ch) && this.state.starterChosen && Math.random() < 0.14) { this.startWildBattle(); return; }
  }
  private transitioning = false;
  /** Escurece rápido, troca o mapa no escuro (o carregamento some atrás do preto) e clareia. */
  private fadeTo(swap: () => void) {
    if (this.transitioning) return;
    this.transitioning = true;
    const f = ui.fade(true);
    window.setTimeout(() => {
      try { swap(); } finally {
        // dois quadros para o mapa novo já estar desenhado antes de clarear
        requestAnimationFrame(() => requestAnimationFrame(() => { ui.fade(false); this.transitioning = false; }));
      }
    }, f);
  }
  private changeMap() {
    const idx = MAP_ORDER.indexOf(this.state.mapId);
    const goingSouth = this.lastDir === 'down';
    const prevId = this.state.mapId;
    let next = this.state.mapId;
    if (this.state.mapId === 'quarto') next = 'vila-aurora';
    else if (idx >= 0) next = MAP_ORDER[goingSouth ? Math.min(MAP_ORDER.length - 1, idx + 1) : Math.max(0, idx - 1)];
    else next = 'vila-aurora';
    const map = MAPS[next];
    this.state.mapId = next;
    let sx0 = Math.floor(map.w / 2), sy0 = goingSouth ? 1 : map.h - 2;
    // saindo do quarto: aparece na porta de casa (a primeira casa da vila)
    if (prevId === 'quarto') { const hy = map.rows.findIndex(r => r.includes('H')); if (hy >= 0) { sx0 = map.rows[hy].indexOf('H'); sy0 = hy + 1; } }
    const sp = this.safeSpawn(map, sx0, sy0);
    this.state.x = sp.x; this.state.y = sp.y;
    this.loadCurrentMap(); this.syncQuests(); this.refreshHUD(); this.save();
    const city = MAP_META[next]?.kind === 'city' ? CITIES.find(c => c.id === next) : undefined;
    const msg = `Você chegou a ${this.state.currentCity}! ${city?.desc || ''}`;
    // Banner verde de rota (referência 1): de onde você veio, para onde você vai.
    // de onde: o mapa que acabou de ficar para trás (ROUTE_INFO.from é a origem do mapa anterior, não ele)
    ui.showRouteBanner(MAPS[prevId]?.name || prevId, MAPS[next]?.name || this.state.currentCity, goingSouth ? 'down' : 'up');
    // Primeira chegada à vila: a câmera desce do céu até você (vídeo de referência).
    if (next === 'vila-aurora' && prevId === 'quarto') { try { this.renderer.beginPan(this.state.x, this.state.y); } catch { /* sem WebGL, segue o jogo */ } }
    this.narrate(msg);
    if (this.state.guided) ui.showBanner(`Objetivo: ${this.currentQuestHint()}`);
  }
  private currentQuestHint(): string {
    const s = this.state;
    if (!s.starterChosen) return 'Vá ao Laboratório do Professor Cedro';
    if (!s.rivalBeaten) return 'Vença seu Rival no laboratório';
    if (!s.flags.champion) {
      if (s.badges.length < 8) return `Siga pela porta de baixo até a próxima cidade. Insígnias: ${s.badges.length}/8`;
      return 'Atravesse a Estrada da Vitória até a Liga dos Campeões e vença o Campeão';
    }
    if (!s.flags.champion2) {
      if (s.badges.length < 16) return `Segunda Jornada: siga para o Sul pela Estrada Federal. Insígnias: ${s.badges.length}/16`;
      return 'Siga a Estrada Suprema até a Liga Suprema, no Pico Supremo';
    }
    return 'Pós-jogo: busque os KiboMons Míticos #151, #152 e #251!';
  }
  /** Mensagem do guarda se a porta sul do mapa atual ainda está trancada, ou null se pode passar. */
  private gateMessage(): string | null {
    const g = exitGate(this.state.mapId);
    if (g.flag && !this.state.flags[g.flag.flag]) return g.flag.msg;
    if (g.badges && this.state.badges.length < g.badges) return `Guarda: "Só passa quem tem ${g.badges} ${g.badges === 1 ? 'insígnia' : 'insígnias'}. Você tem ${this.state.badges.length}. Enfrente o líder do ginásio da cidade!"`;
    return null;
  }
  /** Tile andável mais próximo de (x, y), fora de NPC, para nascer no mapa sem ficar preso. */
  private safeSpawn(map: { id?: string; w: number; h: number; rows: string[] }, x0: number, y0: number): { x: number; y: number } {
    const npcTiles = new Set<string>();
    map.rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'L' || ch === 'C' || ch === 'G') npcTiles.add(`${x + 2},${y}`); }));
    const foot = buildingFootprint(map);
    for (let r = 0; r < Math.max(map.w, map.h); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = x0 + dx, y = y0 + dy; const ch = map.rows[y]?.[x];
      if (ch && ch !== 'D' && isWalkable(ch) && !npcTiles.has(`${x},${y}`) && !foot.has(`${x},${y}`)) return { x, y };
    }
    return { x: x0, y: y0 };
  }
  /** Conclui sozinhas as missões que o próprio jogo consegue acompanhar. */
  private syncQuests() {
    const s = this.state; const done = (id: string) => s.questsDone.includes(id);
    const finish = (id: string) => { if (done(id)) return; s.questsDone.push(id); const q = QUESTS.find(x => x.id === id); if (q) toast(`Missão concluída: ${q.title}`); };
    if (s.badges.length >= 8) finish('q5');
    if (s.flags.champion) finish('q8');
    if (s.flags[`v_estrada-federal`]) finish('q41');
    if (s.badges.length >= 16) finish('q42');
    if (s.flags.champion2) finish('q43');
    const caught = new Set(s.caught);
    if (caught.size >= 100) finish('q39');
    if (caught.size >= 200) finish('q44');
    if (Array.from({ length: 152 }, (_, i) => i + 1).every(i => caught.has(i))) finish('q40');
    if (caught.size >= DEX_SIZE) finish('q45');
  }

  // ---------- Interação ----------
  private onConfirm() {
    if (ui.advanceDialog()) return;
    if (this.inBattle) return;
    if (ui.isMenuOpen()) return;
    if (!this.state.started) return;
    this.interact();
  }
  private onCancel() { if (ui.isDialogOpen()) { ui.advanceDialog(); return; } if (ui.isMenuOpen()) { ui.hideMenu(); return; } if (this.inBattle) return; this.openMenu(); }
  private frontTile(): string { const dx = this.lastDir === 'left' ? -1 : this.lastDir === 'right' ? 1 : 0; const dy = this.lastDir === 'up' ? -1 : this.lastDir === 'down' ? 1 : 0; return this.tileAt(this.state.x + dx, this.state.y + dy); }
  /** O que o A faz agora: falar com quem está à frente, entrar, ler a placa... (null se nada). */
  private actionTarget(): { ch: string; label: string; x: number; y: number } | null {
    const map = MAPS[this.state.mapId]; if (!map) return null;
    const dx = this.lastDir === 'left' ? -1 : this.lastDir === 'right' ? 1 : 0; const dy = this.lastDir === 'up' ? -1 : this.lastDir === 'down' ? 1 : 0;
    const tx = this.state.x + dx, ty = this.state.y + dy;
    const at = (x: number, y: number) => map.rows[y]?.[x] || '#';
    const LABEL: Record<string, string> = { L: 'Falar', C: 'Curar', G: 'Desafiar', E: 'Batalhar', S: 'Ler', H: 'Bater', P: 'Usar PC' };
    const mk = (ch: string, x: number, y: number) => (LABEL[ch] ? { ch, label: LABEL[ch], x, y } : null);
    if (this.state.mapId === 'quarto') return at(tx, ty) === 'P' ? mk('P', tx, ty) : null;
    // pessoa na frente: a enfermeira, o professor e o líder ficam ao lado da porta (2 tiles à direita da letra)
    if (this.npcs.some(n => n.x === tx && n.y === ty)) {
      const b = at(tx - 2, ty); if (b === 'L' || b === 'C' || b === 'G') return mk(b, tx, ty);
      if (at(tx, ty - 1) === 'E') return mk('E', tx, ty);
    }
    const f = at(tx, ty);
    if (LABEL[f]) return mk(f, tx, ty);
    // parede ou porta de um prédio
    for (let by = ty; by <= ty + 1; by++) for (let bx = tx - 1; bx <= tx + 1; bx++) { const c = at(bx, by); if (c === 'H' || c === 'L' || c === 'C' || c === 'G') return mk(c, tx, ty); }
    return null;
  }
  private lastActionKey = '';
  /** Mostra no botão A (e um balão "!" no mundo) quando dá para fazer alguma coisa. */
  private hintState = '';
  private refreshActionHint() {
    // só recalcula quando algo muda (posição, direção, andar, janelas), sem lixo por quadro
    const st = `${this.state.x},${this.state.y},${this.lastDir},${!!this.moveTarget},${this.inBattle},${ui.isDialogOpen()},${ui.isMenuOpen()},${this.state.mapId}`;
    if (st === this.hintState) return; this.hintState = st;
    const t = (!this.moveTarget && !this.inBattle && !ui.isDialogOpen() && !ui.isMenuOpen() && this.state.started) ? this.actionTarget() : null;
    const key = t ? `${t.label}@${t.x},${t.y}` : '';
    if (key === this.lastActionKey) return;
    this.lastActionKey = key;
    ui.setActionHint(t ? t.label : null);
    this.renderer.setActionMark(t ? { x: t.x, y: t.y } : null);
  }
  private interact() {
    const mapId = this.state.mapId; const front = this.frontTile(); const here = this.tileAt(this.state.x, this.state.y);
    const tgt = this.actionTarget()?.ch;
    const near = (t: string) => tgt === t || front === t || here === t;
    if (mapId === 'quarto' && near('P')) { ui.showMenu('PC do Quarto', [{ label: '🪞 Espelho: trocar visual', hint: 'Mude seu treinador', onSelect: () => this.openMirror() }, { label: '📦 KiboCubo', hint: 'Guardar e retirar KiboMons', onSelect: () => this.openKiboCubo() }, { label: '🎒 Pegar itens do PC', hint: this.state.flags.pcItems ? 'Você já pegou' : 'Poção x2 e KiboOrbe x2, só uma vez', onSelect: () => { if (this.state.flags.pcItems) { toast('O PC está vazio. Você já pegou esses itens.'); return; } this.state.flags.pcItems = true; this.state.potions += 2; this.state.orbes += 2; toast('Você pegou no PC: Poção x2 e KiboOrbe x2!'); audio.confirm(); this.refreshHUD(); this.save(); } }, { label: 'Fechar', onSelect: () => undefined }]); return; }
    if (mapId === 'quarto') { ui.showDialog([PROFESSOR_LINES.mother, 'Mãe: "Seu pai deixou uma carta... brincadeira! Vai logo, o Professor está esperando!"'], 'Mãe', () => this.save()); return; }
    if (near('L')) { this.labInteract(); return; }
    if (near('C')) { this.healAtCenter(); return; }
    if (near('G') && (mapId === 'liga' || mapId === 'liga-suprema')) { this.startLeague(mapId === 'liga' ? 1 : 2); return; }
    if (near('G')) { this.gymInteract(); return; }
    if (near('E')) { this.eclipseBattle(); return; }
    // Placa de rota (referências 1 e 2): ler a placa mostra para onde vai a rota.
    if (near('S')) { const info = ROUTE_INFO[this.state.mapId]; ui.showDialog([info?.sign || 'Uma placa de madeira aponta o caminho.', `Você está em ${this.state.currentCity}.`, `Destino: ${info?.to || 'a próxima cidade'}.`], 'Placa'); return; }
    if (near('H')) { ui.showDialog(['Vizinho: "Dizem que um KiboMon gigante dorme na rota ao norte. Só acorda com uma flauta mágica..."', 'Vizinho: "A Equipe Eclipse anda rondando a Torre dos Ecos. Cuidado!"'], 'Vizinho'); return; }
    if (this.state.party[0]) { const m = getKiboMon(this.state.party[0].id); const moods = ['está feliz e abana a cauda!', 'pulou de alegria ao ver você!', 'cheirou uma flor e espirrou. Que fofo!', 'olha para você com olhos brilhantes. Ele confia em você!']; ui.showDialog([`${m.name} ${moods[Math.floor(Math.random() * moods.length)]}`], m.name); return; }
    ui.showDialog(['Você olha ao redor. O vento balança as árvores. Sua aventura continua!'], '—');
  }
  private professorStops() {
    this.narrate('O Professor Cedro te impede de entrar na grama alta sem um parceiro!');
    ui.showDialog(['Professor Cedro: "Ei! Espera aí, jovem! A grama alta é perigosa sem um KiboMon ao seu lado!"', 'Professor Cedro: "Venha comigo ao Laboratório. Tenho três parceiros esperando por você!"'], 'Professor Cedro', () => { this.state.mapId = 'vila-aurora'; this.state.x = 11; this.state.y = 2; this.loadCurrentMap(); this.labInteract(); });
  }
  private labInteract() {
    if (!this.state.starterChosen) {
      ui.showDialog([PROFESSOR_LINES.starter], 'Professor Cedro', () => {
        ui.showStarterChoice({ onPick: (id) => this.pickStarter(id), narrate: (t) => this.narrate(t) });
      });
      this.narrate('Escolha seu parceiro: Folhinho, Brasinha ou Aguinho. Escolha com o coração!');
      return;
    }
    ui.showDialog(['Professor Cedro: "Cuide bem do seu parceiro. E lembre: um bom treinador nunca desiste!"', 'Professor Cedro: "A KiboDex registra todos os KiboMons que você encontrar. Complete todas as entradas!"'], 'Professor Cedro');
  }
  private pickStarter(id: number) {
    const mon = makePartyMon(id, 5);
    this.state.party = [mon]; this.state.starterChosen = true; this.state.seen.push(id); this.state.caught.push(id);
    this.state.questsDone.push('q1', 'q2');
    const def = getKiboMon(id); audio.capture(); this.narrate(`Você escolheu ${def.name}! Um novo amigo para a vida toda!`);
    ui.showDialog([`Você escolheu ${def.name}!`, `${def.description}`, 'Professor Cedro: "Ótima escolha! Agora, antes de sair... seu Rival quer testar você!"'], 'Professor Cedro', () => this.startRivalBattle(id));
    this.loadCurrentMap(); this.refreshHUD(); this.save();
  }
  private rivalPick(playerId: number): number { if (playerId === 1) return 4; if (playerId === 4) return 7; return 1; }
  private startRivalBattle(playerId: number) {
    const rivalId = this.rivalPick(playerId);
    // Rival um nível abaixo (4 x 5): a primeira batalha tem que ser vencível
    // por uma criança sem poção — com os dois no nível 5, a variância de dano
    // (4–5 por golpe, 20 de HP) decidia a luta no cara ou coroa.
    const enemy = makePartyMon(rivalId, 4);
    this.startBattle({ enemy, enemyName: `${this.state.rivalName} (Rival)`, isWild: false, isTrainer: true, isRival: true, log: `${this.state.rivalName}: "Heh! Você escolheu esse? Eu fico com o mais forte! Vamos ver quem manda!"` });
  }
  private healAtCenter() {
    this.state.party.forEach(p => { p.hp = p.maxHp; });
    audio.heal(); toast('Seus KiboMons foram curados no Centro Kibo!'); this.narrate('Seus KiboMons foram curados no Centro Kibo. Todos novinhos em folha!');
    ui.showDialog([PROFESSOR_LINES.nurse], 'Enfermeira Kibo', () => { this.save(); this.openKiboCubo(); });
    this.refreshHUD();
  }
  private gymInteract() {
    const gid = gymOfMap(this.state.mapId);
    const gym = GYMS.find(g => g.id === gid);
    if (!gym) { ui.showDialog(['As portas estão fechadas. Não há ginásio aqui.'], '—'); return; }
    if (this.state.badges.includes(gym.id)) { ui.showDialog([`${gym.leader}: "Você já venceu aqui. Sua insígnia brilha como o sol!"`], gym.leader); return; }
    if (this.state.party.length && this.state.party[0].level < gym.team[0].level - 4) {
      toast(`Seu parceiro está fraco para este ginásio (Nv.${gym.team[0].level}). Treine na grama alta antes!`);
    }
    ui.showDialog([`${gym.leader}: "${gym.leaderQuote}"`, `Puzzle do ginásio: ${gym.puzzle}`, `${gym.leader}: "Minha equipe é do tipo ${gym.type}. Mostre o que você tem!"`], gym.leader, () => {
      puzzleUI.show(gymPuzzle(gym.id),
        () => { if (!this.state.solvedPuzzles.includes(`puzzle-gym-${gym.id}`)) this.state.solvedPuzzles.push(`puzzle-gym-${gym.id}`); this.save(); this.narrate(`Você resolveu o puzzle do ginásio de ${gym.city}!`); this.startIntermediateTrainer(gym); },
        () => { toast('Puzzle cancelado. Volte quando quiser tentar de novo!'); });
    });
    this.narrate(`Desafio de ginásio! ${gym.leader} espera por você.`);
  }
  private startIntermediateTrainer(gym: GymDef) {
    const city = CITIES.find(c => c.name === gym.city);
    const wildId = city ? city.wild[0].id : gym.team[0].id;
    ui.showDialog(['Treinador do ginásio: "Você passou do puzzle! Mas para chegar ao líder, precisa vencer a mim primeiro!"'], 'Treinador do Ginásio', () => {
      this.startBattle({ enemy: makePartyMon(wildId, Math.max(2, gym.team[0].level - 2)), enemyName: 'Treinador do Ginásio', isWild: false, isTrainer: true, intermediateGymId: gym.id, log: 'Um treinador do ginásio quer batalhar!' });
    });
  }
  private eclipseBattle() {
    if (this.state.flags.eclipseBeaten) { ui.showDialog(['A Torre dos Ecos está em paz novamente. O vento canta entre as pedras.'], '—'); return; }
    ui.showDialog([PROFESSOR_LINES.eclipse, 'Recruta Eclipse: "Nossos planos vão acordar os Guardiões Lendários! Ninguém vai nos impedir!"', 'Para alcançar o Recruta, resolva o puzzle da Torre dos Ecos!'], 'Recruta Eclipse', () => {
      if (this.state.solvedPuzzles.includes('puzzle-torre')) { this.startEclipseFight(); return; }
      const def = WORLD_PUZZLES.find(p => p.id === 'puzzle-torre')!;
      puzzleUI.show(def,
        () => { this.state.solvedPuzzles.push('puzzle-torre'); this.save(); this.startEclipseFight(); },
        () => { toast('Puzzle cancelado. A Torre dos Ecos espera por você!'); });
    });
  }
  private startEclipseFight() {
    const enemy = makePartyMon(40, 20);
    this.startBattle({ enemy, enemyName: 'Recruta da Equipe Eclipse', isWild: false, isTrainer: true, log: 'Um Recruta da Equipe Eclipse quer batalhar!' });
  }

  // ---------- Batalha ----------
  private startWildBattle() {
    const city = CITIES.find(c => c.name === MAP_META[this.state.mapId]?.wild) || CITIES[0];
    const enemy = wildMonFor(city.wild.concat(EXTRA_WILD[this.state.mapId] || []));
    if (!this.state.seen.includes(enemy.id)) this.state.seen.push(enemy.id);
    this.startBattle({ enemy, enemyName: 'KiboMon selvagem', isWild: true, isTrainer: false, log: `Um ${getKiboMon(enemy.id).name} selvagem apareceu!` });
  }
  private startBattle(b: { enemy: PartyMon; enemyTeam?: PartyMon[]; enemyName: string; isWild: boolean; isTrainer: boolean; gymId?: number; intermediateGymId?: number; eliteIdx?: number; league?: 1 | 2; isChampion?: boolean; isRival?: boolean; log: string }) {
    if (!this.state.party[0]) return;
    this.inBattle = true; this.battleLocked = false;
    this.battleWeakWarned = false;
    this.initBattlePP();
    const team = b.enemyTeam && b.enemyTeam.length ? b.enemyTeam : [b.enemy];
    this.battle = { ...b, enemy: team[0], enemyTeam: team, enemyIdx: 0, log: b.log };
    audio.playTrack('battle');
    this.renderBattle();
  }
  private renderBattle() {
    if (!this.battle) return;
    const player = this.state.party[0];
    ui.renderBattle({
      player, enemy: this.battle.enemy, enemyName: this.battle.enemyName, log: this.battle.log,
      guided: this.state.guided, orbes: this.state.orbes, potions: this.state.potions,
      party: this.state.party, isTrainer: this.battle.isTrainer, mapId: this.state.mapId,
      pp: this.battlePP, appearance: this.state.appearance,
      onMove: (mv) => this.playerMove(mv),
      onCapture: () => this.tryCaptureBattle(),
      onPotion: () => this.usePotion(),
      onRun: () => this.tryRun(),
      onSwitch: (i) => this.switchPartner(i),
    });
  }
  private setLog(t: string) { if (this.battle) { this.battle.log = t; this.renderBattle(); } }
  /** Velocidade decide quem ataca primeiro (empate: sorte). */
  private goesFirst(a: PartyMon, b: PartyMon): boolean {
    const sa = getKiboMon(a.id).stats.spe, sb = getKiboMon(b.id).stats.spe;
    if (sa === sb) return Math.random() < 0.5;
    return sa > sb;
  }
  private playerMove(moveName: string) {
    if (!this.battle || this.battleLocked) return;
    // PP (referência 3, DS): sem PP, o golpe não pode ser usado.
    if ((this.battlePP[moveName] ?? maxPP(moveName)) <= 0) { this.setLog(`${getKiboMon(this.state.party[0].id).name} tentou usar ${moveName}, mas não tem mais PP! Escolha outro golpe.`); return; }
    this.battlePP[moveName] = (this.battlePP[moveName] ?? maxPP(moveName)) - 1;
    const player = this.state.party[0]; const enemy = this.battle.enemy;
    if (this.goesFirst(player, enemy)) {
      // avanço do parceiro, dano, e só então o revide do rival
      this.attackAnim('player', () => {
        if (this.doPlayerAttackNow(moveName)) return; // inimigo desmaiou
        this.enemyTurn();
      });
    } else {
      this.enemyTurn(() => {
        if (!this.battle || this.battleLocked) return; // jogador desmaiou no revide
        this.attackAnim('player', () => { this.doPlayerAttackNow(moveName); });
      });
    }
  }
  /** Avanço de ataque estilo Luzaria: o sprite avança e volta, e só então o dano cai. */
  private attackAnim(side: 'player' | 'enemy', after: () => void) {
    ui.battleAnim(side);
    window.setTimeout(after, 320);
  }
  /** Ataque do jogador (dano aplicado após a animação). Retorna true se o inimigo desmaiou. */
  private doPlayerAttackNow(moveName: string): boolean {
    if (!this.battle) return true;
    const player = this.state.party[0]; const enemy = this.battle.enemy;
    const { dmg, eff, crit } = calcDamage(player, enemy, moveName);
    enemy.hp = Math.max(0, enemy.hp - dmg); audio.hit();
    ui.showDamage('enemy', `-${dmg}`, eff >= 2 ? 'super' : eff < 1 ? 'weak' : '');
    const msg = `${getKiboMon(player.id).name} usou ${moveName}! Causou ${dmg} de dano. ${eff >= 2 ? 'É super eficaz!' : eff === 0 ? 'Não afetou...' : eff < 1 ? 'Não é muito eficaz...' : ''}`;
    // Voz na batalha: só crítico e super eficaz. O log mostra todos os golpes.
    if (crit) narration.speakBattle('Acerto crítico!', 'critical');
    else if (eff >= 2) narration.speakBattle('É super eficaz!', 'critical');
    if (enemy.hp <= 0) {
      this.battleLocked = true; // trava os botões até o próximo KiboMon entrar
      this.setLog(msg + ' O rival desmaiou!');
      window.setTimeout(() => this.onEnemyFainted(), 900);
      return true;
    }
    this.setLog(msg);
    return false;
  }
  /** Turno do inimigo: avanço, dano, e um callback opcional quando termina. */
  private enemyTurn(after?: () => void) {
    if (!this.battle) return;
    this.attackAnim('enemy', () => {
      if (!this.battle) return;
      const enemy = this.battle.enemy; const player = this.state.party[0];
      const enemyMoves = movesFor(enemy); const em = enemyMoves[Math.floor(Math.random() * enemyMoves.length)];
      const r = calcDamage(enemy, player, em);
      player.hp = Math.max(0, player.hp - r.dmg); audio.hit();
      ui.showDamage('player', `-${r.dmg}`, r.eff >= 2 ? 'super' : r.eff < 1 ? 'weak' : '');
      const msg = `${getKiboMon(enemy.id).name} usou ${em}! Causou ${r.dmg} de dano.${r.eff >= 2 ? ' É super eficaz!' : r.eff === 0 ? ' Não afetou...' : r.eff < 1 ? ' Não é muito eficaz...' : ''}`;
      if (player.hp <= 0) {
        this.battleLocked = true;
        this.setLog(msg + ' Seu parceiro desmaiou!');
        window.setTimeout(() => this.onPlayerFainted(), 900);
        return;
      }
      // Voz na batalha: só crítico, super eficaz e parceiro fraco (uma vez por batalha).
      if (!this.battleWeakWarned && player.hp <= player.maxHp * 0.35) {
        this.battleWeakWarned = true;
        narration.speakBattle('Seu parceiro está fraco!', 'critical');
      } else if (r.crit) narration.speakBattle('Acerto crítico!', 'critical');
      else if (r.eff >= 2) narration.speakBattle('É super eficaz!', 'critical');
      this.setLog(msg);
      after?.();
    });
  }
  /** O inimigo desmaiou: entra o próximo do time dele, ou a vitória. */
  private onEnemyFainted() {
    if (!this.battle) return;
    const b = this.battle;
    if (b.enemyIdx + 1 < b.enemyTeam.length) {
      const next = b.enemyTeam[b.enemyIdx + 1];
      b.enemyIdx += 1; b.enemy = next;
      this.battleLocked = false;
      const msg = `${b.enemyName} enviou ${getKiboMon(next.id).name}!`;
      this.setLog(msg);
      return;
    }
    this.battleLocked = false;
    this.winBattle();
  }
  /** O parceiro do jogador desmaiou: entra o próximo vivo, ou a derrota. */
  private onPlayerFainted() {
    if (!this.battle) return;
    const nextIdx = this.state.party.findIndex((p, i) => i > 0 && p.hp > 0);
    if (nextIdx > 0) {
      const [mon] = this.state.party.splice(nextIdx, 1);
      this.state.party.unshift(mon);
      this.initBattlePP();
      this.battleLocked = false;
      const msg = `Vai, ${getKiboMon(mon.id).name}!`;
      this.setLog(msg);
      this.refreshHUD();
      return;
    }
    this.battleLocked = false;
    this.loseBattle();
  }
  /** Troca de parceiro no meio da batalha (botão Equipe). Gasta o turno: o rival ataca. */
  private switchPartner(idx: number) {
    if (!this.battle || this.battleLocked) return;
    if (idx === 0) return;
    const mon = this.state.party[idx];
    if (!mon || mon.hp <= 0) { toast('Esse parceiro está desmaiado!'); return; }
    const [m] = this.state.party.splice(idx, 1);
    this.state.party.unshift(m);
    this.initBattlePP();
    this.setLog(`Vai, ${getKiboMon(m.id).name}!`);
    this.refreshHUD();
    window.setTimeout(() => this.enemyTurn(), 500);
  }
  private usePotion() {
    if (!this.battle || this.battleLocked) return; if (this.state.potions <= 0) { toast('Você não tem Poções!'); return; }
    const p = this.state.party[0];
    if (p.hp >= p.maxHp) { toast('HP já está cheio! Guarde a Poção para depois.'); return; }
    this.state.potions--; p.hp = Math.min(p.maxHp, p.hp + 20); audio.heal();
    this.setLog(`${getKiboMon(p.id).name} recuperou 20 de HP com a Poção!`);
    this.refreshHUD();
    // Poção consome o turno: o rival ataca em seguida
    window.setTimeout(() => this.enemyTurn(), 500);
  }
  private tryCaptureBattle() {
    if (!this.battle || this.battleLocked) return;
    if (!this.battle.isWild) { toast('Não dá para capturar o KiboMon de um treinador!'); return; }
    if (this.state.orbes <= 0) { toast('Você não tem KiboOrbes!'); return; }
    // sem lugar para guardar: não gasta a orbe nem perde a criatura
    if (this.state.party.length >= 6 && this.boxWithSpace() < 0) { toast('KiboCubo cheio (36/36)! Libere espaço antes de capturar.'); return; }
    this.state.orbes--;
    if (tryCapture(this.battle.enemy)) {
      const caught = this.battle.enemy; audio.capture();
      this.state.captureStreak += 1;
      this.state.bestStreak = Math.max(this.state.bestStreak, this.state.captureStreak);
      if (caught.shiny) { this.state.shinyCount += 1; audio.fanfare(); toast('✨ KiboMon BRILHANTE! Raríssimo! Você é sortudo demais!'); }
      if (this.state.captureStreak >= 3) toast(`🔥 Sequência de ${this.state.captureStreak} capturas seguidas! Você está imparável!`);
      if (this.state.party.length < 6) { this.state.party.push(caught); this.setLog(`Capturou ${caught.shiny ? '✨ BRILHANTE ' : ''}${getKiboMon(caught.id).name}! Ele entrou para a sua equipe!`); }
      else { caught.box = this.boxWithSpace(); this.state.box.push(caught); this.setLog(`Capturou ${caught.shiny ? '✨ BRILHANTE ' : ''}${getKiboMon(caught.id).name}! Sua equipe está cheia (6/6), então ele foi guardado no KiboCubo, na Caixa ${caught.box! + 1}. A KiboOrbe captura, o KiboCubo guarda!`); if (this.state.box.length >= 30) toast(`KiboCubo quase cheio: ${this.state.box.length}/36 guardados!`); }
      if (!this.state.caught.includes(caught.id)) this.state.caught.push(caught.id);
      narration.speakBattle(`Você capturou ${getKiboMon(caught.id).name}!`, 'final');
      window.setTimeout(() => this.endBattle(true), 1100);
    } else { this.state.captureStreak = 0; this.setLog('A KiboOrbe balançou... balançou... e o KiboMon escapou!'); audio.hit(); }
    this.refreshHUD();
  }
  private tryRun() {
    if (!this.battle || this.battleLocked) return;
    if (!this.battle.isWild) { toast('Não dá para fugir de uma batalha de treinador!'); return; }
    if (Math.random() < 0.8) { this.state.captureStreak = 0; this.setLog('Você fugiu em segurança!'); window.setTimeout(() => this.endBattle(false), 600); }
    else this.setLog('Não conseguiu fugir!');
  }
  private winBattle() {
    if (!this.battle) return;
    this.battleLocked = true;
    const b = this.battle;
    if (b.intermediateGymId) {
      const gym = GYMS.find(g => g.id === b.intermediateGymId)!;
      this.battle = null; this.battleLocked = false; this.save();
      ui.showDialog(['Treinador do ginásio: "Você é forte mesmo! Pode passar. O líder espera por você!"'], 'Treinador do Ginásio', () => {
        const team = trainerTeam(gym.team);
        this.startBattle({ enemy: team[0], enemyTeam: team, enemyName: `${gym.leader} — Ginásio ${gym.city}`, isWild: false, isTrainer: true, gymId: gym.id, log: `Desafio de ginásio! ${gym.leader} enviou ${getKiboMon(team[0].id).name}!` });
      });
      return;
    }
    const player = this.state.party[0];
    // nome guardado antes do XP: gainXp troca o id quando evolui
    const oldName = getKiboMon(player.id).name;
    const xp = 30 + b.enemy.level * 8; const r = gainXp(player, xp);
    this.state.money += b.isWild ? 0 : 200 + b.enemy.level * 10;
    let msg = `Vitória! ${oldName} ganhou ${xp} de XP.`;
    if (r.leveled) msg += ` Subiu para o Nv.${r.newLevel}!`;
    if (r.evolvedTo) { const e = getKiboMon(r.evolvedTo); msg += ` O quê? ${oldName} evoluiu para ${e.name}!`; toast(`Evolução! Agora é ${e.name}!`); }
    this.setLog(msg); audio.fanfare();
    window.setTimeout(() => {
      if (b.isRival) { this.state.rivalBeaten = true; this.state.questsDone.push('q3'); narration.speakBattle('Você venceu seu Rival! Que batalha incrível!', 'final'); ui.showDialog([`${this.state.rivalName}: "Argh! Você teve sorte dessa vez... Mas eu vou treinar e te vencer na Liga!"`, 'Professor Cedro: "Parabéns! Agora o mundo é seu. Vá pelo Bosque Musgoso e siga para a Cidade Pedrivale!"'], this.state.rivalName, () => this.endBattle(true)); }
      else if (b.gymId) { const gym = GYMS.find(g => g.id === b.gymId)!; this.state.badges.push(gym.id); audio.badge(); narration.speakBattle(`Você conquistou a ${gym.badge}!`, 'final'); ui.showDialog([`${gym.leader}: "Incrível! Você merece a ${gym.badge}!"`, `Você recebeu a ${gym.badge}! ${gym.badgeDesc}`, `Técnica Oculta liberada: ${gym.hm}!`], gym.leader, () => this.endBattle(true)); }
      else if (b.eliteIdx !== undefined) { this.state.flags[b.league === 2 ? `e2_${b.eliteIdx}` : `elite${b.eliteIdx}`] = true; this.endBattle(true); if (b.eliteIdx === 3) this.championBattle(b.league === 2 ? 2 : 1); }
      else if (b.isChampion) {
        if (b.league === 2) {
          this.state.flags.champion2 = true; audio.badge(); narration.speakBattle('Você é o Campeão Supremo de KiboMon!', 'final');
          ui.showDialog([`${CHAMPION_2.name}: "Eu ouvi a montanha inteira torcer por você. Você é o novo Campeão Supremo!"`, 'Você é o CAMPEÃO SUPREMO! Os lendários da Região 2 agora aparecem para você: abra o menu e escolha Buscar Míticos.'], 'Liga Suprema', () => { this.syncQuests(); this.endBattle(true); });
        } else {
          this.state.flags.champion = true; audio.badge(); narration.speakBattle('Você é o novo Campeão de KiboMon!', 'final');
          ui.showDialog([`${CHAMPION.name}: "Impossível... você é o novo Campeão da Liga, no Planalto Coroa!"`, 'Você é o CAMPEÃO DE KIBOMON! O Hall da Fama agora tem o seu nome! A Estrada Federal para o Norte se abriu: a Segunda Jornada espera por você. Pós-jogo liberado: Míticos #151 e #152!'], 'Liga dos Campeões', () => { this.syncQuests(); this.endBattle(true); });
        }
      }
      else if (b.enemyName.includes('Eclipse')) { this.state.flags.eclipseBeaten = true; this.state.questsDone.push('q6'); this.state.flags.flute = true; toast('Você ganhou a Flauta Mágica!'); this.endBattle(true); }
      else this.endBattle(true);
      this.refreshHUD(); this.save();
    }, 1200);
  }
  private championBattle(league: 1 | 2 = 1) { const C = league === 2 ? CHAMPION_2 : CHAMPION; const team = trainerTeam(C.team); this.startBattle({ enemy: team[0], enemyTeam: team, enemyName: C.name, isWild: false, isTrainer: true, isChampion: true, league, log: `A batalha final! ${C.name} envia ${getKiboMon(team[0].id).name}!` }); }
  private loseBattle() {
    if (!this.battle) return;
    this.battleLocked = true;
    this.state.money = Math.max(0, this.state.money - 100);
    narration.speakBattle('Você perdeu a batalha...', 'final');
    ui.showDialog(['Você perdeu... Mas todo grande treinador já perdeu um dia. Seus KiboMons foram curados no Centro Kibo mais próximo. Levante a cabeça e tente de novo!'], '—', () => {
      this.state.party.forEach(p => { p.hp = p.maxHp; });
      const c = this.nearestCenter();
      this.state.mapId = c.mapId; this.state.x = c.x; this.state.y = c.y;
      this.loadCurrentMap(); this.endBattle(false); this.refreshHUD();
    });
  }
  /** Centro Kibo mais próximo: tile 'C' do mapa atual, ou do mapa vizinho mais próximo na ordem de viagem. Devolve um tile andável ao lado do Centro. */
  private nearestCenter(): { mapId: string; x: number; y: number } {
    const findC = (mapId: string): { mapId: string; x: number; y: number } | null => {
      const map = MAPS[mapId]; if (!map) return null;
      for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
        if (map.rows[y]?.[x] !== 'C') continue;
        const spots = [{ x, y: y + 1 }, { x, y: y - 1 }, { x: x + 1, y }, { x: x - 1, y }];
        for (const s of spots) if (isWalkable(map.rows[s.y]?.[s.x] || '#')) return { mapId, x: s.x, y: s.y };
        return { mapId, x, y: y + 1 };
      }
      return null;
    };
    const here = findC(this.state.mapId);
    if (here) return here;
    const idx = MAP_ORDER.indexOf(this.state.mapId);
    for (let d = 1; d < MAP_ORDER.length; d++) {
      const up = idx - d >= 0 ? findC(MAP_ORDER[idx - d]) : null;
      if (up) return up;
      const down = idx + d < MAP_ORDER.length ? findC(MAP_ORDER[idx + d]) : null;
      if (down) return down;
    }
    return { mapId: 'vila-aurora', x: 13, y: 6 };
  }
  private endBattle(won: boolean) {
    void won; this.inBattle = false; this.battle = null; this.battleLocked = false; ui.hideBattle(); audio.playTrack('town'); this.loadCurrentMap(); this.refreshHUD(); this.save();
  }

  // ---------- Menu / save / narração ----------
  private narrate(text: string) { if (this.state.narrationOn) narration.speak(text); }
  private refreshHUD() { guide.enabled = this.state.guided; ui.renderHUD(this.state, { onMenu: () => this.openMenu(), onHint: () => { const t = `Objetivo: ${this.currentQuestHint()}`; ui.showBanner(t); narration.speak(t); } }); }
  private toggleNarration() { this.state.narrationOn = !this.state.narrationOn; narration.setEnabled(this.state.narrationOn); toast(`Narração: ${this.state.narrationOn ? 'LIGADA' : 'DESLIGADA'}`); if (this.state.narrationOn) narration.speak('Narração ligada. Eu vou contar a sua jornada em voz alta!'); this.refreshHUD(); this.save(); }
  private save(showToast = false) { saveGame(this.state); if (showToast) toast('Jogo salvo!'); }
  private openMenu() {
    if (this.inBattle || ui.isDialogOpen()) return;
    // Menu curto, para crianças: 6 botões grandes, no máximo 2 toques para
    // chegar a qualquer lugar. Opções (som, voz, guia, save) ficam num
    // segundo nível; Liga e Míticos só aparecem quando fazem sentido.
    const state = this.state;
    const items: { label: string; hint: string; onSelect: () => void }[] = [
      { label: '📖 KiboDex', hint: `${state.caught.length}/${DEX_SIZE} • ${state.seen.length} vistos`, onSelect: () => ui.showKiboDex(state) },
      { label: '🎒 Equipe', hint: `${state.party.length}/6 • 🧪 x${state.potions} • 🔮 x${state.orbes}`, onSelect: () => this.showParty() },
      { label: '📦 KiboCubo', hint: `${state.box.length}/36 guardados`, onSelect: () => this.openKiboCubo() },
      { label: '🧩 Quests', hint: `${state.questsDone.length}/${QUESTS.length} missões • 🏅 ${state.badges.length}/${badgeGoal(state.flags)}`, onSelect: () => this.showQuests() },
      { label: '🌍 Viajar', hint: 'Voar para as cidades', onSelect: () => this.showTravel() },
      { label: '💾 Salvar', hint: 'Salvar agora', onSelect: () => this.save(true) },
      { label: '⚙️ Opções', hint: 'Som, voz, guia e save', onSelect: () => this.openOptions() },
    ];
    if (state.badges.length >= 8 && !state.flags.champion) items.splice(5, 0, { label: '👑 Liga dos Campeões', hint: 'Elite dos 4 e o Campeão', onSelect: () => this.startLeague(1) });
    if (state.flags.champion && state.badges.length >= 16 && !state.flags.champion2) items.splice(5, 0, { label: '🏔️ Liga Suprema', hint: 'Elite dos 4 e a Campeã Dandara', onSelect: () => this.startLeague(2) });
    if (state.flags.champion) items.splice(5, 0, { label: '✨ Buscar Míticos', hint: state.flags.champion2 ? 'Míticos e lendários' : '#151 e #152', onSelect: () => this.mythicalHunt() });
    ui.showMenu('Menu', items);
  }
  /** Segundo nível do menu: som, voz, guia, exportar/importar save e título. */
  private openOptions() {
    const state = this.state;
    ui.showMenu('Opções', [
      { label: `🔊 Som: ${Math.round(state.volume * 100)}%`, hint: 'Toque para mudar', onSelect: () => { state.volume = state.volume >= 0.9 ? 0.2 : state.volume + 0.2; audio.setVolume(state.volume); this.openOptions(); } },
      { label: `🗣️ Narração: ${state.narrationOn ? 'LIGADA' : 'DESLIGADA'}`, hint: 'Voz em pt-BR', onSelect: () => { this.toggleNarration(); this.openOptions(); } },
      { label: `🧒 Modo Guiado: ${state.guided ? 'ON' : 'OFF'}`, hint: 'Seta e dicas', onSelect: () => { state.guided = !state.guided; this.refreshHUD(); this.openOptions(); } },
      { label: '⬇️ Exportar save', hint: 'Baixar um .json', onSelect: () => exportSave(state) },
      { label: '⬆️ Importar save', hint: 'Carregar um .json', onSelect: () => this.importSaveFlow() },
      { label: '🏠 Voltar ao título', hint: 'Progresso salvo', onSelect: () => { this.save(); this.state.started = false; ui.hideMenu(); this.showTitle(); } },
      { label: '← Voltar ao menu', hint: '', onSelect: () => this.openMenu() },
    ]);
  }
  private openMirror() {
    showCreator({
      initial: this.state.appearance, rivalName: this.state.rivalName, title: 'Espelho — Trocar visual',
      onConfirm: ({ appearance, rivalName }) => { this.state.appearance = appearance; this.state.playerName = appearance.name; this.state.rivalName = rivalName; this.save(); this.loadCurrentMap(); this.refreshHUD(); toast('Visual novo! Você ficou incrível!'); },
      narrate: (text) => this.narrate(text),
    });
  }
  /** Primeira caixa com espaço (0-2) ou -1 quando as 3 caixas estão cheias (36). */
  private boxWithSpace(): number {
    for (let b = 0; b < 3; b++) if (this.state.box.filter(m => (m.box ?? 0) === b).length < 12) return b;
    return -1;
  }
  private openKiboCubo() {
    ui.showKiboCubo(this.state, {
      withdraw: (boxIdx) => {
        const mon = this.state.box[boxIdx]; if (!mon) return;
        if (this.state.party.length < 6) { this.state.box.splice(boxIdx, 1); this.state.party.push(mon); toast(`${getKiboMon(mon.id).name} voltou para a equipe!`); this.save(); this.loadCurrentMap(); this.refreshHUD(); return; }
        ui.showMenu('Trocar com quem?', this.state.party.map((p, i) => ({ label: `${getKiboMon(p.id).name} — Nv.${p.level}`, hint: 'Vai para o KiboCubo no lugar', onSelect: () => { const [out] = this.state.party.splice(i, 1); out.box = mon.box ?? 0; this.state.box.splice(boxIdx, 1, out); this.state.party.push(mon); toast(`Troca feita! ${getKiboMon(mon.id).name} entrou na equipe.`); this.save(); this.loadCurrentMap(); this.refreshHUD(); } })));
      },
      deposit: (partyIdx) => {
        if (this.state.party.length <= 1) { toast('Você precisa de pelo menos 1 KiboMon na equipe!'); return; }
        const box = this.boxWithSpace();
        if (box < 0) { toast('KiboCubo cheio (36/36)! Solte ou retire um KiboMon para guardar outro.'); return; }
        const [mon] = this.state.party.splice(partyIdx, 1); mon.box = box; this.state.box.push(mon);
        toast(`${getKiboMon(mon.id).name} foi guardado no KiboCubo, na Caixa ${mon.box + 1}!`); if (this.state.box.length >= 30) toast(`KiboCubo quase cheio: ${this.state.box.length}/36 guardados!`); this.save(); this.loadCurrentMap(); this.refreshHUD();
      },
      release: (boxIdx) => {
        const mon = this.state.box[boxIdx]; if (!mon) return;
        ui.showMenu(`Soltar ${getKiboMon(mon.id).name}?`, [
          { label: 'Sim, soltar na natureza', hint: 'Ele volta para o mato. Não dá para desfazer!', onSelect: () => { this.state.box.splice(boxIdx, 1); toast(`${getKiboMon(mon.id).name} voltou para a natureza. Até mais!`); this.save(); this.refreshHUD(); } },
          { label: 'Não, manter guardado', hint: 'Voltar ao KiboCubo', onSelect: () => this.openKiboCubo() },
        ]);
      },
    });
  }
  private openWorldPuzzles() {
    const items = WORLD_PUZZLES.map(def => ({ label: `${this.state.solvedPuzzles.includes(def.id) ? '✅' : '⭕'} ${def.title}`, hint: def.desc, onSelect: () => {
      puzzleUI.show(def,
        () => { if (!this.state.solvedPuzzles.includes(def.id)) this.state.solvedPuzzles.push(def.id); if (def.questId) this.completeQuest(def.questId, def.reward); this.state.orbes += 2; this.save(); this.refreshHUD(); },
        () => { toast('Puzzle cancelado. Volte quando quiser!'); });
    } }));
    ui.showMenu('Puzzles do Mundo', items);
  }
  private completeQuest(id: string, rewardText?: string) {
    if (this.state.questsDone.includes(id)) return;
    this.state.questsDone.push(id);
    const q = QUESTS.find(x => x.id === id);
    toast(`Missão cumprida: ${q ? q.title : id}!${rewardText ? ` ${rewardText}` : ''}`);
    this.narrate(`Missão cumprida: ${q ? q.title : id}!`);
  }
  private showParty() {
    const items = this.state.party.map((p, i) => { const d = getKiboMon(p.id); return { label: `${d.name} — Nv.${p.level} • HP ${p.hp}/${p.maxHp}`, hint: d.types.join(' / '), onSelect: () => { if (i !== 0) { const [m] = this.state.party.splice(i, 1); this.state.party.unshift(m); toast(`${d.name} agora lidera a equipe!`); this.loadCurrentMap(); this.refreshHUD(); } } }; });
    if (!items.length) items.push({ label: 'Você ainda não tem parceiros', hint: 'Vá ao Laboratório do Professor Cedro', onSelect: () => undefined });
    ui.showMenu('Sua equipe', items);
  }
  private showQuests() {
    const items = QUESTS.map(q => ({ label: `${this.state.questsDone.includes(q.id) ? '✅' : '⭕'} ${q.title}`, hint: q.reward, onSelect: () => { toast(q.main ? 'Missão principal' : 'Missão secundária'); } }));
    ui.showMenu('Quests', items);
  }
  private showBadges() {
    const items = GYMS.map(g => ({ label: `${this.state.badges.includes(g.id) ? '🏅' : '⭕'} ${g.badge} — ${g.city}`, hint: `${g.leader} • Tipo ${g.type} • Técnica: ${g.hm}`, onSelect: () => undefined }));
    const hms = HIDDEN_TECHNIQUES.map(h => ({ label: `🔧 ${h.name}`, hint: `${h.desc} (requer ${h.badge} insígnias)`, onSelect: () => undefined }));
    ui.showMenu('Insígnias e Técnicas Ocultas', [...items, ...hms]);
  }
  private showTravel() {
    if (this.state.badges.length < 4) { toast('Voar libera com 4 insígnias. Continue sua jornada!'); return; }
    const places = MAP_ORDER.filter(id => this.state.flags[`v_${id}`] && (MAP_META[id]?.kind === 'city' || MAP_META[id]?.kind === 'league'));
    const items = places.map(id => ({ label: MAPS[id].name, hint: MAP_META[id]?.region === 2 ? 'Região 2 • Voar até aqui' : 'Voar até aqui', onSelect: () => {
      const m = MAPS[id]; this.state.mapId = id; const sp = this.safeSpawn(m, 9, Math.floor(m.h / 2)); this.state.x = sp.x; this.state.y = sp.y;
      this.loadCurrentMap(); this.refreshHUD(); toast(`Você voou até ${m.name}!`);
    } }));
    ui.showMenu('Viajar — Voar', items);
  }
  private startLeague(region: 1 | 2 = 1) {
    const need = region === 2 ? 16 : 8;
    if (this.state.badges.length < need) { toast(`Você precisa das ${need} insígnias para a ${region === 2 ? 'Liga Suprema' : 'Liga'}. Você tem ${this.state.badges.length}/${need}.`); return; }
    if (region === 2 && !this.state.flags.champion) { toast('Vença o Campeão do Planalto Coroa antes de desafiar a Liga Suprema.'); return; }
    if (this.state.flags[region === 2 ? 'champion2' : 'champion']) { toast(region === 2 ? 'Você já é o Campeão Supremo! Aproveite o pós-jogo.' : 'Você já é o Campeão! Aproveite o pós-jogo.'); return; }
    const E = region === 2 ? ELITE_FOUR_2 : ELITE_FOUR; const prefix = region === 2 ? 'e2_' : 'elite';
    const beaten = Object.keys(this.state.flags).filter(k => k.startsWith(prefix) && this.state.flags[k]).length;
    const idx = Math.min(3, beaten); const elite = E[idx];
    ui.showDialog([`Elite dos 4 — ${elite.name} (${elite.type})`, 'Elite: "Só os mais fortes chegam até aqui. Mostre sua força!"'], elite.name, () => {
      const team = trainerTeam(elite.team);
      this.startBattle({ enemy: team[0], enemyTeam: team, enemyName: `${elite.name} — Elite dos 4`, isWild: false, isTrainer: true, eliteIdx: idx, league: region, log: `A Elite dos 4! ${elite.name} envia ${getKiboMon(elite.team[0].id).name}!` });
    });
  }
  private mythicalHunt() {
    if (!this.state.flags.champion) { toast('Os Míticos só aparecem no pós-jogo, depois de vencer a Liga.'); return; }
    const hunt = (id: number, level: number, label: string, log: string) => () => { this.startBattle({ enemy: makePartyMon(id, level), enemyName: label, isWild: true, isTrainer: false, log }); if (!this.state.seen.includes(id)) this.state.seen.push(id); };
    const items: { label: string; hint: string; onSelect: () => void }[] = [
      { label: '🌸 Auralux #151 — Jardim Secreto', hint: 'Aparece para quem faz o bem', onSelect: hunt(151, 50, 'Auralux Mítico', 'Uma luz rosa ilumina o jardim... Auralux apareceu!') },
      { label: '🌙 Sombraluna #152 — Noite Eterna', hint: 'Guardiã dos sonhos', onSelect: hunt(152, 50, 'Sombraluna Mítica', 'A noite ficou roxa... Sombraluna apareceu!') },
      { label: '❄️ Guardiões da Região 1 #144 #145 #146 #150', hint: 'Lendários da era antiga', onSelect: () => ui.showMenu('Guardiões da Região 1', [144, 145, 146, 150].map(id => ({ label: `#${id} ${getKiboMon(id).name}`, hint: `Tipo ${getKiboMon(id).types.join(' / ')} • Nv.60`, onSelect: hunt(id, 60, `${getKiboMon(id).name} Lendário`, `${getKiboMon(id).name} apareceu diante de você!`) }))) },
    ];
    if (this.state.flags.champion2) {
      items.push({ label: '🌟 Lendários da Região 2 #245 #246 #247', hint: 'Folclore vivo da Região 2 • Nv.70', onSelect: () => ui.showMenu('Lendários da Região 2', [245, 246, 247].map(id => ({ label: `#${id} ${getKiboMon(id).name}`, hint: `Tipo ${getKiboMon(id).types.join(' / ')} • Nv.70`, onSelect: hunt(id, 70, `${getKiboMon(id).name} Lendário`, `${getKiboMon(id).name} surgiu entre a névoa!`) }))) });
      items.push({ label: '✨ Cruzeiro #251 — Céu do Sul', hint: 'O Mítico da Segunda Jornada • Nv.75', onSelect: hunt(251, 75, 'Cruzeiro Mítico', 'Cinco estrelas brilharam sobre o morro... Cruzeiro apareceu!') });
    }
    ui.showMenu('Buscar Míticos', items);
  }
  private importSaveFlow() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; try { const s = await importSave(f); this.state = migrateState(s); this.state.started = true; this.afterLoad(); toast('Save importado!'); } catch { toast('Arquivo de save inválido.'); } };
    inp.click();
  }
}
