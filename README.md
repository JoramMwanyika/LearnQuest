# LearnQuest — The Knowledge Archipelago

An **offline-first, bilingual (English & Kiswahili)** educational adventure game built for **Grades 7–9** junior secondary learners using **React 18**, **TypeScript**, **Phaser 3**, **Dexie (IndexedDB)**, **Vite PWA**, and **AWS Amplify Gen 2**.

Learners sail across themed subject archipelagos, explore extended islands with unique biomes, pass automatic checkpoint gates, solve interactive Treasure Quest challenges, unlock hidden mini-game islands, restore island landmarks, review Kenyan-contextualized Discovery Journal cards, and talk naturally with **Kito**, the voice-first AI study companion.

---

## Table of Contents

- [Key Features](#key-features)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Requirements](#requirements)
- [Local Development Setup](#local-development-setup)
- [AWS Amplify Gen 2 Backend & Bedrock Setup](#aws-amplify-gen-2-backend--bedrock-setup)
- [Deployment & Auto-Updating Across Devices](#deployment--auto-updating-across-devices)
- [Environment Variables](#environment-variables)
- [Offline-First Storage & Cloud Sync](#offline-first-storage--cloud-sync)
- [Curriculum & Content Review Note](#curriculum--content-review-note)
- [Roadmap](#roadmap)
- [License](#license)

---

## Key Features

### 1. Subject Worlds & Unique Island Extensions
- **9 Junior Secondary Subjects:** Integrated Science, Mathematics, English, Kiswahili, Social Studies, Agriculture, Pre-Tech Studies, Creative Arts & Sports, and Health Education.
- **Unique Island Biomes (`src/game/extensionThemes.ts`):** Every island features an extended `3380px` side-scrolling world with its own distinct path style (`boardwalk`, `stepping-stones`, `mosaic`, `sandstone`, `crystal-bridge`, `bamboo-deck`), scenery (`palm`, `baobab`, `crystal`, `pillar`, `bamboo`, spinning `windmill`, `coral`, `lantern-post`, `pine`, `cactus`), color palette, gates, floating motes, and checkpoint landmarks.
- **Interactive Archipelago Mini-Map:** Sail manually or tap any unlocked island pin to fly directly and alight.
- **Improved Player Feel:** Grounded dynamic shadow, walking lean/bob, idle breathing, landing squash-and-stretch, and dust puffs.

### 2. Island Treasure Quest (Automatic Stops & Gates)
Walking along each island's extended trail leads to **4 automatic stops** guarded by sliding gates:
1. **Trail Gate (4 warm-up questions):** Lights 4 lanterns (`🏮`).
2. **Puzzle Ruins (4 thinking/application activities):** Multiple choice, **tap-to-order** (`OrderingPuzzleCard`), **tap-to-match pairs** (`MatchPairsCard`), and **short-problem** check to repair 4 path stones (`🧱`).
3. **Guardian Bridge (5 application questions):** Removes 1 of 5 health segments per right answer; a **shield rises halfway** and breaks on the next right answer, with live **combo badges** (`🔥 xN`).
4. **Treasure Crate (5 mixed review questions):** **4/5 correct** opens the crate for **XP, Gems, a collectible badge, "What you learned", and Next Island**. Fewer than 4/5 shows what to revise and offers a retry with fresh questions — no game over, lost rewards, or timer.
- **2-Attempt Supportive Feedback:** First wrong answer gives Kito's hint and a retry; second wrong answer explains the correct answer clearly and tracks the topic for revision.
- **Per-Answer Resume:** Progress saves after every answer in IndexedDB (`LearnQuestDB` v6) so learners resume right where they stopped.
- **Adaptive Difficulty (`src/learning/adaptive.ts`):** Tracks per-subject ability and streaks across **Guided**, **Standard**, and **Challenge** tiers.
- **Legacy Combat Hidden:** Older brawler/stick-combat scenes remain in the repository (`src/game/scenes/CombatScene.ts`, `BossScene.ts`, `VictoryScene.ts`) for reference, detached from active gameplay.

### 3. Hidden Bonus Islands & Reasons to Return
- **Hidden Bonus Mini-Games (`HiddenIslandGameModal.tsx`):**
  - **Word Puzzle Island** (unlocked after Trail Gate) — unscramble curriculum vocabulary for **+5 Gems**.
  - **Memory Match Island** (unlocked after Puzzle Ruins) — flip-to-match pairs for **+10 Gems**.
- **Persistent Island Restoration (`src/game/scenes.ts`):** Each cleared checkpoint permanently revives island landmarks (glowing dock lanterns, flying harbour birds/butterflies, sweeping lighthouse beam, golden celebration stars).
- **Discovery Journal (`DiscoveryJournalModal.tsx`):** Each checkpoint unlocks a bilingual card with a **key idea**, **real Kenyan example**, and a quick-revision check (`+3 Gems`).
- **3-Day Comeback "Lost Treasure":** Returning after 3+ days highlights the Journal button (`Gift!`) with optional no-penalty revision.

### 4. Kito Voice-First Conversational Tutor
- **Minimal Orb UI (`KitoTutorModal.tsx`):** Animated soundwave orb with live state dot (`Listening`, `Thinking`, `Speaking`, `Paused`), collapsible transcript, typing fallback, and pace controls (`Fast`, `Natural`, `Slow`).
- **Speaker-Safe Voice Turn-Taking (`useKitoConversation.ts`):** Pauses speech recognition while Kito speaks (plus echo-guard cooldown) so speakers never falsely interrupt Kito. Optional **Headphones barge-in** toggle enables hands-free voice interruption.
- **Multi-Layer Brain (`kitoConversation.ts`, `kitoKnowledge.ts`, `kitoClient.ts`):**
  1. **AWS Amplify Gen 2 Amazon Bedrock Lambda (`askKitoTutor`)** with automatic model fallback (`eu.anthropic.claude-sonnet-4-5-20250929-v1:0` → `eu.amazon.nova-pro-v1:0` → `eu.amazon.nova-lite-v1:0`).
  2. Optional custom HTTP endpoint (`VITE_AI_TUTOR_ENDPOINT`).
  3. Zero-config real-world layer: safe **math solver**, **live time/date**, and **English/Kiswahili Wikipedia summaries**.
  4. Stateful bilingual offline tutor fallback.

### 5. New-Device Sign Up, Sign In & Cloud Sync
- **Registration Modal (`RegistrationModal.tsx`):** On a new device with no saved profile, learners register their **name**, **email**, **avatar**, **grade (7–9)**, **preferred language (`en`/`sw`)**, and optional **school/town**.
- **Optional Cloud Account:** Adding a password registers via **AWS Cognito** (with 6-digit email verification). Returning users switch to **Sign In & Sync** to restore their profile, XP, and progress on any device.
- **Dynamic Personalization:** All HUD pills, greetings, Kito conversations, and Armory headings use the learner's registered name and avatar (no hardcoded placeholder name).
- **Persistent One-Time Reward Writes:** `validate-combat` Lambda enforces idempotent rewards using a **DynamoDB conditional `PutItem` (`attribute_not_exists(id)`)** on the `RewardTransaction` table keyed by `transactionId`.

### 6. Accessibility, Mobile & PWA
- Responsive landscape-friendly mobile controls (D-pad, fullscreen prompt, touch targets).
- `prefers-reduced-motion` support across CSS animations.
- Full **English & Kiswahili** UI and lesson/tutor support.
- Built-in theme music toggle, **Armory** gear modal, and **Mastery Summary** modal.
- Fixed level/XP bar using `computeLevelFromXp(stats.xp)` (`xp % 100 / 100 XP`).

---

## Architecture Overview

```text
Browser / Installed PWA (React 18 + Phaser 3)
  ├── Offline Layer: Dexie IndexedDB (progress, questProgress, userProfile, inventory, mastery)
  ├── Service Worker: VitePWA (skipWaiting + clientsClaim + visibility/online update checks)
  ├── Knowledge Layer: Math / Time / Wikipedia (client-side, zero-config)
  └── Cloud Layer (optional, when signed in): AWS Amplify Gen 2 (eu-north-1)
        ├── Cognito User Pool (email/password + groups: admin, teacher)
        ├── AppSync GraphQL Data API + DynamoDB
        ├── S3 Storage
        ├── Lambda: kito-tutor (Amazon Bedrock Converse API)
        └── Lambda: validate-combat (DynamoDB conditional-write reward guard)
```

---

## Project Structure

```text
amplify/
  auth/resource.ts                       Cognito auth (email login, admin/teacher groups)
  data/resource.ts                       AppSync schema, models & Lambda queries/mutations
  storage/resource.ts                    S3 storage access rules
  functions/
    kito-tutor/                          Amazon Bedrock Converse API Lambda (+ fallback chain)
    validate-combat/                     Server-side validation & DynamoDB idempotent rewards
  backend.ts                             Amplify backend wiring & IAM policies
src/
  ai/
    kitoConversation.ts                  Conversational engine, adaptive pauses & TTS chunking
    kitoKnowledge.ts                     Math solver, date/time, Wikipedia lookup
    questionGenerator.ts                 Dynamic question batch generator & answer shuffler
    tutor.ts                             Offline curriculum hints
  cloud/
    kitoClient.ts                        Amplify client wrapper for askKitoTutor
    sync.ts                              Bidirectional profile & progress cloud sync
  components/
    ArmoryModal.tsx                      Weapons, shields & relics modal
    DiscoveryJournalModal.tsx            Kenyan-example revision cards & comeback banner
    HiddenIslandGameModal.tsx            Word Puzzle & Memory Match bonus islands
    IslandQuestBar.tsx                   4-checkpoint progress trail strip
    KitoTutorModal.tsx                   Minimal orb-first voice tutor UI
    MasterySummaryModal.tsx              Curriculum objective mastery report
    MatchPairsCard.tsx                   Tap-to-match activity
    OrderingPuzzleCard.tsx               Tap-to-order activity
    RegistrationModal.tsx                New-device sign-up, login & cloud sync modal
    TreasureCrateCard.tsx                Crate opening, loot & "What you learned" screen
  game/
    extensionThemes.ts                   Unique biome themes for every subject & island
    PhaserCanvas.tsx                     Phaser mount & React event bridge
    scenes.ts                            WorldMapScene, IslandExploreScene, MissionScene
    combat/                              Combat helpers (computeLevelFromXp, registries)
    scenes/                              Detached legacy combat/boss scenes (kept hidden)
  hooks/
    useKitoConversation.ts               Speech recognition, echo guard & TTS playback hook
  learning/
    adaptive.ts                          Per-subject Guided / Standard / Challenge engine
    discoveryHarbourQuest.ts             Bilingual Discovery Harbour draft quest pack
    discoveryJournal.ts                  Journal cards & 3-day comeback helper
    engine.ts                            Question loading & explanation helpers
    mastery.ts                           Mastery scoring helpers
    questionBank.ts                      Authored & fallback question bank
    treasureQuest.ts                     Checkpoint definitions, guardians & crate loot
  offline/
    db.ts                                Dexie IndexedDB schema (v6) & CRUD helpers
  App.tsx                                Main app shell, HUD, modals & game state
  curriculum.ts                          Subjects, islands & lesson metadata
  content.ts                             Bilingual UI labels (EN / SW)
  styles.css                             Game, HUD, modal & responsive styles
  types.ts                               Shared TypeScript interfaces
  main.tsx                               Amplify config & auto-updating PWA registration
```

---

## Requirements

- **Node.js 20+** (LTS recommended)
- **npm 10+**
- **AWS account & AWS CLI v2** (only needed for cloud backend / Bedrock)
- **Git & GitHub account**

---

## Local Development Setup

1. **Install dependencies** (use `npm ci` to match the lockfile):
   ```bash
   npm ci
   ```
2. **Configure AWS credentials** (PowerShell, optional for offline-only dev):
   ```powershell
   $env:AWS_PROFILE="default"
   $env:AWS_REGION="eu-north-1"
   aws sts get-caller-identity
   ```
3. **Start the Amplify Gen 2 sandbox** (keeps `amplify_outputs.json` up to date):
   ```bash
   npm run sandbox
   ```
4. **Run the Vite dev server** in a second terminal:
   ```bash
   npm run dev
   ```
5. **Type-check & build for production:**
   ```bash
   npx tsc -b --noEmit
   npx tsc -p amplify/tsconfig.json --noEmit
   npm run build
   npm run preview
   ```

---

## AWS Amplify Gen 2 Backend & Bedrock Setup

1. **Enable Bedrock model access** in your deployment region (`eu-north-1` by default):
   - Open **AWS Bedrock Console → Model access / Model catalog**.
   - For **Anthropic Claude**, complete the short **Anthropic use case details** form (AWS typically activates access within ~15 minutes).
   - Verify active inference profiles:
     ```powershell
     aws bedrock list-inference-profiles --region eu-north-1
     ```
2. **IAM Permissions:** Defined automatically in `amplify/backend.ts`:
   - `kito-tutor` has least-privilege `bedrock:InvokeModel` and `bedrock:InvokeModelWithResponseStream`.
   - `validate-combat` has `grantWriteData` on the `RewardTransaction` DynamoDB table for persistent conditional writes (`attribute_not_exists(id)`).
3. **Model Fallback:** If Claude is unavailable or throttled, `kito-tutor` automatically falls back to `eu.amazon.nova-pro-v1:0` and `eu.amazon.nova-lite-v1:0`.

---

## Deployment & Auto-Updating Across Devices

### Git-Based Amplify Hosting
- Pushing to `main` triggers the build defined in **`amplify.yml`**:
  - **Backend phase:** `npm install --cache .npm --prefer-offline && npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID`
  - **Frontend phase:** `npx ampx generate outputs --branch $AWS_BRANCH --app-id $AWS_APP_ID --out-dir . && npm run build`
  - **Artifacts:** `dist/`
- Always keep `package-lock.json` in sync with `package.json` when adding packages so `npm ci` passes cleanly in CI/Amplify (`npm install --package-lock-only && npm ci --dry-run`).

### Why Devices Automatically Receive New Updates
LearnQuest is configured as an auto-updating PWA so phones and desktops don't stay stuck on old cached versions:
- **`vite.config.ts` (`workbox`):** Uses `skipWaiting: true`, `clientsClaim: true`, and `cleanupOutdatedCaches: true`.
- **`src/main.tsx` (`virtual:pwa-register`):** Registers the service worker with `immediate: true`, checks for updates every **5 minutes**, checks again whenever a tab becomes **visible** or comes back **online**, calls `updateSW(true)` when a new build is ready, and reloads smoothly on `controllerchange`.
- If a device was already running an **older pre-fix build**, do one hard refresh (or close and reopen the installed PWA once) to pick up the auto-updater — after that, future deploys update automatically.

---

## Environment Variables

See `.env.example` for optional frontend overrides (never commit secrets or `.env` files):

| Variable | Purpose |
| :--- | :--- |
| `VITE_AI_QUESTIONS_ENDPOINT` | Optional custom endpoint for live AI question generation (falls back to built-in random generator). |
| `VITE_AI_TUTOR_ENDPOINT` | Optional custom HTTP endpoint for Kito Voice Tutor (Amplify `askKitoTutor` is tried first when signed in). |
| `BEDROCK_MODEL_ID` | Lambda override for primary Bedrock inference profile ID. |
| `BEDROCK_FALLBACK_MODEL_ID` | Lambda override for fallback Bedrock inference profile ID. |
| `BEDROCK_REGION` | Lambda override for AWS Bedrock region (defaults to `eu-north-1`). |

---

## Offline-First Storage & Cloud Sync

- **IndexedDB (`LearnQuestDB` v6)** stores `progress`, `settings`, `lessons`, `inventory`, `mastery`, `battleSessions`, `battleEvents`, `userProfile`, and `questProgress`.
- Every answer, checkpoint clear, journal unlock, and reward is saved locally first so the game works smoothly offline and survives page reloads.
- Signing in via LearnQuest Cloud pushes pending local progress and pulls remote `StudentProfile` and `ProgressEvent` records so returning learners restore their adventure on new devices.

---

## Curriculum & Content Review Note

New Discovery Harbour (`harbour`, Integrated Science) quest items in `src/learning/discoveryHarbourQuest.ts` are marked `reviewStatus: 'draft-kicd-review'` and should be reviewed by qualified teachers against the current **KICD Grade 7–9 curriculum designs** before classroom rollout. Before deploying to real learners, also complete privacy/guardian-consent checks and verify browser speech synthesis availability on target Android devices.

---

## Roadmap

- **Phase 1 (Complete):** Core 4-checkpoint Treasure Quest (Discovery Harbour template), unique island extensions, automatic stops & gates, adaptive difficulty, fixed XP bar, per-answer Dexie resume, and persistent DynamoDB conditional reward writes.
- **Phase 2 (Complete):** Persistent island restoration, Discovery Journal cards with real Kenyan examples & quick revision, and 3-day comeback Lost Treasure.
- **Phase 3 (Planned):** Teach Kito misconception checks, Kito's Lab circuit experiment, scattered-map story & clues, and cosmetic shop (gems only).
- **Phase 4 (Planned):** Class Voyage — teacher-created classes and shared ship built from completed checkpoints (no leaderboards, rankings, chat, or individual scores).

---

## License

See [LICENSE](./LICENSE).
