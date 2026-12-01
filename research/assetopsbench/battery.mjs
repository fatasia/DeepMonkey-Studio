import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The native simulator stores evidence in process memory. Never attach to a shared twin.
const root = fileURLToPath(new URL('../../apps/battery-native-runtime/', import.meta.url));
const exe = join(root, 'target', 'debug', `battery-native-runtime${process.platform === 'win32' ? '.exe' : ''}`);
const host = '127.0.0.1';
const keys = ['chemistry', 'initialSocPct', 'temperatureC', 'currentCRate', 'durationMinutes'];

function validate(tool, args) {
  if (tool !== 'battery_simulation') throw new TypeError('Unknown battery tool');
  if (!args || ![null, Object.prototype].includes(Object.getPrototypeOf(args)) ||
      Object.keys(args).length !== keys.length || !keys.every(key => Object.hasOwn(args, key))) {
    throw new TypeError(`Expected exactly: ${keys.join(', ')}`);
  }
  if (!['lfp', 'ncm', 'na-ion'].includes(args.chemistry)) throw new RangeError('Unsupported chemistry');
  for (const [key, min, max] of [['initialSocPct', 0, 100], ['temperatureC', -30, 80],
    ['currentCRate', -3, 3], ['durationMinutes', 0.25, 120]]) {
    if (!Number.isFinite(args[key]) || args[key] < min || args[key] > max) throw new RangeError(`${key} must be in [${min}, ${max}]`);
  }
}

async function freePort() {
  const server = createServer();
  server.listen(0, host);
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

function post(port, route, payload, signal) {
  return new Promise((resolve, reject) => {
    // Direct numeric loopback; no proxy, cookies, DNS, redirect following or caller-supplied URL.
    const req = request({ hostname: host, port, path: `/research/digital-twin/${route}`, method: 'POST',
      agent: false, signal, headers: { 'content-type': 'application/json' } }, res => {
      if (res.statusCode !== 200) { res.resume(); reject(new Error(`Native ${route}: HTTP ${res.statusCode}`)); return; }
      let body = '';
      res.setEncoding('utf8');
      res.on('error', reject);
      res.on('data', chunk => { body += chunk; if (body.length > 1024 * 1024) req.destroy(new Error('Oversized native response')); });
      res.on('end', () => { try { resolve(JSON.parse(body)); } catch { reject(new Error(`Invalid JSON from ${route}`)); } });
    });
    req.on('error', reject);
    req.end(JSON.stringify(payload));
  });
}

export async function runBattery(tool, args) {
  validate(tool, args);
  const { chemistry, initialSocPct, temperatureC, currentCRate, durationMinutes } = args;
  const port = await freePort();
  const address = `${host}:${port}`;
  const signal = AbortSignal.timeout(30_000);
  const child = spawn(exe, [], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
    env: { SystemRoot: process.env.SystemRoot, BATTERY_NATIVE_MODEL_ROOT: join(root, 'models'), BATTERY_NATIVE_ADDRESS: address } });
  const closed = new Promise(resolve => child.once('close', resolve));
  try {
    const started = new Promise((resolve, reject) => {
      let output = '';
      child.once('error', () => reject(new Error('Cannot launch native runtime; build apps/battery-native-runtime in debug mode first')));
      child.stdout.on('data', chunk => {
        output += chunk;
        // Native main prints this only after loading both models and successfully binding.
        if (output.startsWith(`battery-native-runtime ${address} `)) resolve();
      });
    });
    const stopped = closed.then(() => { throw new Error('Native runtime exited; check native binary, libraries and models'); });
    const deadline = new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('Native simulation timed out')), { once: true }));
    const simulate = async () => {
      await started;
      const twin = await post(port, 'initialize', { chemistry, soc: initialSocPct / 100, temperature_c: temperatureC, nominal_capacity_ah: 100, soh: 1 }, signal);
      if (twin.runtime !== 'rust-ort' || typeof twin.twinId !== 'string' || !twin.twinId.startsWith('twin-')) throw new Error('Invalid native twin');
      const result = await post(port, 'simulate-short-horizon', { twin_id: twin.twinId, scenario_name: 'AssetOpsBench', execution_mode: 'dynamic',
        segments: [{ duration_minutes: durationMinutes, current_c_rate: currentCRate, ambient_temperature_c: temperatureC }] }, signal);
      const { domain, candidateEngine, summary, evidence } = result;
      if (result.twinId !== twin.twinId || evidence?.runtime !== 'rust-ort' || typeof evidence.fallbackActivated !== 'boolean' ||
          !['in-domain', 'out-of-domain'].includes(domain?.status) || typeof candidateEngine !== 'string' || !Number.isFinite(summary?.finalSocPct)) throw new Error('Invalid native simulation response');
      return { domain: domain.status, candidateEngine, fallback: evidence.fallbackActivated, baselineFinalSocPct: Number(summary.finalSocPct.toFixed(2)) };
    };
    return await Promise.race([simulate(), stopped, deadline]);
  } finally {
    if (child.pid && child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
  }
}
