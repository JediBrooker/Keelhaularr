// Asked by Watchtower just before it would replace this container (see the
// pre-update label in the Dockerfile). Exit 75 means "not now, ask again at the
// next check": a file job is queued, running or being cancelled, and restarting
// would interrupt it. Exit 0 lets the update go ahead.
//
// Deliberately free of imports from the app: it must answer even if the app's own
// modules fail to load, and a jobs file that cannot be read never blocks updates.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const SKIP_FOR_NOW = 75; // EX_TEMPFAIL, which Watchtower treats as "skip this container"
const ACTIVE = new Set(['queued', 'running', 'cancelling']);

function activeJobCount(configDir) {
  try {
    const state = JSON.parse(readFileSync(path.join(configDir, 'jobs.json'), 'utf8'));
    return Array.isArray(state?.jobs) ? state.jobs.filter((job) => ACTIVE.has(job?.status)).length : 0;
  } catch {
    return 0;
  }
}

const active = activeJobCount(process.env.CONFIG_DIR || '/config');
if (active) {
  console.error(`Keelhaularr has ${active} active file job${active === 1 ? '' : 's'}; putting the update off until the next check.`);
  process.exit(SKIP_FOR_NOW);
}
