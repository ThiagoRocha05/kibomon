// Interface dos puzzles jogáveis: grade, alavancas, painéis, cores, labirinto, memória e lava.
// Renderiza dentro de #menu, com botões grandes e toque. Tudo em pt-BR.
import type { PuzzleDef } from '../world/puzzles';

function el(id: string): HTMLElement { return document.getElementById(id)!; }
function sleep(ms: number): Promise<void> { return new Promise(r => window.setTimeout(r, ms)); }

export class PuzzleUI {
  private m: HTMLElement | null = null;

  show(def: PuzzleDef, onSolved: () => void, onCancel?: () => void): void {
    const m = el('menu');
    this.m = m;
    m.classList.add('show');
    const close = () => { m.classList.remove('show'); onCancel?.(); };
    const win = () => {
      m.innerHTML = `<div class="menu-card"><h2>🎉 Puzzle resolvido!</h2><p>${def.title}</p><p><b>Recompensa: ${def.reward}</b></p><button class="creator-ok" id="pz-done">Continuar a aventura!</button></div>`;
      document.getElementById('pz-done')?.addEventListener('click', () => { m.classList.remove('show'); onSolved(); });
    };
    const head = `<h2>🧩 ${def.title}</h2><p>${def.desc}</p><p class="puzzle-hint">💡 ${def.hint}</p><div id="pz-msg" class="puzzle-msg"></div>`;
    const foot = `<button class="menu-close" id="pz-cancel">Desistir por agora</button>`;
    const msg = (t: string) => { const d = document.getElementById('pz-msg'); if (d) d.textContent = t; };

    if (def.kind === 'push') this.renderPush(def, head, foot, win, close, msg);
    else if (def.kind === 'levers') this.renderOrder(def, head, foot, win, close, msg, false);
    else if (def.kind === 'colors') this.renderOrder(def, head, foot, win, close, msg, true);
    else if (def.kind === 'lava') this.renderOrder(def, head, foot, win, close, msg, false);
    else if (def.kind === 'panels') void this.renderPanels(def, head, foot, win, close, msg);
    else if (def.kind === 'maze') this.renderMaze(def, head, foot, win, close, msg);
    else if (def.kind === 'memory') this.renderMemory(def, head, foot, win, close, msg);
  }

  private renderPush(def: PuzzleDef, head: string, foot: string, win: () => void, close: () => void, msg: (t: string) => void): void {
    const m = this.m!;
    const rows = (def.grid || []).map(r => r.split(''));
    let px = 0, py = 0;
    const stones = new Set<string>(); const targets = new Set<string>();
    rows.forEach((row, y) => row.forEach((ch, x) => {
      if (ch === '@') { px = x; py = y; }
      if (ch === 'O') stones.add(`${x},${y}`);
      if (ch === 'X') targets.add(`${x},${y}`);
    }));
    const isWall = (x: number, y: number) => rows[y]?.[x] === '#';
    const draw = () => {
      const gridHtml = rows.map((row, y) => row.map((_, x) => {
        const k = `${x},${y}`;
        let c = 'pz-cell';
        let t = '';
        if (isWall(x, y)) { c += ' wall'; t = '🧱'; }
        else if (targets.has(k) && stones.has(k)) { c += ' done'; t = '✅'; }
        else if (targets.has(k)) { c += ' target'; t = '⭕'; }
        else if (stones.has(k)) { c += ' stone'; t = '🪨'; }
        else if (px === x && py === y) { c += ' player'; t = '🧒'; }
        return `<div class="${c}">${t}</div>`;
      }).join('')).join('');
      m.innerHTML = `<div class="menu-card puzzle-card">${head}
        <div class="pz-grid" style="grid-template-columns: repeat(${rows[0]?.length || 6}, 44px);">${gridHtml}</div>
        <div class="pz-arrows">
          <button data-d="up">▲</button><button data-d="left">◀</button><button data-d="down">▼</button><button data-d="right">▶</button>
        </div>${foot}</div>`;
      m.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => move((b as HTMLElement).dataset.d!)));
      document.getElementById('pz-cancel')?.addEventListener('click', close);
    };
    const move = (d: string) => {
      const dx = d === 'left' ? -1 : d === 'right' ? 1 : 0;
      const dy = d === 'up' ? -1 : d === 'down' ? 1 : 0;
      const nx = px + dx, ny = py + dy;
      if (isWall(nx, ny)) return;
      const nk = `${nx},${ny}`;
      if (stones.has(nk)) {
        const bx = nx + dx, by = ny + dy;
        if (isWall(bx, by) || stones.has(`${bx},${by}`)) { msg('A pedra está presa! Empurre por outro lado.'); return; }
        stones.delete(nk); stones.add(`${bx},${by}`);
      }
      px = nx; py = ny;
      if ([...targets].every(t => stones.has(t))) { draw(); window.setTimeout(win, 400); return; }
      draw();
    };
    draw();
  }

  private renderOrder(def: PuzzleDef, head: string, foot: string, win: () => void, close: () => void, msg: (t: string) => void, colored: boolean): void {
    const m = this.m!;
    const order = def.order || [];
    const labels = def.labels || order.map((_, i) => `Botão ${i + 1}`);
    const colors = ['#dc2626', '#ea580c', '#eab308', '#16a34a', '#2563eb', '#7c3aed'];
    let step = 0;
    const draw = () => {
      m.innerHTML = `<div class="menu-card puzzle-card">${head}
        <p>Progresso: ${step} de ${order.length} certos ✅</p>
        <div class="creator-row">${labels.map((l, i) => `<button class="choice-btn order-btn" data-i="${i}" ${colored ? `style="background:${colors[i]};color:#fff"` : ''}>${l}</button>`).join('')}</div>
        ${foot}</div>`;
      m.querySelectorAll('.order-btn').forEach(b => b.addEventListener('click', () => {
        const i = Number((b as HTMLElement).dataset.i);
        if (i === order[step]) {
          step++;
          if (step >= order.length) { draw(); window.setTimeout(win, 400); return; }
          msg(`Isso! ${step} de ${order.length}. Continue!`);
          draw();
        } else {
          step = 0;
          msg('Ops! Ordem errada. Tente de novo, do começo!');
          draw();
        }
      }));
      document.getElementById('pz-cancel')?.addEventListener('click', close);
    };
    draw();
  }

  private async renderPanels(def: PuzzleDef, head: string, foot: string, win: () => void, close: () => void, msg: (t: string) => void): Promise<void> {
    const m = this.m!;
    const order = def.order || [];
    const labels = def.labels || order.map((_, i) => `Painel ${i + 1}`);
    let step = 0; let accepting = false;
    const draw = (flash: number | null, note: string) => {
      m.innerHTML = `<div class="menu-card puzzle-card">${head}
        <p>${note}</p>
        <div class="creator-row">${labels.map((l, i) => `<button class="choice-btn panel-btn ${flash === i ? 'flash' : ''}" data-i="${i}">${l}</button>`).join('')}</div>
        <button id="pz-show" class="hud-btn">👀 Mostrar a sequência de novo</button>
        ${foot}</div>`;
      m.querySelectorAll('.panel-btn').forEach(b => b.addEventListener('click', () => {
        if (!accepting) return;
        const i = Number((b as HTMLElement).dataset.i);
        if (i === order[step]) {
          step++;
          if (step >= order.length) { window.setTimeout(win, 400); return; }
          msg(`Certinho! ${step} de ${order.length}.`);
          draw(null, `Sua vez! Repita a sequência. (${step}/${order.length})`);
        } else {
          step = 0; accepting = false;
          msg('Errou um painel! Vou mostrar a sequência de novo.');
          void playSequence();
        }
      }));
      document.getElementById('pz-show')?.addEventListener('click', () => void playSequence());
      document.getElementById('pz-cancel')?.addEventListener('click', close);
    };
    const playSequence = async () => {
      accepting = false; step = 0;
      draw(null, 'Assista com atenção... a sequência vai piscar!');
      await sleep(700);
      for (const n of order) {
        draw(n, 'Assista com atenção...');
        await sleep(650);
        draw(null, 'Assista com atenção...');
        await sleep(250);
      }
      accepting = true;
      draw(null, 'Sua vez! Repita a sequência tocando nos painéis.');
    };
    draw(null, 'Prepare-se...');
    await playSequence();
  }

  private renderMaze(def: PuzzleDef, head: string, foot: string, win: () => void, close: () => void, msg: (t: string) => void): void {
    const m = this.m!;
    const rows = (def.grid || []).map(r => r.split(''));
    let px = 0, py = 0, ex = 0, ey = 0;
    rows.forEach((row, y) => row.forEach((ch, x) => {
      if (ch === '@') { px = x; py = y; }
      if (ch === 'E') { ex = x; ey = y; }
    }));
    const start = { x: px, y: py };
    const isWall = (x: number, y: number) => rows[y]?.[x] === '#';
    const draw = () => {
      const gridHtml = rows.map((row, y) => row.map((ch, x) => {
        const dist = Math.abs(x - px) + Math.abs(y - py);
        let c = 'pz-cell'; let t = '';
        if (isWall(x, y)) { c += ' wall'; t = '🧱'; }
        else if (dist > 1) { c += ' fog'; t = '🌫️'; }
        else if (px === x && py === y) { c += ' player'; t = '🧒'; }
        else if (ex === x && ey === y) { c += ' target'; t = '🚪'; }
        else if (ch === 'G') { c += ' gas'; t = '💨'; }
        return `<div class="${c}">${t}</div>`;
      }).join('')).join('');
      m.innerHTML = `<div class="menu-card puzzle-card">${head}
        <div class="pz-grid" style="grid-template-columns: repeat(${rows[0]?.length || 7}, 44px);">${gridHtml}</div>
        <div class="pz-arrows">
          <button data-d="up">▲</button><button data-d="left">◀</button><button data-d="down">▼</button><button data-d="right">▶</button>
        </div>${foot}</div>`;
      m.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => move((b as HTMLElement).dataset.d!)));
      document.getElementById('pz-cancel')?.addEventListener('click', close);
    };
    const move = (d: string) => {
      const dx = d === 'left' ? -1 : d === 'right' ? 1 : 0;
      const dy = d === 'up' ? -1 : d === 'down' ? 1 : 0;
      const nx = px + dx, ny = py + dy;
      if (isWall(nx, ny)) return;
      px = nx; py = ny;
      if (rows[ny]?.[nx] === 'G') { msg('Nuvem de gás! De volta ao começo!'); px = start.x; py = start.y; draw(); return; }
      if (px === ex && py === ey) { draw(); window.setTimeout(win, 400); return; }
      draw();
    };
    draw();
  }

  private renderMemory(def: PuzzleDef, head: string, foot: string, win: () => void, close: () => void, msg: (t: string) => void): void {
    const m = this.m!;
    const pairs = def.pairs || ['🔮', '🌟', '🧠', '👁️'];
    const deck = [...pairs, ...pairs].sort(() => Math.random() - 0.5);
    const matched = new Set<number>();
    let first: number | null = null; let lock = false;
    const draw = (flipped: number[] = []) => {
      m.innerHTML = `<div class="menu-card puzzle-card">${head}
        <p>Pares encontrados: ${matched.size / 2} de ${pairs.length}</p>
        <div class="pz-memory">${deck.map((e, i) => `<button class="mem-card ${matched.has(i) || flipped.includes(i) ? 'open' : ''}" data-i="${i}">${matched.has(i) || flipped.includes(i) ? e : '❓'}</button>`).join('')}</div>
        ${foot}</div>`;
      m.querySelectorAll('.mem-card').forEach(b => b.addEventListener('click', () => flip(Number((b as HTMLElement).dataset.i))));
      document.getElementById('pz-cancel')?.addEventListener('click', close);
    };
    const flip = (i: number) => {
      if (lock || matched.has(i) || first === i) return;
      if (first === null) { first = i; draw([i]); return; }
      const a = first; first = null;
      draw([a, i]);
      if (deck[a] === deck[i]) {
        matched.add(a); matched.add(i);
        window.setTimeout(() => {
          if (matched.size === deck.length) { draw(); window.setTimeout(win, 400); }
          else { msg('Par encontrado! 🎉'); draw(); }
        }, 600);
      } else {
        lock = true;
        window.setTimeout(() => { lock = false; draw(); }, 900);
      }
    };
    draw();
  }
}
export const puzzleUI = new PuzzleUI();
