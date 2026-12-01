import { stdin } from 'node:process';

try {
  let size = 0;
  const chunks = [];
  for await (const chunk of stdin) {
    size += chunk.length;
    if (size > 65536) throw new Error('Tool input exceeds 64 KiB');
    chunks.push(chunk);
  }
  const args = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const tool = process.argv[2];
  const result = tool === 'battery_simulation'
    ? await (await import('./battery.mjs')).runBattery(tool, args)
    : (await import('./world.mjs')).runWorld(tool, args);
  console.log(JSON.stringify(result));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
