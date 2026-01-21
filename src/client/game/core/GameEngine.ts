import { SceneManager } from './SceneManager';
import { AnimationSystem } from './AnimationSystem';
import { InputManager } from './InputManager';
import { EventBus } from './EventBus';
import { Board } from '../entities/Board';
import { MatchDetector } from '../systems/MatchDetector';
import { BoardPhysics } from '../systems/BoardPhysics';
import { ScoreManager } from '../systems/ScoreManager';
import { GameStateManager } from '../systems/GameStateManager';
import { ParticleSystem } from '../effects/ParticleSystem';
import { ScorePopup } from '../effects/ScorePopup';
import { HUD } from '../ui/HUD';

export class GameEngine {
  private static instance: GameEngine;

  private sceneManager: SceneManager;
  private animationSystem: AnimationSystem;
  private inputManager: InputManager;
  private eventBus: EventBus;
  private board: Board;
  private matchDetector: MatchDetector;
  private boardPhysics: BoardPhysics;
  private scoreManager: ScoreManager;
  private gameStateManager: GameStateManager;
  private particleSystem: ParticleSystem;
  private scorePopup: ScorePopup;
  private hud: HUD;

  private isRunning: boolean = false;
  private lastTime: number = 0;

  private constructor(canvas: HTMLCanvasElement) {
    // Initialize core systems
    this.eventBus = EventBus.getInstance();
    this.animationSystem = AnimationSystem.getInstance();
    this.sceneManager = SceneManager.getInstance(canvas);
    this.inputManager = InputManager.getInstance(this.sceneManager);

    // Initialize game entities
    this.board = new Board(this.sceneManager);
    this.board.initialize();

    // Initialize game systems
    this.matchDetector = new MatchDetector(this.board);
    this.boardPhysics = new BoardPhysics(this.board);
    this.scoreManager = new ScoreManager();
    this.gameStateManager = new GameStateManager(
      this.board,
      this.matchDetector,
      this.boardPhysics,
      this.scoreManager,
      this.inputManager
    );

    // Initialize effects
    this.particleSystem = new ParticleSystem(this.sceneManager);
    this.scorePopup = new ScorePopup();

    // Initialize UI
    this.hud = new HUD();
  }

  static getInstance(canvas?: HTMLCanvasElement): GameEngine {
    if (!GameEngine.instance) {
      if (!canvas) {
        throw new Error('Canvas required for first initialization');
      }
      GameEngine.instance = new GameEngine(canvas);
    }
    return GameEngine.instance;
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.gameLoop(this.lastTime);
  }

  private gameLoop = (currentTime: number): void => {
    if (!this.isRunning) return;

    const deltaTime = currentTime - this.lastTime;
    this.lastTime = currentTime;

    this.update(deltaTime);
    this.render();

    requestAnimationFrame(this.gameLoop);
  };

  private update(deltaTime: number): void {
    // Update animation system
    this.animationSystem.tick(this.lastTime);

    // Update board (gem rotations, selection effects)
    this.board.update(deltaTime);

    // Update particle effects
    this.particleSystem.update(deltaTime);

    // Update score popups
    this.scorePopup.update();
  }

  private render(): void {
    this.sceneManager.render();
  }

  stop(): void {
    this.isRunning = false;
  }

  dispose(): void {
    this.stop();
    this.eventBus.clear();
    this.board.dispose();
    this.particleSystem.dispose();
    this.scorePopup.dispose();
    this.hud.dispose();
    this.sceneManager.dispose();
  }

  getGameState() {
    return this.gameStateManager.getGameState();
  }

  loadGameState(state: Parameters<typeof this.gameStateManager.loadGameState>[0]) {
    this.gameStateManager.loadGameState(state);
  }
}
