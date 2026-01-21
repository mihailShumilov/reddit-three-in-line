import { GemType, GridPosition, BoardState, GemState } from '../../../shared/types/game';
import { Gem } from './Gem';
import { GemFactory } from './GemFactory';
import { getRandomGemTypeExcluding } from './GemTypes';
import { BOARD_SIZE } from '../utils/Constants';
import { SceneManager } from '../core/SceneManager';

export class Board {
  private gems: (Gem | null)[][];
  private sceneManager: SceneManager;
  private gemFactory: GemFactory;

  constructor(sceneManager: SceneManager) {
    this.sceneManager = sceneManager;
    this.gemFactory = GemFactory.getInstance();
    this.gems = [];

    // Initialize empty board
    for (let row = 0; row < BOARD_SIZE; row++) {
      this.gems[row] = [];
      for (let col = 0; col < BOARD_SIZE; col++) {
        this.gems[row]![col] = null;
      }
    }
  }

  initialize(): void {
    // Generate initial board without matches
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const excludedTypes = this.getExcludedTypesForPosition({ row, col });
        const type = getRandomGemTypeExcluding(excludedTypes);
        this.createGemAt({ row, col }, type);
      }
    }
  }

  private getExcludedTypesForPosition(position: GridPosition): GemType[] {
    const excluded: GemType[] = [];

    // Check horizontal (left 2)
    if (position.col >= 2) {
      const gem1 = this.getGem({ row: position.row, col: position.col - 1 });
      const gem2 = this.getGem({ row: position.row, col: position.col - 2 });
      if (gem1 && gem2 && gem1.type === gem2.type) {
        excluded.push(gem1.type);
      }
    }

    // Check vertical (up 2)
    if (position.row >= 2) {
      const gem1 = this.getGem({ row: position.row - 1, col: position.col });
      const gem2 = this.getGem({ row: position.row - 2, col: position.col });
      if (gem1 && gem2 && gem1.type === gem2.type) {
        if (!excluded.includes(gem1.type)) {
          excluded.push(gem1.type);
        }
      }
    }

    return excluded;
  }

  createGemAt(position: GridPosition, type: GemType): Gem {
    const gem = this.gemFactory.createGem(type, position);
    const row = this.gems[position.row];
    if (row) {
      row[position.col] = gem;
    }
    this.sceneManager.add(gem.mesh);
    return gem;
  }

  getGem(position: GridPosition): Gem | null {
    if (
      position.row < 0 ||
      position.row >= BOARD_SIZE ||
      position.col < 0 ||
      position.col >= BOARD_SIZE
    ) {
      return null;
    }
    const row = this.gems[position.row];
    return row ? (row[position.col] ?? null) : null;
  }

  setGem(position: GridPosition, gem: Gem | null): void {
    const row = this.gems[position.row];
    if (row) {
      row[position.col] = gem;
      if (gem) {
        gem.setGridPosition(position);
      }
    }
  }

  removeGem(position: GridPosition): Gem | null {
    const row = this.gems[position.row];
    if (!row) return null;

    const gem = row[position.col];
    if (gem) {
      this.sceneManager.remove(gem.mesh);
      row[position.col] = null;
    }
    return gem ?? null;
  }

  swapGems(pos1: GridPosition, pos2: GridPosition): void {
    const row1 = this.gems[pos1.row];
    const row2 = this.gems[pos2.row];
    if (!row1 || !row2) return;

    const gem1 = row1[pos1.col];
    const gem2 = row2[pos2.col];

    row1[pos1.col] = gem2 ?? null;
    row2[pos2.col] = gem1 ?? null;

    if (gem1) {
      gem1.setGridPosition(pos2);
    }
    if (gem2) {
      gem2.setGridPosition(pos1);
    }
  }

  getAllGems(): Gem[] {
    const allGems: Gem[] = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const rowArr = this.gems[row];
        const gem = rowArr ? rowArr[col] : null;
        if (gem) {
          allGems.push(gem);
        }
      }
    }
    return allGems;
  }

  getColumn(col: number): (Gem | null)[] {
    const column: (Gem | null)[] = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      const rowArr = this.gems[row];
      column.push(rowArr ? (rowArr[col] ?? null) : null);
    }
    return column;
  }

  update(deltaTime: number): void {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const rowArr = this.gems[row];
        const gem = rowArr ? rowArr[col] : null;
        if (gem) {
          gem.update(deltaTime);
        }
      }
    }
  }

  serialize(): BoardState {
    const gems: (GemState | null)[][] = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
      gems[row] = [];
      for (let col = 0; col < BOARD_SIZE; col++) {
        const rowArr = this.gems[row];
        const gem = rowArr ? rowArr[col] : null;
        if (gem) {
          gems[row]![col] = {
            id: gem.id,
            type: gem.type,
            position: { ...gem.position },
          };
        } else {
          gems[row]![col] = null;
        }
      }
    }
    return { gems };
  }

  deserialize(state: BoardState): void {
    // Clear existing gems
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const rowArr = this.gems[row];
        const gem = rowArr ? rowArr[col] : null;
        if (gem) {
          this.sceneManager.remove(gem.mesh);
          gem.dispose();
        }
        if (rowArr) {
          rowArr[col] = null;
        }
      }
    }

    // Create gems from state
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const stateRow = state.gems[row];
        const gemState = stateRow ? stateRow[col] : null;
        if (gemState) {
          this.createGemAt({ row, col }, gemState.type);
        }
      }
    }
  }

  dispose(): void {
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const rowArr = this.gems[row];
        const gem = rowArr ? rowArr[col] : null;
        if (gem) {
          this.sceneManager.remove(gem.mesh);
          gem.dispose();
        }
      }
    }
    this.gems = [];
  }
}
