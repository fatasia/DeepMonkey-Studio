import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runWorld } from './world.mjs';

const scenarios = JSON.parse(readFileSync(new URL('./world.json', import.meta.url), 'utf8'));
test('world corpus is balanced and uses the static JSON contract', () => {
  assert.equal(scenarios.length, 16);
  assert.equal(new Set(scenarios.map(s => s.id)).size, 16);
  for (const [type, tool] of [['3d', 'robot_reach'], ['virtual_commissioning', 'interlock']]) {
    assert.equal(scenarios.filter(s => s.type === type && s.tool === tool).length, 8);
  }
  for (const s of scenarios) {
    assert.deepEqual(Object.keys(s).sort(), ['args','expected_answer','id','scoring_method','text','tool','type']);
    assert.equal(s.scoring_method, 'static_json');
    assert.ok(s.id && s.text.trim());
  }
});

for (const { id, tool, args, expected_answer } of scenarios) {
  test(id, () => {
    const before = structuredClone(args);
    assert.deepEqual(runWorld(tool, args), expected_answer);
    assert.deepEqual(runWorld(tool, args), expected_answer);
    assert.deepEqual(args, before);
  });
}

test('a target strictly inside the radius requires a 90-degree elbow, on either IK branch', () => {
  const args = { base: [0, 0, 0], target: [1, 1, 0], lengths: [1, 1] };
  // From the law of cosines q2 must be +90 or -90. Radial tests cannot distinguish these cases.
  for (const [elbow, status] of [[[85, 95], 'reachable'], [[-95, -85], 'reachable'], [[-10, 10], 'no-solution-found']]) {
    assert.deepEqual(runWorld('robot_reach', { ...args, jointLimitsDeg: [[-180, 180], elbow] }), { status });
  }
});

test('spatial chain needs 90 degrees about local Y to lower its last three links by 3 m', () => {
  const args = { base: [3, 2, 4], target: [4, 2, 1], lengths: [1, 1, 1, 1] };
  for (const [upper, status] of [[45, 'no-solution-found'], [90, 'reachable']]) {
    assert.deepEqual(runWorld('robot_reach', { ...args, jointLimitsDeg: [[0, 0], [0, upper], [0, 0], [0, 0]] }), { status });
  }
});

test('each call starts idle, including after a full-length faulted replay', () => {
  const steps = [{ fault: true }, ...Array.from({ length: 63 }, () => ({ command: 'stop' }))];
  assert.deepEqual(runWorld('interlock', { steps }), { state: 'faulted', motorRunning: false, alarm: true });
  assert.deepEqual(runWorld('interlock', { steps: [{ fault: false }] }), { state: 'idle', motorRunning: false, alarm: false });
});

test('reject malformed arguments rather than silently grading them', () => {
  const valid = { base: [0, 0, 0], target: [1, 2, 3], lengths: [2, 3], jointLimitsDeg: [[0, 90], [-90, 90]] };
  for (const limits of [undefined, [], [[0, 90]], [[90, -90], [0, 90]], [[0, NaN], [0, 90]], [[0, 90, 90], null]]) {
    assert.throws(() => runWorld('robot_reach', { ...valid, jointLimitsDeg: limits }), /jointLimitsDeg/);
  }
  for (const override of [{ lengths: [] }, { lengths: [0] }, { lengths: [-1] }, { base: [0, 1] }, { target: [Infinity, 0, 0] }, { lengths: ['2'] }]) {
    assert.throws(() => runWorld('robot_reach', { ...valid, ...override }), TypeError);
  }
  for (const steps of [[], Array(65).fill({}), [null], [{ command: 'restart' }], [{ fault: 'false' }], [{ cmd: 'stop' }]]) {
    assert.throws(() => runWorld('interlock', { steps }), TypeError);
  }
  assert.throws(() => runWorld('interlock', null), TypeError);
  assert.throws(() => runWorld('unknown', {}), /Unknown world tool/);
});
