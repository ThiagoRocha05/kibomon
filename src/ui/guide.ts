// Modo guiado: mãozinha de pixel apontando o botão certo, anel pulsante e balão de dica.
// O progresso fica no navegador (cada passo some para sempre quando a criança faz a ação).
import { narration } from '../audio/narration';

const KEY = 'kibomon_tutorial_v1';
const HAND = [
  '....11....',
  '...1221...',
  '...1221...',
  '...1221...',
  '.11122111.',
  '1221222221',
  '1222222221',
  '1222222221',
  '.12222221.',
  '..122221..',
  '..111111..',
];

function handCanvas(px: number): string {
  const cv = document.createElement('canvas');
  cv.width = 10 * px; cv.height = HAND.length * px;
  const g = cv.getContext('2d')!;
  HAND.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    g.fillStyle = c === '1' ? '#1e293b' : '#fde68a';
    g.fillRect(x * px, y * px, px, px);
  }));
  return cv.toDataURL();
}

class GuideImpl {
  private root: HTMLElement | null = null;
  private target: HTMLElement | null = null;
  private raf = 0;
  private current = '';
  private lastSaid = ''; private lastSaidAt = 0;
  private done: Record<string, boolean> = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })();

  /** Desligado quando o jogador escolhe jogar sem o Modo Guiado. */
  enabled = true;
  isDone(step: string) { return !!this.done[step]; }
  complete(step: string) {
    if (step.startsWith('~')) { if (this.current === step) this.clear(); return; }
    this.done[step] = true;
    try { localStorage.setItem(KEY, JSON.stringify(this.done)); } catch { /* sem storage */ }
    if (this.current === step) this.clear();
  }
  reset() { this.done = {}; try { localStorage.removeItem(KEY); } catch { /* sem storage */ } this.clear(); }

  /** Aponta um elemento com a mãozinha e um balão. O passo só conclui quando o alvo é tocado. */
  show(step: string, target: HTMLElement | null, text: string) {
    // passos com '~' são dicas de toda hora (batalha): não ficam gravados como aprendidos
    const eph = step.startsWith('~');
    if (!this.enabled || (!eph && this.done[step]) || !target) { if (!target || !this.enabled) this.clear(); return; }
    const same = this.current === step && this.target === target;
    this.current = step; this.target = target;
    if (!this.root) {
      const r = document.createElement('div');
      r.id = 'guide'; r.setAttribute('aria-hidden', 'true');
      r.innerHTML = `<i class="gd-ring"></i><img class="gd-hand" alt="" src="${handCanvas(3)}" /><div class="gd-bubble"></div>`;
      document.body.appendChild(r); this.root = r;
    }
    (this.root.querySelector('.gd-bubble') as HTMLElement).textContent = text;
    if (!same && (text !== this.lastSaid || Date.now() - this.lastSaidAt > 25000)) { narration.speak(text); this.lastSaid = text; this.lastSaidAt = Date.now(); }
    target.addEventListener('click', () => this.complete(step), { once: true });
    this.root.classList.add('show');
    const tick = () => { this.place(); this.raf = requestAnimationFrame(tick); };
    cancelAnimationFrame(this.raf); tick();
  }

  private place() {
    if (!this.root || !this.target) return;
    if (!document.body.contains(this.target)) { this.clear(); return; }
    const r = this.target.getBoundingClientRect();
    if (r.width === 0) return;
    const ring = this.root.querySelector('.gd-ring') as HTMLElement;
    const hand = this.root.querySelector('.gd-hand') as HTMLElement;
    const bub = this.root.querySelector('.gd-bubble') as HTMLElement;
    ring.style.cssText = `left:${r.left - 4}px;top:${r.top - 4}px;width:${r.width + 8}px;height:${r.height + 8}px`;
    hand.style.left = `${r.left + r.width * 0.55}px`;
    hand.style.top = `${r.bottom - 6}px`;
    const bw = Math.min(240, window.innerWidth - 16);
    bub.style.width = `${bw}px`;
    const left = Math.max(8, Math.min(window.innerWidth - bw - 8, r.left + r.width / 2 - bw / 2));
    const pan = this.target.closest('.pk-panel')?.getBoundingClientRect();
    bub.style.left = `${left}px`;
    if (pan) { bub.style.top = `${pan.top - bub.offsetHeight - 10}px`; return; }
    // fora da batalha: embaixo do alvo (abaixo da mãozinha) quando cabe, para não cobrir o que a criança está vendo
    const below = r.bottom + 44 + bub.offsetHeight < window.innerHeight - 8;
    bub.style.top = below ? `${r.bottom + 44}px` : `${Math.max(8, r.top - bub.offsetHeight - 10)}px`;
  }

  clear() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.root?.classList.remove('show'); this.current = ''; this.target = null;
  }
}

export const guide = new GuideImpl();
