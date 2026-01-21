import { EventBus, GameEvents } from '../core/EventBus';
import { BASE_MATCH_SCORE, COMBO_MULTIPLIER_INCREMENT } from '../utils/Constants';

export class ScoreManager {
  private score: number = 0;
  private combo: number = 0;
  private eventBus: EventBus;

  constructor() {
    this.eventBus = EventBus.getInstance();
  }

  addMatchScore(gemCount: number): void {
    const baseScore = gemCount * BASE_MATCH_SCORE;
    const multiplier = this.getComboMultiplier();
    const totalScore = Math.floor(baseScore * multiplier);

    this.score += totalScore;
    this.eventBus.emit(GameEvents.SCORE_UPDATED, {
      score: this.score,
      addedScore: totalScore,
      combo: this.combo,
      multiplier,
    });
  }

  incrementCombo(): void {
    this.combo++;
    this.eventBus.emit(GameEvents.COMBO_UPDATED, {
      combo: this.combo,
      multiplier: this.getComboMultiplier(),
    });
  }

  resetCombo(): void {
    this.combo = 0;
  }

  getComboMultiplier(): number {
    if (this.combo <= 1) return 1;
    return 1 + (this.combo - 1) * COMBO_MULTIPLIER_INCREMENT;
  }

  getScore(): number {
    return this.score;
  }

  getCombo(): number {
    return this.combo;
  }

  setScore(score: number): void {
    this.score = score;
  }

  reset(): void {
    this.score = 0;
    this.combo = 0;
    this.eventBus.emit(GameEvents.SCORE_UPDATED, {
      score: 0,
      addedScore: 0,
      combo: 0,
      multiplier: 1,
    });
  }
}
