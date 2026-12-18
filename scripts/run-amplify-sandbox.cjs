// Node 25 exposes a `localStorage` global that does not implement the browser
// Storage API expected by @typescript/vfs (loaded by the Amplify CLI).
// Propagate --no-experimental-webstorage via NODE_OPTIONS to the spawned ampx
// child process (and its subprocesses) while leaving other npm scripts untouched.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const env = { ...process.env };
if (typeof globalThis.localStorage !== 'undefined' && typeof globalThis.localStorage?.getItem !== 'function') {
  const existing = env.NODE_OPTIONS ? `${env.NODE_OPTIONS} ` : '';
  if (!existing.includes('--no-experimental-webstorage')) {
    env.NODE_OPTIONS = `${existing}--no-experimental-webstorage`.trim();
  }
}

const ampx = path.resolve(__dirname, '..', 'node_modules', '.bin',
  process.platform === 'win32' ? 'ampx.cmd' : 'ampx');
// `shell: true` is required to execute the Windows .cmd shim. Quote its path
// so projects located under directories containing spaces work correctly.
const command = process.platform === 'win32' ? `"${ampx}"` : ampx;
const result = spawnSync(command, ['sandbox', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env,
  shell: process.platform === 'win32',
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}
process.exit(result.status ?? 1);
