// Interface DOM: título, diálogos, menus, HUD, batalha, controles virtuais.
import { getKiboMon } from '../data/kibomons';
import { sprite, kiboOrbeSprite } from '../engine/sprites';
import { getMove, effectiveness, TYPE_COLORS } from '../data/moves';
import type { PartyMon } from '../battle/battle';
import { movesFor } from '../battle/battle';
import type { GameState } from '../engine/state';

export function el(id: string): HTMLElement { return document.getElementById(id)!; }
export function toast(msg: string) { const t = el('toast'); t.textContent = msg; t.classList.add('show'); window.setTimeout(() => t.classList.remove('show'), 2600); }

export class UI {
  private dialogIdx = 0; private dialogLines: string[] = []; private dialogCb: (() => void) | null = null;
  showBanner(text: string) { const b = el('banner'); b.textContent = text; b.classList.add('show'); window.setTimeout(() => b.classList.remove('show'), 4200); }
  showDialog(lines: string[], speaker = '', onEnd?: () => void) {
    this.dialogLines = lines; this.dialogIdx = 0; this.dialogCb = onEnd || null;
    const d = el('dialog'); d.classList.add('show');
    const render = () => { d.innerHTML = `<div class="dlg-speaker">${speaker || '—'}</div><div class="dlg-text">${this.dialogLines[this.dialogIdx]}</div><div class="dlg-hint">Z / Enter / toque para continuar ▸</div>`; };
    render();
    d.onclick = () => { this.dialogIdx++; if (this.dialogIdx >= this.dialogLines.length) { d.classList.remove('show'); d.onclick = null; const cb = this.dialogCb; this.dialogCb = null; cb?.(); } else render(); };
  }
  advanceDialog(): boolean {
    const d = el('dialog'); if (!d.classList.contains('show')) return false;
    (d as HTMLElement).click(); return true;
  }
  hideDialog() { el('dialog').classList.remove('show'); }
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
    const firstName = first ? `${getKiboMon(first.id).name} Nv.${first.level} HP ${first.hp}/${first.maxHp}` : 'Sem parceiro ainda';
    h.innerHTML = `
      <div class="hud-left">
        <div class="hud-title">🌟 KiboMon <small>${state.currentCity}</small></div>
        <div class="hud-sub">${state.playerName} • 💰 ${state.money} • 🔮 KiboOrbe x${state.orbes} • 🧪 Poção x${state.potions} • 🏅 ${state.badges.length}/8</div>
        <div class="hud-sub">Parceiro: ${firstName}</div>
        <div class="hud-sub">📖 KiboDex: ${state.caught.length}/152 (${Math.round(state.caught.length / 152 * 100)}%) • 🔥 Sequência: ${state.captureStreak} • ✨ Brilhantes: ${state.shinyCount}</div>
      </div>
      <div class="hud-right">
        <button id="btn-narr" class="hud-btn">Narração: ${state.narrationOn ? 'LIGADA' : 'DESLIGADA'}</button>
        <button id="btn-guided" class="hud-btn">Modo Guiado: ${state.guided ? 'ON' : 'OFF'}</button>
        <button id="btn-save" class="hud-btn">💾 Salvar</button>
        <button id="btn-menu" class="hud-btn">☰ Menu</button>
      </div>`;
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
    m.innerHTML = `<div class="menu-card title-card">
      <div class="title-logo">KiboMon</div>
      <div class="title-sub">A Jornada dos Guardiões</div>
      <div class="title-mascots">
        <img class="title-mascot" src="${sprite(4, 'front')}" alt="Brasinha" />
        <img class="title-mascot main" src="${sprite(1, 'front')}" alt="Folhinho, mascote de KiboMon" />
        <img class="title-mascot" src="${sprite(7, 'front')}" alt="Aguinho" />
      </div>
      <p class="title-text">Uma aventura 100% original: 152 KiboMons, 8 ginásios, a Equipe Eclipse e a Liga dos Campeões. Pronto para virar lenda?</p>
      <div class="title-toggles">
        <button id="tg-guided" class="hud-btn">Modo Guiado (Crianças): ${state.guided ? 'ON' : 'OFF'}</button>
        <button id="tg-narr" class="hud-btn">Narração: ${state.narrationOn ? 'LIGADA' : 'DESLIGADA'}</button>
      </div>
      <div class="menu-items">
        <button class="menu-item title-cta" id="btn-new">▶ Novo Jogo</button>
        ${hasSave ? '<button class="menu-item" id="btn-continue">↻ Continuar aventura</button>' : ''}
        <button class="menu-item" id="btn-kibodex">📖 Ver KiboDex (152)</button>
      </div>
      <p class="title-foot">WASD / Setas para andar • Z / Enter confirma • X / Esc cancela • M abre o menu</p>
      <p class="title-foot">Madureira, Rio de Janeiro • Rua Firmino Fragoso</p>
    </div>`;
    (document.getElementById('btn-new') as HTMLButtonElement).onclick = () => { this.hideMenu(); cbs.onNew(); };
    document.getElementById('btn-continue')?.addEventListener('click', () => { this.hideMenu(); cbs.onContinue(); });
    (document.getElementById('tg-guided') as HTMLButtonElement).onclick = () => { cbs.onToggleGuided(); this.showTitle(state, hasSave, cbs); };
    (document.getElementById('tg-narr') as HTMLButtonElement).onclick = () => { cbs.onToggleNarration(); this.showTitle(state, hasSave, cbs); };
    document.getElementById('btn-kibodex')?.addEventListener('click', () => this.showKiboDex(state));
  }

  showKiboDex(state: GameState) {
    const m = el('menu'); m.classList.add('show');
    const rows = Array.from({ length: 152 }, (_, i) => i + 1).map((id) => { const d = getKiboMon(id); const seen = state.seen.includes(id); return `<div class="dex-row"><img src="${sprite(id, 'icon')}" alt="" /><b>#${String(id).padStart(3, '0')}</b> ${seen ? d.name : '???'} <span>${d.types.map(t => `<i style="background:${TYPE_COLORS[t] || '#999'}">${t}</i>`).join('')}</span><small>${seen ? d.description : 'Ainda não encontrado.'}</small></div>`; }).join('');
    const pct = Math.round(state.caught.length / 152 * 100);
    const nextId = Array.from({ length: 152 }, (_, i) => i + 1).find(id => !state.caught.includes(id));
    const nextHint = nextId ? `Quase lá! Falta a #${String(nextId).padStart(3, '0')} ${getKiboMon(nextId).name} (${getKiboMon(nextId).habitat}).` : 'KiboDex completa! Você é uma Lenda Viva!';
    m.innerHTML = `<div class="menu-card dex-card"><h2>📖 KiboDex — ${state.caught.length} capturados / 152 (${pct}%)</h2><p>${nextHint}</p><div class="dex-list">${rows}</div><button class="menu-close">Fechar (X)</button></div>`;
    m.querySelector('.menu-close')?.addEventListener('click', () => this.hideMenu());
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
      m.innerHTML = `<div class="menu-card dex-card"><h2>📦 KiboCubo — o guarda dos seus KiboMons</h2>
        <p>A KiboOrbe captura, o KiboCubo guarda! Equipe: ${state.party.length}/6 • Guardados: ${state.box.length} • KiboDex: ${state.caught.length}/152 (${Math.round(state.caught.length / 152 * 100)}%)</p>
        <div class="creator-row">${[0, 1, 2].map(n => `<button class="choice-btn ${tab === n ? 'sel' : ''}" data-tab="${n}">Caixa ${n + 1}</button>`).join('')}</div>
        <h3>Caixa ${tab + 1} — guardados</h3><div class="dex-list">${storedRows}</div>
        <h3>Sua equipe (toque em Depositar para guardar)</h3><div class="dex-list">${partyRows}</div>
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
    onMove: (move: string) => void; onCapture: () => void; onPotion: () => void; onRun: () => void;
  }) {
    const b = el('battle'); b.classList.add('show');
    const pd = getKiboMon(opts.player.id); const ed = getKiboMon(opts.enemy.id);
    const moves = movesFor(opts.player);
    const moveBtns = moves.map((mv) => { const md = getMove(mv); const eff = effectiveness(md.type, ed.types); const hot = opts.guided && eff >= 2; const weak = opts.guided && eff === 0; return `<button class="move-btn ${hot ? 'super' : ''} ${weak ? 'weak' : ''}" data-move="${mv}">${mv} <span>${md.type} • ${md.power || '—'}</span>${hot ? ' ★ SUPER EFICAZ!' : ''}${weak ? ' ✖ não afeta' : ''}</button>`; }).join('');
    const enemyWeak = opts.enemy.hp / opts.enemy.maxHp < 0.35;
    b.innerHTML = `<div class="battle-card">
      <div class="battle-top"><div class="b-enemy"><img src="${sprite(opts.enemy.id, 'front')}" alt="${ed.name}" /><div><b>${ed.name} Nv.${opts.enemy.level}</b><div class="hpbar"><i style="width:${Math.max(0, opts.enemy.hp / opts.enemy.maxHp * 100)}%"></i></div><small>HP ${opts.enemy.hp}/${opts.enemy.maxHp} • ${ed.types.join('/')}</small></div></div>
      <div class="b-player"><img src="${sprite(opts.player.id, 'back')}" alt="${pd.name}" /><div><b>${pd.name} Nv.${opts.player.level}</b><div class="hpbar"><i style="width:${Math.max(0, opts.player.hp / opts.player.maxHp * 100)}%"></i></div><small>HP ${opts.player.hp}/${opts.player.maxHp} • ${pd.types.join('/')}</small></div></div></div>
      <div class="battle-log">${opts.log}</div>
      ${opts.guided && enemyWeak ? '<div class="guided-tip">💡 O rival está fraco! É a hora de usar a KiboOrbe!</div>' : ''}
      ${opts.guided && opts.player.hp / opts.player.maxHp < 0.35 ? '<div class="guided-tip">💡 Seu parceiro está fraco! Use uma Poção!</div>' : ''}
      <div class="battle-moves">${moveBtns}</div>
      <div class="battle-actions">
        <button id="bt-cap" class="hud-btn">🔮 Capturar (KiboOrbe x${opts.orbes})</button>
        <button id="bt-pot" class="hud-btn">🧪 Poção x${opts.potions}</button>
        <button id="bt-run" class="hud-btn">🏃 Fugir</button>
      </div>
      <div class="battle-enemy-name">${opts.enemyName}</div>
    </div>`;
    b.querySelectorAll('.move-btn').forEach((btn) => btn.addEventListener('click', () => opts.onMove((btn as HTMLElement).dataset.move!)));
    (document.getElementById('bt-cap') as HTMLButtonElement).onclick = opts.onCapture;
    (document.getElementById('bt-pot') as HTMLButtonElement).onclick = opts.onPotion;
    (document.getElementById('bt-run') as HTMLButtonElement).onclick = opts.onRun;
  }
  hideBattle() { el('battle').classList.remove('show'); }
}
export const ui = new UI();
