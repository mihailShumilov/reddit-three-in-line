import { redis, context } from '@devvit/web/server';
import { LeaderboardEntry } from '../../shared/types/game';

const LEADERBOARD_KEY_PREFIX = 'leaderboard:';
const MAX_LEADERBOARD_SIZE = 100;

function getLeaderboardKey(): string {
  return `${LEADERBOARD_KEY_PREFIX}${context.postId}`;
}

export async function submitScore(
  username: string,
  score: number
): Promise<{ rank: number; isHighScore: boolean }> {
  const key = getLeaderboardKey();

  // Get current user's score from leaderboard
  const currentScore = await redis.zScore(key, username);
  const isHighScore = currentScore === undefined || score > currentScore;

  // Only update if it's a new high score for this user
  if (isHighScore) {
    await redis.zAdd(key, { member: username, score });
  }

  // Get user's rank (use zRange with reverse to find position)
  const topScores = await redis.zRange(key, 0, MAX_LEADERBOARD_SIZE - 1, {
    reverse: true,
    by: 'rank',
  });
  let rank = MAX_LEADERBOARD_SIZE + 1;
  for (let i = 0; i < topScores.length; i++) {
    if (topScores[i]?.member === username) {
      rank = i + 1;
      break;
    }
  }

  return {
    rank,
    isHighScore,
  };
}

export async function getLeaderboard(limit: number = 10): Promise<LeaderboardEntry[]> {
  const key = getLeaderboardKey();

  // Get top scores (sorted descending)
  const results = await redis.zRange(key, 0, limit - 1, { reverse: true, by: 'rank' });

  const entries: LeaderboardEntry[] = [];
  for (const result of results) {
    const score = await redis.zScore(key, result.member);
    if (score !== undefined) {
      entries.push({
        username: result.member,
        score,
        timestamp: Date.now(), // We don't store timestamp, use current time
      });
    }
  }

  return entries;
}

export async function getUserRank(username: string): Promise<number | null> {
  const key = getLeaderboardKey();
  const topScores = await redis.zRange(key, 0, MAX_LEADERBOARD_SIZE - 1, {
    reverse: true,
    by: 'rank',
  });
  for (let i = 0; i < topScores.length; i++) {
    if (topScores[i]?.member === username) {
      return i + 1;
    }
  }
  return null;
}

export async function getUserScore(username: string): Promise<number | null> {
  const key = getLeaderboardKey();
  const score = await redis.zScore(key, username);
  return score !== undefined ? score : null;
}
