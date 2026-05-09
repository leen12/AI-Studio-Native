# WorkshopAI Builder

A mobile AI-powered development environment for Android — build apps, edit code, manage FTP connections, and chat with local or cloud LLMs, all from your phone.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo + React Native (Expo Router, tabs navigation)
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- State: AsyncStorage (local), React Context
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/` — Expo React Native app
  - `app/(tabs)/index.tsx` — AI Chat screen
  - `app/(tabs)/projects.tsx` — Project manager
  - `app/(tabs)/editor.tsx` — Code editor
  - `app/(tabs)/network.tsx` — FTP/SFTP connection manager
  - `app/(tabs)/settings.tsx` — LLM & app settings
  - `context/AppContext.tsx` — Global state (projects, messages, LLM config)
  - `constants/colors.ts` — Dark theme design tokens
- `artifacts/api-server/` — Express API server
- `lib/api-spec/openapi.yaml` — API contract source of truth

## Architecture decisions

- Frontend-only first build: all state in AsyncStorage via React Context, no backend needed for mobile
- Dark theme by default (#0D1117) — matches developer tool aesthetic
- PocketPal integration via OpenAI-compatible REST API at `http://localhost:3000/api/v1/chat`
- Auto-save in editor with 800ms debounce
- Inverted FlatList for chat to avoid scroll-to-bottom logic

## Product

WorkshopAI Builder is a mobile IDE + AI assistant:
- **AI Chat**: Talk to local PocketPal models (qwen3.5-9B-Genesis.Q4_K_M) or cloud LLMs, get code generated with syntax highlighting
- **Projects**: Create web, mobile, API, or static projects from templates
- **Code Editor**: Edit files with syntax awareness, auto-save, file tree
- **Network**: Manage FTP/SFTP/WebDAV connections for remote deployment
- **Settings**: Configure LLM mode (local/cloud), endpoint, model, system prompt, temperature, max tokens

## User preferences

- Target platform: Android (Expo Go compatible)
- Local LLM: PocketPal app with qwen3.5-9B-Genesis.Q4_K_M model
- LLM endpoint: http://localhost:3000/api/v1/chat (OpenAI-compatible)
- Dark theme enforced

## Gotchas

- PocketPal must be running with API server enabled on port 3000 for local LLM to work
- The `ERR_CONNECTION_REFUSED` in web preview logs is normal when PocketPal isn't running
- Scan the QR code from the Expo workflow to test on physical Android device via Expo Go

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `expo` skill for React Native / Expo patterns
