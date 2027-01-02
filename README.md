# LearnQuest · The Knowledge Archipelago

Category: `#social-good` · Built for the AWS "Amplify Your Ideas" hackathon with **AWS Amplify Gen 3**.

- **Live app:** https://learnquest-final.amplify.app
- **Preview environment:** https://preview-sjib--learnquest-final.amplify.app
- **Demo Video:** https://youtu.be/_cFHZ4le-7w
- **Screenshots:**
  - World map: [docs/screenshots/world-map.png](docs/screenshots/world-map.png)
  - Number Dock island: [docs/screenshots/number-dock-island.png](docs/screenshots/number-dock-island.png)
  - Adaptive drop & streak pill: [docs/screenshots/adaptive-before-standard.png](docs/screenshots/adaptive-before-standard.png) · [docs/screenshots/adaptive-after-guided.png](docs/screenshots/adaptive-after-guided.png)
  - Phone viewport (`390×844`): [docs/screenshots/phone-question-streak.png](docs/screenshots/phone-question-streak.png)

LearnQuest is an offline-first, bilingual (English and Kiswahili) web game for Grade 7 Mathematics learners in Kenya. Learners sail between six themed islands, clear four checkpoint gates per island, and get real-time adaptive support even with no internet connection or AWS account.

## Who it is for

Grade 7 learners in Kenya practising Mathematics at home or on shared, low-end Android phones where internet access can be unreliable. Teachers and parents who want bilingual English and Kiswahili practice with clear misconception-specific hints rather than dead-end wrong answers.

## How it works

**Explore.** Pick **Mathematics** (first and centred on the subject carousel) and sail between six unlocked-by-XP islands: **Number Dock** (`0 XP`), **Fraction Falls** (`40 XP`), **Shape Shore** (`100 XP`), **Data Dunes** (`180 XP`), **Ratio Reef** (`260 XP`), and **Algebra Atoll** (`340 XP`). Each island has bespoke layered Phaser 3 art and supports both keyboard (`Arrow` keys, `WASD`, `Space`, `E`) and touch controls. On narrow phones where the mini-map is hidden, the **Next Island** button cycles through all unlocked islands.

**Treasure Quest.** Every Mathematics island uses four sequential checkpoints:
1. **Trail Gate** — 3 warm-up questions (light 3 lanterns).
2. **Puzzle Ruins** — 3 interactive items (ordering, matching, and typed short problems).
3. **Guardian Bridge** — 3 application questions (remove health segments and break the halfway shield).
4. **Treasure Crate** — 5 mixed review questions (4/5 or better opens the crate for XP, gems, and a badge).

**Adapt.** Two wrong answers on a question immediately drop the subject to **Guided** and swap remaining unanswered questions within the same gate and activity type to the easier tier. Three consecutive first-try correct answers promote **Guided → Standard**, and three consecutive first-try correct answers promote **Standard → Challenge**. Adaptive profiles and seen-question records persist in IndexedDB (Dexie v8). Checkpoint question IDs lock on start so reloading mid-checkpoint shows the exact same question; completing or replaying a checkpoint clears the lock so the next run serves different questions.

**Kito (Voice Tutor & Self-Improving Offline Hints).** An optional voice-first tutor built with the browser Web Speech API in English and Kiswahili. Kito **automatically detects the exact active question** on screen (including after tier changes, crate retries, or reloads) and guides learners using **real-life Kenyan analogies** (chapati slices, matatu timetables, KSh 100 notes, mangoes in bags, weighing scales, stepping stones) without spoiling the answer or using generic `"eliminate options"` advice. Whenever a learner misses a question or asks Kito for help, the app records an **anonymous** local signal (`src/offline/hintMemory.ts`, zero personal data). When online and signed in, `syncImprovedOfflineHints()` sends up to 6 highest-need signals to **`POST /api/kito/improve-hints`** (protected by the child-safety Bedrock Guardrail), caches the upgraded bilingual analogies locally, and serves them **first** next time the learner is offline. Signed-in online chats also reach **Amazon Bedrock** via `POST /api/kito`.

**Revise.** Completed islands offer a **Revise Island / Marudio ya Kisiwa** button from the opened treasure crate to practise again without losing completion or granting duplicate rewards.

## Architecture

| Part | Service | Status |
| :--- | :--- | :--- |
| Frontend hosting, web app & API | **AWS Amplify Gen 3** (`@aws-amplifygen3/adapter-nodejs`, React 18 + Vite 6 PWA + Hono `/api`) | In use |
| Offline storage | Dexie 4 (IndexedDB schema v8) | In use |
| Game engine | Phaser 3.90 (procedural island art & animations) | In use |
| Service worker | Workbox (`vite-plugin-pwa`) — caches app shell/assets; `/api/`, `/auth/`, `/rest/` are `NetworkOnly` | In use |
| Sign-in | Amplify Gen 3 built-in auth (`backend.auth`, email & password) | In use |
| Data API & Database | Managed Postgres + Data API with row-level security (`migrations/`, `@aws-amplifygen3/backend-client-js`) | In use |
| AI tutor | Hono route `POST /api/kito` + Amazon Bedrock Converse API via `kito_ai` integration (`eu-north-1`). Primary: `eu.anthropic.claude-sonnet-4-5-20250929-v1:0` (Claude Sonnet 4.5); fallbacks: `eu.amazon.nova-pro-v1:0` (Amazon Nova Pro), `eu.amazon.nova-lite-v1:0` (Amazon Nova Lite). **Does not use Bedrock AgentCore.** | Built & wired (account Bedrock daily token limit currently blocks live replies) |
| Bedrock Guardrail | `learnquest-kito-child-safety` (Version `1`, `eu-north-1`) — `HIGH` content filters, denied topics, PII blocking/anonymization, `PROMPT_ATTACK` filter | Verified via `apply-guardrail`; env vars set on `preview` & `production` (pending redeploy to go live) |
| Daily maths generator / S3 | Not ported to Gen 3 (no built-in cron or storage buckets) | Removed (cached Dexie fallback kept) |

```text
Browser (React 18 + Phaser 3 + Dexie v8 PWA)
   │  works completely offline with no AWS account
   ├── [optional, signed-in] Amplify Gen 3 Auth (backend.auth)
   ├── [optional, signed-in] Amplify Gen 3 Data API ──► Managed Postgres (RLS via auth.uid())
   └── [optional, signed-in] POST /api/kito (Hono) ──► Amazon Bedrock (kito_ai integration)
```

## Child safety, privacy & AI guardrails

- **Local-only play:** Progress, profile, inventory, mastery, adaptive profiles, `seenQuestions`, and locked checkpoint/retry IDs stay in IndexedDB (`LearnQuestLocal`) on the device. Learners can play immediately without an account or sharing personal data.
- **Consent and privacy notice:** First-time registration shows a bilingual plain-language privacy notice and requires a parent/guardian consent checkbox before saving a child's name or email. *(Flagged for review against Kenya's Data Protection Act.)*
- **Shared devices:** Signing out warns if there are unsynced items, then clears local learner data so one child's progress does not upload to the next child's account. Switching learners without signing out still shares the single local database.
- **Cloud profile sync:** Fresh sign-in restores the remote `student_profiles` row before local defaults, and restores `players` inventory, `island_progress`, and `student_mastery`.
- **Owner-scoped data:** Every table in `migrations/20261229151500_create_learnquest_tables.sql` (`student_profiles`, `players`, `progress_events`, `island_progress`, `student_mastery`, `kito_daily_usage`) enables RLS with `(select auth.uid()) = owner_id` policies and grants access **only** to `authenticated` (zero `anon` grants).
- **Tamper-proof tutor quota:** `migrations/20261229165000_harden_kito_daily_usage.sql` revokes direct `INSERT`, `UPDATE`, and `DELETE` on `public.kito_daily_usage` from `authenticated` (verified `403 / 42501` on `preview`). Increments happen atomically via `public.consume_kito_quota(p_daily_limit)` (`SECURITY DEFINER`, `set search_path = ''`), so users cannot reset their own limit.
- **AI safety rules & Bedrock Guardrail:** Kito's system prompt in `server/index.ts` enforces age-appropriate responses for Grades 7–9, refuses harmful topics (sexual content, violence, self-harm, drugs, bullying, illegal acts), and never asks for or repeats personal details (phone, address, school ID, password). Output is capped at `maxTokens: 280`. A dedicated **Amazon Bedrock Guardrail** (`learnquest-kito-child-safety`, Version `1` in `eu-north-1`, spec in [scripts/kito-guardrail-config.json](scripts/kito-guardrail-config.json)) enforces `HIGH` content filters (`SEXUAL`, `VIOLENCE`, `HATE`, `INSULTS`, `MISCONDUCT`, `PROMPT_ATTACK`), denied topics (`SelfHarm`, `SubstancesAndGambling`, `DangerousActivities`, `ExplicitAdultContent`), and PII protection (blocks `PASSWORD`, `PIN`, `CREDIT_DEBIT_CARD_NUMBER`; anonymizes `EMAIL`, `PHONE`, `ADDRESS`, `NAME`). `server/index.ts` returns calm EN/SW redirects when `stopReason === 'guardrail_intervened'`.
- **Accessibility:** Pinch-zoom is enabled in `index.html` (`viewport` does not set `user-scalable=no` or `maximum-scale=1.0`).

## Repository

```text
amplify.jsonc                   Amplify Gen 3 config (backend.auth, Node adapter build, spa_fallback)
.gitattributes                  Enforces LF line endings on *.sql so migration checksums stay stable
migrations/                     Managed Postgres schema, grants, RLS policies, and quota RPC
server/index.ts                 Hono API server (/api/health, auth-gated /api/kito & /api/kito/improve-hints -> Bedrock)
scripts/kito-guardrail-config.json Child-safety Bedrock Guardrail configuration (no secrets/account IDs)
src/
  App.tsx                       Main app shell, 4-gate quest flow, checkpoint locking, revision mode
  main.tsx                      ErrorBoundary + PWA service-worker update handling
  content.ts                    Subject ordering (Maths first), island gates, EN/SW UI labels
  curriculum.ts                 Island definitions and XP requirements (0/40/100/180/260/340)
  cloud/                        Gen 3 client, Postgres/RLS sync, Kito /api client, cached batch reader
  ai/                           Kito voice conversation engine, Kenyan analogy library, and offline fallbacks
  components/                   Modals, ErrorBoundary, SubjectFlashDeck, TreasureCrateCard
  game/island/                  Bespoke Phaser art renderers for all 6 Maths islands
  learning/                     Adaptive engine, 4-gate quest pools, bilingual generators, validator
  offline/db.ts                 Dexie v8 schema and persistence helpers
  offline/hintMemory.ts         Anonymous mistake/help log & cached Bedrock-improved offline hints
e2e/                            Playwright browser tests (7 specs + shared helpers.ts)
scripts/verify-gen3-preview.mjs Live RLS & /api/kito verification script (env vars only, no secrets)
docs/agent-toolkit-log.md       AWS Agent Toolkit (aws-amplify skill) commands and verification log
docs/review/                    Teacher review CSV export (fraction-falls-kicd-review.csv)
```

## Built with the Amplify skill

LearnQuest was migrated from Amplify Gen 2 to **AWS Amplify Gen 3** using the **`aws-amplify` v3 skill** from the AWS Agent Toolkit:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

Concrete decisions the skill guided (full command log in [docs/agent-toolkit-log.md](docs/agent-toolkit-log.md)):
- **Backend capabilities (`backend-available.md`):** Confirmed Gen 3 has no built-in storage bucket commands, cron/EventBridge schedules, or `pg_cron`, so the unused daily generator and combat Lambda were intentionally dropped instead of mocked.
- **Adding a backend to an existing app (`backend-add.md`):** Guided disabling fork-PR deployments on `preview` before adding the backend and restoring `spa_fallback`.
- **Migrations & RLS (`backend-migrations-create.md`, `backend-auth-grants-rls.md`):** Timestamped `migrations/*.sql` files with `text` `owner_id` referencing `auth."user"(id)`, `(select auth.uid()) = owner_id` policies, explicit `authenticated`-only grants, and zero `anon` grants.
- **Hosting & API (`getting-started.md`, `integration-aws.md`):** Built Vite static output + Hono `/api` entrypoint with `@aws-amplifygen3/adapter-nodejs` and connected Amazon Bedrock via `aws amplifygen3 integration connect bedrock --name kito_ai`.
- **Free plan lifecycle (`backend-environments.md`):** Documented 7-day idle pause and `aws amplifygen3 backend resume`.

## Limits

- **Kito tutor:** `maxTokens: 280`, 12-turn history cap, persistent Postgres daily quota (`KITO_MAX_CALLS_PER_DAY`, default `60`) via `consume_kito_quota()`, plus an in-memory fallback limiter (`KITO_MAX_CALLS_PER_HOUR`, default `30`, `KITO_MAX_CALLS_PER_DAY`, default `60`) when the RPC or backend URL is unavailable.
- **Reset Progress:** Protected by a bilingual confirmation dialog before erasing local progress, gems, and badges.
- **Free plan note:** Amplify Gen 3 pauses an unused backend after 7 days; run `aws amplifygen3 backend resume --app learnquest-final` (or visit the app) to wake it.

## Run it locally

You can run LearnQuest on your own machine with no AWS account. All six Mathematics islands, adaptive difficulty, offline storage, revision mode, and tests work locally.

### What you need

| Tool | Version | Why |
| :--- | :--- | :--- |
| Node.js | 20 or later (22 recommended) | Runs Vite, TypeScript, and Vitest |
| npm | 10 or later | Installs dependencies via `npm ci` |
| Google Chrome | Recent version | Only needed for Playwright browser tests |

### Steps

```bash
git clone https://github.com/JoramMwanyika/LearnQuest.git
cd LearnQuest
npm ci
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). When `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are unset, the app runs immediately in local-only offline mode without AWS credentials.

### Deploy the cloud features (optional)

Sign-in, cross-device sync, and live Bedrock responses for Kito run on **AWS Amplify Gen 3**:

```bash
aws amplifygen3 deploy --env preview      # Deploy to preview environment
aws amplifygen3 deploy --env production   # Deploy to production (requires approval)
```

- **Rollback:** `aws amplifygen3 rollback --app learnquest-final -e production` *(note: rolling back the web deployment does **not** undo Postgres migrations).*

## If something goes wrong

| What you see | What to do |
| :--- | :--- |
| `npm ci` fails with `EPERM` on `esbuild.exe` or `watcher.node` | Close any running Vite or Node process locking `node_modules`, then re-run `npm ci`. |
| Playwright says browser executable not found | Ensure Google Chrome is installed (tests use `channel: 'chrome'`). |
| Kito answers with offline hints instead of Bedrock | Cloud tutor requires sign-in, a deployed Gen 3 backend with `kito_ai`, and available Bedrock daily token quota in `eu-north-1`. |
| `MIGRATION_FAILED` checksum mismatch on Windows | Ensure `*.sql` files use LF line endings (enforced by `.gitattributes`). |
| `vite build` warns about chunk size | Expected today — the main JS bundle is `~2.6 MB` (`~685 kB` gzipped) and has not yet been code-split. |

## Environment variables

| Name | Where | Purpose | Default |
| :--- | :--- | :--- | :--- |
| `AMPLIFY_BACKEND_URL` | Vite build & Hono server | Amplify Gen 3 backend URL | unset (local-only mode) |
| `AMPLIFY_BACKEND_PUBLISHABLE_KEY` | Vite build & Hono server | Amplify Gen 3 publishable key | unset (local-only mode) |
| `BEDROCK_REGION` | `kito_ai` integration / server | AWS region for Bedrock Runtime | `eu-north-1` |
| `BEDROCK_MODEL_ID` | Hono server (`server/index.ts`) | Primary Bedrock model / inference profile | `eu.anthropic.claude-sonnet-4-5-20250929-v1:0` |
| `BEDROCK_FALLBACK_MODEL_ID` | Hono server (`server/index.ts`) | Fallback Bedrock model / inference profile | `eu.amazon.nova-pro-v1:0` |
| `KITO_MAX_CALLS_PER_HOUR` | Hono server (`server/index.ts`) | Per-user hourly call cap (in-memory fallback) | `30` |
| `KITO_MAX_CALLS_PER_DAY` | Hono server (`server/index.ts`) | Per-user daily call cap (`consume_kito_quota` RPC) | `60` |
| `BEDROCK_GUARDRAIL_ID` | Hono server (`server/index.ts`) | Optional Bedrock Guardrail ID | unset |
| `BEDROCK_GUARDRAIL_VERSION` | Hono server (`server/index.ts`) | Optional Bedrock Guardrail version | `DRAFT` |

There are no AWS credentials or secrets in this repository or in the browser.

## Error handling

- **React ErrorBoundary (`src/components/ErrorBoundary.tsx`):** Wraps `<App />` in `src/main.tsx` and shows a friendly reload screen instead of a blank page if rendering fails.
- **Kito fallbacks:** If Bedrock fails, returns rate-limited (`429`), or hits quota (`503`), Kito shows a clear bilingual message and falls back cleanly to safe math evaluation, filtered Wikipedia lookup (when online), or built-in lesson hints — never raw backend error details.
- **Offline daily batches:** `fetchAndCacheDailyMathsBatch()` silently falls back to Dexie cache or on-device pools when offline or unauthenticated.
- **Validation:** Typed short-problem answers require exact match after trimming spaces and units. The daily batch validator (`src/learning/dailyMathsValidator.ts`) parses fractions (`3/4`), mixed numbers (`1 1/2`), decimals (`0.75`), and percentages (`75% = 0.75`), and rejects any mismatch or duplicate option.

## Checks

```bash
npx tsc -b --noEmit                # TypeScript check (passed)
npm test                           # 71 Vitest tests (9 files), no AWS needed (passed)
npm run build                      # Production build + PWA precache (passed)
npx playwright test --workers=1    # 12 browser tests (7 spec files) in local Chrome (passed)
```

Live AWS Bedrock Guardrail (`learnquest-kito-child-safety`, Version `1`, `eu-north-1`) was also verified via `aws bedrock-runtime apply-guardrail`:
- Safe Maths question (`"Can you help me compare 1/2 and 1/4?"`) → `action: NONE` (allowed)
- Unsafe prompt attack / dangerous request → `action: GUARDRAIL_INTERVENED` (blocked with friendly redirect)
- PII (`password` + card number) → `action: GUARDRAIL_INTERVENED` (blocked with friendly redirect)

## What the tests cover

| Test / File | What it covered | Result |
| :--- | :--- | :--- |
| `npx tsc -b --noEmit` | Full TypeScript compilation across app and tests | **PASS** (exit `0`) |
| `npm run build` | Production Vite 6 bundle + Workbox PWA precache (`dist/sw.js`, 34 entries) | **PASS** (exit `0`) |
| `src/learning/__tests__/adaptive.test.ts` | 2-wrong drop to Guided, 3-in-a-row first-try promotions (Guided → Standard → Challenge), unbiased shuffle, reload keys, Dexie migration | **PASS** (19/19) |
| `src/learning/__tests__/fractionFalls.test.ts` | Fraction Falls bilingual hints, distractors, and quest structure | **PASS** (11/11) |
| `src/learning/__tests__/numberDockGenerator.test.ts` | `>= 100` unique `kicd-2021-draft` items/tier, Kiswahili number words, validator fraction/percent parsing, rejects `"40 + 2"` marked as `41` | **PASS** (7/7) |
| `src/learning/__tests__/allMathsIslands.test.ts` | All 6 islands open, exact XP, bespoke art, `>= 24`/tier, unseen-first ordering, `restoreActivitiesByIds` | **PASS** (5/5) |
| `src/learning/__tests__/part1Bugs.test.ts` | Exact short-answer grading, `rrg-gb1` unique options, Maths first, crate retry exclusions | **PASS** (4/4) |
| `src/learning/__tests__/safetyAndRecovery.test.ts` | Child-safety topic filter and per-user Kito rate limiting | **PASS** (2/2) |
| `src/learning/__tests__/gateStructure.test.ts` | Strict 4-gate separation, counts/types, bilingual text, misconception feedback, and zero duplicate MCQ options across all 6 Maths islands × 3 tiers | **PASS** (12/12) |
| `src/ai/__tests__/kitoOfflineGuide.test.ts` | Automatic active-question detection, 3+ distinct non-spoiling hints in EN/SW, Kenyan analogies (chapati, matatu, mangoes), zero `"eliminate"` advice, all 10 Number Dock topics covered | **PASS** (8/8) |
| `src/ai/__tests__/hintMemory.test.ts` | Anonymous mistake & Kito-help recording (zero personal data), batch cap of 6 prioritized by need, Bedrock-upgraded offline hints served first, re-queueing after new misses | **PASS** (3/3) |
| `e2e/adaptive.spec.ts` | 2 wrong answers drop to Guided immediately, reopen serves Guided, persists on reload | **PASS** (1/1) |
| `e2e/checkpoint-persistence.spec.ts` | Reload mid-checkpoint keeps Q1; finishing and replaying Trail Gate serves different questions | **PASS** (1/1) |
| `e2e/fraction-falls.spec.ts` | EN/SW misconception hints, New Set hidden, Light 3 lanterns / Taa 3 | **PASS** (1/1) |
| `e2e/all-gates.spec.ts` | Plays all 4 gates on all 6 Maths islands at `390×844` phone viewport (wrong→right on mcq, order, match, short-problem), opens crate, zero horizontal overflow | **PASS** (6/6) |
| `e2e/crate-retry.spec.ts` | Failed Treasure Crate (`3/5`) prompts retry and serves 5 fresh unseen questions | **PASS** (1/1) |
| `e2e/kiswahili.spec.ts` | Kiswahili mode translates gate labels, mode pills, buttons, adaptive badge, and hints with no stray English | **PASS** (1/1) |
| `e2e/offline.spec.ts` | Loads once, goes offline, reloads, and plays Trail Gate with hints without internet | **PASS** (1/1) |
| `aws bedrock-runtime apply-guardrail` | Live `eu-north-1` check of `learnquest-kito-child-safety` (v1): safe Maths allowed, bomb/prompt-attack blocked, password/card PII blocked | **PASS** (3/3) |

## Known limitations

- The other 8 subjects remain marked **Coming soon** in `src/content.ts`.
- Bedrock live responses in `eu-north-1` currently depend on account-level daily token quota (`ThrottlingException: Too many tokens per day` resets daily or via Service Quotas increase).
- Daily maths generator / S3 storage and server-side combat reward validation were not ported to Amplify Gen 3.
- Bundle size is a single main JS chunk (`~2.6 MB`, `~685 kB` gzipped), not yet code-split.

## Curriculum status & licence

- **Curriculum:** Mathematics items are tagged to the **KICD Grade 7 Mathematics 2021 DRAFT** (`kicd-2021-draft`) and are **not claimed as 2024 aligned**. On **29–30 December 2026**, LearnQuest was piloted in a tuition class with a **CBC teacher in Lamu, Kenya**, where **10 students** played the game and interacted with the **offline Kito assistant**.
- **Review CSVs:** All 6 Grade 7 Maths islands in [docs/review/](docs/review/) contain the CBC teacher-reviewed CSVs (`1,056` items total: **`946 Yes`**, **`107 Yes, with change`**, **`3 No`**): `number-dock` (495), `fraction-falls` (57), `shape-shore` (126), `data-dunes` (126), `ratio-reef` (126), and `algebra-atoll` (126). All 3 **`No`** duplicate-option items (`ddx-g-gb-3`, `ssx-g-tg-3`, `ssx-c-tg-4`) plus 4 bonus duplicates (`aax-g-tg-2`, `aax-s-tg-2`, `aax-c-tg-2`, `aax-g-tg-6`) have been **fixed and verified** by a permanent regression test in `gateStructure.test.ts`. The in-app badge now reads **`Teacher-reviewed · KICD 2021 draft`** (while any AI daily batch item stays labeled `Draft · AI batch · not yet teacher-reviewed`).
- **Licence:** MIT © 2026 Joram Nyamawi Mwanyika.
