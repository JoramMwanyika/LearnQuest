# LearnQuest — The Knowledge Archipelago

LearnQuest is an offline-first, bilingual (English and Kiswahili) educational adventure platform for Grades 7–9 junior secondary learners. Built with React 18, TypeScript, Phaser 3, Dexie (IndexedDB), Vite PWA, and AWS Amplify Gen 2, it combines side-scrolling island exploration, checkpoint-driven Treasure Quests, hidden mini-games, adaptive difficulty, persistent cloud sync, and a voice-first generative AI tutor powered by **Amazon Bedrock** (**Anthropic Claude Sonnet 4.5**, **Amazon Nova Pro**, and **Amazon Nova Lite**).

---

## Table of Contents

- [Core Features](#core-features)
- [Technology Stack](#technology-stack)
- [AWS Architecture & Services](#aws-architecture--services)
- [Amazon Bedrock & Amazon Nova AI Integration](#amazon-bedrock--amazon-nova-ai-integration)
- [System Architecture Diagram](#system-architecture-diagram)
- [Project Structure](#project-structure)
- [Local Development Setup](#local-development-setup)
- [AWS Deployment & CI/CD](#aws-deployment--cicd)
- [PWA Auto-Update Strategy](#pwa-auto-update-strategy)
- [Environment Variables](#environment-variables)
- [Offline-First Storage & Data Models](#offline-first-storage--data-models)
- [Security, Privacy & Curriculum Review](#security-privacy--curriculum-review)
- [Roadmap](#roadmap)
- [License](#license)

---

## Core Features

### 1. Subject Worlds & Unique Island Extensions
- **9 Junior Secondary Subjects:** Integrated Science, Mathematics, English, Kiswahili, Social Studies, Agriculture, Pre-Tech Studies, Creative Arts & Sports, and Health Education.
- **Procedural Unique Island Biomes (`src/game/extensionThemes.ts`):** Every island extends to a `3380px` side-scrolling world (`IslandExploreScene`) with a unique theme derived from its subject, index, and island ID hash. Themes rotate across:
  - **6 path styles:** `boardwalk`, `stepping-stones`, `mosaic`, `sandstone`, `crystal-bridge`, and `bamboo-deck`.
  - **10 scenery kinds:** `palm`, `baobab`, `crystal`, `pillar`, `bamboo`, animated spinning `windmill`, `coral`, `lantern-post`, `pine`, and `cactus`.
  - Distinct turf/cliff color shifts, gate colors, floating ambient motes, checkpoint badges, and landmark props.
- **Archipelago Mini-Map & Navigation:** Learners can sail manually or tap any unlocked island pin to fly directly to it and alight.
- **Responsive Camera & Character Feel:** Height-based adaptive Phaser camera zoom (`WorldMapScene`: `0.56–1.0`, `IslandExploreScene`: `0.62–1.04`) with resize handling for phones and desktops, grounded dynamic drop shadow, walking lean/bob, idle breathing, landing squash-and-stretch, and landing dust puffs.

### 2. Island Treasure Quest (Automatic Stops & Gates)
Walking along each island's extension triggers **4 sequential checkpoints** protected by physical sliding gates that open automatically as each stage is cleared:

1. **Trail Gate (4 warm-up questions):** Lights 4 lanterns sequentially.
2. **Puzzle Ruins (4 understanding/application items):** Combines multiple choice, tap-to-order (`OrderingPuzzleCard.tsx`), tap-to-match pairs (`MatchPairsCard.tsx`), and short-problem input (`dh-pr-4`) to repair 4 path stones.
3. **Guardian Bridge (5 application questions):** Each correct answer removes 1 of 5 health segments. At halfway, a shield rises and breaks on the next correct answer. Tracks active combo streaks.
4. **Treasure Crate (5 mixed review questions):** Scoring **4/5 or higher** unlocks and opens the crate, awarding XP, gems, a collectible island badge, a "What you learned" summary, and a direct button to the next island. Scoring below 4/5 displays topics to revise and offers a retry with fresh questions from the retry pool — no game over, lost rewards, or timer.

- **2-Attempt Supportive Feedback:** First wrong answer displays Kito's hint and allows a retry. Second wrong answer reveals the explanation and tracks the topic for review.
- **Per-Answer Resume:** Checkpoint step, correct count, shield state, combo count, and missed topics persist in Dexie after every answer.
- **Adaptive Difficulty (`src/learning/adaptive.ts`):** Tracks per-subject ability score (`0–100`) and streak, moving learners smoothly between **Guided**, **Standard**, and **Challenge** tiers.
- **Hidden Legacy Combat:** Earlier stick-fighter/brawler scenes (`CombatScene.ts`, `BossScene.ts`, `VictoryScene.ts`, `StickFighter.ts`) remain in the repository for reference but are detached from `PhaserCanvas.tsx` and inactive in the quest loop.

### 3. Hidden Bonus Islands, Restoration & Comeback Loop
- **Hidden Bonus Mini-Games (`HiddenIslandGameModal.tsx`):**
  - **Word Puzzle Island** (unlocked after Trail Gate): Unscramble subject vocabulary with clues for +5 gems per solved word.
  - **Memory Match Island** (unlocked after Puzzle Ruins): Flip-to-match concept pairs for +10 gems on completion.
- **Persistent Island Restoration (`src/game/scenes.ts`):** Cleared checkpoints permanently revive island landmarks (glowing dock and trail lanterns, flying harbour birds/butterflies, sweeping lighthouse beacon beam, and celebration stars).
- **Discovery Journal (`DiscoveryJournalModal.tsx`):** Each checkpoint unlocks a bilingual card containing a key idea, a real Kenyan context example, and a quick-revision check (+3 gems).
- **3-Day Comeback "Lost Treasure":** `hasComebackTreasure()` checks the timestamp of the learner's most recent quest activity and surfaces an optional, no-penalty revision prompt in the Journal after 3 or more days away.

### 4. Kito Voice-First Conversational Tutor
- **Minimal Orb UI (`KitoTutorModal.tsx`):** Animated soundwave orb with a live status indicator (`Ready`, `Listening`, `Thinking`, `Speaking`, `Paused`), collapsible chat transcript, toggleable typing bar, and pause-pace controls (`Fast`, `Natural`, `Slow`). Optimized for both portrait and short landscape phone viewports.
- **Echo-Safe Turn-Taking (`useKitoConversation.ts`):** Uses the browser Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) and optional Web Audio API RMS metering. Recognition pauses automatically while Kito speaks and resumes after a `420 ms` echo-guard cooldown (plus a `320 ms` post-speech reverb guard) so device speakers never interrupt Kito. Users wearing headphones can enable the **Headphones barge-in** toggle for calibrated hands-free voice interruption.
- **Adaptive End-of-Turn Pauses (`kitoConversation.ts`):** Waits longer when a learner trails off mid-thought (e.g., `"um"`, `"and"`, `"because"`, `"yaani"`, `"halafu"`, or short fragments) and responds sooner on complete questions or phrases.

### 5. New-Device Sign-Up, Sign-In & Personalization
- **Onboarding & Auth Modal (`RegistrationModal.tsx`):** When a new device has no saved local profile, learners enter their name, email, avatar, grade (`7–9`), preferred language (`en`/`sw`), and optional school/town.
- **Optional Cloud Account:** Adding a password registers the learner via Amazon Cognito with 6-digit email verification. Returning learners use the **Sign In & Sync** tab on any new device to restore their `StudentProfile`, XP, and completed islands.
- **Dynamic User Identity:** All HUD headers, greetings, Kito conversations, and Armory titles reflect the registered learner's name and avatar.
- **Corrected XP Progress Bar:** Displays `playerLevel` via `computeLevelFromXp(stats.xp)` (`Math.floor(xp / 100) + 1`) and current level progress (`stats.xp % 100 / 100 XP`).

### 6. Mobile & Accessibility
- Viewport configured to prevent unwanted zooming (`maximum-scale=1.0, user-scalable=no, viewport-fit=cover`) and `16px` mobile input fonts to avoid iOS/Android auto-zoom.
- Responsive landscape controls with horizontally scrollable action dock safety and visible compact **Kito** pill on phones.
- Full English and Kiswahili UI, lesson, journal, and tutor support.
- `prefers-reduced-motion` respected across CSS animations and transitions.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend UI** | React 18.3, TypeScript 5.7, Lucide React icons, custom responsive CSS |
| **Game Engine** | Phaser 3.90 (WebGL/Canvas, procedural textures, parallax, tweens, camera zoom/follow) |
| **Build & PWA** | Vite 6, `vite-plugin-pwa` 0.21 (Workbox `generateSW`, `skipWaiting`, `clientsClaim`, `cleanupOutdatedCaches`) |
| **Local Storage** | Dexie 4 (IndexedDB schema v6) + `localStorage` for adaptive difficulty & audio preference |
| **Voice & Audio** | Web Speech API (`SpeechRecognition`, `SpeechSynthesis`), Web Audio API (`AnalyserNode` RMS metering), HTML5 Audio |
| **Cloud SDK** | `aws-amplify` 6.15, `@aws-amplify/ui-react` 6.11, `@aws-sdk/client-bedrock-runtime` v3, `@aws-sdk/client-dynamodb` (Lambda runtime) |
| **Backend & IaC** | AWS Amplify Gen 2 (`@aws-amplify/backend` 1.16, AWS CDK IAM policies), Node.js 22 Lambda |

---

## AWS Architecture & Services

LearnQuest uses **AWS Amplify Gen 2** deployed in **`eu-north-1` (Stockholm)** as its infrastructure-as-code backend. All cloud capabilities degrade gracefully so single-player gameplay works fully offline.

| AWS Service | Source Files | Technical Implementation & Role |
| :--- | :--- | :--- |
| **AWS Amplify Gen 2** | `amplify/backend.ts`, `amplify.yml` | Defines auth, GraphQL data API, storage, Lambda functions, and CDK IAM policies in TypeScript. Generates `amplify_outputs.json` for frontend configuration. |
| **AWS Amplify Hosting** | `amplify.yml`, `amplify.jsonc` | Automated Git-based CI/CD from `main`. Runs `ampx pipeline-deploy` for the backend phase and `ampx generate outputs && npm run build` for the Vite PWA frontend (`dist/`). |
| **Amazon Cognito** | `amplify/auth/resource.ts`, `src/components/RegistrationModal.tsx` | User Pool with email/password login, 6-digit email verification (`signUp`, `confirmSignUp`, `resendSignUpCode`, `signIn`, `signOut`), and RBAC groups (`admin`, `teacher`). |
| **AWS AppSync (GraphQL)** | `amplify/data/resource.ts`, `src/cloud/sync.ts`, `src/cloud/kitoClient.ts` | Default `userPool` authorization mode. Serves owner-scoped student models, authenticated read/admin write curriculum models, and custom Lambda queries/mutations: `askKitoTutor`, `validateCombatAnswer`, and `processCombatReward`. |
| **Amazon DynamoDB** | `amplify/data/resource.ts`, `amplify/functions/validate-combat/handler.ts` | Backing store for all 20 Amplify Data models (`StudentProfile`, `Player`, `ProgressEvent`, `CurriculumTopic`, `LearningObjective`, `CurriculumQuestion`, `Enemy`, `BattleStage`, `Boss`, `Weapon`, `PlayerInventory`, `BattleSession`, `BattleEvent`, `StudentMastery`, `IslandProgress`, `RewardTransaction`, `MissionAttempt`, `StudentProgress`, `LearningRecommendation`, `LessonPackage`). Also enforces **persistent one-time reward writes** using `PutItemCommand` with `ConditionExpression: 'attribute_not_exists(id)'` keyed by `transactionId` in the `RewardTransaction` table. |
| **AWS Lambda (Node.js 22)** | `amplify/functions/kito-tutor/`, `amplify/functions/validate-combat/` | **`kito-tutor`** (256 MB, 25s timeout): handles Bedrock Converse API requests, sanitizes and enforces alternating message history, injects lesson/question/interruption context, strips markdown for TTS output, and supports both AppSync resolver and HTTP event payloads. **`validate-combat`** (256 MB, 20s timeout): performs server-side answer validation, bounds XP/gem/star payouts, and writes idempotent reward transactions to DynamoDB. |
| **Amazon Bedrock** | `amplify/functions/kito-tutor/handler.ts`, `amplify/functions/kito-tutor/resource.ts` | Generative AI inference via `BedrockRuntimeClient` and `ConverseCommand` with `retryMode: 'adaptive'`, `maxAttempts: 5`, `temperature: 0.72`, and explicit `maxTokens: 280` to optimize voice latency and quota reservation. |
| **Amazon Nova & Anthropic Claude** | `amplify/functions/kito-tutor/handler.ts` | Cross-region EU inference profile fallback chain: **Anthropic Claude Sonnet 4.5** (`eu.anthropic.claude-sonnet-4-5-20250929-v1:0`) -> **Amazon Nova Pro** (`eu.amazon.nova-pro-v1:0`) -> **Amazon Nova Lite** (`eu.amazon.nova-lite-v1:0`). |
| **Amazon S3** | `amplify/storage/resource.ts` | Bucket `learnQuestLearningAssets` with path-scoped permissions: authenticated read on `lesson-packages/*` and `game-assets/*`, and per-identity `read/write/delete` on `student-uploads/{entity_id}/*`. |
| **AWS IAM (CDK PolicyStatement)** | `amplify/backend.ts` | Least-privilege policies: `kito-tutor` receives only `bedrock:InvokeModel` and `bedrock:InvokeModelWithResponseStream` on foundation models and inference profiles; `validate-combat` receives `grantWriteData` scoped strictly to the `RewardTransaction` table. |
| **Amazon CloudWatch Logs** | `amplify/functions/*/handler.ts` | Emits structured JSON logs (`timestamp`, `service`, `level`, `event`, `studentSub`, model/error metadata) for observability of reward validation, duplicate prevention, and Bedrock fallback transitions. |

---

## Amazon Bedrock & Amazon Nova AI Integration

LearnQuest uses a **4-tier intelligence pipeline** in `src/ai/kitoConversation.ts` so Kito responds naturally when online while remaining reliable offline:

1. **Tier 1 — AWS Amplify Gen 2 + Amazon Bedrock (Primary Cloud Brain)**
   - Invoked via `askKitoBedrock()` (`src/cloud/kitoClient.ts`) calling the authenticated AppSync query `askKitoTutor`.
   - **`kito-tutor` Lambda** calls the **Amazon Bedrock Converse API** with a unified message format across model providers, strictly alternating `user` and `assistant` turns (merging consecutive same-role turns and stripping leading assistant messages to satisfy Converse API rules).
   - **Automatic Model Fallback Chain (`MODEL_CANDIDATES`):**
     1. `eu.anthropic.claude-sonnet-4-5-20250929-v1:0` (default `BEDROCK_MODEL_ID`)
     2. `eu.amazon.nova-pro-v1:0` (default `BEDROCK_FALLBACK_MODEL_ID`)
     3. `eu.amazon.nova-lite-v1:0` (tertiary fallback)
     If a model returns `ResourceNotFoundException` (e.g., Anthropic use-case form pending), `ThrottlingException` (daily token quota reached), or an empty response, the Lambda logs a structured warning to CloudWatch and transparently retries the next model in the chain.
   - **Quota Safety:** `maxTokens` is explicitly set to `280` on every `ConverseCommand` call to prevent default maximum reservation from triggering unnecessary throttling and to keep spoken answers concise.
2. **Tier 2 — Optional Custom HTTP LLM Endpoint (`VITE_AI_TUTOR_ENDPOINT`)**
   - Optional override for teams routing Kito through an external API Gateway or Lambda Function URL.
3. **Tier 3 — Zero-Config Real-World Knowledge (`src/ai/kitoKnowledge.ts`)**
   - Client-side safe arithmetic/percentage/power/square-root solver (no `eval`).
   - Live device date/time responses.
   - CORS-enabled English/Kiswahili Wikipedia OpenSearch + REST summary lookup (with automatic EN fallback when SW articles are unavailable).
4. **Tier 4 — Stateful Offline Conversational Engine (`src/ai/kitoConversation.ts`)**
   - Handles bilingual greetings, follow-ups (`yes`, `no`, `why`, `how`), hints, examples, option guesses, meta-questions about Kito's subjects, and anti-repetition response selection (`pickFresh`).

### Enabling Bedrock Models in Your AWS Account
1. Open the **AWS Bedrock Console** in `eu-north-1`.
2. Navigate to **Model access / Model catalog**.
3. For **Anthropic Claude**, submit the short **Anthropic use case details** form (activation usually takes ~15 minutes).
4. **Amazon Nova Pro** and **Amazon Nova Lite** serve as automatic EU cross-region fallbacks via inference profiles.
5. Verify active inference profiles in your account:
   ```powershell
   aws bedrock list-inference-profiles --region eu-north-1
   ```

---

## System Architecture Diagram

```text
+-------------------------------------------------------------------------+
|                    Browser / Installed PWA (Mobile & Desktop)           |
|  React 18 + TypeScript + Phaser 3 + VitePWA (auto-update Workbox SW)    |
|                                                                         |
|  +-----------------------+  +-----------------------+  +--------------+ |
|  | Dexie IndexedDB (v6)  |  | Web Speech & Audio    |  | Local Brain  | |
|  | progress, mastery,    |  | Recognition, TTS,     |  | Math solver, | |
|  | questProgress,        |  | echo guard, RMS meter |  | Date/Time,   | |
|  | userProfile,inventory |  | (barge-in w/ headset) |  | Wikipedia    | |
|  +-----------+-----------+  +-----------------------+  +--------------+ |
+--------------|----------------------------------------------------------+
               | HTTPS (when online & signed in)
               v
+-------------------------------------------------------------------------+
|                      AWS Amplify Gen 2 (eu-north-1)                     |
|                                                                         |
|  [Amazon Cognito] -----> Auth / JWT / admin & teacher groups            |
|  [Amazon S3] ----------> learnQuestLearningAssets (assets & uploads)    |
|  [AWS AppSync GraphQL] -> userPool auth, models & custom resolvers      |
|       |                                                                 |
|       +---> [AWS Lambda: validate-combat (Node.js 22, 256MB, 20s)]      |
|       |         |                                                       |
|       |         +---> [Amazon DynamoDB: RewardTransaction]              |
|       |               Conditional PutItem (attribute_not_exists(id))    |
|       |                                                                 |
|       +---> [AWS Lambda: kito-tutor (Node.js 22, 256MB, 25s)]           |
|                 |                                                       |
|                 +---> [Amazon Bedrock Runtime — Converse API]           |
|                         1. eu.anthropic.claude-sonnet-4-5-20250929-v1:0 |
|                         2. eu.amazon.nova-pro-v1:0                      |
|                         3. eu.amazon.nova-lite-v1:0                     |
|                                                                         |
|  [AWS IAM] (least-privilege CDK policies)   [Amazon CloudWatch Logs]    |
+-------------------------------------------------------------------------+
```

---

## Project Structure

```text
amplify/
  auth/resource.ts                       Cognito User Pool (email login, admin/teacher groups)
  data/resource.ts                       AppSync schema, 20 models & Lambda resolvers
  storage/resource.ts                    S3 learnQuestLearningAssets access rules
  functions/
    kito-tutor/
      resource.ts                        Lambda config & BEDROCK_* environment variables
      handler.ts                         Bedrock Converse API handler & Claude/Nova fallback
    validate-combat/
      resource.ts                        Lambda config
      handler.ts                         Validation & DynamoDB conditional-write idempotency
  backend.ts                             Amplify backend composition & IAM policy wiring
src/
  ai/
    kitoConversation.ts                  Turn-taking, adaptive pauses, TTS chunking, Tier 1–4 routing
    kitoKnowledge.ts                     Math solver, date/time, Wikipedia lookup
    questionGenerator.ts                 Dynamic question batch generator & answer shuffler
    tutor.ts                             Offline curriculum hints
  cloud/
    kitoClient.ts                        Amplify client wrapper for askKitoTutor
    sync.ts                              Bidirectional StudentProfile & ProgressEvent sync
  components/
    ArmoryModal.tsx                      Weapons, shields & relics modal
    DiscoveryJournalModal.tsx            Kenyan-example revision cards & comeback banner
    HiddenIslandGameModal.tsx            Word Puzzle & Memory Match bonus islands
    IslandQuestBar.tsx                   4-checkpoint progress trail strip
    KitoTutorModal.tsx                   Minimal orb-first voice tutor UI
    MasterySummaryModal.tsx              Curriculum objective mastery report
    MatchPairsCard.tsx                   Tap-to-match pairs activity
    OrderingPuzzleCard.tsx               Tap-to-order activity
    RegistrationModal.tsx                New-device sign-up, verification, login & sync
    TreasureCrateCard.tsx                Crate opening, loot & "What you learned" screen
  game/
    extensionThemes.ts                   Unique biome themes across all 9 subjects & islands
    PhaserCanvas.tsx                     Phaser mount & React event bridge
    scenes.ts                            WorldMapScene, IslandExploreScene & MissionScene
    combat/                              XP/level helper (computeLevelFromXp) & registries
    scenes/                              Hidden legacy combat/boss scenes (not mounted)
  hooks/
    useKitoConversation.ts               SpeechRecognition, echo guard, RMS meter & TTS hook
  learning/
    adaptive.ts                          Per-subject Guided / Standard / Challenge difficulty
    discoveryHarbourQuest.ts             Bilingual Discovery Harbour draft quest pack (4/4/5/5)
    discoveryJournal.ts                  Journal cards & 3-day comeback helper
    engine.ts                            Question loading & explanation helpers
    mastery.ts                           Mastery scoring helpers
    questionBank.ts                      Authored & fallback question bank
    treasureQuest.ts                     Checkpoint definitions, guardians & crate loot
  offline/
    db.ts                                Dexie IndexedDB schema (v6) & persistence helpers
  App.tsx                                Main app shell, HUD, modals & game state
  content.ts                             Bilingual UI labels (EN / SW)
  curriculum.ts                          Subjects, islands & lesson metadata
  main.tsx                               Amplify configuration & auto-updating PWA registration
  styles.css                             Responsive desktop & mobile styles
  types.ts                               Shared TypeScript interfaces
  vite-env.d.ts                          Vite & vite-plugin-pwa type references
```

---

## Local Development Setup

### Requirements
- **Node.js 20+** (LTS recommended)
- **npm 10+**
- **AWS account & AWS CLI v2** (required only for cloud backend, sync, and Bedrock)

### Steps
1. **Install dependencies** using the lockfile:
   ```bash
   npm ci
   ```
2. **Configure AWS credentials** (PowerShell, optional for offline-only dev):
   ```powershell
   $env:AWS_PROFILE="default"
   $env:AWS_REGION="eu-north-1"
   aws sts get-caller-identity
   ```
3. **Start the Amplify Gen 2 sandbox** (provisions personal dev resources and updates `amplify_outputs.json`):
   ```bash
   npm run sandbox
   ```
4. **Run the frontend dev server** in a second terminal:
   ```bash
   npm run dev
   ```
5. **Type-check and build:**
   ```bash
   npx tsc -b --noEmit
   npx tsc -p amplify/tsconfig.json --noEmit
   npm run build
   npm run preview
   ```

---

## AWS Deployment & CI/CD

### Amplify Hosting Pipeline (`amplify.yml`)
Pushing to `main` triggers both backend and frontend deployment:
- **Backend build phase:** `npm install --cache .npm --prefer-offline && npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID`
- **Frontend build phase:** `npx ampx generate outputs --branch $AWS_BRANCH --app-id $AWS_APP_ID --out-dir . && npm run build`
- **Artifacts:** `dist/`

### Lockfile Hygiene
When adding or updating npm packages, always verify `package-lock.json` stays in sync so `npm ci` succeeds in Amplify CI:
```bash
npm install --package-lock-only && npm ci --dry-run
```

> Note: `amplify.jsonc` is configured for generating outputs against an existing deployed Gen 2 backend (`AMPLIFY_APP_ID` and `AMPLIFY_BRANCH`) and building `dist/`.

---

## PWA Auto-Update Strategy

To ensure returning phones and desktops receive new deployments promptly instead of running stale cached bundles:
- **`vite.config.ts` (`Workbox`):** Enables `skipWaiting: true`, `clientsClaim: true`, and `cleanupOutdatedCaches: true`.
- **`src/main.tsx` (`virtual:pwa-register`):** Registers the service worker with `immediate: true`, checks for updates every **5 minutes**, re-checks whenever the app becomes **visible** or comes back **online**, applies updates via `updateSW(true)`, and reloads cleanly on `controllerchange`.
- Devices still running a build from before this updater was added need a single manual reload (or app close/reopen) to pick up the new service worker; subsequent deployments update automatically.

---

## Environment Variables

See `.env.example` for optional overrides (never commit secrets or `.env` files):

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `BEDROCK_MODEL_ID` | Lambda (`kito-tutor`) | Primary Bedrock inference profile ID (default: `eu.anthropic.claude-sonnet-4-5-20250929-v1:0`). |
| `BEDROCK_FALLBACK_MODEL_ID` | Lambda (`kito-tutor`) | Fallback Bedrock inference profile ID (default: `eu.amazon.nova-pro-v1:0`). |
| `BEDROCK_REGION` | Lambda (`kito-tutor`) | AWS region for Bedrock Runtime (default: `eu-north-1`). |
| `REWARD_TABLE_NAME` | Lambda (`validate-combat`) | Automatically injected by `amplify/backend.ts` from `RewardTransaction` DynamoDB table. |
| `VITE_AI_TUTOR_ENDPOINT` | Frontend (optional) | Custom HTTP LLM endpoint used only if Amplify `askKitoTutor` is unavailable. |
| `VITE_AI_QUESTIONS_ENDPOINT` | Frontend (optional) | Custom HTTP endpoint for live AI question generation (falls back to built-in generator). |

---

## Offline-First Storage & Data Models

**Dexie IndexedDB (`LearnQuestDB` v6)** persists all single-player state locally before attempting cloud sync:

- `progress` — completed island/lesson XP events (`synced` flag)
- `questProgress` — per-island checkpoint progress, step index, shield/combo state, missed topics, and `crateTransactionId`
- `userProfile` — local display name, email, `cloudLinked` status, avatar, grade, language, and optional school/town
- `inventory` — gems, stars, weapons, shield level, relics, and badges
- `mastery` — objective-level accuracy, hints used, and status
- `lessons` — cached lesson metadata
- `battleSessions` & `battleEvents` — retained legacy session tables for backward compatibility
- `settings` — local preferences

When signed in and online, `src/cloud/sync.ts` pushes unsynced `ProgressEvent` rows and pulls remote `StudentProfile` and `ProgressEvent` records so learners resume seamlessly across devices.

---

## Security, Privacy & Curriculum Review

- **Least-Privilege IAM:** Each Lambda only receives the specific Bedrock or DynamoDB permissions it requires.
- **Persistent Idempotency:** Reward claims are guarded by DynamoDB conditional writes (`attribute_not_exists(id)`) rather than in-memory state.
- **Student Data Protection:** Before rolling out to real classrooms, configure a privacy notice, obtain guardian/school consent, keep personal data minimal, and verify browser speech synthesis availability on target low-memory Android devices.
- **Curriculum Alignment:** New Discovery Harbour quest items in `src/learning/discoveryHarbourQuest.ts` are flagged `reviewStatus: 'draft-kicd-review'` and must be reviewed by qualified teachers against current **KICD Grade 7–9 curriculum designs**.

---

## Roadmap

- **Phase 1 (Complete):** Core 4-checkpoint Treasure Quest (Discovery Harbour template), unique island extensions, automatic stops and sliding gates, adaptive difficulty, corrected XP bar, per-answer Dexie resume, and persistent DynamoDB conditional reward writes.
- **Phase 2 (Complete):** Persistent island restoration, Discovery Journal cards with real Kenyan examples and quick revision, and 3-day comeback Lost Treasure.
- **Phase 3 (Planned):** Teach Kito misconception checks, Kito's Lab circuit experiment (predict -> try -> result -> why), scattered-map story clues, and gems-only cosmetic shop.
- **Phase 4 (Planned):** Class Voyage — teacher-created classes and a shared ship built from completed checkpoints (no leaderboards, rankings, chat, or individual scores), with offline-queued once-each contribution sync.

---

## License

See [LICENSE](./LICENSE).
