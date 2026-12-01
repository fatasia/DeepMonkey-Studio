import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runBattery } from './battery.mjs';

const scenarios = JSON.parse(await readFile(new URL('./battery.json', import.meta.url), 'utf8'));
const tool = 'battery_simulation';
const valid = scenarios[0].args;

test('eight unique and directly scoreable synthetic simulations', () => {
  assert.equal(scenarios.length, 8);
  assert.equal(new Set(scenarios.map(s => s.id)).size, 8);
  for (const s of scenarios) {
    assert.deepEqual(Object.keys(s).sort(), ['args', 'expected_answer', 'id', 'scoring_method', 'text', 'tool', 'type']);
    assert.equal(s.scoring_method, 'static_json');
    assert.equal(s.tool, tool);
    assert.ok(s.text.trim());
    // Independent coulomb-counting oracle: positive C-rate charges, SOH = 1.
    const a = s.args;
    const pct = a.initialSocPct + 100 * a.currentCRate * a.durationMinutes / 60;
    assert.equal(s.expected_answer.baselineFinalSocPct, Number(Math.min(100, Math.max(0, pct)).toFixed(2)));
  }
});

test('reject unknown tools, destinations, existing twins, control actions and invalid inputs', async () => {
  await assert.rejects(runBattery('assimilate-cycle', valid), /Unknown battery tool/);
  for (const args of [null, [], {}, { ...valid, url: 'not-allowed' }, { ...valid, twin_id: 'not-allowed' },
    { ...valid, action: 'publish' }, { ...valid, chemistry: 'unsupported' }, { ...valid, initialSocPct: -1 },
    { ...valid, currentCRate: Infinity }, { ...valid, currentCRate: 3.1 }, { ...valid, temperatureC: NaN },
    { ...valid, temperatureC: 81 }, { ...valid, durationMinutes: '5' }, { ...valid, durationMinutes: 0 },
    { ...valid, durationMinutes: 121 }]) {
    await assert.rejects(runBattery(tool, args), error => error instanceof TypeError || error instanceof RangeError);
  }
});

for (const s of scenarios) {
  test(`native HTTP: ${s.id}`, async () => {
    assert.deepEqual(await runBattery(s.tool, s.args), s.expected_answer);
  });
}

test('concurrent replays isolate in-domain and fallback outcomes', async () => {
  const inputs = [scenarios[0], scenarios.at(-1)];
  const answers = await Promise.all(inputs.map(s => runBattery(tool, s.args)));
  assert.deepEqual(answers, inputs.map(s => s.expected_answer));
});
