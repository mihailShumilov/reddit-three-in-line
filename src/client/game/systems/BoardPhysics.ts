import { Board } from '../entities/Board';
import { AnimationSystem } from '../core/AnimationSystem';
import { Easing } from '../utils/Easing';
import { gridToWorld } from '../utils/GridUtils';
import { getRandomGemType } from '../entities/GemTypes';
import { BOARD_SIZE, ANIM_FALL_DURATION_PER_CELL, ANIM_SPAWN_DURATION } from '../utils/Constants';

export class BoardPhysics {
  private board: Board;
  private animationSystem: AnimationSystem;

  constructor(board: Board) {
    this.board = board;
    this.animationSystem = AnimationSystem.getInstance();
  }

  async applyGravity(): Promise<void> {
    const animations: Promise<void>[] = [];

    // Process each column from bottom to top
    for (let col = 0; col < BOARD_SIZE; col++) {
      let emptyRow = BOARD_SIZE - 1;

      // Find bottom-most empty cell
      while (emptyRow >= 0 && this.board.getGem({ row: emptyRow, col })) {
        emptyRow--;
      }

      if (emptyRow < 0) continue;

      // Move gems down
      for (let row = emptyRow - 1; row >= 0; row--) {
        const gem = this.board.getGem({ row, col });
        if (gem) {
          const fallDistance = emptyRow - row;
          const targetPos = { row: emptyRow, col };
          const targetWorld = gridToWorld(targetPos);

          // Update board state
          this.board.setGem({ row, col }, null);
          this.board.setGem(targetPos, gem);

          // Animate fall with bounce
          const duration = ANIM_FALL_DURATION_PER_CELL * fallDistance;
          const positionObj = gem.mesh.position as unknown as Record<string, number>;
          animations.push(
            this.animationSystem.animate(
              positionObj,
              'y',
              targetWorld.y,
              duration,
              Easing.easeOutBounce
            )
          );

          emptyRow--;
        }
      }
    }

    await Promise.all(animations);
  }

  async spawnNewGems(): Promise<void> {
    const animations: Promise<void>[] = [];

    for (let col = 0; col < BOARD_SIZE; col++) {
      // Count empty cells in this column
      let emptyCount = 0;
      for (let row = 0; row < BOARD_SIZE; row++) {
        if (!this.board.getGem({ row, col })) {
          emptyCount++;
        }
      }

      if (emptyCount === 0) continue;

      // Spawn new gems from top
      let spawnIndex = 0;
      for (let row = 0; row < BOARD_SIZE; row++) {
        if (!this.board.getGem({ row, col })) {
          const type = getRandomGemType();
          const gem = this.board.createGemAt({ row, col }, type);

          // Start position above the board
          const startY = gridToWorld({ row: -1 - spawnIndex, col }).y;
          const targetY = gridToWorld({ row, col }).y;
          gem.mesh.position.y = startY;

          // Start with scale 0 and animate in
          gem.setScale(0);
          const scaleObj = { scale: 0 };

          // Animate fall and scale
          const fallDuration = ANIM_FALL_DURATION_PER_CELL * (emptyCount - spawnIndex + 1);
          const positionObj = gem.mesh.position as unknown as Record<string, number>;
          animations.push(
            this.animationSystem.animate(
              positionObj,
              'y',
              targetY,
              fallDuration,
              Easing.easeOutBounce
            )
          );
          animations.push(
            this.animationSystem.animate(
              scaleObj,
              'scale',
              1,
              ANIM_SPAWN_DURATION,
              Easing.easeOutBack,
              (value) => gem.setScale(value)
            )
          );

          spawnIndex++;
        }
      }
    }

    await Promise.all(animations);
  }

  // Shuffle board when no valid moves exist
  async shuffleBoard(): Promise<void> {
    const allGems = this.board.getAllGems();
    const positions = allGems.map((gem) => ({ ...gem.position }));

    // Fisher-Yates shuffle
    for (let i = positions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = positions[i];
      const posJ = positions[j];
      if (temp && posJ) {
        positions[i] = posJ;
        positions[j] = temp;
      }
    }

    // Animate all gems to new positions
    const animations: Promise<void>[] = [];
    for (let i = 0; i < allGems.length; i++) {
      const gem = allGems[i];
      const newPos = positions[i];
      if (!gem || !newPos) continue;

      const targetWorld = gridToWorld(newPos);

      this.board.setGem(gem.position, null);
      this.board.setGem(newPos, gem);

      const positionObj = gem.mesh.position as unknown as Record<string, number>;
      animations.push(
        this.animationSystem.animate(positionObj, 'x', targetWorld.x, 300, Easing.easeOutQuad)
      );
      animations.push(
        this.animationSystem.animate(positionObj, 'y', targetWorld.y, 300, Easing.easeOutQuad)
      );
    }

    await Promise.all(animations);
  }
}
