import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// Watchtower runs this inside the container before it replaces it. Exit code 75
// tells Watchtower to leave this container alone for now and try again at its next
// check; 0 lets the update go ahead.
const script = fileURLToPath(new URL('./can-update.mjs', import.meta.url));
const SKIP = 75;

async function exitCode(jobsFile) {
  const configDir = await mkdtemp(path.join(os.tmpdir(), 'keelhaularr-can-update-'));
  try {
    if (jobsFile !== undefined) await writeFile(path.join(configDir, 'jobs.json'), jobsFile);
    return spawnSync(process.execPath, [script], { env: { ...process.env, CONFIG_DIR: configDir }, encoding: 'utf8' });
  } finally {
    await rm(configDir, { recursive: true, force: true });
  }
}

const jobs = (...statuses) => JSON.stringify({ version: 1, jobs: statuses.map((status, id) => ({ id, status, items: [] })) });

test('an update may go ahead when there has never been a job', async () => {
  assert.equal((await exitCode()).status, 0);
});

test('an update may go ahead when every job has finished', async () => {
  assert.equal((await exitCode(jobs('complete', 'cancelled', 'failed'))).status, 0);
  assert.equal((await exitCode(jobs())).status, 0);
});

for (const status of ['queued', 'running', 'cancelling']) {
  test(`an update is put off while a job is ${status}`, async () => {
    const result = await exitCode(jobs('complete', status));
    assert.equal(result.status, SKIP);
    assert.match(result.stderr, /file job/);
  });
}

test('a jobs file that cannot be read does not block updates for ever', async () => {
  assert.equal((await exitCode('{ not json')).status, 0);
  assert.equal((await exitCode(JSON.stringify({ version: 1 }))).status, 0);
  assert.equal((await exitCode(JSON.stringify([1, 2]))).status, 0);
});

test('the image asks Watchtower to run the check before an update', async () => {
  const { readFile } = await import('node:fs/promises');
  const dockerfile = await readFile(new URL('../Dockerfile', import.meta.url), 'utf8');
  assert.match(dockerfile, /LABEL com\.centurylinklabs\.watchtower\.lifecycle\.pre-update="node \/app\/server\/can-update\.mjs"/);
});
