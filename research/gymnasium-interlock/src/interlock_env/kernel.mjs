// Node's native TypeScript loader needs one mapping for the kernel's emitted-JS import.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

const kernel = new URL('./vendor/engine.ts', import.meta.url);
registerHooks({ resolve(specifier, context, next) {
  if (context.parentURL === kernel.href && specifier === './virtualDebugSchemas.js') {
    return next('./virtualDebugSchemas.ts', context);
  }
  return next(specifier, context);
} });
const { runVirtualDebugScenario } = await import(kernel.href);
const { actions, faultStep } = JSON.parse(readFileSync(0, 'utf8'));
const names = [null, 'start', 'stop', 'reset'];
const tickMs = 50;
if (!Array.isArray(actions) || actions.length > 64 ||
    !actions.every(a => Number.isInteger(a) && a >= 0 && a < names.length) ||
    !Number.isInteger(faultStep) || faultStep < 1 || faultStep > 64) throw Error('Invalid simulated scan sequence');
const result = runVirtualDebugScenario({
  id: 'gymnasium-interlock', tickMs, durationMs: Math.max(1, actions.length) * tickMs,
  commands: actions.flatMap((a, i) => a ? [{atMs: (i + 1) * tickMs, type: names[a]}] : []),
  faults: faultStep <= actions.length ? [{atMs: faultStep * tickMs, code: 'injected'}] : [],
});
process.stdout.write(JSON.stringify(result.trace[actions.length]));
