import { Easing, EasingFunction } from '../utils/Easing';

interface Tween {
  id: number;
  target: Record<string, number>;
  property: string;
  startValue: number;
  endValue: number;
  duration: number;
  elapsed: number;
  easing: EasingFunction;
  onUpdate: ((value: number) => void) | undefined;
  onComplete: (() => void) | undefined;
  resolve: () => void;
}

export class AnimationSystem {
  private static instance: AnimationSystem;
  private tweens: Map<number, Tween> = new Map();
  private nextTweenId = 0;
  private lastTime = 0;

  private constructor() {}

  static getInstance(): AnimationSystem {
    if (!AnimationSystem.instance) {
      AnimationSystem.instance = new AnimationSystem();
    }
    return AnimationSystem.instance;
  }

  animate(
    target: Record<string, number>,
    property: string,
    endValue: number,
    duration: number,
    easing: EasingFunction = Easing.easeOutQuad,
    onUpdate?: (value: number) => void
  ): Promise<void> {
    return new Promise((resolve) => {
      const startValue = target[property] ?? 0;
      const tween: Tween = {
        id: this.nextTweenId++,
        target,
        property,
        startValue,
        endValue,
        duration,
        elapsed: 0,
        easing,
        onUpdate,
        onComplete: undefined,
        resolve,
      };

      this.tweens.set(tween.id, tween);
    });
  }

  animateMultiple(
    animations: Array<{
      target: Record<string, number>;
      property: string;
      endValue: number;
      duration: number;
      easing?: EasingFunction;
      onUpdate?: (value: number) => void;
    }>
  ): Promise<void[]> {
    return Promise.all(
      animations.map(({ target, property, endValue, duration, easing, onUpdate }) =>
        this.animate(target, property, endValue, duration, easing, onUpdate)
      )
    );
  }

  update(deltaTime: number): void {
    const completedTweens: number[] = [];

    this.tweens.forEach((tween) => {
      tween.elapsed += deltaTime;
      const progress = Math.min(tween.elapsed / tween.duration, 1);
      const easedProgress = tween.easing(progress);

      const currentValue = tween.startValue + (tween.endValue - tween.startValue) * easedProgress;
      tween.target[tween.property] = currentValue;

      if (tween.onUpdate) {
        tween.onUpdate(currentValue);
      }

      if (progress >= 1) {
        completedTweens.push(tween.id);
      }
    });

    completedTweens.forEach((id) => {
      const tween = this.tweens.get(id);
      if (tween) {
        tween.resolve();
        this.tweens.delete(id);
      }
    });
  }

  tick(currentTime: number): void {
    const deltaTime = this.lastTime === 0 ? 16 : currentTime - this.lastTime;
    this.lastTime = currentTime;
    this.update(deltaTime);
  }

  isAnimating(): boolean {
    return this.tweens.size > 0;
  }

  clear(): void {
    this.tweens.forEach((tween) => tween.resolve());
    this.tweens.clear();
  }

  cancelTweensFor(target: Record<string, number>): void {
    const toRemove: number[] = [];
    this.tweens.forEach((tween, id) => {
      if (tween.target === target) {
        toRemove.push(id);
      }
    });
    toRemove.forEach((id) => {
      const tween = this.tweens.get(id);
      if (tween) {
        tween.resolve();
        this.tweens.delete(id);
      }
    });
  }
}
