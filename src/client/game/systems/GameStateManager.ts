import { GamePhase, GridPosition, GameState } from '../../../shared/types/game';
import { EventBus, GameEvents } from '../core/EventBus';
import { AnimationSystem } from '../core/AnimationSystem';
import { Board } from '../entities/Board';
import { MatchDetector } from './MatchDetector';
import { BoardPhysics } from './BoardPhysics';
import { ScoreManager } from './ScoreManager';
import { InputManager } from '../core/InputManager';
import { Easing } from '../utils/Easing';
import { gridToWorld } from '../utils/GridUtils';
import {
  ANIM_SWAP_DURATION,
  ANIM_SWAP_BACK_DURATION,
  ANIM_DESTROY_DURATION,
  INITIAL_MOVES,
} from '../utils/Constants';

export class GameStateManager {
  private phase: GamePhase = GamePhase.WAITING_INPUT;
  private eventBus: EventBus;
  private animationSystem: AnimationSystem;
  private board: Board;
  private matchDetector: MatchDetector;
  private boardPhysics: BoardPhysics;
  private scoreManager: ScoreManager;
  private inputManager: InputManager;

  private movesRemaining: number = INITIAL_MOVES;
  private isProcessing: boolean = false;

  constructor(
    board: Board,
    matchDetector: MatchDetector,
    boardPhysics: BoardPhysics,
    scoreManager: ScoreManager,
    inputManager: InputManager
  ) {
    this.board = board;
    this.matchDetector = matchDetector;
    this.boardPhysics = boardPhysics;
    this.scoreManager = scoreManager;
    this.inputManager = inputManager;
    this.eventBus = EventBus.getInstance();
    this.animationSystem = AnimationSystem.getInstance();

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventBus.on<{ from: GridPosition; to: GridPosition }>(
      GameEvents.SWAP_REQUESTED,
      (data) => {
        if (data && this.phase === GamePhase.WAITING_INPUT) {
          void this.handleSwapRequest(data.from, data.to);
        }
      }
    );

    this.eventBus.on(GameEvents.GAME_RESTART, () => {
      this.restart();
    });
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.eventBus.emit(GameEvents.PHASE_CHANGED, { phase });

    // Enable/disable input based on phase
    this.inputManager.setEnabled(phase === GamePhase.WAITING_INPUT);
  }

  private async handleSwapRequest(from: GridPosition, to: GridPosition): Promise<void> {
    if (this.isProcessing) return;
    this.isProcessing = true;

    const willMatch = this.matchDetector.wouldCauseMatch(from, to);

    if (willMatch) {
      // Valid swap
      this.movesRemaining--;
      this.eventBus.emit(GameEvents.MOVES_UPDATED, { moves: this.movesRemaining });

      await this.performSwap(from, to);
      await this.processCascade();

      // Check for game over
      if (this.movesRemaining <= 0 || !this.matchDetector.hasValidMoves()) {
        this.setPhase(GamePhase.GAME_OVER);
        this.eventBus.emit(GameEvents.GAME_OVER, {
          score: this.scoreManager.getScore(),
          reason: this.movesRemaining <= 0 ? 'no_moves' : 'no_valid_swaps',
        });
      } else {
        this.setPhase(GamePhase.WAITING_INPUT);
      }
    } else {
      // Invalid swap - animate back
      await this.performInvalidSwap(from, to);
      this.setPhase(GamePhase.WAITING_INPUT);
    }

    this.isProcessing = false;
  }

  private async performSwap(from: GridPosition, to: GridPosition): Promise<void> {
    this.setPhase(GamePhase.SWAPPING);

    const gem1 = this.board.getGem(from);
    const gem2 = this.board.getGem(to);

    if (!gem1 || !gem2) return;

    const fromWorld = gridToWorld(from);
    const toWorld = gridToWorld(to);

    // Animate both gems
    await Promise.all([
      this.animateGemPosition(gem1, toWorld.x, toWorld.y, ANIM_SWAP_DURATION),
      this.animateGemPosition(gem2, fromWorld.x, fromWorld.y, ANIM_SWAP_DURATION),
    ]);

    // Update board state
    this.board.swapGems(from, to);

    this.eventBus.emit(GameEvents.SWAP_COMPLETED, { from, to });
  }

  private async performInvalidSwap(from: GridPosition, to: GridPosition): Promise<void> {
    this.setPhase(GamePhase.SWAP_BACK);

    const gem1 = this.board.getGem(from);
    const gem2 = this.board.getGem(to);

    if (!gem1 || !gem2) return;

    const fromWorld = gridToWorld(from);
    const toWorld = gridToWorld(to);

    // Animate swap
    await Promise.all([
      this.animateGemPosition(gem1, toWorld.x, toWorld.y, ANIM_SWAP_BACK_DURATION),
      this.animateGemPosition(gem2, fromWorld.x, fromWorld.y, ANIM_SWAP_BACK_DURATION),
    ]);

    // Animate back
    await Promise.all([
      this.animateGemPosition(
        gem1,
        fromWorld.x,
        fromWorld.y,
        ANIM_SWAP_BACK_DURATION,
        Easing.easeOutBack
      ),
      this.animateGemPosition(
        gem2,
        toWorld.x,
        toWorld.y,
        ANIM_SWAP_BACK_DURATION,
        Easing.easeOutBack
      ),
    ]);

    this.eventBus.emit(GameEvents.SWAP_INVALID, { from, to });
  }

  private async processCascade(): Promise<void> {
    let hasMatches = true;

    while (hasMatches) {
      // Find matches
      this.setPhase(GamePhase.CHECKING);
      const matches = this.matchDetector.findAllMatches();

      if (matches.length === 0) {
        hasMatches = false;
        this.scoreManager.resetCombo();
        break;
      }

      // Increment combo for consecutive matches
      this.scoreManager.incrementCombo();

      // Calculate and add score
      const matchedPositions = this.matchDetector.getMatchedPositions(matches);
      this.scoreManager.addMatchScore(matchedPositions.length);

      this.eventBus.emit(GameEvents.MATCHES_FOUND, { matches, positions: matchedPositions });

      // Destroy matched gems
      this.setPhase(GamePhase.DESTROYING);
      await this.destroyGems(matchedPositions);

      this.eventBus.emit(GameEvents.GEMS_DESTROYED, { positions: matchedPositions });

      // Apply gravity
      this.setPhase(GamePhase.FALLING);
      await this.boardPhysics.applyGravity();

      this.eventBus.emit(GameEvents.GEMS_FALLEN);

      // Spawn new gems
      this.setPhase(GamePhase.SPAWNING);
      await this.boardPhysics.spawnNewGems();

      this.eventBus.emit(GameEvents.GEMS_SPAWNED);
    }
  }

  private async destroyGems(positions: GridPosition[]): Promise<void> {
    const animations: Promise<void>[] = [];

    for (const pos of positions) {
      const gem = this.board.getGem(pos);
      if (gem) {
        gem.isDestroying = true;
        // Scale down animation
        const scaleObj = { scale: 1 };
        animations.push(
          this.animationSystem.animate(
            scaleObj,
            'scale',
            0,
            ANIM_DESTROY_DURATION,
            Easing.easeInBack,
            (value) => gem.setScale(value)
          )
        );
      }
    }

    await Promise.all(animations);

    // Remove gems from board
    for (const pos of positions) {
      const gem = this.board.removeGem(pos);
      if (gem) {
        gem.dispose();
      }
    }
  }

  private async animateGemPosition(
    gem: { mesh: { position: { x: number; y: number } } },
    targetX: number,
    targetY: number,
    duration: number,
    easing = Easing.easeOutQuad
  ): Promise<void> {
    const positionObj = gem.mesh.position as unknown as Record<string, number>;
    await Promise.all([
      this.animationSystem.animate(positionObj, 'x', targetX, duration, easing),
      this.animationSystem.animate(positionObj, 'y', targetY, duration, easing),
    ]);
  }

  restart(): void {
    this.movesRemaining = INITIAL_MOVES;
    this.scoreManager.reset();
    this.board.dispose();
    this.board.initialize();
    this.setPhase(GamePhase.WAITING_INPUT);
    this.isProcessing = false;

    this.eventBus.emit(GameEvents.MOVES_UPDATED, { moves: this.movesRemaining });
    this.eventBus.emit(GameEvents.SCORE_UPDATED, { score: 0 });
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  getMovesRemaining(): number {
    return this.movesRemaining;
  }

  getGameState(): GameState {
    return {
      board: this.board.serialize(),
      score: this.scoreManager.getScore(),
      movesRemaining: this.movesRemaining,
      comboMultiplier: this.scoreManager.getComboMultiplier(),
      gameOver: this.phase === GamePhase.GAME_OVER,
    };
  }

  loadGameState(state: GameState): void {
    this.board.deserialize(state.board);
    this.scoreManager.setScore(state.score);
    this.movesRemaining = state.movesRemaining;

    if (state.gameOver) {
      this.setPhase(GamePhase.GAME_OVER);
    } else {
      this.setPhase(GamePhase.WAITING_INPUT);
    }

    this.eventBus.emit(GameEvents.MOVES_UPDATED, { moves: this.movesRemaining });
    this.eventBus.emit(GameEvents.SCORE_UPDATED, { score: state.score });
  }
}
