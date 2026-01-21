import { GameEngine } from './core/GameEngine';

// Initialize and start the game when DOM is ready
function init(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

  if (!canvas) {
    console.error('Game canvas not found');
    return;
  }

  // Create and start game engine
  const game = GameEngine.getInstance(canvas);
  game.start();

  // Optional: Load saved game state from server
  void loadGameState();
}

async function loadGameState(): Promise<void> {
  try {
    const response = await fetch('/api/game/init');
    if (!response.ok) return;

    const data = await response.json();
    if (data.gameState) {
      const game = GameEngine.getInstance();
      game.loadGameState(data.gameState);
    }
  } catch (err) {
    // Silently fail - start fresh game
    console.log('Starting new game');
  }
}

// Start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
