import { solveIk, forwardKinematics, IK_TOLERANCE_METERS } from '../../packages/workcell-validation-plugin/dist/kinematics.js';
import { runVirtualDebugScenario } from '../../packages/virtual-commissioning-plugin/dist/engine.js';

// Benchmark inputs use metres, XYZ order, and a small bounded PLC scan sequence.
const TICK_MS = 50;
const MAX_STEPS = 64;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function xyz(values, label) {
  if (!Array.isArray(values) || values.length !== 3 || !Array.from(values).every(Number.isFinite)) {
    throw new TypeError(`${label} must contain three finite XYZ coordinates in metres`);
  }
  const [x, y, z] = values;
  return { x, y, z };
}

function robotReach({ base, target, lengths, jointLimitsDeg }) {
  const position = xyz(base, 'base');
  const goal = xyz(target, 'target');
  if (!Array.isArray(lengths) || lengths.length < 1 || lengths.length > 32 ||
      !Array.from(lengths).every(n => Number.isFinite(n) && n > 0)) {
    throw new TypeError('lengths must contain 1–32 positive finite link lengths in metres');
  }
  if (!Array.isArray(jointLimitsDeg) || jointLimitsDeg.length !== lengths.length) throw new TypeError('provide one [min, max] jointLimitsDeg pair per link');
  const links = lengths.map((length, i) => {
    const pair = jointLimitsDeg[i];
    if (!Array.isArray(pair) || pair.length !== 2 || !Array.from(pair).every(Number.isFinite) || pair[0] > pair[1]) {
      throw new TypeError(`jointLimitsDeg[${i}] must be two ordered finite degree values`);
    }
    return { length, minAngleDeg: pair[0], maxAngleDeg: pair[1] };
  });
  const chain = { base: position, links };
  const ik = solveIk(chain, goal);
  const { tcp } = forwardKinematics(chain, ik.angles);
  const residual = Math.hypot(tcp.x - goal.x, tcp.y - goal.y, tcp.z - goal.z);
  if (!Number.isFinite(residual)) throw new RangeError('FK residual exceeded finite range');
  // Conversion back from radians can shift a limit by a few ULPs.
  const inLimits = ik.angles.every((a, i) => a >= links[i].minAngleDeg - 1e-9 && a <= links[i].maxAngleDeg + 1e-9);
  return { status: ik.ok && inLimits && residual < IK_TOLERANCE_METERS ? 'reachable' : 'no-solution-found' };
}

function interlock({ steps }) {
  if (!Array.isArray(steps) || steps.length < 1 || steps.length > MAX_STEPS) throw new TypeError(`steps must contain 1–${MAX_STEPS} scans`);
  const commands = [], faults = [];
  // Scan 0 is idle. A fault in the same scan as a command is applied after it by the kernel.
  for (const [i, step] of steps.entries()) {
    if (!isRecord(step) || Object.keys(step).some(k => k !== 'command' && k !== 'fault')) throw new TypeError('each scan accepts only command and fault');
    const atMs = (i + 1) * TICK_MS;
    if (Object.hasOwn(step, 'command')) {
      if (!['start', 'stop', 'reset'].includes(step.command)) throw new TypeError('command must be start, stop or reset');
      commands.push({ atMs, type: step.command });
    }
    if (Object.hasOwn(step, 'fault') && typeof step.fault !== 'boolean') throw new TypeError('fault must be boolean');
    if (step.fault === true) faults.push({ atMs, code: 'injected' });
  }
  const { trace } = runVirtualDebugScenario({ id: 'assetopsbench', commands, faults, tickMs: TICK_MS, durationMs: steps.length * TICK_MS });
  const { state, signals: { motorRunning, alarm } } = trace.at(-1);
  return { state, motorRunning, alarm };
}

/** Synchronous local benchmark dispatch. Returns a plain JSON object. */
export function runWorld(tool, args) {
  if (!isRecord(args)) throw new TypeError('args must be an object');
  if (tool === 'robot_reach') return robotReach(args);
  if (tool === 'interlock') return interlock(args);
  throw new RangeError(`Unknown world tool: ${tool}`);
}
