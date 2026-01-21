import { GameState, LeaderboardEntry } from './game';

export type InitResponse = {
  type: 'init';
  postId: string;
  count: number;
  username: string;
};

export type IncrementResponse = {
  type: 'increment';
  postId: string;
  count: number;
};

export type DecrementResponse = {
  type: 'decrement';
  postId: string;
  count: number;
};

// Game API types
export type GameInitResponse = {
  type: 'game_init';
  postId: string;
  username: string;
  gameState: GameState | null;
  highScore: number;
};

export type GameSaveRequest = {
  gameState: GameState;
};

export type GameSaveResponse = {
  type: 'game_save';
  success: boolean;
};

export type GameEndRequest = {
  score: number;
};

export type GameEndResponse = {
  type: 'game_end';
  success: boolean;
  isHighScore: boolean;
  rank: number | null;
};

export type LeaderboardResponse = {
  type: 'leaderboard';
  entries: LeaderboardEntry[];
  userRank: number | null;
  userScore: number | null;
};

export type ApiErrorResponse = {
  status: 'error';
  message: string;
};
