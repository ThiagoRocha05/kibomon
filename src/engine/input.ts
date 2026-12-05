// Teclado + controles virtuais, com buffer de input (D9: fluidez).
// O buffer guarda a última direção pressionada por 400 ms, para um toque
// rápido não se perder entre dois quadros — importante em aparelho fraco,
// onde o FPS pode cair e o intervalo entre quadros passa de 150 ms.
// O buffer é consumido ao ser usado (1 toque = no máximo 1 passo).
export type Dir = 'up' | 'down' | 'left' | 'right';
const BUFFER_MS = 400;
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
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase(); this.keys.delete(k);
      // se outra tecla de direção continua segurada, ela assume o movimento
      this.dir =
        (this.keys.has('w') || this.keys.has('arrowup')) ? 'up' :
        (this.keys.has('s') || this.keys.has('arrowdown')) ? 'down' :
        (this.keys.has('a') || this.keys.has('arrowleft')) ? 'left' :
        (this.keys.has('d') || this.keys.has('arrowright')) ? 'right' : null;
    });
  }
  pressDir(d: Dir | null) { this.dir = d; if (d) this.buffered = { d, at: Date.now() }; }
  /** Direção guardada no buffer (válida por 400 ms) ou null. */
  bufferedDir(): Dir | null {
    if (!this.buffered) return null;
    if (Date.now() - this.buffered.at > BUFFER_MS) { this.buffered = null; return null; }
    return this.buffered.d;
  }
  /** Consome o buffer: um toque guardado só vira um passo. */
  clearBuffer() { this.buffered = null; }
  pressConfirm() { this.onConfirm?.(); }
  pressCancel() { this.onCancel?.(); }
}
export const input = new Input();
