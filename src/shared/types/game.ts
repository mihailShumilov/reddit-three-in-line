// Game types for Three in Line Match-3 puzzle game

export enum GemType {
  RED = 0,
  BLUE = 1,
  GREEN = 2,
  YELLOW = 3,
  PURPLE = 4,
  ORANGE = 5,
}

export const GEM_TYPE_COUNT = 6;

export interface GridPosition {
  row: number;
  col: number;
}

export interface GemState {
  id: string;
  type: GemType;
  position: GridPosition;
}

export interface BoardState {
  gems: (GemState | null)[][];
}

export interface GameState {
  board: BoardState;
  score: number;
  movesRemaining: number;
  comboMultiplier: number;
  gameOver: boolean;
}

export interface Match {
  gems: GridPosition[];
  type: GemType;
}

export interface SwapAction {
  from: GridPosition;
  to: GridPosition;
}

export enum GamePhase {
  WAITING_INPUT = 'WAITING_INPUT',
  SWAPPING = 'SWAPPING',
  CHECKING = 'CHECKING',
  DESTROYING = 'DESTROYING',
  FALLING = 'FALLING',
  SPAWNING = 'SPAWNING',
  SWAP_BACK = 'SWAP_BACK',
  GAME_OVER = 'GAME_OVER',
}

export interface LeaderboardEntry {
  username: string;
  score: number;
  timestamp: number;
}
