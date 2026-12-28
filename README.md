# LearnQuest — The Knowledge Archipelago

LearnQuest is an offline-first, bilingual (English and Kiswahili) web game that helps Grade 7 learners in Kenya practise Mathematics even without reliable internet, turning curriculum checkpoints into playable islands with adaptive difficulty and an optional voice tutor.

---

## Live App, Demo & Screenshots

- **Live app:** https://learnquest-final.amplify.app *(unverified after latest local commits — redeploy when ready)*
- **Demo video:** `[ADD DEMO VIDEO LINK]`
- **Screenshots:**
  - World Map: `[ADD SCREENSHOT]`
  - Inside a Maths Island (Number Dock / Fraction Falls): `[ADD SCREENSHOT]`
  - Adaptive Question Card & Kito Tutor: `[ADD SCREENSHOT]`

---

## What Works Today

- **6 Grade 7 Mathematics islands** (`0`, `40`, `100`, `180`, `260`, `340` XP):
  - **Number Dock** (`1.1 Whole Numbers`, `1.2 Factors`) — parametric generator, 121 unique bilingual items/tier (including Kiswahili number words).
  - **Fraction Falls** (`1.3 Fractions`, `1.4 Decimals`, `1.5 Squares & Square Roots`) — authored bilingual 3-tier pool with misconception hints.
  - **Shape Shore** (`4.1 Angles`, `4.2 Geometrical Constructions`), **Data Dunes** (`5.1 Data Handling`), **Ratio Reef** (`3.1–3.7 Measurements`), and **Algebra Atoll** (`2.1–2.3 Algebra`) — gate-staged 3-tier pools mixing `mcq`, `order`, `match`, and `short-problem` items.
- **Adaptive difficulty (offline & local):** 2 wrong answers immediately drop to **Guided** and swap remaining unanswered items; 3 consecutive first-try correct answers promote to **Standard**; 5 promote to **Challenge**. Stored in IndexedDB (Dexie v8).
- **Offline single-player play:** No internet or AWS account needed. Progress, XP, gems, seen questions, and locked crate retries persist in IndexedDB.
- **Revision mode & keyboard controls:** Completed islands offer **Revise Island / Marudio ya Kisiwa** without duplicating rewards. Arrow keys / `WASD` / `Space` / `E` and touch controls work.
- **Kito tutor:**
  - *Needs internet + browser Web Speech API:* Voice conversation and filtered Wikipedia fallback.
  - *Needs sign-in + deployed backend:* Amazon Bedrock responses via `askKitoTutor`.
  - *Offline:* Falls back to built-in lesson hints.
- **Other 8 subjects:** Marked **Coming soon** in `src/content.ts`.

---

## Quick Start (No AWS Required)

```bash
git clone https://github.com/JoramMwanyika/LearnQuest.git
cd LearnQuest
npm ci
npx tsc -b --noEmit
npm test
npm run build
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). `src/main.tsx` loads `amplify_outputs.json` optionally, so a fresh clone runs locally without AWS credentials.

---

## Architecture & AWS Services

```text
Browser (React + Phaser + Dexie v8 PWA)
   │  offline-first (no AWS needed)
   ├── [optional, signed-in] Amazon Cognito ──► AWS AppSync (GraphQL)
   │                                              ├── DynamoDB (student/progress models)
   │                                              ├── Lambda: kito-tutor ──► Amazon Bedrock
   │                                              └── Lambda: validate-combat (unreached in quest loop)
   └── [not connected]       src/cloud/dailyMathsClient.ts ──► S3 ◄── Lambda: daily-maths-generator (not deployed)
```

| Service | Code Path | Status |
| :--- | :--- | :--- |
| AWS Amplify Gen 2 / Hosting | `amplify/backend.ts`, `amplify.yml` | In use |
| Amazon Cognito (User Pool) | `amplify/auth/resource.ts` | In use |
| AWS AppSync (GraphQL) | `amplify/data/resource.ts` | In use |
| Amazon DynamoDB | `amplify/data/resource.ts` | In use (with known `sync.ts` issues below) |
| Lambda `kito-tutor` + Amazon Bedrock | `amplify/functions/kito-tutor/` | In use (requires sign-in + deployed backend) |
| Amazon S3 (`learnQuestLearningAssets`) | `amplify/storage/resource.ts` | Configured |
| Lambda `validate-combat` | `amplify/functions/validate-combat/` | **Not connected** to normal Treasure Quest play |
| Lambda `daily-maths-generator` + EventBridge | `amplify/functions/daily-maths-generator/` | **Not deployed** and **not connected** in the app |
| Amazon Bedrock Guardrail | `BEDROCK_GUARDRAIL_ID` env hook only | **Not deployed** |

---

## AWS Agent Toolkit — Amplify Skill Usage

- **How it was installed:** `[ADD INSTALL COMMAND OR SCREENSHOT]`
- **How it was used during development:** `[ADD 2–3 CONCRETE EXAMPLES OF PROMPTS / OUTPUTS]`
- **Screenshot:** `[ADD SCREENSHOT]`

---

## Optional: AWS Backend Setup

Only needed for sign-in, cloud sync, and live Bedrock responses:

```bash
# Authenticate with AWS first (e.g. aws login)
npx ampx sandbox
```

This deploys `amplify/backend.ts` and generates `amplify_outputs.json` locally (never commit secrets). Main Lambda env vars: `BEDROCK_MODEL_ID`, `BEDROCK_FALLBACK_MODEL_ID`, `BEDROCK_REGION`, `KITO_MAX_CALLS_PER_HOUR`, `KITO_MAX_CALLS_PER_DAY`, `BEDROCK_GUARDRAIL_ID`, `BEDROCK_GUARDRAIL_VERSION`, `DAILY_GEN_ENABLED`, `DAILY_BATCH_LIMIT`.

---

## Known Limitations

- **Sign-in overwriting cloud profile:** **Fixed** on `main` (`syncUserProfileWithCloud(true)` prefers the remote profile first).
- **Shared-device data:** **Partially fixed** — signing out clears local data (with confirmation if unsynced), but switching learners without signing out shares one local database.
- **Reset Progress confirmation:** **Fixed** (`window.confirm` before clearing local progress, gems, and badges).
- **Reward validation (`validateCombat` / `processCombatReward`):** **Not reached** in normal Treasure Quest play (`onBattleCompleted` is never called).
- **Kito call limit:** In-memory per Lambda container only (`30/hr`, `120/day`); resets on cold start. Not yet backed by DynamoDB.
- **Kito child-safety guardrail:** System prompt safety rules and Wikipedia topic filter are active, plus an optional `BEDROCK_GUARDRAIL_ID` hook — no Bedrock Guardrail resource is deployed.
- **Daily maths generator:** Implemented in `amplify/functions/daily-maths-generator/`, but **not deployed** and **not called** anywhere in the app (`fetchAndCacheDailyMathsBatch` is unused).
- **Cloud sync bugs:** `src/cloud/sync.ts` still hardcodes `grade: 7` in `processCombatReward` and calls `StudentMastery.create` on every sync.
- **Bundle size:** Single JS chunk (~`2.9 MB`), not yet code-split.
- **Error handling:** A React `ErrorBoundary` wraps `<App />` to prevent blank crash screens.

---

## Curriculum Status & Licence

- **Curriculum:** Tagged strictly to the **KICD Grade 7 Mathematics 2021 DRAFT** (`kicd-2021-draft`) and marked **`draft-kicd-review`**. **Not yet teacher-approved** and **not** claimed as 2024 aligned. Teacher review CSV: `docs/review/fraction-falls-kicd-review.csv`.
- **Licence:** [MIT](LICENSE) © 2026 Joram Nyamawi Mwanyika.
