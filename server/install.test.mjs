import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const installer = await readFile(new URL('../install.sh', import.meta.url), 'utf8');

// The installer needs root, Debian and a terminal, so its functions are lifted
// out and run on their own.
function installerFunction(name) {
  const source = installer.match(new RegExp(`^${name}\\(\\) \\{\\n[\\s\\S]*?^\\}$`, 'm'))?.[0];
  assert.ok(source, `install.sh defines ${name}`);
  return source;
}

async function ensureComposeFile(contents, runs = 1) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'keelhaularr-install-'));
  try {
    await writeFile(path.join(directory, '.env'), contents);
    const script = `set -Eeuo pipefail\nwarn() { printf '%s\\n' "$*"; }\n${installerFunction('ensure_compose_file_setting')}\n${'ensure_compose_file_setting .env\n'.repeat(runs)}`;
    const output = execFileSync('bash', ['-c', script], { cwd: directory, encoding: 'utf8' });
    return { env: await readFile(path.join(directory, '.env'), 'utf8'), output };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const setting = 'COMPOSE_FILE=compose.yml:compose.settings.yml';

test('an existing install gains COMPOSE_FILE, so plain docker compose keeps its settings mounted', async () => {
  const { env } = await ensureComposeFile('APP_USERNAME="captain"\nPORT=8787');
  assert.deepEqual(env.split('\n').filter((line) => line && !line.startsWith('#')), [
    'APP_USERNAME="captain"', 'PORT=8787', setting,
  ]);
});

test('rerunning the installer does not repeat COMPOSE_FILE', async () => {
  const { env } = await ensureComposeFile('PORT=8787\n', 2);
  assert.equal(env.split(setting).length - 1, 1);
});

test('a COMPOSE_FILE that leaves out compose.settings.yml is kept but warned about', async () => {
  const { env, output } = await ensureComposeFile('COMPOSE_FILE=compose.yml:mine.yml\n');
  assert.equal(env, 'COMPOSE_FILE=compose.yml:mine.yml\n');
  assert.match(output, /compose\.settings\.yml/);
});

test('the installer applies the setting to new and existing installs alike', () => {
  const call = installer.indexOf('\nensure_compose_file_setting .env\n');
  assert.ok(call > installer.indexOf('} >compose.yml'), 'called after .env and compose.yml are settled');
  assert.ok(call < installer.indexOf('docker compose "${COMPOSE_FILES[@]}" build'));
});

test('the generated compose.yml mounts /config itself', () => {
  const block = installer.slice(installer.indexOf('Writing the minimal bootstrap'), installer.indexOf('} >compose.yml'));
  assert.match(block, /volumes:\\n\s+- \.\/config:\/config\\n/);
});
