// Interface DOM: título, diálogos, menus, HUD, batalha, controles virtuais.
import { getKiboMon, DEX_SIZE } from '../data/kibomons';
import { badgeGoal } from '../data/world';
import { sprite, kiboOrbeSprite } from '../engine/sprites';
import { getMove, maxPP, effectiveness, TYPE_COLORS } from '../data/moves';
import type { PartyMon } from '../battle/battle';
import { movesFor, xpNeeded } from '../battle/battle';
import { battleBackdrop, battlePlatform, type ArenaTheme } from '../engine/battlebg';
import { heroFigure } from '../engine/hero';
import type { Appearance } from '../data/customization';
import type { GameState } from '../engine/state';
import { guide } from './guide';
import { whenIdle } from '../engine/renderer';

export function el(id: string): HTMLElement { return document.getElementById(id)!; }
/** Ícones de pixel do HUD (moeda e medalha), desenhados em grade 10x10. */
const ICONS: Record<string, { rows: string[]; pal: Record<string, string> }> = {
  coin: { rows: ['...1111...', '..122221..', '.12333321.', '.12322321.', '.12322321.', '.12322321.', '.12333321.', '..122221..', '...1111...', '..........'], pal: { '1': '#5a3a0a', '2': '#e0a020', '3': '#ffe060' } },
  medal: { rows: ['.11....11.', '.141..141.', '..141141..', '...1441...', '...1111...', '..122221..', '.12333321.', '.12322321.', '..122221..', '...1111...'], pal: { '1': '#241a30', '2': '#e0a020', '3': '#ffe060', '4': '#e8483a' } },
};
const iconCache = new Map<string, string>();
function pixIcon(k: string): string {
  const hit = iconCache.get(k); if (hit) return hit;
  const d = ICONS[k]; const c = document.createElement('canvas'); c.width = 10; c.height = 10; const x = c.getContext('2d')!;
  d.rows.forEach((r, y) => [...r].forEach((ch, i) => { if (d.pal[ch]) { x.fillStyle = d.pal[ch]; x.fillRect(i, y, 1, 1); } }));
  const u = c.toDataURL(); iconCache.set(k, u); return u;
}
export function toast(msg: string) { const t = el('toast'); t.textContent = msg; t.classList.add('show'); window.setTimeout(() => t.classList.remove('show'), 2600); }

/** Grito curto de cada KiboMon ao entrar na batalha (padrão Luzaria: balão de grito). */
const CRY_BY_TYPE: Record<string, string> = {
  Fogo: 'Fwoosh!', Água: 'Blub blub!', Planta: 'Fssst!', Elétrico: 'Bzzt!', Rocha: 'Grrrk!',
  Terra: 'Rumble!', Gelo: 'Tilin!', Psíquico: '...!', Venenoso: 'Ssss!', Inseto: 'Bzzz!',
  Voador: 'Piu piu!', Normal: 'Au au!', Lutador: 'Hya!', Fantasma: 'Buuu!', Dragão: 'ROAAR!',
  Metálico: 'Clang!', Fada: 'Lalala!', Sombrio: '...', Cósmico: 'Shhh...',
};

/** Cenário de cada mapa na batalha (o que não está aqui é campo verde). */
const ARENA_THEME: Record<string, string> = { 'cidade-pedra': 'pedra', 'cidade-cascata': 'agua', 'torre-ecos': 'noite', 'liga': 'noite', 'estrada-vitoria': 'sertao', 'cidade-lendas': 'noite', 'cidade-mente': 'noite', 'cidade-aco': 'pedra', 'rota-13': 'pedra', 'cidade-toxica': 'pedra', 'rota-14': 'neve', 'cidade-neblina': 'neve', 'rota-12': 'praia', 'cidade-capoeira': 'praia', 'rota-10': 'sertao', 'estrada-federal': 'sertao', 'cidade-vulcao': 'sertao', 'rota-7': 'sertao', 'cidade-pantanal': 'agua', 'rota-11': 'agua', 'cidade-cataratas': 'agua', 'liga-suprema': 'noite' };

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
      if (this.typeTimer) { cancelAnimationFrame(this.typeTimer); this.typeTimer = 0; }
      if (!typed) { d.classList.add('typed'); return; }
      d.classList.remove('typed');
      const on = d.querySelector('.tw-on') as HTMLElement, off = d.querySelector('.tw-off') as HTMLElement;
      const chars = Array.from(line); let n = 0; const t0 = performance.now();
      const CPS = 48; // letras por segundo
      const tick = (t: number) => {
        if (!this.typeTimer) return;
        const k = Math.min(chars.length, Math.floor((t - t0) / 1000 * CPS) + 1);
        if (k !== n) { n = k; on.textContent = chars.slice(0, n).join(''); off.textContent = chars.slice(n).join(''); }
        if (n >= chars.length) { this.typeTimer = 0; d.classList.add('typed'); return; }
        this.typeTimer = requestAnimationFrame(tick);
      };
      this.typeTimer = requestAnimationFrame(tick);
    };
    render();
    d.onclick = () => {
      // primeiro toque completa a frase; o segundo avança
      if (this.typeTimer) {
        cancelAnimationFrame(this.typeTimer); this.typeTimer = 0;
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
  hideDialog() { if (this.typeTimer) { cancelAnimationFrame(this.typeTimer); this.typeTimer = 0; } el('dialog').classList.remove('show'); }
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

  renderHUD(state: GameState, cbs: { onMenu: () => void; onHint: () => void; onNarration?: () => void; onGuided?: () => void; onSave?: () => void }) {
    const h = el('hud');
    const first = state.party[0];
    // HUD no formato do Luzaria: uma faixa escura fina no alto, com ícones de pixel,
    // a barra de HP do parceiro, os contadores e, à direita, "Dica" e o menu.
    const pct = first ? Math.max(0, Math.min(1, first.hp / first.maxHp)) : 0;
    const hpCol = pct > 0.5 ? '#2ec4a6' : pct > 0.25 ? '#f0c040' : '#e8483a';
    const mon = first
      ? `<span class="lz-mon"><img src="${sprite(first.id, 'icon')}" alt="" /><i class="lz-hp"><b style="width:${pct * 100}%;background:${hpCol}"></b><em>${Math.max(0, first.hp)}/${first.maxHp}</em></i><span class="lz-lv">Nv ${first.level}</span></span>`
      : `<span class="lz-mon lz-empty">${state.playerName || ''}</span>`;
    h.innerHTML = `<div class="lz-bar">
        ${mon}
        <span class="lz-stat"><img src="${pixIcon('medal')}" alt="" />${state.badges.length}/${badgeGoal(state.flags)}</span>
        <span class="lz-stat"><img src="${kiboOrbeSprite(16)}" alt="" />${state.orbes}</span>
        <span class="lz-stat lz-hide-s"><img src="${pixIcon('coin')}" alt="" />${state.money}</span>
        <span class="lz-place">${state.currentCity}</span>
        <button id="btn-hint" class="lz-dica" title="Dica: o que fazer agora">Dica</button>
        <button id="btn-menu" class="lz-menu" title="Menu (M)" aria-label="Menu"><i></i><i></i><i></i></button>
      </div>`;
    (document.getElementById('btn-hint') as HTMLButtonElement).onclick = cbs.onHint;
    (document.getElementById('btn-menu') as HTMLButtonElement).onclick = cbs.onMenu;
  }

  renderTouch(cbs: { dir: (d: 'up' | 'down' | 'left' | 'right' | null) => void; confirm: () => void; cancel: () => void }) {
    const t = el('touch');
    t.innerHTML = `<div class="dpad" id="dpad" role="group" aria-label="Direcional"><span class="dk up">▲</span><span class="dk left">◀</span><span class="dk down">▼</span><span class="dk right">▶</span><i class="dknob"></i></div><div class="abtns"><button id="t-b" aria-label="Voltar">B</button><button id="t-a" aria-label="Confirmar">A</button></div>`;
    const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* sem vibração */ } };
    // direcional estilo analógico: o dedo pode deslizar de um lado para o outro sem soltar
    const pad = document.getElementById('dpad') as HTMLElement;
    const knob = pad.querySelector('.dknob') as HTMLElement;
    let cur: 'up' | 'down' | 'left' | 'right' | null = null;
    let pid = -1;
    const apply = (e: PointerEvent) => {
      const r = pad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy), max = r.width * 0.3;
      const k = len > max ? max / len : 1;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      let d: typeof cur = cur;
      if (len < r.width * (cur ? 0.1 : 0.16)) d = null;
      else {
        const ax = Math.abs(dx), ay = Math.abs(dy);
        // histerese: segue no mesmo eixo até o outro passar 30% à frente (evita tremer na diagonal)
        const useH = cur === 'left' || cur === 'right' ? ax * 1.6 > ay : cur === 'up' || cur === 'down' ? ax > ay * 1.6 : ax > ay;
        d = useH ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }
      if (d !== cur) { cur = d; cbs.dir(d); if (d) buzz(6); }
      pad.dataset.on = d ?? '';
    };
    const release = () => { pid = -1; cur = null; cbs.dir(null); knob.style.transform = ''; pad.dataset.on = ''; };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pid = e.pointerId; try { pad.setPointerCapture(pid); } catch { /* ok */ } apply(e); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { e.preventDefault(); apply(e); } });
    pad.addEventListener('pointerup', (e) => { if (e.pointerId === pid) release(); });
    pad.addEventListener('pointercancel', (e) => { if (e.pointerId === pid) release(); });
    // direcional flutuante, como no Luzaria: tocar em qualquer ponto da metade esquerda
    // traz o direcional para debaixo do dedo (a criança não precisa acertar o círculo)
    const zone = document.createElement('div'); zone.id = 'padzone'; t.prepend(zone);
    const home = () => { pad.classList.remove('floating'); pad.style.left = ''; pad.style.top = ''; };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault(); pid = e.pointerId;
      const r = pad.getBoundingClientRect();
      pad.classList.add('floating'); pad.style.left = `${e.clientX - r.width / 2}px`; pad.style.top = `${e.clientY - r.height / 2}px`;
      try { zone.setPointerCapture(pid); } catch { /* ok */ }
      apply(e);
    });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { e.preventDefault(); apply(e); } });
    const zEnd = (e: PointerEvent) => { if (e.pointerId === pid) { release(); home(); } };
    zone.addEventListener('pointerup', zEnd); zone.addEventListener('pointercancel', zEnd);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    // A e B respondem ao toque (não ao clique) e mostram o botão afundado
    const press = (id: string, fn: () => void) => {
      const b = document.getElementById(id) as HTMLButtonElement;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.classList.add('down'); buzz(10); fn(); });
      const up = () => b.classList.remove('down');
      b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    press('t-a', cbs.confirm); press('t-b', cbs.cancel);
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
        <button id="tg-narr" class="hud-btn">🗣️ Voz: ${state.narrationOn ? 'LIGADA' : 'DESLIGADA'}</button>
      </div>
      <p class="title-foot">WASD / Setas para andar • Z / Enter confirma • X / Esc cancela • M abre o menu</p>
      </div>
      <p class="title-region">Região de Kibora • Vila Aurora</p>
    </div>`;
    (document.getElementById('btn-new') as HTMLButtonElement).onclick = () => { this.hideMenu(); cbs.onNew(); };
    document.getElementById('btn-continue')?.addEventListener('click', () => { this.hideMenu(); cbs.onContinue(); });
    void cbs.onToggleGuided;
    (document.getElementById('tg-narr') as HTMLButtonElement).onclick = () => { cbs.onToggleNarration(); this.showTitle(state, hasSave, cbs); };
    document.getElementById('btn-kibodex')?.addEventListener('click', () => this.showKiboDex(state, () => this.showTitle(state, hasSave, cbs)));
  }

  showKiboDex(state: GameState, onClose?: () => void) {
    const m = el('menu'); m.classList.add('show');
    const rows = Array.from({ length: DEX_SIZE }, (_, i) => i + 1).map((id) => { const d = getKiboMon(id); const seen = state.seen.includes(id); const short = d.description.length > 45 ? d.description.slice(0, 45) + '…' : d.description; return `<div class="dex-row">${seen ? `<img data-ico="${id}" alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" />` : '<span class="dex-unk" aria-hidden="true">?</span>'}<b>#${String(id).padStart(3, '0')}</b> ${seen ? d.name : '???'} <span>${d.types.map(t => `<i style="background:${TYPE_COLORS[t] || '#999'}">${t}</i>`).join('')}</span><small>${seen ? short : 'Ainda não encontrado.'}</small></div>`; }).join('');
    const pct = Math.round(state.caught.length / DEX_SIZE * 100);
    const nextId = Array.from({ length: DEX_SIZE }, (_, i) => i + 1).find(id => !state.caught.includes(id));
    const nextHint = nextId ? `Quase lá! Falta a #${String(nextId).padStart(3, '0')} ${getKiboMon(nextId).name} (${getKiboMon(nextId).habitat}).` : 'KiboDex completa! Você é uma Lenda Viva!';
    m.innerHTML = `<div class="menu-card dex-card"><h2>📖 KiboDex — ${state.caught.length} capturados / ${DEX_SIZE} (${pct}%)</h2><p>${nextHint}</p><div class="dex-list">${rows}</div><button class="menu-close">Fechar (X)</button></div>`;
    // ícones só dos vistos, desenhados aos poucos para a tela abrir na hora
    const pend = Array.from(m.querySelectorAll<HTMLImageElement>('img[data-ico]'));
    const fill = () => { for (let k = 0; k < 8 && pend.length; k++) { const im = pend.shift()!; im.src = sprite(Number(im.dataset.ico), 'icon'); } if (pend.length && document.body.contains(m)) requestAnimationFrame(fill); };
    requestAnimationFrame(fill);
    // Fechar volta para de onde veio: do título, volta ao título (antes, o
    // título sumia e o jogo travava sem botões); do menu, só fecha.
    m.querySelector('.menu-close')?.addEventListener('click', () => { if (onClose) onClose(); else this.hideMenu(); });
  }

  /** Antes de tudo: jogar com o Modo Guiado (mãozinha, seta, dicas e voz) ou sozinho. */
  showGuideAsk(onPick: (guided: boolean) => void, speak?: (t: string) => void) {
    const m = el('menu'); m.classList.add('show'); m.classList.remove('title-menu');
    m.innerHTML = `<div class="menu-card guide-ask"><h2>Como você quer jogar?</h2>
      <div class="ga-row">
        <button class="ga-opt" data-g="1"><span class="ga-ico">🧒</span><b>Com ajuda</b><small>Uma mãozinha mostra o botão certo, a seta mostra o caminho e as dicas aparecem na hora.</small></button>
        <button class="ga-opt" data-g="0"><span class="ga-ico">🧭</span><b>Sozinho</b><small>Sem setas nem dicas. Você descobre tudo explorando.</small></button>
      </div><p class="ga-foot">Dá para trocar depois em Menu, Opções.</p></div>`;
    speak?.('Como você quer jogar? Com ajuda, ou sozinho?');
    m.querySelectorAll<HTMLElement>('.ga-opt').forEach((b) => b.addEventListener('click', () => { this.hideMenu(); onPick(b.dataset.g === '1'); }));
  }
  showStarterChoice(cbs: { onPick: (id: number) => void; narrate?: (t: string) => void }) {
    const m = el('menu'); m.classList.add('show');
    const cards = [1, 4, 7].map((id) => { const d = getKiboMon(id); return `<button class="starter-card" data-id="${id}" aria-pressed="false"><img src="${sprite(id, 'front')}" alt="${d.name}" /><b>${d.name}</b><span>${d.types.join(' / ')}</span><small>${d.description}</small></button>`; }).join('');
    m.innerHTML = `<div class="menu-card starter-pick"><h2>Escolha seu parceiro!</h2><p class="st-help">Toque em um KiboMon para ver. Depois confirme.</p><div class="starter-row">${cards}</div>
      <button id="st-ok" class="creator-ok st-ok" disabled>Escolha um parceiro</button></div>`;
    let pick = 0;
    const ok = m.querySelector('#st-ok') as HTMLButtonElement;
    const select = (b: HTMLElement) => {
      pick = Number(b.dataset.id); const d = getKiboMon(pick);
      m.querySelectorAll('.starter-card').forEach((c) => { c.classList.toggle('sel', c === b); c.setAttribute('aria-pressed', String(c === b)); });
      ok.disabled = false; ok.textContent = `OK, quero o ${d.name}!`;
      (m.querySelector('.st-help') as HTMLElement).innerHTML = `<b>${d.name}</b> · ${d.types.join(' / ')}<br>${d.description}`;
      cbs.narrate?.(`${d.name}, tipo ${d.types.join(' e ')}. Toque em OK para escolher.`);
      guide.show('starter-ok', ok, `Gostou do ${d.name}? Toque em OK!`);
    };
    m.querySelectorAll<HTMLElement>('.starter-card').forEach((b) => b.addEventListener('click', () => select(b)));
    ok.addEventListener('click', () => { if (!pick) return; guide.complete('starter-ok'); guide.clear(); this.hideMenu(); cbs.onPick(pick); });
    guide.show('starter-card', m.querySelector('.starter-card') as HTMLElement, 'Toque em um parceiro para conhecer.');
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
    party: PartyMon[]; isTrainer: boolean; mapId: string; pp: Record<string, number>; appearance?: Appearance | null;
    onMove: (move: string) => void; onCapture: () => void; onPotion: () => void; onRun: () => void; onSwitch: (idx: number) => void;
  }) {
    // Batalha em tela cheia, no layout clássico dos RPGs de monstrinhos (e do Luzaria):
    // rival no alto à direita com a caixa dele no alto à esquerda; seu parceiro de costas
    // embaixo à esquerda com a caixa dele à direita; texto embaixo à esquerda e menu 2x2 à direita.
    // A cena é montada uma vez por batalha; depois só mudam HP, texto e painel, para as
    // barras descerem animadas e os golpes tremerem e piscarem o bicho atingido.
    const b = el('battle'); b.classList.add('show', 'pk');
    const first = !this.lastBattleOpts || !b.querySelector('.pk-scene');
    const prev = this.lastBattleOpts;
    this.lastBattleOpts = opts;
    const pd = getKiboMon(opts.player.id); const ed = getKiboMon(opts.enemy.id);
    const enemyPct = Math.max(0, opts.enemy.hp / opts.enemy.maxHp);
    const playerPct = Math.max(0, opts.player.hp / opts.player.maxHp);
    const enemyWeak = enemyPct < 0.35;
    const hpCls = (pct: number) => pct > 0.5 ? 'hp-g' : pct > 0.2 ? 'hp-y' : 'hp-r';
    if (first) {
      const theme = (ARENA_THEME[opts.mapId] || 'floresta') as ArenaTheme;
      const portrait = window.innerHeight > window.innerWidth || window.innerWidth <= 700;
      const sceneAspect = window.innerWidth / Math.max(200, window.innerHeight * (portrait ? 0.62 : 0.7));
      b.innerHTML = `<div class="battle-wipe" aria-hidden="true"><i></i><i></i></div>
        <div class="pk-scene" style="background-image:url(${battleBackdrop(theme, sceneAspect)})">
          <div class="pk-info pk-info-e"><div class="pk-name"><b data-f="ename"></b><span data-f="elv"></span></div><div class="pk-hp"><em>HP</em><div class="pk-bar"><i data-f="ebar"></i></div></div></div>
          <div class="pk-side pk-side-e b-side b-enemy-side"><img class="pk-plat" src="${battlePlatform(theme, 'enemy')}" alt="" /><div class="b-sprite-wrap"><div class="pk-bob"><img class="b-sprite-enemy" data-f="eimg" alt="" /></div></div><div class="pk-cry" data-f="cry"></div></div>
          <div class="pk-side pk-side-p b-side b-player-side"><img class="pk-plat" src="${battlePlatform(theme, 'player')}" alt="" /><div class="b-sprite-wrap"><div class="pk-bob"><img class="b-sprite-player" data-f="pimg" alt="" /></div></div></div>
          <div class="pk-info pk-info-p"><div class="pk-name"><b data-f="pname"></b><span data-f="plv"></span></div><div class="pk-hp"><em>HP</em><div class="pk-bar"><i data-f="pbar"></i></div></div><div class="pk-num" data-f="pnum"></div><div class="pk-xp"><em>EXP</em><div class="pk-xbar"><i data-f="xbar"></i></div></div></div>
          <div class="pk-trainer" data-f="tname"></div>
          ${opts.appearance ? `<img class="pk-hero-back" src="${heroFigure(opts.appearance, 'up', 2).toDataURL()}" alt="" />` : ''}
        </div>
        <div class="pk-panel"><div class="pk-text" data-f="log"></div><div class="pk-menu" data-f="menu"></div></div>`;
      b.classList.add('pk-enter'); b.classList.toggle('pk-hero', !!opts.appearance);
      window.setTimeout(() => b.classList.remove('pk-enter'), opts.appearance ? 2100 : 1300);
    }
    const f = (k: string) => b.querySelector(`[data-f="${k}"]`) as HTMLElement;
    // troca de bicho (início, troca do jogador, próximo bicho do treinador): entrada animada daquele lado
    const swap = (side: 'e' | 'p', id: number, view: 'front' | 'back') => {
      const img = f(side === 'e' ? 'eimg' : 'pimg') as HTMLImageElement;
      if (img.dataset.id === String(id)) return;
      img.dataset.id = String(id); img.src = sprite(id, view);
      const sideEl = b.querySelector(side === 'e' ? '.pk-side-e' : '.pk-side-p') as HTMLElement;
      sideEl.classList.remove('pk-in', 'pk-faint'); void sideEl.offsetWidth; sideEl.classList.add('pk-in');
      const bar = f(side === 'e' ? 'ebar' : 'pbar'); bar.style.transition = 'none';
      if (side === 'e' && !first) { const c = f('cry'); c.textContent = CRY_BY_TYPE[ed.types[0]] || 'Grr!'; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
    };
    swap('e', opts.enemy.id, 'front'); swap('p', opts.player.id, 'back');
    if (first) { const c = f('cry'); c.textContent = CRY_BY_TYPE[ed.types[0]] || 'Grr!'; c.classList.add('show'); }
    f('ename').textContent = ed.name; f('elv').textContent = `Nv${opts.enemy.level}`;
    f('pname').textContent = opts.player.nickname || pd.name; f('plv').textContent = `Nv${opts.player.level}`;
    f('pnum').textContent = `${Math.max(0, opts.player.hp)}/${opts.player.maxHp}`;
    f('tname').textContent = opts.isTrainer ? opts.enemyName : '';
    const setBar = (k: string, pct: number) => {
      const bar = f(k);
      requestAnimationFrame(() => { bar.style.transition = ''; bar.style.width = `${pct * 100}%`; bar.className = hpCls(pct); });
    };
    setBar('ebar', enemyPct); setBar('pbar', playerPct);
    const xpPct = Math.min(1, Math.max(0, opts.player.xp / xpNeeded(opts.player.level)));
    requestAnimationFrame(() => { f('xbar').style.width = `${xpPct * 100}%`; });
    // golpe sofrido: o bicho pisca; HP zerado: desmaia descendo
    if (prev && !first) {
      if (prev.enemy === opts.enemy && opts.enemy.hp < (this.lastHp.e ?? opts.enemy.hp)) this.blink('.pk-side-e');
      if (prev.player === opts.player && opts.player.hp < (this.lastHp.p ?? opts.player.hp)) this.blink('.pk-side-p');
    }
    (b.querySelector('.pk-side-e') as HTMLElement).classList.toggle('pk-faint', opts.enemy.hp <= 0);
    (b.querySelector('.pk-side-p') as HTMLElement).classList.toggle('pk-faint', opts.player.hp <= 0);
    this.lastHp = { e: opts.enemy.hp, p: opts.player.hp };
    // painel de baixo
    const log = f('log'); const menu = f('menu');
    const panel = b.querySelector('.pk-panel') as HTMLElement;
    panel.dataset.view = this.battleView;
    let tip = '';
    if (opts.guided && enemyWeak && !opts.isTrainer) tip = '<span class="pk-tip">Dica: o rival está fraco. Hora da KiboOrbe!</span>';
    else if (opts.guided && playerPct < 0.35 && opts.potions > 0) tip = '<span class="pk-tip">Dica: seu parceiro está fraco. Use uma Poção em Itens.</span>';
    let html = '';
    if (this.battleView === 'moves') {
      log.innerHTML = `O que ${opts.player.nickname || pd.name} vai fazer?`;
      const moves = movesFor(opts.player);
      const btns = moves.map((mv) => {
        const md = getMove(mv); const eff = effectiveness(md.type, ed.types);
        const pp = opts.pp[mv] ?? maxPP(mv); const max = maxPP(mv); const out = pp <= 0;
        const badge = opts.guided ? (eff >= 2 ? '<i class="pk-eff up">SUPER!</i>' : eff === 0 ? '<i class="pk-eff no">NÃO AFETA</i>' : eff < 1 ? '<i class="pk-eff dn">FRACO</i>' : '') : '';
        return `<button class="pk-btn pk-move move-btn" style="--tc:${TYPE_COLORS[md.type] || '#999'}" data-move="${mv}" data-score="${out ? -1 : Math.round(md.power * eff * (pd.types.includes(md.type) ? 1.5 : 1))}" ${out ? 'disabled' : ''}><span class="pk-mname">${mv}</span><span class="pk-mmeta"><span class="pk-type">${md.type}</span><span class="pk-pp">PP ${pp}/${max}</span></span>${badge}</button>`;
      }).join('');
      html = `<div class="pk-grid pk-moves">${btns}</div><button class="pk-btn pk-back" data-view="actions">Voltar</button>`;
    } else if (this.battleView === 'team') {
      log.innerHTML = 'Escolha quem entra na batalha.';
      html = `<div class="pk-team">${opts.party.map((p, i) => { const d = getKiboMon(p.id); const pct = Math.max(0, p.hp / p.maxHp); const dis = i === 0 || p.hp <= 0; return `<button class="pk-btn pk-row" data-switch="${i}" ${dis ? 'disabled' : ''}><img src="${sprite(p.id, 'icon')}" alt="" /><span class="pk-rname">${p.nickname || d.name} <small>Nv${p.level}</small></span><span class="pk-bar mini"><i class="${hpCls(pct)}" style="width:${pct * 100}%"></i></span><small>${i === 0 ? 'em campo' : p.hp <= 0 ? 'desmaiado' : `${p.hp}/${p.maxHp}`}</small></button>`; }).join('')}</div><button class="pk-btn pk-back" data-view="actions">Voltar</button>`;
    } else if (this.battleView === 'items') {
      log.innerHTML = 'Mochila: escolha um item.';
      html = `<div class="pk-grid pk-items">
        <button class="pk-btn pk-item" data-item="potion" ${opts.potions <= 0 ? 'disabled' : ''}><b>Poção x${opts.potions}</b><small>Cura 20 de HP</small></button>
        <button class="pk-btn pk-item ${enemyWeak && !opts.isTrainer ? 'hot' : ''}" data-item="capture" ${opts.isTrainer || opts.orbes <= 0 ? 'disabled' : ''}><b>KiboOrbe x${opts.orbes}</b><small>${opts.isTrainer ? 'Não dá em treinador' : 'Captura o rival'}</small></button>
      </div><button class="pk-btn pk-back" data-view="actions">Voltar</button>`;
    } else {
      log.innerHTML = `${opts.log}${tip}`;
      html = `<div class="pk-grid pk-actions">
        <button class="pk-btn pk-act act-fight action-btn" data-view="moves">Lutar</button>
        <button class="pk-btn pk-act act-items action-btn" data-view="items">Mochila</button>
        <button class="pk-btn pk-act act-team action-btn" data-view="team">KiboMon</button>
        <button class="pk-btn pk-act act-run action-btn" data-run="1" ${opts.isTrainer ? 'disabled title="Não dá para fugir de uma batalha de treinador"' : ''}>Fugir</button>
      </div>
      <button id="bt-cap" class="pk-btn pk-cap capture-btn ${enemyWeak && !opts.isTrainer ? 'hot' : ''}" ${opts.isTrainer || opts.orbes <= 0 ? 'disabled' : ''}><img src="${kiboOrbeSprite(48)}" alt="" />${opts.isTrainer ? 'Sem captura em treinador' : `Capturar (x${opts.orbes})`}</button>`;
    }
    menu.innerHTML = html;
    menu.querySelectorAll('[data-view]').forEach((btn) => btn.addEventListener('click', () => { this.battleView = (btn as HTMLElement).dataset.view as 'actions' | 'moves' | 'team' | 'items'; this.battleFocus = 0; if (this.lastBattleOpts) this.renderBattle(this.lastBattleOpts); }));
    menu.querySelectorAll('[data-move]').forEach((btn) => btn.addEventListener('click', () => { this.battleView = 'actions'; opts.onMove((btn as HTMLElement).dataset.move!); }));
    menu.querySelectorAll('[data-switch]').forEach((btn) => btn.addEventListener('click', () => { this.battleView = 'actions'; opts.onSwitch(Number((btn as HTMLElement).dataset.switch)); }));
    menu.querySelectorAll('[data-item]').forEach((btn) => btn.addEventListener('click', () => { const kind = (btn as HTMLElement).dataset.item; this.battleView = 'actions'; if (kind === 'potion') opts.onPotion(); else opts.onCapture(); }));
    menu.querySelector('[data-run]')?.addEventListener('click', () => opts.onRun());
    menu.querySelector('#bt-cap')?.addEventListener('click', () => opts.onCapture());
    // cursor de teclado: devolve o foco ao botão da posição anterior
    const btns = Array.from(menu.querySelectorAll<HTMLButtonElement>('.pk-btn'));
    const target = btns[Math.min(this.battleFocus, btns.length - 1)];
    if (target && this.keyboardUsed) target.focus({ preventScroll: true });
    this.battleGuide(opts, enemyWeak);
  }
  /** Tutorial dos primeiros combates: Lutar, depois o golpe forte, depois a KiboOrbe. */
  private battleGuide(opts: { guided: boolean; isTrainer: boolean; orbes: number; potions: number; player: PartyMon }, enemyWeak: boolean) {
    if (!opts.guided) { guide.clear(); return; }
    const m = document.querySelector('#battle .pk-menu') as HTMLElement | null;
    if (!m) return;
    const low = opts.player.hp / opts.player.maxHp < 0.35 && opts.potions > 0;
    const canCatch = enemyWeak && !opts.isTrainer && opts.orbes > 0;
    // sempre a melhor escolha do momento: curar, capturar ou o golpe mais forte
    if (this.battleView === 'actions') {
      if (low) { guide.show('~heal', m.querySelector('.act-items') as HTMLElement, 'Seu parceiro está fraco! Abra a Mochila.'); return; }
      if (canCatch) { guide.show('~cap', m.querySelector('#bt-cap') as HTMLElement, 'O rival está fraco. Toque em Capturar!'); return; }
      guide.show('~fight', m.querySelector('.act-fight') as HTMLElement, 'Toque em Lutar para escolher um golpe.'); return;
    }
    if (this.battleView === 'items') {
      if (low) { guide.show('~potion', m.querySelector('[data-item="potion"]') as HTMLElement, 'Use a Poção para curar!'); return; }
      if (canCatch) { guide.show('~orb', m.querySelector('[data-item="capture"]') as HTMLElement, 'Jogue a KiboOrbe!'); return; }
      guide.show('~back', m.querySelector('.pk-back') as HTMLElement, 'Volte e escolha Lutar.'); return;
    }
    if (this.battleView === 'moves') {
      const best = Array.from(m.querySelectorAll<HTMLElement>('[data-move]')).sort((a, b) => Number(b.dataset.score) - Number(a.dataset.score))[0];
      const sup = best?.querySelector('.pk-eff.up');
      if (best) guide.show('~move', best, sup ? 'Esse golpe é SUPER eficaz!' : 'Esse é o seu golpe mais forte!');
      return;
    }
    guide.clear();
  }
  /** Botão A mostra a ação possível (Falar, Curar, Ler...) e pulsa; no teclado aparece um aviso "Z". */
  setActionHint(label: string | null) {
    const a = document.getElementById('t-a');
    if (a) { a.classList.toggle('has-action', !!label); a.dataset.label = label || ''; }
    let chip = document.getElementById('act-hint');
    if (!chip) { chip = document.createElement('div'); chip.id = 'act-hint'; document.getElementById('app')?.appendChild(chip) || document.body.appendChild(chip); }
    chip.innerHTML = label ? `<b>Z</b> ${label}` : '';
    chip.classList.toggle('show', !!label);
  }
  /** Quem decide se o jogador está andando (o jogo liga isto). */
  worldBusy: () => boolean = () => false;
  /** Cortina preta das trocas de mapa; devolve a duração do escurecer em ms. */
  fade(on: boolean): number {
    let f = document.getElementById('fade');
    if (!f) { f = document.createElement('div'); f.id = 'fade'; document.body.appendChild(f); }
    f.classList.toggle('on', on);
    return 150;
  }
  /** Desenha em tempos ociosos o que a próxima batalha vai pedir, para ela abrir sem engasgo. */
  prewarmBattle(mapId: string, partnerId: number | undefined, wildIds: number[], appearance?: Appearance | null) {
    const theme = (ARENA_THEME[mapId] || 'floresta') as ArenaTheme;
    const portrait = window.innerHeight > window.innerWidth || window.innerWidth <= 700;
    const sceneAspect = window.innerWidth / Math.max(200, window.innerHeight * (portrait ? 0.62 : 0.7));
    const jobs: Array<() => void> = [
      () => battleBackdrop(theme, sceneAspect), () => battlePlatform(theme, 'enemy'), () => battlePlatform(theme, 'player'),
      () => { if (partnerId) sprite(partnerId, 'back'); }, () => { if (appearance) heroFigure(appearance, 'up', 2); },
      ...wildIds.slice(0, 8).map((id) => () => { sprite(id, 'front'); }),
    ];
    whenIdle(jobs, () => this.worldBusy());
  }
  constructor() { window.addEventListener('keydown', (e) => this.battleKeys(e)); }
  private lastHp: { e?: number; p?: number } = {};
  private battleFocus = 0;
  private keyboardUsed = false;
  private blink(sel: string) {
    const s = document.querySelector(`#battle ${sel}`) as HTMLElement | null; if (!s) return;
    s.classList.remove('pk-hit'); void s.offsetWidth; s.classList.add('pk-hit');
    window.setTimeout(() => s.classList.remove('pk-hit'), 620);
  }
  /** Setas movem o cursor no menu da batalha (grade 2x2), Z/Enter confirma, X/Esc volta. */
  private battleKeys = (e: KeyboardEvent) => {
    const b = document.getElementById('battle');
    if (!b || !b.classList.contains('show')) return;
    const k = e.key.toLowerCase();
    const btns = Array.from(b.querySelectorAll<HTMLButtonElement>('.pk-menu .pk-btn'));
    if (!btns.length) return;
    const grid = btns.filter((x) => x.closest('.pk-grid'));
    let i = btns.indexOf(document.activeElement as HTMLButtonElement);
    const move = (to: number) => { this.keyboardUsed = true; const n = Math.max(0, Math.min(btns.length - 1, to)); this.battleFocus = n; btns[n].focus({ preventScroll: true }); e.preventDefault(); };
    const cols = grid.length >= 2 ? 2 : 1;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      if (i < 0) return move(0);
      const inGrid = i < grid.length;
      if (k === 'arrowright' || k === 'd') return move(inGrid && i % cols === 0 && i + 1 < grid.length ? i + 1 : i);
      if (k === 'arrowleft' || k === 'a') return move(inGrid && i % cols === 1 ? i - 1 : i);
      if (k === 'arrowdown' || k === 's') return move(inGrid ? (i + cols < grid.length ? i + cols : grid.length) : i + 1);
      if (k === 'arrowup' || k === 'w') return move(inGrid ? (i - cols >= 0 ? i - cols : i) : (i === grid.length && grid.length ? grid.length - cols : i - 1));
    }
    if ((k === 'z' || k === 'enter') && !e.repeat) {
      if (i < 0) { move(0); return; }
      const btn = btns[i]; if (!btn.disabled) { this.keyboardUsed = true; this.battleFocus = i; e.preventDefault(); btn.click(); }
    }
    if ((k === 'x' || k === 'escape') && !e.repeat) { const back = b.querySelector<HTMLButtonElement>('.pk-back'); if (back) { this.battleFocus = 0; back.click(); } }
  };
  hideBattle() { guide.clear(); const b = el('battle'); b.classList.remove('show', 'pk', 'pk-enter'); b.innerHTML = ''; this.battleView = 'actions'; this.lastBattleOpts = null; this.lastHp = {}; this.battleFocus = 0; }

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
