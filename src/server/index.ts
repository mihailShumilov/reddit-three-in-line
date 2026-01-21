import express from 'express';
import {
  InitResponse,
  IncrementResponse,
  DecrementResponse,
  GameInitResponse,
  GameSaveResponse,
  GameEndResponse,
  LeaderboardResponse,
  ApiErrorResponse,
} from '../shared/types/api';
import { GameState } from '../shared/types/game';
import { redis, reddit, createServer, context, getServerPort } from '@devvit/web/server';
import { createPost } from './core/post';
import { saveGameState, loadGameState, getHighScore } from './core/gameState';
import { submitScore, getLeaderboard, getUserRank, getUserScore } from './core/leaderboard';

const app = express();

// Middleware for JSON body parsing
app.use(express.json());
// Middleware for URL-encoded body parsing
app.use(express.urlencoded({ extended: true }));
// Middleware for plain text body parsing
app.use(express.text());

const router = express.Router();

router.get<{ postId: string }, InitResponse | { status: string; message: string }>(
  '/api/init',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      console.error('API Init Error: postId not found in devvit context');
      res.status(400).json({
        status: 'error',
        message: 'postId is required but missing from context',
      });
      return;
    }

    try {
      const [count, username] = await Promise.all([
        redis.get('count'),
        reddit.getCurrentUsername(),
      ]);

      res.json({
        type: 'init',
        postId: postId,
        count: count ? parseInt(count) : 0,
        username: username ?? 'anonymous',
      });
    } catch (error) {
      console.error(`API Init Error for post ${postId}:`, error);
      let errorMessage = 'Unknown error during initialization';
      if (error instanceof Error) {
        errorMessage = `Initialization failed: ${error.message}`;
      }
      res.status(400).json({ status: 'error', message: errorMessage });
    }
  }
);

// Game initialization endpoint
router.get<object, GameInitResponse | ApiErrorResponse>(
  '/api/game/init',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required but missing from context',
      });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
      const [gameState, highScore] = await Promise.all([
        loadGameState(username),
        getHighScore(username),
      ]);

      res.json({
        type: 'game_init',
        postId,
        username,
        gameState,
        highScore,
      });
    } catch (error) {
      console.error('Game init error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to initialize game',
      });
    }
  }
);

// Save game state endpoint
router.post<object, GameSaveResponse | ApiErrorResponse, { gameState: GameState }>(
  '/api/game/save',
  async (req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
      const { gameState } = req.body;

      if (!gameState) {
        res.status(400).json({
          status: 'error',
          message: 'gameState is required',
        });
        return;
      }

      await saveGameState(username, gameState);

      res.json({
        type: 'game_save',
        success: true,
      });
    } catch (error) {
      console.error('Game save error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to save game',
      });
    }
  }
);

// End game endpoint
router.post<object, GameEndResponse | ApiErrorResponse, { score: number }>(
  '/api/game/end',
  async (req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
      const { score } = req.body;

      if (typeof score !== 'number') {
        res.status(400).json({
          status: 'error',
          message: 'score is required',
        });
        return;
      }

      const { rank, isHighScore } = await submitScore(username, score);

      res.json({
        type: 'game_end',
        success: true,
        isHighScore,
        rank,
      });
    } catch (error) {
      console.error('Game end error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to end game',
      });
    }
  }
);

// Leaderboard endpoint
router.get<object, LeaderboardResponse | ApiErrorResponse>(
  '/api/leaderboard',
  async (_req, res): Promise<void> => {
    const { postId } = context;

    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    try {
      const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
      const [entries, userRank, userScore] = await Promise.all([
        getLeaderboard(10),
        getUserRank(username),
        getUserScore(username),
      ]);

      res.json({
        type: 'leaderboard',
        entries,
        userRank,
        userScore,
      });
    } catch (error) {
      console.error('Leaderboard error:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to get leaderboard',
      });
    }
  }
);

router.post<{ postId: string }, IncrementResponse | { status: string; message: string }, unknown>(
  '/api/increment',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    res.json({
      count: await redis.incrBy('count', 1),
      postId,
      type: 'increment',
    });
  }
);

router.post<{ postId: string }, DecrementResponse | { status: string; message: string }, unknown>(
  '/api/decrement',
  async (_req, res): Promise<void> => {
    const { postId } = context;
    if (!postId) {
      res.status(400).json({
        status: 'error',
        message: 'postId is required',
      });
      return;
    }

    res.json({
      count: await redis.incrBy('count', -1),
      postId,
      type: 'decrement',
    });
  }
);

router.post('/internal/on-app-install', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      status: 'success',
      message: `Post created in subreddit ${context.subredditName} with id ${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

router.post('/internal/menu/post-create', async (_req, res): Promise<void> => {
  try {
    const post = await createPost();

    res.json({
      navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
    });
  } catch (error) {
    console.error(`Error creating post: ${error}`);
    res.status(400).json({
      status: 'error',
      message: 'Failed to create post',
    });
  }
});

app.use(router);

const server = createServer(app);
server.on('error', (err) => console.error(`server error; ${err.stack}`));
server.listen(getServerPort());
