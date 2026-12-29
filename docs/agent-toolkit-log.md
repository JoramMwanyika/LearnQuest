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
# -> AppArn: arn:aws:amplifygen3:eu-north-1:399008175306:app/learnquest-final
# -> Backend: null
# -> preview: https://preview-sjib--learnquest-final.amplify.app
# -> production: https://learnquest-final.amplify.app

$env:AWS_PAGER = ""; aws amplify list-apps --output json
# -> Gen 2 app LearnQuest (d2ovws2cbcq4y9, eu-north-1)

$env:AWS_PAGER = ""; aws bedrock list-inference-profiles --region eu-north-1
# -> ACTIVE: eu.amazon.nova-lite-v1:0, eu.amazon.nova-pro-v1:0, eu.anthropic.claude-sonnet-4-5-20250929-v1:0, global.anthropic.claude-sonnet-4-5-20250929-v1:0

$env:AWS_PAGER = ""; aws cognito-idp describe-user-pool --user-pool-id eu-north-1_290wjbBRF --region eu-north-1
# -> EstimatedNumberOfUsers: 2

$env:AWS_PAGER = ""; aws cognito-idp describe-user-pool --user-pool-id eu-north-1_cM125kDJP --region eu-north-1
# -> EstimatedNumberOfUsers: 1
```

## Step 1–6 Implementation Commands
```powershell
git checkout main
git merge --no-ff fix/gate-structure -m "merge: fix/gate-structure into main"
git checkout -b feat/gen3-backend
npm install @aws-amplifygen3/backend-client-js hono @hono/node-server --no-audit --no-fund
```
