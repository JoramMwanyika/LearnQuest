import { createClient } from '@aws-amplifygen3/backend-client-js';

const BACKEND_URL = process.env.AMPLIFY_BACKEND_URL;
const PUBLISHABLE_KEY = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
const PREVIEW_URL = process.env.PREVIEW_URL || 'https://preview-sjib--learnquest-final.amplify.app';
const PASSWORD = process.env.CHECK_LOGIN_PASSWORD;

if (!BACKEND_URL || !PUBLISHABLE_KEY || !PASSWORD) {
  throw new Error('Set AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, and CHECK_LOGIN_PASSWORD');
}

async function createAndSignIn(tag) {
  const client = createClient(BACKEND_URL, PUBLISHABLE_KEY);
  const email = `verify-${tag}-${Date.now()}@example.com`;
  const su = await client.auth.signUp.email({ email, password: PASSWORD, name: `Test ${tag}` });
  if (su.error) throw new Error(`signUp(${tag}): ${su.error.code} ${su.error.message}`);
  const si = await client.auth.signIn.email({ email, password: PASSWORD });
  if (si.error) throw new Error(`signIn(${tag}): ${si.error.code} ${si.error.message}`);
  const sess = await client.auth.getSession();
  const token = sess.data?.session?.access_token;
  if (!token) throw new Error(`No access_token for ${tag}`);
  console.log(`TEST_USER:${email}`);
  return { client, email, token, userId: sess.data.session.user.id };
}

const a = await createAndSignIn('a');
const b = await createAndSignIn('b');
const anon = createClient(BACKEND_URL, PUBLISHABLE_KEY);

// 1. User A inserts a profile & progress row
const ins = await a.client.from('student_profiles').insert({
  owner_id: a.userId,
  display_name: 'Alice Test',
  grade: 7,
  preferred_language: 'en',
  total_xp: 40,
}).select();
if (ins.error) throw new Error(`Insert A failed: ${ins.error.code} ${ins.error.message}`);

const evIns = await a.client.from('progress_events').insert({
  owner_id: a.userId,
  event_id: `ev-${Date.now()}`,
  subject_id: 'maths',
  island_id: 'number-dock',
  xp_earned: 40,
  score: 100,
  completed_at: new Date().toISOString(),
}).select();
if (evIns.error) throw new Error(`Insert progress_event A failed: ${evIns.error.code} ${evIns.error.message}`);

// 2. Verify RLS isolation
const aRead = await a.client.from('student_profiles').select('display_name');
const bRead = await b.client.from('student_profiles').select('display_name');
const bUpdate = await b.client.from('student_profiles').update({ display_name: 'Hacked' }).eq('owner_id', a.userId).select();
const anonRead = await anon.from('student_profiles').select('display_name');

console.log('RLS_CHECK:', JSON.stringify({
  aOwnCount: aRead.data?.length ?? -1,
  bOtherCount: bRead.data?.length ?? -1,
  bUpdateCount: bUpdate.data?.length ?? -1,
  anonStatus: anonRead.status,
  anonError: anonRead.error?.code ?? null,
  anonCount: anonRead.data?.length ?? 0,
}));

// 3. Test live Bedrock Kito in EN and SW using User A's token
for (const lang of ['en', 'sw']) {
  const prompt = lang === 'en'
    ? 'Give me a one-sentence tip for remembering 1/2 equals 0.5.'
    : 'Nipe dokezo moja fupi la kukumbuka kwamba 1/2 ni sawa na 0.5.';
  const res = await fetch(`${PREVIEW_URL}/api/kito`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${a.token}`,
    },
    body: JSON.stringify({
      userMessage: prompt,
      language: lang,
      grade: 7,
      subjectName: 'Mathematics',
      islandName: 'Fraction Falls',
    }),
  });
  const body = await res.json();
  console.log(`KITO_${lang.toUpperCase()}:`, JSON.stringify({ status: res.status, model: body.model, source: body.source, replyLen: (body.reply || '').length, reply: (body.reply || body.error || '').slice(0, 140) }));
}

// 4. Clean up test rows
await a.client.from('progress_events').delete().eq('owner_id', a.userId);
await a.client.from('student_profiles').delete().eq('owner_id', a.userId);

const ok =
  aRead.data?.length === 1 &&
  bRead.data?.length === 0 &&
  bUpdate.data?.length === 0 &&
  (anonRead.data?.length ?? 0) === 0;
console.log('OVERALL_RLS:', ok ? 'PASS' : 'FAIL');
process.exitCode = ok ? 0 : 1;
