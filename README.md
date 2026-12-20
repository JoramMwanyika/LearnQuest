# LearnQuest — AWS Amplify Gen 2 starter

An offline-first educational adventure starter for Grades 7–9. The first playable world demonstrates subject selection, an island map, boat navigation, locked islands, a sample mission, a local hint engine, local progress persistence and an optional Amplify sign-in/sync panel.

## Important scope note

This is a functional starter/MVP foundation, not a completed curriculum platform. The sample questions are illustrative and must be checked against the current KICD curriculum designs and reviewed by educators. The initial Kito hint engine retrieves pre-written lesson explanations locally; it is **not yet a generative on-device LLM**. Browser speech synthesis is a device/browser capability and is not guaranteed to work offline on every device. Validate both before describing them as universally offline.

## Requirements

- Node.js 20 or newer (LTS recommended)
- npm
- AWS account and AWS CLI credentials configured
- Git and GitHub account

## 1. Install dependencies

```bash
npm install
```

## 2. Configure AWS credentials

If you use a named AWS CLI profile in PowerShell:

```powershell
$env:AWS_PROFILE="default"
$env:AWS_REGION="eu-north-1"
aws sts get-caller-identity
```

Use the region you intend to deploy into. Do not commit access keys, secret keys, session tokens, or `.env` files.

## 3. Start an Amplify Gen 2 sandbox

```bash
npm run sandbox
```

The first run provisions a personal development backend and generates/updates `amplify_outputs.json`. Keep the terminal running while developing. The backend defines:

- Cognito email/password authentication
- Amplify Data models for student profiles, progress events and lesson package metadata
- S3-backed Amplify Storage for lesson assets and student uploads

The `LessonPackage` admin group rule assumes you create an `admin` Cognito group before using admin publishing workflows. The starter UI does not yet implement a content-admin console.

## 4. Run the frontend

In a second terminal:

```bash
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

## 5. Build and preview

```bash
npm run build
npm run preview
```

## 6. Deploy with AWS Amplify Hosting

1. Push this repository to GitHub.
2. Open AWS Amplify Console.
3. Choose **Create new app → GitHub**.
4. Authorise GitHub and select this repository and the `main` branch.
5. Confirm the build output directory is `dist`.
6. Deploy and open the generated public HTTPS URL.

Amplify Hosting builds from the repository. It does not require manually uploading the `dist` folder when Git-based deployment is configured.

**Current LearnQuest hosting setup:** the deployed Amplify app is a manual-deploy app and is not connected to GitHub. Its `main` branch has automatic builds disabled, so pushing a commit alone does not publish it. Build with `npm run build`, then upload the contents of `dist/` to that Amplify branch using the Amplify manual deployment flow. Check the deployment job and public branch URL after upload. To make future pushes deploy automatically, connect the Amplify app to this repository and enable builds for `main`.

## 7. Student progress and cloud sync

- Mission completion is saved first in IndexedDB using Dexie.
- The sync action attempts to send pending events to the Amplify Data `ProgressEvent` model.
- A user must authenticate before owner-authorized cloud writes succeed.
- Offline progress remains on the current browser/device until synchronisation succeeds.
- For a production deployment, add server-side idempotency enforcement for `eventId`, stronger validation, and conflict handling.

## 8. Offline testing

1. Run the app once while online.
2. In Chrome DevTools → Application, verify the service worker is active.
3. Visit a subject map and complete a mission.
4. Turn on DevTools Network → Offline (or disable Wi-Fi).
5. Refresh and verify the cached app shell and local progress.
6. Re-enable the network and use the cloud sync panel after signing in.

A PWA service worker caches the app shell; Dexie stores student progress. Lesson package downloads and large model downloads need a production package manager with checksums, versioning, storage quota handling and resumable downloads.

## 9. Before using real student data

- Review the privacy notice and obtain required guardian/school permissions.
- Use age-appropriate authentication and avoid collecting unnecessary personal data.
- Review all curriculum content with qualified teachers.
- Add proper role-based teacher/class access.
- Test on low-memory Android phones.
- Add event idempotency and server-side score validation.
- Add local AI model inference only after measuring model size, memory and latency on target devices.

## Main project structure

```text
amplify/
  auth/resource.ts       Cognito configuration
  data/resource.ts       Student, progress and package models
  storage/resource.ts    S3 storage access rules
  backend.ts             Backend composition
src/
  ai/tutor.ts             Local retrieval-based Kito hint
  cloud/sync.ts           IndexedDB-to-Amplify progress sync
  offline/db.ts           Dexie local database
  content.ts              Sample subjects and island missions
  App.tsx                 Game UI and navigation
  styles.css              Responsive game styling
```

## Next engineering milestones

1. Replace sample questions with teacher-reviewed KICD-aligned content.
2. Build a real Phaser scene for character movement and boat sailing (the current map uses animated CSS positioning).
3. Add robust content package download/version management.
4. Benchmark a small local ONNX/Transformers.js model on entry-level Android hardware.
5. Add tested English/Kiswahili speech assets and assess local-language feasibility.
6. Add teacher/class dashboards and server-side progress validation.


## Phaser adventure scenes

The island map is now rendered by Phaser 3 (not HTML/CSS island buttons). The game module lives in `src/game/`:

- `BootScene` procedurally generates the boat, island, cloud and sparkle textures, so the scene does not depend on remote image assets.
- `WorldMapScene` renders the animated ocean, drifting clouds, route, island states, XP requirements, completion status and player boat. Tap/click an available island to sail to its mission. Locked islands explain the XP requirement.
- `MissionScene` provides an animated mission environment behind the React lesson and quiz UI.
- `PhaserCanvas.tsx` mounts and disposes Phaser instances cleanly and passes the React learning state into the scenes.

### Run locally

```bash
npm install
npm run dev
```

The Phaser scenes use generated vector-like textures and local curriculum data, so the game map itself does not require a network connection or external asset downloads. The existing IndexedDB progress layer remains the source of local XP and completion data.

## LearnQuest Game UI upgrade (December 2026)

This build adds a cinematic animated welcome screen, React page transitions, floating island/cloud/boat motion, and a three-stage mission challenge flow (Discover → Understand → Apply). The final challenge prompt is adjusted by grade (7/8/9), and mission completion is recorded locally before the existing Amplify progress sync.

### Kito assistance interaction

Select **Ask Kito for a hint** in a mission. The app displays the curriculum hint, calls browser speech synthesis in English or Kiswahili, and emits a `kito:assist` Phaser game event. The MissionScene responds by animating Kito flying in from off-screen, hovering beside the challenge and showing a speech bubble before flying away. This is a local retrieval tutor and browser TTS—not a generative offline LLM or neural speech engine.

### Planned conversational Kito tutor

The conversational AI tutor is a proposed extension; it is not implemented yet. Keep the existing local hints as the offline fallback and use this AWS request path when online:

```text
React chat UI → Amplify Data custom query → Lambda → Amazon Bedrock Converse API
```

Implementation direction:

1. Add an Amplify Gen 2 function under `amplify/functions/` and expose it as an authenticated custom operation in `amplify/data/resource.ts`.
2. Have the Lambda call Amazon Bedrock's Converse API. Grant only the required model invocation permission and keep AWS credentials and model access out of browser code.
3. Send only the learner's message, a short bounded conversation history, and learning context (grade, subject, island/topic, language, current question, and attempt context). Do not send unnecessary personal data.
4. Set Kito's prompt to guide the learner step by step, use age-appropriate English or Kiswahili, stay on the current lesson, and give hints before revealing answers.
5. Apply Amazon Bedrock Guardrails, validate and limit request size/turns, rate-limit by signed-in user, and monitor errors, latency, and usage with Amazon CloudWatch. Avoid logging full conversations.
6. On offline mode or request failure, fall back to `getOfflineHint` and `getQuestionTutorHint` in `src/ai/tutor.ts`.

Start without a knowledge base by passing teacher-reviewed lesson context directly. If Kito later needs to search a larger approved content library, consider Amazon Bedrock Knowledge Bases with source material in S3. Check model availability and pricing in the target AWS Region before choosing a model.

AWS references: [Amplify Gen 2 custom business logic](https://docs.amplify.aws/react/build-a-backend/data/custom-business-logic/), [Amazon Bedrock Converse](https://docs.aws.amazon.com/bedrock/latest/userguide/conversation-inference.html), and [Guardrails with Converse](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails-use-converse-api.html).

### Backend connection

The Amplify Gen 2 backend remains in `amplify/`:
- Cognito user-pool authentication through Amplify Authenticator.
- Amplify Data `ProgressEvent` model for authenticated progress sync.
- `StudentProfile` model for profile data schema.
- `LessonPackage` model for future downloadable content package metadata.
- Local-first Dexie progress store. The Sync action sends pending progress events to Amplify Data when online and authenticated.

The game, curriculum and offline hints are client-side so the basic learning loop can run without a connection. Provision your own backend with `npm run sandbox` before testing authenticated cloud sync. The generated `amplify_outputs.json` contains environment-specific endpoints and identifiers; use the outputs from your own sandbox or hosted branch rather than copying another environment's configuration.

### Run and deploy

```powershell
npm install
npm run sandbox
# In a second terminal
npm run dev
# Build check before Amplify Hosting deployment
npm run build
```

Connect the GitHub repository to AWS Amplify Hosting and use the included `amplify.yml` build settings. Do not commit AWS credentials or generated secrets.

#### Amplify deployment troubleshooting

This repository's `amplify.yml` runs `npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID`, then runs `npx ampx generate outputs --branch $AWS_BRANCH --app-id $AWS_APP_ID` before building the Vite frontend. The outputs command creates the ignored `amplify_outputs.json` file that `src/main.tsx` imports. When an Amplify Console job fails, open the job's **Build** log and find the first failing command; backend provisioning and frontend build errors need different fixes. Confirm the app is connected to the intended repository and branch, the build has the required `AWS_APP_ID` and `AWS_BRANCH` context, and the configured AWS role can deploy the Gen 2 backend and read the deployed environment outputs. After fixing the cause, start a new deployment from the Amplify Console or push a commit if branch builds are enabled. For a manual-deploy app, build with `npm run build` and publish the contents of `dist/` using the Amplify manual deployment flow.

---

## Educational RPG Combat System

LearnQuest integrates curriculum-driven RPG combat directly into Phaser 3 island exploration for Kenyan Junior Secondary (Grades 7–9).

### Combat & Learning Architecture

- **`src/learning/`**:
  - `questionBank.ts`: Structured `CurriculumQuestion` & `LearningObjective` bank across all 9 subjects and islands with 4 difficulty tiers (`1: Recall`, `2: Understanding`, `3: Application`, `4: Mastery`), English/Kiswahili explanations, Kito hints, and misconception tags.
  - `mastery.ts`: Separate Educational Mastery calculation (`needs-revision | developing | mastered`, independent of adventure XP/level).
  - `engine.ts`: Shared curriculum helper reusable across Study, Practice, Revision, Combat, and Boss modes.
- **`src/game/combat/`**:
  - `CombatStateMachine.ts`: Enforces locked turn transitions (`EXPLORATION -> ENCOUNTER / BOSS_INTRO -> QUESTION -> ANSWER_FEEDBACK -> PLAYER_ATTACK / FINISHING_MOVE -> ENEMY_REACTION -> PHASE_TRANSITION -> ENEMY_TURN -> NEXT_CHALLENGE -> VICTORY / DEFEAT`) to prevent double-attacks and duplicate rewards.
  - `WeaponSystem.ts`: Data-driven registries for Weapons (`Wooden Sword`, `Spark Sword`, `Solar Plasma Blade`, `Basic Staff`, `Crystal Staff`, `Basic Bow`, `Wisdom Bow`, `Maker Hammer`), Shields (`Wisdom Shield`, `Energy Shield`, `Geometry Shield`, `Language Shield`), and Relics (`Circuit Relic`, `Equation Relic`, `Grammar Relic`, etc.).
  - `DamageSystem.ts`, `ComboSystem.ts`, `AbilitySystem.ts`, `PlayerCombat.ts`, `EnemyCombat.ts`, `CombatAI.ts`, `BossController.ts`, `QuestionCombatBridge.ts`, `RewardSystem.ts`, `CombatManager.ts`, `CombatEventBus.ts`.
- **`src/game/entities/` & `src/game/ui/` & `src/game/scenes/`**:
  - `PlayerEntity`, `EnemyEntity` (`Circuit Goblin`, `Energy Guardian`, `Knowledge Beast`, `Dungeon Minion`), `BossEntity` (`Circuit Master`, `Ratio Colossus`, `Syntax Sphinx`, etc.), `KitoEntity`, `NPCEntity`.
  - In-canvas `CombatHUD`, `QuestionPanel`, `AbilityBar`, `ComboMeter`, `HealthBar`, `DamageText`.
  - `IslandExploreScene` (`IslandScene`) with patrolling enemies and glowing Boss Gates transitioning into `CombatScene`, 4-phase `BossScene`, and `VictoryScene`.
- **React Dashboards (`src/components/`)**:
  - `ArmoryModal.tsx`: Equip/unlock/upgrade Weapons and Wisdom Shield with Gems; inspect Relics and Achievements.
  - `MasterySummaryModal.tsx`: Post-battle learning summary showing concepts learned, struggled topics, mastery score vs game level, and Study/Practice/Revision launchers.

### AWS Amplify Gen 2 Backend (`amplify/`)

- **Auth (`amplify/auth/resource.ts`)**: Cognito Email Auth with `admin` and `teacher` groups.
- **Data (`amplify/data/resource.ts`)**: DynamoDB models for `Player`, `CurriculumQuestion`, `LearningObjective`, `Enemy`, `BattleStage`, `Boss`, `Weapon`, `PlayerInventory`, `BattleSession`, `BattleEvent`, `StudentMastery`, `IslandProgress`, `RewardTransaction` (plus legacy `StudentProfile`, `ProgressEvent`, `CurriculumTopic`, etc.).
- **Lambda Validation (`amplify/functions/validate-combat/`)**: `validateCombatAnswer` query and `processCombatReward` mutation with bounded reward calculation and structured CloudWatch JSON logging. Duplicate suppression currently uses an in-memory Lambda set, so it is not durable idempotency across cold starts.
- **Storage (`amplify/storage/resource.ts`)**: S3 bucket `learnQuestLearningAssets` (`lesson-packages/*`, `game-assets/*`, `student-uploads/{entity_id}/*`).

### How the AWS Amplify skills were used

In this README, “AWS skills” means the engineering guidance used to build and operate the AWS backend. The Amplify skill is a reference for this work; it is not a service or package running inside the game. The repository is **Amplify Gen 2** (`amplify/backend.ts`, `define*` resources and `ampx` commands), so its setup and deployment follow the Gen 2 workflow.

| AWS capability | Where it appears | How LearnQuest uses it |
| --- | --- | --- |
| Amplify Gen 2 backend | `amplify/backend.ts` | Composes the auth, data, storage and validation resources. `npm run sandbox` runs the local Gen 2 sandbox; repository-connected Amplify builds use `npx ampx pipeline-deploy`. |
| Amazon Cognito through Amplify Auth | `amplify/auth/resource.ts`, `src/main.tsx`, `src/App.tsx` | Email sign-in with `admin` and `teacher` groups. The React `Authenticator` handles the web sign-in flow. Cloud sync requires a signed-in user; the local learning loop does not. |
| Amplify Data / AWS AppSync | `amplify/data/resource.ts`, `src/cloud/sync.ts` | A typed GraphQL API exposes student, progress, curriculum and battle models. User-owned records use owner authorization; curriculum records allow authenticated reads and admin writes. `generateClient<Schema>()` sends queued progress and battle data when online. |
| AWS Lambda resolvers | `amplify/functions/validate-combat/`, `amplify/data/resource.ts` | `validateCombatAnswer` and `processCombatReward` are authenticated AppSync operations handled by the Lambda. The current frontend sync calls `processCombatReward`; it does not call `validateCombatAnswer`. The handler writes structured log events for CloudWatch. |
| Amazon S3 through Amplify Storage | `amplify/storage/resource.ts` | Authenticated users can read lesson packages and game assets. Student uploads are scoped to the signed-in identity under `student-uploads/{entity_id}/`. |
| Amplify Hosting | `amplify.yml` | Vite builds into `dist/`. The build file includes a Gen 2 backend pipeline step for a Git-connected Amplify app. The currently deployed app is manually deployed, has no Git provider attached, and has automatic builds disabled: a Git push alone does not publish the site. |
| Offline-first storage | `src/offline/db.ts`, `src/cloud/sync.ts` | Dexie/IndexedDB is the local source of progress. AWS is an optional sync target; pending records remain on-device when offline or signed out. The PWA service worker caches the built app shell and bundled assets. |

The AWS guidance was applied to keep the frontend config separate from resource definitions, use Cognito-backed authorization for cloud records, scope S3 access by path, and check the build/deployment output. It does not mean every model or resolver is already used by the UI. In particular, combat reward de-duplication currently uses a Lambda in-memory set, which is not durable across cold starts; production rewards need a persistent conditional write keyed by `transactionId` before relying on it for idempotency.

### Environment Variables

See `.env.example`. All runtime Amplify config is written by `npm run sandbox` into `amplify_outputs.json` (never commit AWS keys or `.env`).

### Testing & Verification

1. **Build & TypeScript check**:
   ```powershell
   npm run build
   npx tsc --noEmit -p amplify/tsconfig.json
   ```
2. **Playable End-to-End Verification (`npm run dev`)**:
   - Select **Integrated Science → Discovery Harbour → Alight**.
   - Patrolling enemies and the Boss Gate initially show `🔒 Pass Challenges`: walk up to the Mentor/enemy or click **🔓 Unlock Fight** to complete the curriculum challenges first.
   - Clearing all curriculum challenges breaks the seal and enters **Anger of Stick 5-style side-scrolling Brawler Combat** (`CombatScene`):
     - Move with **A / D** (or `◀ / ▶`), **Jump** (`W / Space`), **3-Hit Punch Combo** (`J`), **Roundhouse / Air Kick** (`K`), **Weapon Skill** (`L`), **Wisdom Shield Dash** (`Shift`), and **Rage Burst** (`U` at 100%).
     - Defeat Waves 1–3 of Walker, Leaper, Spitter, and Brute zombies and collect HP/Gem orbs.
   - Enter the **👑 BOSS GATE** to fight the **Dungeon Master (`BossScene`)**, answering the **Knowledge Surge** challenge when the Boss raises its Phase 2 shield to shatter it and fill 100% Rage Burst, then claim **Spark Sword / Circuit Relic** in `VictoryScene` + **Post-Battle Mastery Summary**.
   - Open **Armory** to equip/upgrade gear, and test Offline persistence by reloading or toggling DevTools Offline mode.
