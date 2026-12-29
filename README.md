# LearnQuest · The Knowledge Archipelago

Category: `#social-good` · Built for the AWS "Amplify Your Ideas" hackathon with **AWS Amplify Gen 3**.

- **Live app:** https://learnquest-final.amplify.app
- **Preview environment:** https://preview-sjib--learnquest-final.amplify.app
- **Source:** https://github.com/JoramMwanyika/LearnQuest

LearnQuest is an offline-first, bilingual (English and Kiswahili) web game for Grade 7 Mathematics learners in Kenya. Learners sail between six themed islands, clear four checkpoint gates per island, and receive adaptive support with or without an internet connection or cloud account.

## Who It Is For

Grade 7 learners in Kenya practising Mathematics on phones or laptops where internet access can be unreliable, and teachers or parents who want bilingual English and Kiswahili practice with misconception-specific hints rather than dead-end wrong answers.

## How It Works

**Explore.** Mathematics is first and centred on the subject carousel with six islands unlocked by XP: **Number Dock** (`0 XP`), **Fraction Falls** (`40 XP`), **Shape Shore** (`100 XP`), **Data Dunes** (`180 XP`), **Ratio Reef** (`260 XP`), and **Algebra Atoll** (`340 XP`). Each island uses bespoke layered Phaser 3 art and supports both keyboard (`Arrow` keys, `WASD`, `Space`, `E`) and touch controls.

**Treasure Quest (4 gates per island).**
1. **Trail Gate** — 3 warm-up multiple-choice questions (light 3 lanterns).
2. **Puzzle Ruins** — 3 interactive items: ordering, matching, and typed short problems.
3. **Guardian Bridge** — 3 application questions (remove health segments and break the halfway shield).
4. **Treasure Crate** — 5 mixed review questions (4/5 or better opens the crate for XP, gems, and a badge).

**Adapt.** Two wrong answers on a question immediately drop the subject to **Guided** and swap remaining unanswered questions within the same gate and activity type to the easier tier. Three consecutive first-try correct answers promote **Guided → Standard**; five promote **Standard → Challenge**. Adaptive profiles, seen-question timestamps, and locked checkpoint IDs persist in IndexedDB (Dexie v8). Reloading mid-checkpoint restores the exact same question; completing or replaying a checkpoint clears the lock and rotates to least-recently-seen items.

**Kito (AI Voice Tutor).** Built with the browser Web Speech API in English and Kiswahili. Signed-in learners online reach **Amazon Bedrock** through the Hono route `POST /api/kito` (`eu-north-1`, model fallback chain with child-safety system prompt, `maxTokens: 280`, 12-turn history cap, and persistent Postgres per-user daily quota). When offline, signed out, or unavailable, Kito falls back cleanly to built-in math/date helpers, a child-safety-filtered Wikipedia lookup (when online), and stateful offline hints.

**Revise.** Completed islands offer **Revise Island / Marudio ya Kisiwa** from the opened crate to keep practising without losing completion or duplicating rewards.

## Architecture (AWS Amplify Gen 3)

| Layer | Technology |
| :--- | :--- |
| Web app, hosting & API | AWS Amplify Gen 3 (`@aws-amplifygen3/adapter-nodejs`, React 18 + Vite 6 PWA + Hono `/api`) |
| Sign-in | Amplify Gen 3 built-in auth (`backend.auth`, email & password) |
| Database & Data API | Managed Postgres + Data API with row-level security (`migrations/`, `@aws-amplifygen3/backend-client-js`) |
| AI tutor | Hono route `POST /api/kito` + Bedrock integration `kito_ai` (`eu-north-1`) |
| Offline storage | Dexie 4 (IndexedDB schema v8) |
| Game engine | Phaser 3.90 (procedural island art & animations) |
| Service worker | Workbox (`vite-plugin-pwa`) — caches app shell/assets; `/api/`, `/auth/`, `/rest/` are `NetworkOnly` |

```text
Browser (React 18 + Phaser 3 + Dexie v8 PWA)
   │  works completely offline with no AWS account
   ├── [optional, signed-in] Amplify Gen 3 Auth (backend.auth)
   ├── [optional, signed-in] Amplify Gen 3 Data API ──► Managed Postgres (RLS via auth.uid())
   └── [optional, signed-in] POST /api/kito (Hono) ──► Amazon Bedrock (kito_ai integration)
```

## Privacy & Access Model

- **Local-only guest play:** Learners can play immediately without creating an account. Profile, XP, gems, badges, mastery, adaptive profiles, and seen-question records live in IndexedDB (`LearnQuestLocal`).
- **Parental consent:** First-time registration displays a plain-language bilingual privacy notice and requires a parent/guardian consent checkbox before saving a child's name or email.
- **Shared devices:** Signing out warns about unsynced items, then clears local learner data so the next learner does not inherit another child's progress.
- **Row-level security:** Every table in `migrations/` (`student_profiles`, `players`, `progress_events`, `island_progress`, `student_mastery`, `kito_daily_usage`) enables RLS with `(select auth.uid()) = owner_id` policies and grants **no** access to `anon`.
- **Tamper-proof tutor quota:** `kito_daily_usage` allows authenticated users to `SELECT` only their own count; incrementing happens atomically through `public.consume_kito_quota()` (`SECURITY DEFINER`, `set search_path = ''`), so users cannot reset their own limit.

## Curriculum Status

All question pools are tagged **`kicd-2021-draft`** and marked **`draft-kicd-review`**. They are **draft practice questions and have not yet been formally reviewed or approved by a teacher**.

## Repository Structure

```text
amplify.jsonc                  Amplify Gen 3 config (backend.auth, Node adapter build, spa_fallback)
migrations/                    Postgres schema, grants, RLS policies, and quota RPC
server/index.ts                Hono API server (/api/health, auth-gated /api/kito -> Bedrock)
src/
  App.tsx                      Main app shell, 4-gate quest flow, checkpoint locking, revision mode
  main.tsx                     ErrorBoundary + safe service worker reload handling
  cloud/                       Gen 3 SDK client, Postgres/RLS sync, Kito /api client, cached batch reader
  ai/                          Kito voice conversation engine and offline fallbacks
  components/                  RegistrationModal, TreasureCrateCard, ArmoryModal, ErrorBoundary
  game/island/                 Layered Phaser 3 art for all 6 Mathematics islands
  learning/                    Adaptive engine, 4-gate pools, bilingual generators, validator
  offline/db.ts                Dexie v8 schema and persistence helpers
e2e/                           Playwright browser tests
scripts/verify-gen3-preview.mjs Live RLS & /api/kito verification script (uses env vars, no secrets)
docs/agent-toolkit-log.md      AWS Agent Toolkit (aws-amplify skill) command and reference log
```

## Run Locally (No AWS Account Needed)

Requirements: **Node.js 22+**, **npm 10+**, and **Google Chrome** (for Playwright tests).

```bash
git clone https://github.com/JoramMwanyika/LearnQuest.git
cd LearnQuest
npm ci
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`). When `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are unset, the app runs in full local-only offline mode.

## Tests & Build

```bash
npm test              # Vitest unit tests
npx tsc -b --noEmit   # TypeScript check
npm run build         # Production Vite + PWA build
npm run test:e2e      # Playwright browser tests
```

## Deploy with Amplify Gen 3

```bash
aws amplifygen3 deploy --env preview      # Deploy to preview environment
aws amplifygen3 deploy --env production   # Deploy to production (requires approval)
```

- **Rollback:** `aws amplifygen3 rollback --app learnquest-final -e production` (note: rolling back the web deployment does **not** undo Postgres migrations).
- **Free plan note:** Amplify pauses an unused backend after 7 days; run `aws amplifygen3 backend resume --app learnquest-final` (or visit the app) to wake it.

## Built With the AWS Agent Toolkit

See [docs/agent-toolkit-log.md](docs/agent-toolkit-log.md) for the `aws-amplify` v3 skill references consulted and the commands executed during the Gen 3 migration.
