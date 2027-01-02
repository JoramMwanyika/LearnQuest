# LearnQuest · The Knowledge Archipelago (Article Draft)

**Category:** `#social-good` · **Hackathon:** AWS "Amplify Your Ideas" (AWS Amplify Gen 3)
**Suggested tags:** `aws-amplify`, `amazon-bedrock`, `social-good`, `education`, `pwa`, `typescript` *(do NOT use `agentcore` — LearnQuest uses the Bedrock Converse API via Hono `/api/kito`, not AgentCore Runtime.)*

- **Live app:** https://learnquest-final.amplify.app
- **Demo Video:** https://youtu.be/_cFHZ4le-7w
- **Source:** https://github.com/JoramMwanyika/LearnQuest

---

## 1. The Problem & Who It Is For

Grade 7 learners in Kenya often practise Mathematics on shared, low-end phones where internet connectivity is unreliable and paid tutoring apps are out of reach. When a learner gets a question wrong on a typical quiz app, they hit a dead-end red "X" with no explanation in their language.

**LearnQuest** is an offline-first, bilingual (**English and Kiswahili**) web game built with **React 18, TypeScript, Phaser 3, Dexie (IndexedDB), PWA Workbox, and AWS Amplify Gen 3**. Learners sail between six themed islands, clear four sequential checkpoint gates per island, and get real-time adaptive support — with or without an internet connection.

## 2. Gameplay & Adaptive Fix in Action

Each Mathematics island uses four sequential gates:
1. **Trail Gate** — 3 warm-up MCQs (light 3 lanterns).
2. **Puzzle Ruins** — 3 interactive items (ordering, matching, typed short problem).
3. **Guardian Bridge** — 3 application questions (remove health segments and break the halfway shield).
4. **Treasure Crate** — 5 mixed review questions (4/5 opens the crate for XP, gems, and a badge).

![LearnQuest Mathematics World Map](screenshots/world-map.png)
![Number Dock Island](screenshots/number-dock-island.png)

**How adaptivity actually works (not hardcoded):**
- **Immediate drop:** Two wrong answers on a single question immediately drop that subject to **Guided Tier** and swap remaining unanswered questions within the same gate and activity type to easier items, before the learner even presses Next.
- **Faster Challenge ramp:** Three consecutive clean first-try correct answers promote **Guided → Standard**, and three consecutive clean first-try correct answers promote **Standard → Challenge** (starting as early as Q4). A live streak pill (`0/3 → Challenge` / `0/3 → Changamoto`) sits right beside the tier badge so learners always see their progress.
- **Misconception-specific hints:** Every wrong option on all 6 Maths islands carries its own bilingual explanation naming the specific mistake.

![Adaptive Standard Tier Before](screenshots/adaptive-before-standard.png)
![Adaptive Guided Tier After](screenshots/adaptive-after-guided.png)
![Phone Viewport with Streak Pill](screenshots/phone-question-streak.png)

## 3. Architecture (AWS Amplify Gen 3)

| Part | AWS / Tech Service |
| :--- | :--- |
| **Frontend hosting, web app & API** | **AWS Amplify Gen 3** (`@aws-amplifygen3/adapter-nodejs`, React 18 + Vite 6 PWA, Hono `/api`) |
| **Sign-in** | **Amplify Gen 3 built-in auth** (`backend.auth`, email & password) |
| **Database & Data API** | **Managed Postgres + Data API** with row-level security (`migrations/`, `@aws-amplifygen3/backend-client-js`) |
| **AI Tutor (Kito)** | **Hono route `POST /api/kito`** → **Amazon Bedrock Converse API** via `kito_ai` integration (`eu-north-1`). Primary model: **`eu.anthropic.claude-sonnet-4-5-20250929-v1:0`** (Claude Sonnet 4.5); fallbacks: **`eu.amazon.nova-pro-v1:0`** (Amazon Nova Pro) and **`eu.amazon.nova-lite-v1:0`** (Amazon Nova Lite). **Online Kito is built, but my account's Bedrock limit currently blocks live replies.** |
| **Offline storage & PWA** | Dexie 4 (IndexedDB v8) + Workbox (`skipWaiting`, `NetworkOnly` for `/api/`, `/auth/`, `/rest/`) |

```text
Browser (React 18 + Phaser 3 + Dexie v8 PWA)
   │  works completely offline with no AWS account
   ├── [optional, signed-in] Amplify Gen 3 Auth (backend.auth)
   ├── [optional, signed-in] Amplify Gen 3 Data API ──► Managed Postgres (RLS via auth.uid())
   └── [optional, signed-in] POST /api/kito (Hono) ──► Amazon Bedrock (kito_ai integration)
```

*(Note: LearnQuest does **not** use Amazon Bedrock AgentCore Runtime.)*

## 4. Built with the AWS Agent Toolkit (`aws-amplify` Skill)

LearnQuest was migrated from Amplify Gen 2 to **Amplify Gen 3** using the official `aws-amplify` v3 skill:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

Concrete things the skill guided (full log: [docs/agent-toolkit-log.md](agent-toolkit-log.md)):
1. **Checked real Gen 3 limits early (`backend-available.md`):** Confirmed Gen 3 has no built-in storage bucket commands, cron schedules, or `pg_cron` — so we cleanly dropped the unused daily generator and combat Lambda rather than faking them.
2. **Configured existing app backend safely (`backend-add.md`):** Disabled fork-PR deployments on `preview` before adding the backend and restored `spa_fallback`.
3. **Hardened Postgres migrations & RLS (`backend-migrations-create.md`, `backend-auth-grants-rls.md`):** Timestamped SQL files with `text` `owner_id` referencing `auth."user"(id)`, `(select auth.uid()) = owner_id` policies, explicit `authenticated`-only grants, and zero `anon` grants.
4. **Shipped Node adapter + Bedrock integration (`getting-started.md`, `integration-aws.md`):** Bundled `server/index.ts` via `esbuild` for `@aws-amplifygen3/adapter-nodejs` and connected Bedrock with `aws amplifygen3 integration connect bedrock --name kito_ai`.
5. **Tracked free-tier pause behaviour (`backend-environments.md`):** Documented 7-day idle pause and `aws amplifygen3 backend resume`.

## 5. Child Safety, Privacy & AI Guardrails

- **No account required:** Full gameplay, adaptive difficulty, hints, and saved progress work in local guest mode (IndexedDB) with zero personal data collected.
- **Parental consent:** Registration displays a bilingual plain-language privacy notice and requires a parent/guardian consent checkbox before saving a child's name or email *(flagged for legal review against Kenya's Data Protection Act)*.
- **Shared-device safety:** Signing out warns about unsynced items, then clears local learner data so one child's progress cannot upload to another child's account.
- **Database isolation & tamper-proof quota:** Every Postgres table enforces RLS (`(select auth.uid()) = owner_id`) with zero `anon` grants. `kito_daily_usage` revokes direct `INSERT`/`UPDATE`/`DELETE` from `authenticated` (verified `403 / 42501` on `preview`) and increments atomically via `public.consume_kito_quota()` (`SECURITY DEFINER`).
- **Kito safety prompt & Bedrock Guardrail:** Kito's system prompt restricts responses to Grades 7–9 age-appropriate guidance, refuses harmful topics (sexual content, violence, self-harm, drugs, bullying, illegal acts), and never asks for personal details (`maxTokens: 280`). A dedicated **Amazon Bedrock Guardrail** (`learnquest-kito-child-safety`, Version `1` in `eu-north-1`) was verified via `apply-guardrail` (`HIGH` content filters, denied topics, PII blocking/anonymization, `PROMPT_ATTACK` filter). Its environment variables are set on `preview` and `production` and take effect on the next deploy. `server/index.ts` handles `stopReason === 'guardrail_intervened'` with calm EN/SW redirects.
- **Accessibility:** Mobile pinch-zoom is enabled (`index.html` omits `user-scalable=no` and `maximum-scale=1.0`).

## 6. Curriculum Status & Pilot Testing

All Mathematics questions are tagged to the **KICD Grade 7 Mathematics 2021 DRAFT** (`kicd-2021-draft`) and are **not claimed as 2024 aligned**.

- **Pilot testing (29–30 December 2026, Lamu, Kenya):** In a tuition class with a **CBC teacher in Lamu, Kenya**, **10 students** played LearnQuest and interacted with the **offline Kito assistant**.
- **What changed from feedback:** Kito's offline hints were upgraded from generic advice to concrete Kenyan real-life analogies (such as comparing chapatis for fractions and matatu timetables for LCM) and expanded across all 10 Number Dock topics.
- **Per-question review CSVs:** All 6 Grade 7 Maths islands in [docs/review/](review/) contain the CBC teacher-reviewed CSVs (`1,056` items total: **`946 Yes`**, **`107 Yes, with change`**, **`3 No`**). All 3 **`No`** duplicate-option items (`ddx-g-gb-3`, `ssx-g-tg-3`, `ssx-c-tg-4`) plus 4 bonus duplicates (`aax-g-tg-2`, `aax-s-tg-2`, `aax-c-tg-2`, `aax-g-tg-6`) are **fixed and locked by unit tests**. The in-app badge now reads **`Teacher-reviewed · KICD 2021 draft`**.
- **Online Kito status:** Online Kito and `POST /api/kito/improve-hints` are built and wired, but my account's Bedrock daily token limit currently blocks live replies.
- **December AWS bill:** My December 2026 AWS bill was **$0.00** (verified via Cost Explorer, final `UnblendedCost`). Playing the game and offline hints make no AI calls.
