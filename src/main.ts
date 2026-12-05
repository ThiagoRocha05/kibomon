import './style.css';
import { Game } from './game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const game = new Game(canvas);
game.start();

// Mostra controles virtuais em telas de toque
if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.getElementById('touch')?.classList.add('show');
}
