// Teclado + controles virtuais.
export type Dir = 'up' | 'down' | 'left' | 'right';
export class Input {
  dir: Dir | null = null;
  onConfirm: (() => void) | null = null;
  onCancel: (() => void) | null = null;
  onMenu: (() => void) | null = null;
  private keys = new Set<string>();
  attach() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'w' || k === 'arrowup') this.dir = 'up';
      if (k === 's' || k === 'arrowdown') this.dir = 'down';
      if (k === 'a' || k === 'arrowleft') this.dir = 'left';
      if (k === 'd' || k === 'arrowright') this.dir = 'right';
      if ((k === 'z' || k === 'enter') && !e.repeat) this.onConfirm?.();
      if ((k === 'x' || k === 'escape') && !e.repeat) this.onCancel?.();
      if (k === 'm' && !e.repeat) this.onMenu?.();
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); this.keys.delete(k); if (!this.keys.has('w') && !this.keys.has('arrowup') && this.dir === 'up') this.dir = null; if (!this.keys.has('s') && !this.keys.has('arrowdown') && this.dir === 'down') this.dir = null; if (!this.keys.has('a') && !this.keys.has('arrowleft') && this.dir === 'left') this.dir = null; if (!this.keys.has('d') && !this.keys.has('arrowright') && this.dir === 'right') this.dir = null; });
  }
  pressDir(d: Dir | null) { this.dir = d; }
  pressConfirm() { this.onConfirm?.(); }
  pressCancel() { this.onCancel?.(); }
}
export const input = new Input();
