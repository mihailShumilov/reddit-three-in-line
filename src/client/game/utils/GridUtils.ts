import { GridPosition } from '../../../shared/types/game';
import { BOARD_SIZE, GEM_SPACING } from './Constants';

// Grid coordinate utility functions

export function gridToWorld(position: GridPosition): { x: number; y: number } {
  const boardOffset = ((BOARD_SIZE - 1) * GEM_SPACING) / 2;
  return {
    x: position.col * GEM_SPACING - boardOffset,
    y: -position.row * GEM_SPACING + boardOffset,
  };
}

export function worldToGrid(x: number, y: number): GridPosition | null {
  const boardOffset = ((BOARD_SIZE - 1) * GEM_SPACING) / 2;
  const col = Math.round((x + boardOffset) / GEM_SPACING);
  const row = Math.round((-y + boardOffset) / GEM_SPACING);

  if (col >= 0 && col < BOARD_SIZE && row >= 0 && row < BOARD_SIZE) {
    return { row, col };
  }
  return null;
}

export function isValidPosition(position: GridPosition): boolean {
  return (
    position.row >= 0 && position.row < BOARD_SIZE && position.col >= 0 && position.col < BOARD_SIZE
  );
}

export function areAdjacent(pos1: GridPosition, pos2: GridPosition): boolean {
  const rowDiff = Math.abs(pos1.row - pos2.row);
  const colDiff = Math.abs(pos1.col - pos2.col);
  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}

export function positionsEqual(pos1: GridPosition, pos2: GridPosition): boolean {
  return pos1.row === pos2.row && pos1.col === pos2.col;
}

export function getAdjacentPositions(position: GridPosition): GridPosition[] {
  const adjacent: GridPosition[] = [];
  const directions = [
    { row: -1, col: 0 },
    { row: 1, col: 0 },
    { row: 0, col: -1 },
    { row: 0, col: 1 },
  ];

  for (const dir of directions) {
    const newPos = {
      row: position.row + dir.row,
      col: position.col + dir.col,
    };
    if (isValidPosition(newPos)) {
      adjacent.push(newPos);
    }
  }

  return adjacent;
}

export function generateGemId(): string {
  return `gem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
