import './style.css';
import { Game } from './game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const game = new Game(canvas);
game.start();

// Some a tela de loading assim que o jogo iniciar (nunca mais branco por 15s)
requestAnimationFrame(() => {
  const el = document.getElementById('loading');
  if (el) { el.classList.add('done'); window.setTimeout(() => el.remove(), 600); }
});

// Mostra controles virtuais em telas de toque
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.getElementById('touch')?.classList.add('show');
}
