import { EventBus, GameEvents } from '../core/EventBus';

interface ActivePopup {
  element: HTMLDivElement;
  startTime: number;
  duration: number;
}

export class ScorePopup {
  private container: HTMLElement;
  private activePopups: ActivePopup[] = [];
  private eventBus: EventBus;
  private readonly POPUP_DURATION = 1000;

  constructor() {
    this.eventBus = EventBus.getInstance();

    // Create container for popups
    this.container = document.createElement('div');
    this.container.id = 'score-popups';
    this.container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 100;
      overflow: hidden;
    `;
    document.body.appendChild(this.container);

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.eventBus.on<{ score: number; addedScore: number; combo: number; multiplier: number }>(
      GameEvents.SCORE_UPDATED,
      (data) => {
        if (data && data.addedScore > 0) {
          // Show score popup at center
          this.showAtCenter(`+${data.addedScore}`, '#fff');

          // Show combo if > 1
          if (data.combo > 1) {
            setTimeout(() => {
              this.showAtCenter(`x${data.multiplier.toFixed(1)} COMBO!`, '#ffcc00');
            }, 200);
          }
        }
      }
    );
  }

  showAt(screenX: number, screenY: number, text: string, color: string = '#ffffff'): void {
    const popup = document.createElement('div');
    popup.textContent = text;
    popup.style.cssText = `
      position: absolute;
      left: ${screenX}px;
      top: ${screenY}px;
      transform: translate(-50%, -50%);
      color: ${color};
      font-size: 24px;
      font-weight: bold;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
      animation: scorePopup ${this.POPUP_DURATION}ms ease-out forwards;
      pointer-events: none;
    `;

    this.container.appendChild(popup);

    const activePopup: ActivePopup = {
      element: popup,
      startTime: Date.now(),
      duration: this.POPUP_DURATION,
    };

    this.activePopups.push(activePopup);

    // Remove after animation
    setTimeout(() => {
      this.removePopup(activePopup);
    }, this.POPUP_DURATION);
  }

  showAtCenter(text: string, color: string = '#ffffff'): void {
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2 - 50;
    this.showAt(centerX, centerY, text, color);
  }

  private removePopup(popup: ActivePopup): void {
    const index = this.activePopups.indexOf(popup);
    if (index !== -1) {
      this.activePopups.splice(index, 1);
    }
    if (popup.element.parentNode) {
      popup.element.parentNode.removeChild(popup.element);
    }
  }

  update(): void {
    // Cleanup is handled by setTimeout, but we can add additional effects here
  }

  dispose(): void {
    for (const popup of this.activePopups) {
      if (popup.element.parentNode) {
        popup.element.parentNode.removeChild(popup.element);
      }
    }
    this.activePopups = [];
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
  @keyframes scorePopup {
    0% {
      opacity: 1;
      transform: translate(-50%, -50%) scale(0.5);
    }
    20% {
      transform: translate(-50%, -50%) scale(1.2);
    }
    40% {
      transform: translate(-50%, -70%) scale(1);
    }
    100% {
      opacity: 0;
      transform: translate(-50%, -150%) scale(0.8);
    }
  }
`;
document.head.appendChild(style);
