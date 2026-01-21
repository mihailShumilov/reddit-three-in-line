import { redis, context } from '@devvit/web/server';
import { GameState } from '../../shared/types/game';

const GAME_STATE_KEY_PREFIX = 'game:state:';
const HIGH_SCORE_KEY_PREFIX = 'game:highscore:';

function getGameStateKey(username: string): string {
  return `${GAME_STATE_KEY_PREFIX}${context.postId}:${username}`;
}

function getHighScoreKey(username: string): string {
  return `${HIGH_SCORE_KEY_PREFIX}${context.postId}:${username}`;
}

export async function saveGameState(username: string, state: GameState): Promise<void> {
  const key = getGameStateKey(username);
  await redis.set(key, JSON.stringify(state));

  // Update high score if applicable
  if (state.gameOver) {
    const currentHighScore = await getHighScore(username);
    if (state.score > currentHighScore) {
      await setHighScore(username, state.score);
    }
    // Clear game state after game over
    await redis.del(key);
  }
}

export async function loadGameState(username: string): Promise<GameState | null> {
  const key = getGameStateKey(username);
  const data = await redis.get(key);

  if (!data) return null;

  try {
    return JSON.parse(data) as GameState;
  } catch {
    return null;
  }
}

export async function deleteGameState(username: string): Promise<void> {
  const key = getGameStateKey(username);
  await redis.del(key);
}

export async function getHighScore(username: string): Promise<number> {
  const key = getHighScoreKey(username);
  const score = await redis.get(key);
  return score ? parseInt(score, 10) : 0;
}

export async function setHighScore(username: string, score: number): Promise<void> {
  const key = getHighScoreKey(username);
  await redis.set(key, score.toString());
}
