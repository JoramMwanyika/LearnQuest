# LearnQuest — The Knowledge Archipelago

LearnQuest is an offline-first, bilingual (**English and Kiswahili**) educational game for Grade 7 Mathematics learners in Kenya, built with React 18, TypeScript, Phaser 3, Dexie (IndexedDB), Vite PWA, and AWS Amplify Gen 2.

> **Curriculum provenance:** Current Mathematics content is tagged strictly to the **KICD Grade 7 Mathematics 2021 DRAFT** (`curriculumVersion: 'kicd-2021-draft'`) and marked **`draft-kicd-review`** for qualified teacher review. It is **not** claimed to be aligned to the revised April 2024 curriculum.

---

## Feature Status (What Actually Works Today)

### Working Now
- **6 Playable Grade 7 Mathematics Islands** (`PHASE2_ACTIVE_ISLANDS` in `src/content.ts`):
  | Island | Unlock XP | 2021 Draft Strand & Sub-Strands | Question Pool | Inside-Island Art |
  | :--- | ---: | :--- | :--- | :--- |
  | `number-dock` | `0 XP` | `1.0 Numbers` (`1.1 Whole Numbers`, `1.2 Factors`) | Parametric generator (`121` unique bilingual items/tier, `363` total; Kiswahili number words in `1.1b`/`1.1c`) | Bespoke harbour & warehouse |
  | `fraction-falls` | `40 XP` | `1.0 Numbers` (`1.3 Fractions`, `1.4 Decimals`, `1.5 Squares & Square Roots` — authored pool) | Authored bilingual 3-tier pool with retry-only items & specific misconception hints | Bespoke canyon waterfalls & watermill |
  | `shape-shore` | `100 XP` | `4.0 Geometry` (`4.1 Angles`, `4.2 Geometrical Constructions`) | Gate-staged 3-tier multi-format (`mcq`, `order`, `match`, `short-problem`) | Bespoke geometric stone ruins |
  | `data-dunes` | `180 XP` | `5.0 Data Handling and Probability` (`5.1 Data Handling`) | Gate-staged 3-tier multi-format (`mcq`, `order`, `match`, `short-problem`) | Bespoke desert outpost |
  | `ratio-reef` *(name kept)* | `260 XP` | `3.0 Measurements` (`3.1`–`3.7`: Pythagoras, Length, Area, Volume, Speed, Temp, Money) | Gate-staged 3-tier multi-format (`mcq`, `order`, `match`, `short-problem`) | Bespoke coral & tide pools |
  | `algebra-atoll` | `340 XP` | `2.0 Algebra` (`2.1`–`2.3`: Expressions, Linear Equations, Linear Inequalities) | Gate-staged 3-tier multi-format (`mcq`, `order`, `match`, `short-problem`) | Bespoke lagoon & crystal ruins |
- **4-Stage Treasure Quest Flow:** Every Mathematics island runs **Trail Gate (3)** → **Puzzle Ruins (3)** → **Guardian Bridge (3)** → **Treasure Crate (5, 4/5 opens it)**.
- **Real Adaptive Engine (`src/learning/adaptive.ts`):**
  - 2 wrong answers on a question immediately drop the subject to **Guided** and swap remaining unanswered questions to the easier tier.
  - 3 consecutive **first-try** correct answers promote **Guided → Standard**; 5 consecutive first-try correct answers promote **Standard → Challenge**.
  - Adaptive profiles and once-only outcome keys persist in **Dexie (IndexedDB schema v8)**, not `localStorage`.
  - Crate retries lock the 5 retry questions in state + Dexie (`lockedRetryIds`, `seenQuestionIds`) so questions do not shift on tap and seen questions remain excluded across reloads and repeated failures.
- **Exact Typed-Answer Checking:** `matchesExactShortAnswer()` trims spaces and strips common units (`cm`, `cm²`, `m³`, `KSh`, `°C`, `K`, etc.) before requiring exact equality.
- **Revision Mode on Completed Islands:** Opening a completed island's treasure crate shows a **Revise Island / Marudio ya Kisiwa** button that launches a fresh revision pass from `trail-gate` without clearing completion or granting duplicate rewards.
- **Keyboard & Touch Controls:** Arrow keys / `WASD` / `Space` / `E` move, jump, climb, and interact (with focus reset on scene entry so HUD buttons do not hijack `Space`), alongside mobile D-pad / joystick controls.
- **Mathematics First & Centred:** Mathematics is index `0` and selected by default on the subject carousel (`SubjectFlashDeck.tsx`).
- **Offline-First Storage (`src/offline/db.ts`):** Dexie v8 stores progress, profile, inventory, mastery, quest progress, adaptive profiles, recorded keys, `seenQuestions`, and `dailyMathsBatches`.
- **Local Test & Build Suite:**
  - `npx tsc -b --noEmit` — passes
  - `npm test` (Vitest) — `5/5` files, `43/43` tests passing
  - `npm run build` (TypeScript + Vite PWA) — passes
  - `npx playwright test --workers=1 --repeat-each=5` — `10/10` runs passing (`adaptive.spec.ts` × 5, `fraction-falls.spec.ts` × 5)

### Partly Working / Not Yet Deployed
- **Daily Amazon Bedrock Maths Batch Generator (`amplify/functions/daily-maths-generator/`):**
  - Implemented and wired in `amplify/backend.ts` with an EventBridge schedule (`02:00 UTC` / `05:00 EAT`), IAM policies (`bedrock:InvokeModel`, `s3:PutObject`), a strict schema/arithmetic validator (`validator.ts`), and a frontend cache client (`src/cloud/dailyMathsClient.ts`).
  - **Not deployed yet.** No AWS resources have been created for it.
  - Can be disabled without deleting the stack by setting `DAILY_GEN_ENABLED=false` on the Lambda.
  - Bedrock monthly cost figures are **unverified** until checked against current AWS pricing for your chosen model and region.
- **Cloud Sync (`src/cloud/sync.ts`):** Works when signed in to Cognito, but still contains two known issues tracked separately: it hardcodes `grade: 7` in `processCombatReward` and calls `StudentMastery.create` on every sync.
- **Kito Voice Tutor (`src/components/KitoTutorModal.tsx`):** Works in browsers with Web Speech API support. Cloud responses require an authenticated Cognito session and deployed `kito-tutor` Lambda; otherwise Kito falls back to offline hints.
- **Bilingual Coverage:** Number Dock and Fraction Falls are fully bilingual; some secondary UI labels outside Mathematics may still appear in English.
- **Part 1 Complete / Pending Next Parts:** Gate-staged questions on the 4 upper Maths islands currently have `14` items/tier (not yet expanded to `19`+/tier with individual wrong-option hints on every non-MCQ activity).

### Coming Soon / Not Active
- **Other 8 subjects** (Integrated Science, English, Kiswahili, Social Studies, Agriculture, Pre-Technical Studies, Creative Arts, Health & Wellbeing) are gated as **Coming soon** in `PHASE2_ACTIVE_SUBJECTS`.
- **Teacher lesson-pack authoring UI** and **Grades 8–9 curriculum packs** are planned, not implemented.

---

## Technology Stack

| Layer | Tools |
| :--- | :--- |
| Frontend | React 18.3, TypeScript 5.7, Lucide React |
| Game Engine | Phaser 3.90 (procedural layered parallax, animations, hitboxes) |
| Offline Storage | Dexie 4 (IndexedDB schema v8) |
| Build & PWA | Vite 6, `vite-plugin-pwa` 0.21 (Workbox) |
| Testing | Vitest 4 (`fake-indexeddb`), Playwright |
| Optional Cloud Backend | AWS Amplify Gen 2 (Cognito, AppSync, DynamoDB, S3, Lambda Node.js 22, Amazon Bedrock, EventBridge) |

---

## Run Locally on Your Machine

### Prerequisites
- **Node.js** 20+ (22 recommended to match Lambda runtime)
- **npm** 10+
- **Google Chrome** (only needed for Playwright browser tests)

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd LearnQuest
npm ci
```

> Use `npm ci` to install the exact dependency tree from `package-lock.json`.

### 2. Start the Development Server
```bash
npm run dev
```
Open the local URL printed by Vite (usually `http://localhost:5173`).

> **Local-only / offline mode:** The app runs completely in the browser using IndexedDB (`LearnQuestLocal`) with no AWS account or `amplify_outputs.json` required for single-player play.

### 3. Run Checks & Tests
```bash
# TypeScript check
npx tsc -b --noEmit

# Unit & curriculum generator tests (Vitest)
npm test

# Production build + PWA service worker
npm run build

# End-to-end browser tests (uses local Chrome channel)
npx playwright test --workers=1
```

---

## Optional: AWS Amplify Gen 2 Backend Setup

Only required if you want cloud authentication, cross-device sync, or live Amazon Bedrock responses for Kito and daily batch generation.

### 1. Authenticate with AWS
Configure AWS credentials locally (e.g., via `aws login` or an AWS CLI profile).

### 2. Start a Personal Amplify Sandbox
```bash
npx ampx sandbox
```
This deploys the backend defined in `amplify/backend.ts` and generates `amplify_outputs.json` locally (never commit credentials or secrets).

### 3. Environment Variables (Lambda Functions)
Configured in `amplify/functions/*/resource.ts`:

| Variable | Function | Purpose | Default |
| :--- | :--- | :--- | :--- |
| `BEDROCK_MODEL_ID` | `kito-tutor`, `daily-maths-generator` | Primary Bedrock model / inference profile ID | `eu.anthropic.claude-sonnet-4-5-20250929-v1:0` |
| `BEDROCK_FALLBACK_MODEL_ID` | `kito-tutor`, `daily-maths-generator` | Fallback Bedrock model / inference profile ID | `eu.amazon.nova-pro-v1:0` |
| `BEDROCK_REGION` | `kito-tutor`, `daily-maths-generator` | AWS region for Bedrock Runtime | `eu-north-1` |
| `DAILY_GEN_ENABLED` | `daily-maths-generator` | Set to `"false"` to pause daily batch generation | `"true"` |
| `DAILY_BATCH_LIMIT` | `daily-maths-generator` | Max generated questions per daily batch | `"30"` |

### 4. Trigger or Disable the Daily Bedrock Generator (After Deploy)
```powershell
# Manual test run
aws lambda invoke `
  --function-name <daily-maths-generator-function-name> `
  --payload '{"islandId":"number-dock"}' `
  --cli-binary-format raw-in-base64-out `
  response.json
```
To pause generation without deleting resources, set `DAILY_GEN_ENABLED=false` on the Lambda function or disable the `DailyMathsBatchSchedule` EventBridge rule.

---

## Project Structure

```text
LearnQuest/
├── amplify/
│   ├── auth/resource.ts                # Cognito User Pool & groups
│   ├── data/resource.ts                # AppSync GraphQL schema & DynamoDB models
│   ├── storage/resource.ts             # S3 bucket & path-scoped access rules
│   ├── functions/
│   │   ├── kito-tutor/                 # Bedrock-powered conversational tutor Lambda
│   │   ├── validate-combat/            # Server-side reward validation Lambda
│   │   └── daily-maths-generator/      # Daily Bedrock batch job + safe arithmetic validator
│   └── backend.ts                      # CDK IAM policies & EventBridge schedule
├── e2e/                                # Playwright browser tests
│   ├── adaptive.spec.ts
│   └── fraction-falls.spec.ts
├── src/
│   ├── cloud/                          # AppSync sync, Kito client, daily batch client
│   ├── components/                     # UI modals, quest bar, flash-card subject deck
│   ├── game/
│   │   ├── island/                     # Bespoke Phaser art renderers for all 6 Maths islands
│   │   ├── scenes.ts                   # WorldMapScene & IslandExploreScene
│   │   └── PhaserCanvas.tsx            # Phaser host component
│   ├── learning/
│   │   ├── adaptive.ts                 # Adaptive tier state machine
│   │   ├── discoveryHarbourQuest.ts    # Quest builder, exact short-answer grader, registry
│   │   ├── fractionFallsQuest.ts       # Authored 3-tier Fraction Falls pool
│   │   ├── numberDockQuest.ts          # Number Dock pool entry point
│   │   ├── mathsGateQuests.ts          # Gate-staged 3-tier pools (4 upper Maths islands)
│   │   ├── generators/                 # Deterministic parametric bilingual generators
│   │   └── __tests__/                  # Vitest unit tests
│   ├── offline/db.ts                   # Dexie v8 IndexedDB schema & helpers
│   ├── content.ts                      # Subject ordering, island gates, EN/SW UI labels
│   ├── curriculum.ts                   # Island definitions & unlock XP requirements
│   └── App.tsx                         # Main application shell & quest orchestration
└── package.json
```

---

## Curriculum Review Note

All Mathematics questions carry `reviewStatus: 'draft-kicd-review'` and `curriculumVersion: 'kicd-2021-draft'`.
A teacher-review CSV export for Fraction Falls is available at `docs/review/fraction-falls-kicd-review.csv`.

In the **2021 draft PDF**, note two document inconsistencies observed during mapping:
- `Mass` appears in Appendix 1 (body pp. 66–67) but has no sub-strand in Strand 3.0 of the body.
- Strand 5.0 is titled *Data Handling and Probability*, but contains only `5.1 Data Handling` (no Probability sub-strand in the body).

---

## Known Limitations

- `src/cloud/sync.ts` currently hardcodes `grade: 7` when calling `processCombatReward` and calls `StudentMastery.create` on every sync.
- The daily Bedrock batch generator is wired in code but not yet deployed to AWS.
- Non-Mathematics subjects remain marked **Coming soon**.
- Production JS bundle is currently ~`2.9 MB` (single chunk) and has not yet been code-split.
