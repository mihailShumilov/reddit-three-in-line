import { EventBus, GameEvents } from '../core/EventBus';
import { INITIAL_MOVES } from '../utils/Constants';

export class HUD {
  private scoreElement: HTMLElement;
  private movesElement: HTMLElement;
  private comboElement: HTMLElement;
  private gameOverOverlay: HTMLElement;
  private finalScoreElement: HTMLElement;
  private playAgainButton: HTMLElement;
  private eventBus: EventBus;

  constructor() {
    this.eventBus = EventBus.getInstance();

    // Get HUD elements
    this.scoreElement = document.getElementById('score-value')!;
    this.movesElement = document.getElementById('moves-value')!;
    this.comboElement = document.getElementById('combo-display')!;
    this.gameOverOverlay = document.getElementById('game-over-overlay')!;
    this.finalScoreElement = document.getElementById('final-score')!;
    this.playAgainButton = document.getElementById('play-again-btn')!;

    this.setupEventListeners();
    this.initializeUI();
  }

  private setupEventListeners(): void {
    this.eventBus.on<{ score: number }>(GameEvents.SCORE_UPDATED, (data) => {
      if (data) {
        this.updateScore(data.score);
      }
    });

    this.eventBus.on<{ moves: number }>(GameEvents.MOVES_UPDATED, (data) => {
      if (data) {
        this.updateMoves(data.moves);
      }
    });

    this.eventBus.on<{ combo: number; multiplier: number }>(GameEvents.COMBO_UPDATED, (data) => {
      if (data && data.combo > 1) {
        this.showCombo(data.combo);
      }
    });

    this.eventBus.on<{ score: number; reason: string }>(GameEvents.GAME_OVER, (data) => {
      if (data) {
        this.showGameOver(data.score);
      }
    });

    this.playAgainButton.addEventListener('click', () => {
      this.hideGameOver();
      this.eventBus.emit(GameEvents.GAME_RESTART);
    });
  }

  private initializeUI(): void {
    this.updateScore(0);
    this.updateMoves(INITIAL_MOVES);
    this.hideCombo();
    this.hideGameOver();
  }

  updateScore(score: number): void {
    this.scoreElement.textContent = score.toLocaleString();

    // Add pulse animation
    this.scoreElement.classList.remove('pulse');
    void (this.scoreElement as HTMLElement).offsetWidth; // Trigger reflow
    this.scoreElement.classList.add('pulse');
  }

  updateMoves(moves: number): void {
    this.movesElement.textContent = moves.toString();

    // Warning state when low on moves
    if (moves <= 5) {
      this.movesElement.classList.add('warning');
    } else {
      this.movesElement.classList.remove('warning');
    }
  }

  showCombo(combo: number): void {
    this.comboElement.textContent = `${combo}x COMBO!`;
    this.comboElement.classList.add('visible');

    // Hide after delay
    setTimeout(() => {
      this.hideCombo();
    }, 1500);
  }

  hideCombo(): void {
    this.comboElement.classList.remove('visible');
  }

  showGameOver(score: number): void {
    this.finalScoreElement.textContent = score.toLocaleString();
    this.gameOverOverlay.classList.add('visible');
  }

  hideGameOver(): void {
    this.gameOverOverlay.classList.remove('visible');
  }

  dispose(): void {
    // Cleanup if needed
  }
}
