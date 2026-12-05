// Teclado + controles virtuais, com buffer de input (D9: fluidez).
// O buffer guarda a última direção pressionada por 150 ms, para um toque
// rápido não se perder entre dois passos do movimento contínuo.
export type Dir = 'up' | 'down' | 'left' | 'right';
const BUFFER_MS = 150;
export class Input {
  dir: Dir | null = null;
  onConfirm: (() => void) | null = null;
  onCancel: (() => void) | null = null;
  onMenu: (() => void) | null = null;
  private keys = new Set<string>();
  private buffered: { d: Dir; at: number } | null = null;
  attach() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'w' || k === 'arrowup') { this.dir = 'up'; this.buffered = { d: 'up', at: Date.now() }; }
      if (k === 's' || k === 'arrowdown') { this.dir = 'down'; this.buffered = { d: 'down', at: Date.now() }; }
      if (k === 'a' || k === 'arrowleft') { this.dir = 'left'; this.buffered = { d: 'left', at: Date.now() }; }
      if (k === 'd' || k === 'arrowright') { this.dir = 'right'; this.buffered = { d: 'right', at: Date.now() }; }
      if ((k === 'z' || k === 'enter') && !e.repeat) this.onConfirm?.();
      if ((k === 'x' || k === 'escape') && !e.repeat) this.onCancel?.();
      if (k === 'm' && !e.repeat) this.onMenu?.();
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); this.keys.delete(k); if (!this.keys.has('w') && !this.keys.has('arrowup') && this.dir === 'up') this.dir = null; if (!this.keys.has('s') && !this.keys.has('arrowdown') && this.dir === 'down') this.dir = null; if (!this.keys.has('a') && !this.keys.has('arrowleft') && this.dir === 'left') this.dir = null; if (!this.keys.has('d') && !this.keys.has('arrowright') && this.dir === 'right') this.dir = null; });
  }
  pressDir(d: Dir | null) { this.dir = d; if (d) this.buffered = { d, at: Date.now() }; }
  /** Direção guardada no buffer (válida por 150 ms) ou null. */
  bufferedDir(): Dir | null {
    if (!this.buffered) return null;
    if (Date.now() - this.buffered.at > BUFFER_MS) { this.buffered = null; return null; }
    return this.buffered.d;
  }
  pressConfirm() { this.onConfirm?.(); }
  pressCancel() { this.onCancel?.(); }
}
export const input = new Input();
