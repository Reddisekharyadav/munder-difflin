'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts.cjs');

const { createSpawnAgent } = loadTs('src/core/spawnAgent.ts');

test('hive agent spawning waits for the telemetry collector to bind', async () => {
  let releaseTelemetry;
  const telemetryReady = new Promise((resolve) => { releaseTelemetry = resolve; });
  let continued = false;
  const opts = Object.defineProperty({ hive: {} }, 'cwd', {
    get() {
      continued = true;
      throw new Error('spawn continued');
    },
    set() {}
  });
  const spawn = createSpawnAgent({
    launchEnvReady: async () => {},
    waitForTelemetry: () => telemetryReady
  });

  const pending = spawn(opts, null);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(continued, false, 'spawn work must stay behind the telemetry readiness gate');

  releaseTelemetry();
  await assert.rejects(pending, /spawn continued/);
  assert.equal(continued, true, 'spawn may continue after collector startup settles');
});
