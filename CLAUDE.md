# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Reddit Devvit app - a Three.js game that runs within Reddit posts. The app consists of a client-side Three.js application and an Express server that integrates with Reddit's platform.

## Commands

```bash
npm run dev          # Start development (client, server, devvit playtest in parallel)
npm run build        # Build client and server for production
npm run deploy       # Build and upload to Reddit
npm run launch       # Build, deploy, and publish for review
npm run check        # Type-check, lint, and format
npm run login        # Authenticate with Reddit
```

Individual builds:

```bash
npm run build:client
npm run build:server
```

## Architecture

### Three-Part Structure

- **`src/client/`** - Browser webview with Three.js rendering. Calls server via `fetch('/api/...')`. Two entrypoints:

  - `splash/` - Inline splash screen shown in Reddit feed
  - `game/` - Full-screen game opened via `requestExpandedMode()`

- **`src/server/`** - Serverless Express backend. Access Reddit API and Redis via `@devvit/web/server`. All API routes must start with `/api/`.

- **`src/shared/`** - Types shared between client and server (API response types)

### Client-Server Communication

Client uses standard `fetch()` to call server endpoints. Server accesses Devvit context via imports from `@devvit/web/server`:

- `redis` - Key-value storage
- `reddit` - Reddit API (user info, posts)
- `context` - Current post/subreddit context

### Devvit Configuration (`devvit.json`)

Defines post entrypoints, server entry, menu items, and triggers. Do not modify app name.

## Platform Constraints

**Server limitations (serverless Node.js):**

- No `fs`, `http`, `https`, `net` modules - use `fetch` for HTTP
- No websockets or streaming
- No filesystem writes (read-only)
- No long-running processes or in-memory state
- 30-second max request time

**Client limitations:**

- Can only call this app's server endpoints (no external APIs)
- No websockets - query for "realtime" in Devvit docs for alternatives
- Prefer Three.js for 3D (already installed)

## Development Workflow

1. Run `npm run dev` to start development
2. Opens playtest at configured subreddit (`three_in_line_dev`)
3. Client and server hot-reload on changes
4. Backend calls only work through Devvit playtest environment

## Build Output

- `dist/client/` - HTML/JS/CSS assets
- `dist/server/index.cjs` - CommonJS server bundle
