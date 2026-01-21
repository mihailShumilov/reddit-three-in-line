import * as THREE from 'three';
import { GridPosition } from '../../../shared/types/game';
import { SceneManager } from './SceneManager';
import { EventBus, GameEvents } from './EventBus';
import { Gem } from '../entities/Gem';
import { areAdjacent, positionsEqual } from '../utils/GridUtils';

export class InputManager {
  private static instance: InputManager;
  private sceneManager: SceneManager;
  private eventBus: EventBus;
  private raycaster: THREE.Raycaster;
  private mouse: THREE.Vector2;
  private selectedGem: Gem | null = null;
  private enabled: boolean = true;

  private constructor(sceneManager: SceneManager) {
    this.sceneManager = sceneManager;
    this.eventBus = EventBus.getInstance();
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();

    this.setupEventListeners();
  }

  static getInstance(sceneManager?: SceneManager): InputManager {
    if (!InputManager.instance) {
      if (!sceneManager) {
        throw new Error('SceneManager required for first initialization');
      }
      InputManager.instance = new InputManager(sceneManager);
    }
    return InputManager.instance;
  }

  private setupEventListeners(): void {
    const canvas = this.sceneManager.getCanvas();
    canvas.addEventListener('pointerdown', this.onPointerDown.bind(this));
    canvas.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false });
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.enabled) return;

    this.updateMousePosition(event.clientX, event.clientY);
    this.handleClick();
  }

  private onTouchStart(event: TouchEvent): void {
    if (!this.enabled) return;
    event.preventDefault();

    const touch = event.touches[0];
    if (touch) {
      this.updateMousePosition(touch.clientX, touch.clientY);
      this.handleClick();
    }
  }

  private updateMousePosition(clientX: number, clientY: number): void {
    this.mouse.x = (clientX / window.innerWidth) * 2 - 1;
    this.mouse.y = -(clientY / window.innerHeight) * 2 + 1;
  }

  private handleClick(): void {
    this.raycaster.setFromCamera(this.mouse, this.sceneManager.camera);
    const intersects = this.raycaster.intersectObjects(this.sceneManager.scene.children, false);

    let clickedGem: Gem | null = null;
    for (const intersect of intersects) {
      if (intersect.object.userData.gem) {
        clickedGem = intersect.object.userData.gem as Gem;
        break;
      }
    }

    if (clickedGem) {
      this.handleGemClick(clickedGem);
    } else {
      this.deselectCurrentGem();
    }
  }

  private handleGemClick(gem: Gem): void {
    if (gem.isDestroying) return;

    if (this.selectedGem === null) {
      // No gem selected, select this one
      this.selectGem(gem);
    } else if (positionsEqual(this.selectedGem.position, gem.position)) {
      // Clicked same gem, deselect
      this.deselectCurrentGem();
    } else if (areAdjacent(this.selectedGem.position, gem.position)) {
      // Clicked adjacent gem, request swap
      this.requestSwap(this.selectedGem.position, gem.position);
      this.deselectCurrentGem();
    } else {
      // Clicked non-adjacent gem, select new gem
      this.deselectCurrentGem();
      this.selectGem(gem);
    }
  }

  private selectGem(gem: Gem): void {
    this.selectedGem = gem;
    gem.select();
    this.eventBus.emit(GameEvents.GEM_SELECTED, { position: gem.position });
  }

  private deselectCurrentGem(): void {
    if (this.selectedGem) {
      this.selectedGem.deselect();
      this.eventBus.emit(GameEvents.GEM_DESELECTED, { position: this.selectedGem.position });
      this.selectedGem = null;
    }
  }

  private requestSwap(from: GridPosition, to: GridPosition): void {
    this.eventBus.emit(GameEvents.SWAP_REQUESTED, { from, to });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.deselectCurrentGem();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getSelectedGem(): Gem | null {
    return this.selectedGem;
  }

  dispose(): void {
    const canvas = this.sceneManager.getCanvas();
    canvas.removeEventListener('pointerdown', this.onPointerDown.bind(this));
    canvas.removeEventListener('touchstart', this.onTouchStart.bind(this));
  }
}
