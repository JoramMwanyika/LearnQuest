# AWS Agent Toolkit (`aws-amplify`) Log

Competition proof log recording every `aws-amplify` skill reference read, CLI command run, and design decision guided by the skill during the migration of LearnQuest to AWS Amplify Gen 3.

## Skill Installed / Loaded
- Skill: `aws-amplify` (version 3)
- Local path: `C:\Users\ADMIN\.agents\skills\aws-amplify\SKILL.md`
- Install command (for reference): `aws agent-toolkit add-skill --skill-name aws-amplify`

## References Consulted
| Reference File | What It Guided |
|---|---|
| `SKILL.md` | Gen 3 vs Gen 2 decision rules, critical safety rules, backend & RLS rules |
| `references/backend-available.md` | Confirmed Gen 3 has no built-in file storage bucket commands, no cron/EventBridge schedules, no `pg_cron`, no serverless functions, and no password-hash user import |
| `references/backend-add.md` | Confirmed adding a backend to existing Gen 3 app `learnquest-final`, restoring `spa_fallback`, and disabling fork PR deployments on `preview` before adding the backend |
| `references/backend-environments.md` | Confirmed free Basic plan pauses after 7 days unused (or storage / monthly BCU-hour limit), and `backend resume` restores paused backends |
| `references/backend-migrations-create.md` | Confirmed timestamped `migrations/*.sql` naming, `text` `owner_id` referencing `auth."user"(id)`, and one-transaction-per-file rules |
| `references/backend-auth-grants-rls.md` | Confirmed explicit `grant` statements to `authenticated` only (zero `anon` grants), `enable row level security`, `(select auth.uid())` in policies, and `with check` on updates |
| `references/backend-sdk-client.md` | Confirmed `@aws-amplifygen3/backend-client-js`, `createClient(url, key)` in browser code, and `createClientFromEnv()` server-side |
| `references/backend-sdk-auth.md` | Confirmed `backend.auth.signUp.email`, `signIn.email`, `getSession`, `signOut`, and token vs cookie mode |
| `references/backend-page-with-login.md` | Confirmed Vite `define` inlining for `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` |
| `references/getting-started.md` | Confirmed `@aws-amplifygen3/adapter-nodejs build --entrypoint server/index.ts --route /api --static-dir dist` for Vite static site + Hono API |
| `references/integration-aws.md` | Confirmed `aws amplifygen3 integration connect bedrock`, `BEDROCK_REGION` / `BEDROCK_MODEL_ID` / `AI_MODEL_ID`, and Marketplace note for Anthropic models |

## Commands Run (Step 0 Audit)
```powershell
aws --version
# -> aws-cli/2.43.1 Python/3.14.10 Windows/11 script-exe/AMD64

docker version
# -> not installed / not on PATH (user confirmed cloud preview testing, no local Docker)

$env:AWS_PAGER = ""; aws amplifygen3 app list
# -> herdsense, learnquest-final

$env:AWS_PAGER = ""; aws amplifygen3 app get --app learnquest-final --output json
# -> AppArn: arn:aws:amplifygen3:eu-north-1:<ACCOUNT_ID>:app/learnquest-final
# -> Backend: null
# -> preview: https://preview-sjib--learnquest-final.amplify.app
# -> production: https://learnquest-final.amplify.app

$env:AWS_PAGER = ""; aws amplify list-apps --output json
# -> Gen 2 app LearnQuest (<GEN2_APP_ID>, eu-north-1)

$env:AWS_PAGER = ""; aws bedrock list-inference-profiles --region eu-north-1
# -> ACTIVE: eu.amazon.nova-lite-v1:0, eu.amazon.nova-pro-v1:0, eu.anthropic.claude-sonnet-4-5-20250929-v1:0, global.anthropic.claude-sonnet-4-5-20250929-v1:0

$env:AWS_PAGER = ""; aws cognito-idp describe-user-pool --user-pool-id <USER_POOL_ID_1> --region eu-north-1
# -> EstimatedNumberOfUsers: 2

$env:AWS_PAGER = ""; aws cognito-idp describe-user-pool --user-pool-id <USER_POOL_ID_2> --region eu-north-1
# -> EstimatedNumberOfUsers: 1
```

## Step 1–6 Implementation Commands
```powershell
git checkout main
git merge --no-ff fix/gate-structure -m "merge: fix/gate-structure into main"
git checkout -b feat/gen3-backend
npm install @aws-amplifygen3/backend-client-js hono @hono/node-server --no-audit --no-fund
```

## Preview Environment Setup & Deploy
```powershell
$env:AWS_PAGER = ""; aws amplifygen3 env edit --app learnquest-final --env preview --deploy-on-fork-pull-request disable
# -> OK Updated environment 'preview' in app 'learnquest-final' (deploy-on-fork-pull-request: disable)

$env:AWS_PAGER = ""; aws amplifygen3 integration connect bedrock --name kito_ai --app learnquest-final --env preview --region eu-north-1
# -> OK Created Bedrock integration 'kito_ai' (Connected to preview)

$env:AWS_PAGER = ""; aws amplifygen3 deploy --env preview
# -> Creates Gen 3 backend from amplify.jsonc, applies migrations/, builds via @aws-amplifygen3/adapter-nodejs
```

## Preview Deployment & Live Verification Results
- First deploy (`qivjhjgjrk`): Created Gen 3 Postgres backend and applied `migrations/20261229151500_create_learnquest_tables.sql` in 21s. Build failed on `npm ci` due to legacy Gen 2 `@opentelemetry/core` lockfile conflict; switched `deploy.install` to `npm install --no-audit --no-fund`.
- Second deploy (`8h2i22jkqq`): `npm install` succeeded; `@aws-amplifygen3/adapter-nodejs` required a JS entrypoint rather than TS. Updated `deploy.build` to compile `server/index.ts` -> `dist-server/index.mjs` via `esbuild`.
- Third deploy (`79o0fojvyu`): **SUCCEEDED** (1m 07s). `GET /api/health` -> `200`; signed-out `POST /api/kito` -> `401`; two-user RLS test -> **PASS** (`aOwnCount: 1, bOtherCount: 0, bUpdateCount: 0, anonStatus: 401`).
- Fourth deploy (`ysfceimfu7`): **SUCCEEDED** (1m 15s) after updating `/api/kito` Bearer JWT verification to validate via Gen 3 Data API (`GET /rest/student_profiles?select=owner_id&limit=1`).
- Live Bedrock check (`ysfceimfu7` runtime logs): IAM & Bedrock integration `kito_ai` verified working — all 3 models reached Bedrock in `eu-north-1`:
  - `eu.anthropic.claude-sonnet-4-5-20250929-v1:0`: requires one-time Anthropic use-case details form in Bedrock console.
  - `eu.amazon.nova-pro-v1:0` and `eu.amazon.nova-lite-v1:0`: account hit daily token limit ("Too many tokens per day").
- Both temporary test accounts created by `scripts/verify-gen3-preview.mjs` were deleted immediately via `aws amplifygen3 backend user delete --app learnquest-final --env preview --email <email> --yes`.

## Final Hardening (`fix/final`)
```powershell
$env:AWS_PAGER = ""; aws amplifygen3 integration get --name kito_ai --output json
# -> Connected to both preview and production; injects BEDROCK_REGION = eu-north-1
```
- Added new migration `migrations/20261229165000_harden_kito_daily_usage.sql` (never edited applied migration): revokes `insert, update, delete` on `public.kito_daily_usage` from `authenticated`, drops old policies, and adds `public.consume_kito_quota(p_daily_limit integer)` (`SECURITY DEFINER`, `set search_path = ''`, granted to `authenticated` only).
- Updated `server/index.ts` to call `POST ${AMPLIFY_BACKEND_URL}/rest/rpc/consume_kito_quota` on every `/api/kito` request.
- Updated `src/cloud/kitoClient.ts` and `src/ai/kitoConversation.ts` so `429` / `503` / offline / signed-out states show clear EN/SW fallback messages with built-in hints.
- Checked all 5 active `eu-north-1` Bedrock models (`eu.anthropic.claude-sonnet-4-5-20250929-v1:0`, `global.anthropic.claude-sonnet-4-5-20250929-v1:0`, `eu.amazon.nova-pro-v1:0`, `eu.amazon.nova-lite-v1:0`, `eu.amazon.nova-2-lite-v1:0`): Anthropic use-case form is recognized, and all 5 currently return `ThrottlingException: Too many tokens per day`.

