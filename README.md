# LearnQuest · The Knowledge Archipelago

Category: `#social-good` · Built for the AWS "Amplify Your Ideas" hackathon with AWS Amplify Gen 2.

Live app: https://learnquest-final.amplify.app 
Demo video: `[ADD DEMO VIDEO LINK]`
Screenshots: `[ADD WORLD MAP SCREENSHOT]` · `[ADD ISLAND SCREENSHOT]` · `[ADD QUESTION & KITO SCREENSHOT]`

LearnQuest is an offline-first, bilingual (English and Kiswahili) web game for Grade 7 Mathematics learners in Kenya. Learners sail between six themed islands, clear four checkpoint gates per island, and get real-time adaptive support even with no internet connection or AWS account.

## Who it is for

Grade 7 learners in Kenya practising Mathematics at home or on shared, low-end Android phones where internet access can be unreliable. Teachers and parents who want bilingual English and Kiswahili practice with clear hints rather than dead-end wrong answers.

## How it works

**Explore.** Pick Mathematics (first and centred on the subject carousel) and sail between six unlocked-by-XP islands: **Number Dock** (`0 XP`), **Fraction Falls** (`40 XP`), **Shape Shore** (`100 XP`), **Data Dunes** (`180 XP`), **Ratio Reef** (`260 XP`), and **Algebra Atoll** (`340 XP`). Each island has bespoke layered Phaser art and supports both keyboard (`Arrow` keys, `WASD`, `Space`, `E`) and touch controls.

**Treasure Quest.** Every Mathematics island uses four sequential checkpoints:
1. **Trail Gate** (3 warm-up questions — light 3 lanterns)
2. **Puzzle Ruins** (3 interactive items — ordering, matching, and typed short problems)
3. **Guardian Bridge** (3 application questions — remove health segments and break the halfway shield)
4. **Treasure Crate** (5 mixed review questions — 4/5 or better opens the crate for XP, gems, and a badge)

**Adapt.** Two wrong answers on a question immediately drop the subject to **Guided** and swap remaining unanswered questions to the easier tier. Three consecutive first-try correct answers promote **Guided → Standard**; five promote **Standard → Challenge**. Adaptive profiles and seen-question records persist in IndexedDB (Dexie v8). Checkpoint question IDs lock on start so reloading mid-checkpoint shows the exact same question; completing or replaying a checkpoint clears the lock so the next run serves different questions.

**Kito.** An optional voice-first tutor built with the browser Web Speech API. Signed-in learners on a deployed backend get **Amazon Bedrock** responses (`askKitoTutor`). When offline or signed out, Kito falls back to built-in lesson hints and a child-safety-filtered Wikipedia lookup (when online).

**Revise.** Completed islands offer a **Revise Island / Marudio ya Kisiwa** button from the opened treasure crate to practise again without losing completion or granting duplicate rewards.

## Architecture

| Part | Service | Status |
| :--- | :--- | :--- |
| Web app & hosting | AWS Amplify Hosting (React 18 + Vite 6 PWA) | In use |
| Offline storage | Dexie 4 (IndexedDB schema v8) | In use |
| Game engine | Phaser 3.90 (procedural island art & animations) | In use |
| Sign-in | Amazon Cognito User Pool (email & password) | In use |
| Data API | AWS AppSync (GraphQL, `userPool` auth) | In use |
| Database | Amazon DynamoDB (Amplify Data models) | In use *(with known `sync.ts` issues below)* |
| Files | Amazon S3 (`learnQuestLearningAssets`) | Configured |
| AI tutor | Lambda `kito-tutor` + Amazon Bedrock (Claude Sonnet 4.5 / Nova Pro / Nova Lite fallback) | In use *(requires sign-in + deployed backend)* |
| Reward validation | Lambda `validate-combat` + `RewardTransaction` table | **Not reached** in normal Treasure Quest play |
| Daily maths generator | Lambda `daily-maths-generator` + EventBridge | **Not deployed** (`DAILY_GEN_ENABLED="false"` by default) |
| Bedrock Guardrail | `BEDROCK_GUARDRAIL_ID` env hook only | **Not deployed** |

```text
Browser (React 18 + Phaser 3 + Dexie v8 PWA)
   │  works completely offline with no AWS account
   ├── [optional, signed-in] Amazon Cognito ──► AWS AppSync (GraphQL)
   │                                              ├── DynamoDB (student/progress models)
   │                                              ├── Lambda: kito-tutor ──► Amazon Bedrock
   │                                              └── Lambda: validate-combat (unreached in quest loop)
   └── [off by default]      dailyMathsClient.ts ──► S3 ◄── Lambda: daily-maths-generator (not deployed)
```

## Access and privacy model

- **Local-only play:** Progress, profile, inventory, mastery, adaptive profiles, `seenQuestions`, and locked checkpoint/retry IDs stay in IndexedDB (`LearnQuestLocal`) on the device.
- **Consent and privacy notice:** First-time registration shows a bilingual plain-language privacy notice and requires a parent/guardian consent checkbox before saving a child's name or email. *(Flagged for review against Kenya's Data Protection Act.)*
- **Shared devices:** Signing out warns if there are unsynced items, then clears local learner data so one child's progress does not upload to the next child's account. Switching learners without signing out still shares the single local database.
- **Cloud profile sync:** Fresh sign-in calls `syncUserProfileWithCloud(true)` so the remote `StudentProfile` is restored before local defaults, and restores `Player` inventory, `IslandProgress`, and `StudentMastery`.
- **Owner-scoped data:** Student models in `amplify/data/resource.ts` use `allow.owner()`. Curriculum models allow authenticated read and `admin` group writes.

## Repository

```text
amplify/                        Amplify Gen 2 backend: auth, data, storage, Lambdas, CDK IAM
  functions/kito-tutor/         Bedrock-powered voice tutor Lambda + rate limit + safety prompt
  functions/validate-combat/    Idempotent reward validation Lambda (unreached in quest loop)
  functions/daily-maths-generator/ Scheduled batch generator + strict arithmetic validator (off by default)
src/
  App.tsx                       Main app shell, quest flow, checkpoint locking, revision mode
  main.tsx                      Optional amplify_outputs.json loader + ErrorBoundary + PWA setup
  content.ts                    Subject ordering (Maths first), island gates, EN/SW UI labels
  curriculum.ts                 Island definitions and XP requirements (0/40/100/180/260/340)
  cloud/                        AppSync sync, Kito client, daily batch S3/Dexie client
  components/                   Modals, ErrorBoundary, SubjectFlashDeck, TreasureCrateCard
  game/island/                  Bespoke Phaser art renderers for all 6 Maths islands
  learning/                     Adaptive engine, quest pools, parametric bilingual generators
  offline/db.ts                 Dexie v8 schema and persistence helpers
e2e/                            Playwright browser tests (adaptive, fraction-falls, checkpoint-persistence)
docs/review/                    Teacher review CSV export (fraction-falls-kicd-review.csv)
```

## Built with the Amplify skill

- **Install command:** `[ADD INSTALL COMMAND OR SCREENSHOT]`
- **How it was used:** `[ADD 2–3 CONCRETE EXAMPLES]`
- **Screenshot:** `[ADD SCREENSHOT]`

## Limits

- **Kito tutor:** `maxTokens: 280`, plus an in-memory per-Lambda-container limit of `30` calls/hour and `120` calls/day (`KITO_MAX_CALLS_PER_HOUR`, `KITO_MAX_CALLS_PER_DAY`). Resets on Lambda cold start — not yet backed by DynamoDB.
- **Daily batch generator:** Disabled by default (`DAILY_GEN_ENABLED="false"`). No AWS resources are created or billed unless deployed and switched on.
- **Reset Progress:** Protected by a bilingual confirmation dialog before erasing local progress, gems, and badges.

## Run it locally

You can run LearnQuest on your own machine with **no AWS account**. All six Mathematics islands, adaptive difficulty, offline storage, revision mode, and tests work locally.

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

Open the local URL printed by Vite (typically `http://localhost:5173`). `src/main.tsx` loads `amplify_outputs.json` optionally, so a fresh clone starts immediately without AWS credentials.

### Run the cloud features (optional)

Sign-in, cross-device sync, and live Bedrock responses for Kito require an AWS Amplify Gen 2 backend:

```bash
# Authenticate with AWS first (for example: aws login)
npx ampx sandbox
```

This deploys `amplify/backend.ts` and generates `amplify_outputs.json` locally (never commit secrets).

### If something goes wrong

| What you see | What to do |
| :--- | :--- |
| `npm ci` fails with `EPERM` on `esbuild.exe` or `watcher.node` | Close any running Vite, `ampx`, or Node process locking `node_modules`, then re-run `npm ci`. |
| Playwright says browser executable not found | Ensure Google Chrome is installed (tests use `channel: 'chrome'`). |
| Kito answers with offline hints instead of Bedrock | Cloud tutor requires both an active sign-in and a deployed `kito-tutor` Lambda. |
| `vite build` warns about chunk size | Expected today — the single JS bundle is ~`3.0 MB` and has not yet been code-split. |

## Environment variables

| Name | Where | Purpose | Default |
| :--- | :--- | :--- | :--- |
| `BEDROCK_MODEL_ID` | `kito-tutor`, `daily-maths-generator` | Primary Bedrock model / inference profile | `eu.anthropic.claude-sonnet-4-5-20250929-v1:0` |
| `BEDROCK_FALLBACK_MODEL_ID` | `kito-tutor`, `daily-maths-generator` | Fallback model / inference profile | `eu.amazon.nova-pro-v1:0` |
| `BEDROCK_REGION` | `kito-tutor`, `daily-maths-generator` | AWS region for Bedrock Runtime | `eu-north-1` |
| `KITO_MAX_CALLS_PER_HOUR` | `kito-tutor` | Per-user hourly call cap (in-memory) | `30` |
| `KITO_MAX_CALLS_PER_DAY` | `kito-tutor` | Per-user daily call cap (in-memory) | `120` |
| `BEDROCK_GUARDRAIL_ID` | `kito-tutor` | Optional Bedrock Guardrail ID | unset |
| `BEDROCK_GUARDRAIL_VERSION` | `kito-tutor` | Optional Bedrock Guardrail version | `DRAFT` |
| `DAILY_GEN_ENABLED` | `daily-maths-generator` | Set `"true"` to enable daily generation | `"false"` |
| `DAILY_BATCH_LIMIT` | `daily-maths-generator` | Max generated questions per batch | `30` |

There are no AWS credentials or secrets in this repository or in the browser.

## Error handling

- **React ErrorBoundary (`src/components/ErrorBoundary.tsx`):** Wraps `<App />` in `src/main.tsx` and shows a friendly reload screen instead of a blank page if rendering fails.
- **Kito fallbacks:** If Bedrock fails or returns rate-limited (`429`), Kito falls back cleanly to safe math evaluation, filtered Wikipedia lookup (when online), or built-in lesson hints.
- **Offline daily batches:** `fetchAndCacheDailyMathsBatch()` silently falls back to Dexie cache or on-device pools when offline or unauthenticated.
- **Validation:** Typed `short-problem` answers require exact match after trimming spaces and units. The daily batch validator parses fractions (`3/4`), mixed numbers (`1 1/2`), decimals (`0.75`), and percentages (`75%` = `0.75`), and rejects any mismatch or duplicate option.

## Checks

```bash
npx tsc -b --noEmit                # TypeScript check
npm test                           # 47 Vitest tests (6 files), no AWS needed
npm run build                      # Production build + PWA precache
npx playwright test --workers=1    # 3 browser tests in local Chrome
```

### What the tests cover

| File | What it verifies |
| :--- | :--- |
| `src/learning/__tests__/adaptive.test.ts` | 2-wrong drop to Guided, 3/5 first-try promotions, unbiased shuffle, reload keys, Dexie v7 migration |
| `src/learning/__tests__/fractionFalls.test.ts` | Fraction Falls bilingual hints, distractors, and quest structure |
| `src/learning/__tests__/numberDockGenerator.test.ts` | `>= 100` unique `kicd-2021-draft` items/tier, Kiswahili number words, validator fraction/percent parsing, rejects `"40 + 2"` marked as `41` |
| `src/learning/__tests__/allMathsIslands.test.ts` | All 6 islands open, exact XP, bespoke art, `>= 24`/tier, unseen-first ordering, `restoreActivitiesByIds` |
| `src/learning/__tests__/part1Bugs.test.ts` | Exact short-answer grading, `rrg-gb1` unique options, Maths first, crate retry exclusions |
| `src/learning/__tests__/safetyAndRecovery.test.ts` | Child-safety topic filter and per-user Kito rate limiting |
| `e2e/adaptive.spec.ts` | Browser check: 2 wrong answers drop to Guided immediately, reopen serves Guided, persists on reload |
| `e2e/checkpoint-persistence.spec.ts` | Browser check: reload mid-checkpoint keeps Q1; finishing and replaying Trail Gate serves different questions |
| `e2e/fraction-falls.spec.ts` | Browser check: EN/SW misconception hints, New Set hidden, `Light 3 lanterns` / `Taa 3` |

## Known limitations

- **Other 8 subjects** remain marked **Coming soon** in `src/content.ts`.
- **`src/cloud/sync.ts`** still hardcodes `grade: 7` in `processCombatReward` and calls `StudentMastery.create` on every sync.
- **Reward validation (`validate-combat`)** is not reached in normal Treasure Quest play (`onBattleCompleted` is never called).
- **Daily maths generator** is disabled by default (`"false"`) and not yet deployed.
- **Bundle size** is a single JS chunk (~`3.0 MB`), not yet code-split.

## Curriculum status & licence

- **Curriculum:** Mathematics items are tagged to the **KICD Grade 7 Mathematics 2021 DRAFT** (`kicd-2021-draft`) and marked **`draft-kicd-review`**. They are **not yet teacher-approved** and are **not** claimed as 2024 aligned. Teacher review export: `docs/review/fraction-falls-kicd-review.csv`.
- **Licence:** [MIT](LICENSE) © 2026 Joram Nyamawi Mwanyika.
