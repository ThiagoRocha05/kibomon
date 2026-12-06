// Interface DOM: título, diálogos, menus, HUD, batalha, controles virtuais.
import { getKiboMon, DEX_SIZE } from '../data/kibomons';
import { badgeGoal } from '../data/world';
import { sprite, kiboOrbeSprite } from '../engine/sprites';
import { getMove, maxPP, effectiveness, TYPE_COLORS } from '../data/moves';
import type { PartyMon } from '../battle/battle';
import { movesFor } from '../battle/battle';
import type { GameState } from '../engine/state';

export function el(id: string): HTMLElement { return document.getElementById(id)!; }
export function toast(msg: string) { const t = el('toast'); t.textContent = msg; t.classList.add('show'); window.setTimeout(() => t.classList.remove('show'), 2600); }

/** Grito curto de cada KiboMon ao entrar na batalha (padrão Luzaria: balão de grito). */
const CRY_BY_TYPE: Record<string, string> = {
  Fogo: 'Fwoosh!', Água: 'Blub blub!', Planta: 'Fssst!', Elétrico: 'Bzzt!', Rocha: 'Grrrk!',
  Terra: 'Rumble!', Gelo: 'Tilin!', Psíquico: '...!', Venenoso: 'Ssss!', Inseto: 'Bzzz!',
  Voador: 'Piu piu!', Normal: 'Au au!', Lutador: 'Hya!', Fantasma: 'Buuu!', Dragão: 'ROAAR!',
  Metálico: 'Clang!', Fada: 'Lalala!', Sombrio: '...', Cósmico: 'Shhh...',
};

export class UI {
  private dialogIdx = 0; private dialogLines: string[] = []; private dialogCb: (() => void) | null = null;
  private battleView: 'actions' | 'moves' | 'team' | 'items' = 'actions';
  private lastBattleOpts: Parameters<UI['renderBattle']>[0] | null = null;
  private typeTimer = 0;
  private hudMoreOpen = false;
  showBanner(text: string) { const b = el('banner'); b.textContent = text; b.classList.add('show'); window.setTimeout(() => b.classList.remove('show'), 4200); }
  /** Banner verde de rota (referência 1, estilo Diamond DS): seta + de onde para onde. */
  showRouteBanner(from: string, to: string, dir: 'down' | 'up') {
    const b = el('route-banner'); if (!b) return;
    const arrow = dir === 'down' ? '↓' : '↑';
    b.innerHTML = `<div class="route-arrow">${arrow}</div><div class="route-names"><span class="route-from">${from}</span><span class="route-to">${to}</span></div>`;
    b.classList.add('show');
    window.setTimeout(() => b.classList.remove('show'), 4200);
  }
  showDialog(lines: string[], speaker = '', onEnd?: () => void) {
    this.dialogLines = lines; this.dialogIdx = 0; this.dialogCb = onEnd || null;
    const d = el('dialog'); d.classList.add('show');
    // Texto digitando, como nos RPGs de DS. O texto inteiro já fica no DOM
    // (a parte que falta só está invisível), então nada pula de lugar e o
    // innerText continua completo. Em automação ou com movimento reduzido,
    // o texto aparece de uma vez.
    const instant = navigator.webdriver || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const render = () => {
      const line = this.dialogLines[this.dialogIdx] ?? '';
      const typed = !instant && !/[<>]/.test(line);
      d.innerHTML = `<div class="dlg-speaker">${speaker || '...'}</div><div class="dlg-text">${typed ? `<span class="tw-on"></span><span class="tw-off">${esc(line)}</span>` : line}</div><div class="dlg-hint"><span class="dlg-hint-txt">Z / Enter / toque</span><i class="dlg-next">▼</i></div>`;
      if (this.typeTimer) { window.clearInterval(this.typeTimer); this.typeTimer = 0; }
      if (!typed) { d.classList.add('typed'); return; }
      d.classList.remove('typed');
      const on = d.querySelector('.tw-on') as HTMLElement, off = d.querySelector('.tw-off') as HTMLElement;
      const chars = Array.from(line); let n = 0;
      this.typeTimer = window.setInterval(() => {
        n = Math.min(chars.length, n + 2);
        on.textContent = chars.slice(0, n).join(''); off.textContent = chars.slice(n).join('');
        if (n >= chars.length) { window.clearInterval(this.typeTimer); this.typeTimer = 0; d.classList.add('typed'); }
      }, 28);
    };
    render();
    d.onclick = () => {
      // primeiro toque completa a frase; o segundo avança
      if (this.typeTimer) {
        window.clearInterval(this.typeTimer); this.typeTimer = 0;
        const on = d.querySelector('.tw-on'), off = d.querySelector('.tw-off');
        if (on && off) { on.textContent = (on.textContent || '') + (off.textContent || ''); off.textContent = ''; }
        d.classList.add('typed'); return;
      }
      this.dialogIdx++;
      if (this.dialogIdx >= this.dialogLines.length) { d.classList.remove('show'); d.onclick = null; const cb = this.dialogCb; this.dialogCb = null; cb?.(); } else render();
    };
  }
  advanceDialog(): boolean {
    const d = el('dialog'); if (!d.classList.contains('show')) return false;
    (d as HTMLElement).click(); return true;
  }
  hideDialog() { if (this.typeTimer) { window.clearInterval(this.typeTimer); this.typeTimer = 0; } el('dialog').classList.remove('show'); }
  showMenu(title: string, items: { label: string; hint?: string; onSelect: () => void }[]) {
    const m = el('menu'); m.classList.add('show');
    m.innerHTML = `<div class="menu-card"><h2>${title}</h2><div class="menu-items">${items.map((it, i) => `<button class="menu-item" data-i="${i}">${it.label}${it.hint ? `<span>${it.hint}</span>` : ''}</button>`).join('')}</div><button class="menu-close">Fechar (X)</button></div>`;
    m.querySelectorAll('.menu-item').forEach((b) => b.addEventListener('click', () => { const i = Number((b as HTMLElement).dataset.i); this.hideMenu(); items[i].onSelect(); }));
    m.querySelector('.menu-close')?.addEventListener('click', () => this.hideMenu());
  }
  hideMenu() { el('menu').classList.remove('show'); el('menu').classList.remove('title-menu'); }
  isMenuOpen(): boolean { return el('menu').classList.contains('show'); }
  isDialogOpen(): boolean { return el('dialog').classList.contains('show'); }
  isBattleOpen(): boolean { return el('battle').classList.contains('show'); }

  renderHUD(state: GameState, cbs: { onMenu: () => void; onNarration: () => void; onGuided: () => void; onSave: () => void }) {
    const h = el('hud');
    const first = state.party[0];
    // HUD compacto: faixa com o nome do lugar e o parceiro com barrinha de HP.
    // Dinheiro, itens e KiboDex ficam recolhidos no botão "i".
    const pct = first ? Math.max(0, Math.min(1, first.hp / first.maxHp)) : 0;
    const hpCol = pct > 0.5 ? '#3cc85a' : pct > 0.25 ? '#f0c040' : '#e8483a';
    const party = first
      ? `<div class="hud-party" title="${getKiboMon(first.id).name} Nv.${first.level} HP ${first.hp}/${first.maxHp}"><img src="${sprite(first.id, 'icon')}" alt="" /><span class="hud-pname">${getKiboMon(first.id).name}<small>Nv.${first.level}</small></span><span class="hud-hp"><i style="width:${pct * 100}%;background:${hpCol}"></i></span></div>`
      : '';
    h.innerHTML = `
      <div class="hud-left">
        <div class="hud-place"><span class="hud-pin">◆</span><span class="hud-place-name">${state.currentCity}</span><span class="hud-badges" title="Insígnias">🏅${state.badges.length}/${badgeGoal(state.flags)}</span></div>
        ${party}
        <details class="hud-more" ${this.hudMoreOpen ? 'open' : ''}>
          <summary aria-label="Mais informações">i</summary>
          <div class="hud-more-box">
            <b>${state.playerName}</b>
            <span>💰 ${state.money}</span><span>🔮 x${state.orbes}</span><span>🧪 x${state.potions}</span>
            <span>📖 ${state.caught.length}/${DEX_SIZE}</span><span>🔥 ${state.captureStreak}</span><span>✨ ${state.shinyCount}</span>
          </div>
        </details>
      </div>
      <div class="hud-right">
        <button id="btn-narr" class="hud-btn" title="Narração"><span class="hb-ico">🗣️</span><span class="hb-txt">Voz: ${state.narrationOn ? 'ON' : 'OFF'}</span></button>
        <button id="btn-guided" class="hud-btn" title="Modo Guiado"><span class="hb-ico">🧒</span><span class="hb-txt">Guia: ${state.guided ? 'ON' : 'OFF'}</span></button>
        <button id="btn-save" class="hud-btn" title="Salvar"><span class="hb-ico">💾</span><span class="hb-txt">Salvar</span></button>
        <button id="btn-menu" class="hud-btn hud-menu" title="Menu (M)"><span class="hb-ico">☰</span><span class="hb-txt">Menu</span></button>
      </div>`;
    (h.querySelector('.hud-more') as HTMLDetailsElement).addEventListener('toggle', (e) => { this.hudMoreOpen = (e.target as HTMLDetailsElement).open; });
    (document.getElementById('btn-narr') as HTMLButtonElement).onclick = cbs.onNarration;
    (document.getElementById('btn-guided') as HTMLButtonElement).onclick = cbs.onGuided;
    (document.getElementById('btn-save') as HTMLButtonElement).onclick = cbs.onSave;
    (document.getElementById('btn-menu') as HTMLButtonElement).onclick = cbs.onMenu;
  }

  renderTouch(cbs: { dir: (d: 'up' | 'down' | 'left' | 'right' | null) => void; confirm: () => void; cancel: () => void }) {
    const t = el('touch');
    t.innerHTML = `<div class="dpad"><button data-d="up">▲</button><button data-d="left">◀</button><button data-d="down">▼</button><button data-d="right">▶</button></div><div class="abtns"><button id="t-a">A</button><button id="t-b">B</button></div>`;
    t.querySelectorAll('[data-d]').forEach((b) => {
      const d = (b as HTMLElement).dataset.d as 'up' | 'down' | 'left' | 'right';
      b.addEventListener('pointerdown', () => cbs.dir(d)); b.addEventListener('pointerup', () => cbs.dir(null)); b.addEventListener('pointerleave', () => cbs.dir(null));
    });
    (document.getElementById('t-a') as HTMLButtonElement).onclick = cbs.confirm;
    (document.getElementById('t-b') as HTMLButtonElement).onclick = cbs.cancel;
  }

  showTitle(state: GameState, hasSave: boolean, cbs: { onNew: () => void; onContinue: () => void; onToggleGuided: () => void; onToggleNarration: () => void }) {
    const m = el('menu'); m.classList.add('show'); m.classList.add('title-menu');
    m.innerHTML = `<div class="title-wrap">
      <div class="title-hero">
        <div class="title-logo">KiboMon</div>
        <div class="title-sub">A Jornada dos Guardiões</div>
        <div class="title-mascots">
          <img class="title-mascot" src="${sprite(4, 'front')}" alt="Brasinha" />
          <img class="title-mascot main" src="${sprite(1, 'front')}" alt="Folhinho, mascote de KiboMon" />
          <img class="title-mascot" src="${sprite(7, 'front')}" alt="Aguinho" />
        </div>
      </div>
      <div class="menu-card title-card">
      <p class="title-text">251 KiboMons, 16 ginásios, duas Ligas e a Equipe Eclipse. Pronto para virar lenda?</p>
      <div class="menu-items">
        <button class="menu-item title-cta" id="btn-new">Novo Jogo</button>
        ${hasSave ? '<button class="menu-item" id="btn-continue">↻ Continuar aventura</button>' : ''}
        <button class="menu-item" id="btn-kibodex">📖 Ver KiboDex (251)</button>
      </div>
      <div class="title-toggles">
        <button id="tg-guided" class="hud-btn">🧒 Guia: ${state.guided ? 'ON' : 'OFF'}</button>
        <button id="tg-narr" class="hud-btn">🗣️ Voz: ${state.narrationOn ? 'LIGADA' : 'DESLIGADA'}</button>
      </div>
      <p class="title-foot">WASD / Setas para andar • Z / Enter confirma • X / Esc cancela • M abre o menu</p>
      </div>
      <p class="title-region">Região de Kibora • Vila Aurora</p>
    </div>`;
    (document.getElementById('btn-new') as HTMLButtonElement).onclick = () => { this.hideMenu(); cbs.onNew(); };
    document.getElementById('btn-continue')?.addEventListener('click', () => { this.hideMenu(); cbs.onContinue(); });
    (document.getElementById('tg-guided') as HTMLButtonElement).onclick = () => { cbs.onToggleGuided(); this.showTitle(state, hasSave, cbs); };
    (document.getElementById('tg-narr') as HTMLButtonElement).onclick = () => { cbs.onToggleNarration(); this.showTitle(state, hasSave, cbs); };
    document.getElementById('btn-kibodex')?.addEventListener('click', () => this.showKiboDex(state, () => this.showTitle(state, hasSave, cbs)));
  }

  showKiboDex(state: GameState, onClose?: () => void) {
    const m = el('menu'); m.classList.add('show');
    const rows = Array.from({ length: DEX_SIZE }, (_, i) => i + 1).map((id) => { const d = getKiboMon(id); const seen = state.seen.includes(id); const short = d.description.length > 45 ? d.description.slice(0, 45) + '…' : d.description; return `<div class="dex-row"><img src="${sprite(id, 'icon')}" alt="" /><b>#${String(id).padStart(3, '0')}</b> ${seen ? d.name : '???'} <span>${d.types.map(t => `<i style="background:${TYPE_COLORS[t] || '#999'}">${t}</i>`).join('')}</span><small>${seen ? short : 'Ainda não encontrado.'}</small></div>`; }).join('');
    const pct = Math.round(state.caught.length / DEX_SIZE * 100);
    const nextId = Array.from({ length: DEX_SIZE }, (_, i) => i + 1).find(id => !state.caught.includes(id));
    const nextHint = nextId ? `Quase lá! Falta a #${String(nextId).padStart(3, '0')} ${getKiboMon(nextId).name} (${getKiboMon(nextId).habitat}).` : 'KiboDex completa! Você é uma Lenda Viva!';
    m.innerHTML = `<div class="menu-card dex-card"><h2>📖 KiboDex — ${state.caught.length} capturados / ${DEX_SIZE} (${pct}%)</h2><p>${nextHint}</p><div class="dex-list">${rows}</div><button class="menu-close">Fechar (X)</button></div>`;
    // Fechar volta para de onde veio: do título, volta ao título (antes, o
    // título sumia e o jogo travava sem botões); do menu, só fecha.
    m.querySelector('.menu-close')?.addEventListener('click', () => { if (onClose) onClose(); else this.hideMenu(); });
  }

  showStarterChoice(cbs: { onPick: (id: number) => void }) {
    const m = el('menu'); m.classList.add('show');
    const cards = [1, 4, 7].map((id) => { const d = getKiboMon(id); return `<button class="starter-card" data-id="${id}"><img src="${sprite(id, 'front')}" alt="${d.name}" /><b>${d.name}</b><span>${d.types.join(' / ')}</span><small>${d.description}</small><i>🔮 KiboOrbe</i></button>`; }).join('');
    m.innerHTML = `<div class="menu-card"><h2>Escolha seu parceiro!</h2><p>Três KiboOrbes brilham sobre a mesa do laboratório. Escolha com o coração.</p><div class="starter-row">${cards}</div><div class="orbe"><img src="${kiboOrbeSprite(48)}" alt="KiboOrbe" /></div></div>`;
    m.querySelectorAll('.starter-card').forEach((b) => b.addEventListener('click', () => { const id = Number((b as HTMLElement).dataset.id); this.hideMenu(); cbs.onPick(id); }));
  }


  showKiboCubo(state: GameState, actions: { withdraw: (boxIdx: number) => void; deposit: (partyIdx: number) => void; release: (boxIdx: number) => void }) {
    const m = el('menu'); m.classList.add('show');
    let tab = 0;
    const boxOf = (mon: PartyMon, i: number) => mon.box ?? (i % 3);
    const render = () => {
      const stored = state.box.map((mon, i) => ({ mon, i })).filter(x => boxOf(x.mon, x.i) === tab);
      const storedRows = stored.length ? stored.map(({ mon, i }) => { const d = getKiboMon(mon.id); return `<div class="dex-row"><img src="${sprite(mon.id, 'icon')}" alt="" /><b>${mon.shiny ? '✨ ' : ''}${d.name}</b> Nv.${mon.level} <span>${d.types.map(t => `<i style="background:${TYPE_COLORS[t] || '#999'}">${t}</i>`).join('')}</span><button class="hud-btn" data-w="${i}">Retirar</button><button class="hud-btn" data-r="${i}">Soltar</button></div>`; }).join('') : '<p>Esta caixa está vazia. Capture mais KiboMons!</p>';
      const partyRows = state.party.map((mon, i) => { const d = getKiboMon(mon.id); return `<div class="dex-row"><img src="${sprite(mon.id, 'icon')}" alt="" /><b>${mon.shiny ? '✨ ' : ''}${d.name}</b> Nv.${mon.level} <span>${d.types.map(t => `<i style="background:${TYPE_COLORS[t] || '#999'}">${t}</i>`).join('')}</span>${state.party.length > 1 ? `<button class="hud-btn" data-d="${i}">Depositar</button>` : '<small>líder da equipe</small>'}</div>`; }).join('');
      m.innerHTML = `<div class="menu-card dex-card"><h2>📦 KiboCubo</h2>
        <p>A KiboOrbe captura, o KiboCubo guarda! Equipe: ${state.party.length}/6 • Guardados: ${state.box.length}/36</p>
        ${state.box.length >= 30 ? `<p class="kibocubo-warn">⚠️ KiboCubo quase cheio: ${state.box.length}/36!</p>` : ''}
        <div class="creator-row">${[0, 1, 2].map(n => `<button class="choice-btn ${tab === n ? 'sel' : ''}" data-tab="${n}">Caixa ${n + 1}</button>`).join('')}</div>
        <h3>Caixa ${tab + 1}</h3><div class="dex-list">${storedRows}</div>
        <h3>Sua equipe</h3><div class="dex-list">${partyRows}</div>
        <button class="menu-close">Fechar (X)</button></div>`;
      m.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = Number((b as HTMLElement).dataset.tab); render(); }));
      m.querySelectorAll('[data-w]').forEach(b => b.addEventListener('click', () => { this.hideMenu(); actions.withdraw(Number((b as HTMLElement).dataset.w)); }));
      m.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => { this.hideMenu(); actions.release(Number((b as HTMLElement).dataset.r)); }));
      m.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => { this.hideMenu(); actions.deposit(Number((b as HTMLElement).dataset.d)); }));
      m.querySelector('.menu-close')?.addEventListener('click', () => this.hideMenu());
    };
    render();
  }

  renderBattle(opts: {
    player: PartyMon; enemy: PartyMon; enemyName: string; log: string; guided: boolean; orbes: number; potions: number;
    party: PartyMon[]; isTrainer: boolean; mapId: string; pp: Record<string, number>;
    onMove: (move: string) => void; onCapture: () => void; onPotion: () => void; onRun: () => void; onSwitch: (idx: number) => void;
  }) {
    const b = el('battle'); b.classList.add('show');
    const firstRender = !this.lastBattleOpts;
    this.lastBattleOpts = opts;
    // arena com a cor do lugar onde a luta começou (versão barata da arena por bioma)
    const arenaTheme: Record<string, string> = { 'cidade-pedra': 'pedra', 'cidade-cascata': 'agua', 'torre-ecos': 'noite', 'liga': 'noite', 'estrada-vitoria': 'sertao', 'cidade-lendas': 'noite', 'cidade-mente': 'noite', 'cidade-aco': 'pedra', 'rota-13': 'pedra', 'cidade-toxica': 'pedra', 'rota-14': 'neve', 'cidade-neblina': 'neve', 'rota-12': 'praia', 'cidade-capoeira': 'praia', 'rota-10': 'sertao', 'estrada-federal': 'sertao', 'cidade-vulcao': 'sertao', 'rota-7': 'sertao', 'cidade-pantanal': 'agua', 'rota-11': 'agua', 'cidade-cataratas': 'agua' };
    const theme = arenaTheme[opts.mapId] || 'floresta';
    const pd = getKiboMon(opts.player.id); const ed = getKiboMon(opts.enemy.id);
    const enemyPct = Math.max(0, opts.enemy.hp / opts.enemy.maxHp);
    const playerPct = Math.max(0, opts.player.hp / opts.player.maxHp);
    const enemyWeak = enemyPct < 0.35;
    const hpColor = (pct: number) => pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#eab308' : '#ef4444';
    const balloon = (d: { name: string }, m: PartyMon, pct: number) => `<div class="hp-balloon hp-ds"><div class="hp-ds-head"><b>${d.name}</b><span class="hp-lv">Nv.${m.level}</span></div><div class="hp-ds-bar"><span class="hp-label">HP</span><div class="hpbar"><i style="width:${pct * 100}%;background:${hpColor(pct)}"></i></div></div><small>HP ${m.hp}/${m.maxHp}</small></div>`;
    let actionsHtml = '';
    if (this.battleView === 'moves') {
      // Tela de golpes estilo Diamond DS (referência 3): pergunta, 4 botões 2x2
      // com tipo, nome e PP, e Cancelar embaixo.
      const moves = movesFor(opts.player);
      const moveBtns = moves.map((mv) => { const md = getMove(mv); const eff = effectiveness(md.type, ed.types); const hot = opts.guided && eff >= 2; const weak = opts.guided && eff === 0; const pp = opts.pp[mv] ?? maxPP(mv); const max = maxPP(mv); const out = pp <= 0; return `<button class="move-btn ds-move ${hot ? 'super' : ''} ${weak ? 'weak' : ''} ${out ? 'no-pp' : ''}" data-move="${mv}" ${out ? 'disabled' : ''}><span class="move-type" style="background:${TYPE_COLORS[md.type] || '#999'}">${md.type}</span><span class="move-name">${mv}</span><span class="move-pp">PP ${pp}/${max}</span>${hot ? '<span class="move-eff">★ SUPER EFICAZ!</span>' : ''}${weak ? '<span class="move-eff">✖ não afeta</span>' : ''}${out ? '<span class="move-eff">Sem PP!</span>' : ''}</button>`; }).join('');
      actionsHtml = `<div class="battle-moves ds-moves">${moveBtns}</div><button class="battle-cancel" data-view="actions">Cancelar</button>`;
    } else if (this.battleView === 'team') {
      const rows = opts.party.map((p, i) => { const d = getKiboMon(p.id); const pct = Math.max(0, p.hp / p.maxHp); const dis = i === 0 || p.hp <= 0; return `<button class="team-row" data-switch="${i}" ${dis ? 'disabled' : ''}><img src="${sprite(p.id, 'icon')}" alt="" /><b>${d.name} Nv.${p.level}</b><span class="hpbar"><i style="width:${pct * 100}%;background:${hpColor(pct)}"></i></span><small>HP ${p.hp}/${p.maxHp}${i === 0 ? ' • em batalha' : ''}${p.hp <= 0 ? ' • desmaiado' : ''}</small></button>`; }).join('');
      actionsHtml = `<div class="team-list">${rows}</div><button class="battle-back" data-view="actions">← Voltar</button>`;
    } else if (this.battleView === 'items') {
      actionsHtml = `<div class="battle-moves">
        <button class="move-btn" data-item="potion">🧪 Poção x${opts.potions}<span>Cura 20 de HP (gasta o turno)</span></button>
        <button class="move-btn ${enemyWeak && !opts.isTrainer ? 'super' : ''}" data-item="capture" ${opts.isTrainer ? 'disabled' : ''}>🔮 Capturar (KiboOrbe x${opts.orbes})<span>${opts.isTrainer ? 'Não dá para capturar o KiboMon de um treinador' : 'A KiboOrbe captura!'}</span></button>
      </div><button class="battle-back" data-view="actions">← Voltar</button>`;
    } else {
      actionsHtml = `<div class="battle-actions-grid">
        <button class="action-btn act-fight" data-view="moves">⚔️ Lutar</button>
        <button class="action-btn act-team" data-view="team">👥 Equipe</button>
        <button class="action-btn act-items" data-view="items">🎒 Itens</button>
        <button class="action-btn act-run" data-run="1" ${opts.isTrainer ? 'disabled title="Não dá para fugir de uma batalha de treinador"' : ''}>🏃 Fugir</button>
      </div>
      <button id="bt-cap" class="capture-btn ${enemyWeak && !opts.isTrainer ? 'capture-hot' : ''}" ${opts.isTrainer ? 'disabled' : ''}>${enemyWeak && !opts.isTrainer ? '🔮 Capturar agora, chance alta! ' : '🔮 Capturar '} (KiboOrbe x${opts.orbes})${opts.isTrainer ? ' — não dá para capturar o KiboMon de um treinador' : ''}</button>`;
    }
    // Pergunta estilo DS (referência 3) na tela de golpes: "O que {parceiro} vai fazer?"
    const prompt = this.battleView === 'moves' ? `O que ${pd.name} vai fazer?` : opts.log;
    // Arena estilo DS (v6): grade 2x2 — balão do rival + rival em cima,
    // parceiro de costas + balão embaixo. Cabe inteira em 100dvh, sem corte:
    // os botões Lutar / Equipe / Itens / Fugir ficam sempre visíveis.
    const cry = firstRender ? (CRY_BY_TYPE[ed.types[0]] || 'Grr!') : '';
    const wipe = firstRender ? '<div class="battle-wipe" aria-hidden="true"><i></i><i></i></div>' : '';
    b.innerHTML = `${wipe}<div class="battle-card arena-${theme} ${firstRender ? 'card-in' : ''}">
      <div class="battle-context">${opts.enemyName}</div>
      <div class="battle-arena ds-arena">
        <div class="ds-cell ds-eb">${balloon(ed, opts.enemy, enemyPct)}</div>
        <div class="b-side b-enemy-side ds-cell ds-es"><div class="b-sprite-wrap"><img class="b-sprite-enemy" src="${sprite(opts.enemy.id, 'front')}" alt="${ed.name}" /><div class="platform"></div></div>${cry ? `<div class="battle-cry">${cry}</div>` : ''}</div>
        <div class="b-side b-player-side ds-cell ds-ps"><div class="b-sprite-wrap"><img class="b-sprite-player" src="${sprite(opts.player.id, 'back')}" alt="${pd.name}" /><div class="platform"></div></div></div>
        <div class="ds-cell ds-pb">${balloon(pd, opts.player, playerPct)}</div>
      </div>
      <div class="battle-log ${this.battleView === 'moves' ? 'ds-prompt' : ''}">${prompt}</div>
      ${opts.guided && enemyWeak && !opts.isTrainer ? '<div class="guided-tip">💡 O rival está fraco! É a hora de usar a KiboOrbe!</div>' : ''}
      ${opts.guided && playerPct < 0.35 ? '<div class="guided-tip">💡 Seu parceiro está fraco! Use uma Poção!</div>' : ''}
      <div class="battle-panel">${actionsHtml}</div>
    </div>`;
    b.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => { this.battleView = (btn as HTMLElement).dataset.view as 'actions' | 'moves' | 'team' | 'items'; if (this.lastBattleOpts) this.renderBattle(this.lastBattleOpts); }));
    b.querySelectorAll('.move-btn[data-move]').forEach((btn) => btn.addEventListener('click', () => { this.battleView = 'actions'; opts.onMove((btn as HTMLElement).dataset.move!); }));
    b.querySelectorAll('[data-switch]').forEach((btn) => btn.addEventListener('click', () => { this.battleView = 'actions'; opts.onSwitch(Number((btn as HTMLElement).dataset.switch)); }));
    b.querySelectorAll('[data-item]').forEach((btn) => btn.addEventListener('click', () => { const kind = (btn as HTMLElement).dataset.item; this.battleView = 'actions'; if (kind === 'potion') opts.onPotion(); else opts.onCapture(); }));
    b.querySelector('[data-run]')?.addEventListener('click', () => opts.onRun());
    (document.getElementById('bt-cap') as HTMLButtonElement | null)?.addEventListener('click', () => opts.onCapture());
  }
  hideBattle() { el('battle').classList.remove('show'); this.battleView = 'actions'; this.lastBattleOpts = null; }

  /** Animação de ataque estilo Luzaria: quem ataca avança para o rival e volta. */
  battleAnim(side: 'player' | 'enemy') {
    const img = document.querySelector(side === 'player' ? '.b-sprite-player' : '.b-sprite-enemy') as HTMLElement | null;
    if (!img) return;
    img.classList.remove('lunge-player', 'lunge-enemy');
    void img.offsetWidth; // reinicia a animação
    img.classList.add(side === 'player' ? 'lunge-player' : 'lunge-enemy');
    window.setTimeout(() => img.classList.remove('lunge-player', 'lunge-enemy'), 360);
  }
  /** Número de dano flutuante sobre quem sofreu o golpe (Luzaria: tremor + número). */
  showDamage(side: 'player' | 'enemy', text: string, kind: 'super' | 'weak' | '') {
    const wrap = document.querySelector(side === 'player' ? '.b-player-side .b-sprite-wrap' : '.b-enemy-side .b-sprite-wrap') as HTMLElement | null;
    if (!wrap) return;
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
    window.setTimeout(() => wrap.classList.remove('shake'), 340);
    const n = document.createElement('span');
    n.className = `dmg-num ${kind}`;
    n.textContent = text;
    wrap.appendChild(n);
    window.setTimeout(() => n.remove(), 950);
  }
}
export const ui = new UI();
