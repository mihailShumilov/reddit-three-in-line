import { GridPosition, Match, GemType } from '../../../shared/types/game';
import { Board } from '../entities/Board';
import { BOARD_SIZE } from '../utils/Constants';

export class MatchDetector {
  private board: Board;

  constructor(board: Board) {
    this.board = board;
  }

  findAllMatches(): Match[] {
    const horizontalMatches = this.findHorizontalMatches();
    const verticalMatches = this.findVerticalMatches();
    return this.mergeMatches([...horizontalMatches, ...verticalMatches]);
  }

  private findHorizontalMatches(): Match[] {
    const matches: Match[] = [];

    for (let row = 0; row < BOARD_SIZE; row++) {
      let col = 0;
      while (col < BOARD_SIZE - 2) {
        const gem = this.board.getGem({ row, col });
        if (!gem) {
          col++;
          continue;
        }

        const matchPositions: GridPosition[] = [{ row, col }];
        const type = gem.type;

        // Find consecutive matches
        let nextCol = col + 1;
        while (nextCol < BOARD_SIZE) {
          const nextGem = this.board.getGem({ row, col: nextCol });
          if (nextGem && nextGem.type === type) {
            matchPositions.push({ row, col: nextCol });
            nextCol++;
          } else {
            break;
          }
        }

        if (matchPositions.length >= 3) {
          matches.push({ gems: matchPositions, type });
          col = nextCol;
        } else {
          col++;
        }
      }
    }

    return matches;
  }

  private findVerticalMatches(): Match[] {
    const matches: Match[] = [];

    for (let col = 0; col < BOARD_SIZE; col++) {
      let row = 0;
      while (row < BOARD_SIZE - 2) {
        const gem = this.board.getGem({ row, col });
        if (!gem) {
          row++;
          continue;
        }

        const matchPositions: GridPosition[] = [{ row, col }];
        const type = gem.type;

        // Find consecutive matches
        let nextRow = row + 1;
        while (nextRow < BOARD_SIZE) {
          const nextGem = this.board.getGem({ row: nextRow, col });
          if (nextGem && nextGem.type === type) {
            matchPositions.push({ row: nextRow, col });
            nextRow++;
          } else {
            break;
          }
        }

        if (matchPositions.length >= 3) {
          matches.push({ gems: matchPositions, type });
          row = nextRow;
        } else {
          row++;
        }
      }
    }

    return matches;
  }

  private mergeMatches(matches: Match[]): Match[] {
    // Merge overlapping matches of the same type
    if (matches.length === 0) return [];

    const allPositions = new Map<string, { position: GridPosition; type: GemType }>();

    for (const match of matches) {
      for (const pos of match.gems) {
        const key = `${pos.row},${pos.col}`;
        allPositions.set(key, { position: pos, type: match.type });
      }
    }

    // Convert back to unique matches
    const uniquePositions = Array.from(allPositions.values());
    if (uniquePositions.length === 0) return [];

    // Group by connectivity (simple approach: just return all positions as individual match groups by type)
    const typeGroups = new Map<GemType, GridPosition[]>();
    for (const { position, type } of uniquePositions) {
      if (!typeGroups.has(type)) {
        typeGroups.set(type, []);
      }
      typeGroups.get(type)!.push(position);
    }

    const result: Match[] = [];
    typeGroups.forEach((positions, type) => {
      result.push({ gems: positions, type });
    });

    return result;
  }

  wouldCauseMatch(pos1: GridPosition, pos2: GridPosition): boolean {
    // Temporarily swap and check for matches
    const gem1 = this.board.getGem(pos1);
    const gem2 = this.board.getGem(pos2);

    if (!gem1 || !gem2) return false;

    // Perform swap
    this.board.swapGems(pos1, pos2);

    // Check for matches at both positions
    const hasMatch = this.checkMatchAt(pos1) || this.checkMatchAt(pos2);

    // Swap back
    this.board.swapGems(pos1, pos2);

    return hasMatch;
  }

  private checkMatchAt(position: GridPosition): boolean {
    const gem = this.board.getGem(position);
    if (!gem) return false;

    const type = gem.type;

    // Check horizontal
    let horizontalCount = 1;
    // Left
    let col = position.col - 1;
    while (col >= 0) {
      const otherGem = this.board.getGem({ row: position.row, col });
      if (otherGem && otherGem.type === type) {
        horizontalCount++;
        col--;
      } else break;
    }
    // Right
    col = position.col + 1;
    while (col < BOARD_SIZE) {
      const otherGem = this.board.getGem({ row: position.row, col });
      if (otherGem && otherGem.type === type) {
        horizontalCount++;
        col++;
      } else break;
    }

    if (horizontalCount >= 3) return true;

    // Check vertical
    let verticalCount = 1;
    // Up
    let row = position.row - 1;
    while (row >= 0) {
      const otherGem = this.board.getGem({ row, col: position.col });
      if (otherGem && otherGem.type === type) {
        verticalCount++;
        row--;
      } else break;
    }
    // Down
    row = position.row + 1;
    while (row < BOARD_SIZE) {
      const otherGem = this.board.getGem({ row, col: position.col });
      if (otherGem && otherGem.type === type) {
        verticalCount++;
        row++;
      } else break;
    }

    return verticalCount >= 3;
  }

  hasValidMoves(): boolean {
    // Check all possible swaps
    for (let row = 0; row < BOARD_SIZE; row++) {
      for (let col = 0; col < BOARD_SIZE; col++) {
        const pos = { row, col };

        // Check right swap
        if (col < BOARD_SIZE - 1) {
          if (this.wouldCauseMatch(pos, { row, col: col + 1 })) {
            return true;
          }
        }

        // Check down swap
        if (row < BOARD_SIZE - 1) {
          if (this.wouldCauseMatch(pos, { row: row + 1, col })) {
            return true;
          }
        }
      }
    }

    return false;
  }

  getMatchedPositions(matches: Match[]): GridPosition[] {
    const positions: GridPosition[] = [];
    const seen = new Set<string>();

    for (const match of matches) {
      for (const pos of match.gems) {
        const key = `${pos.row},${pos.col}`;
        if (!seen.has(key)) {
          seen.add(key);
          positions.push(pos);
        }
      }
    }

    return positions;
  }
}
