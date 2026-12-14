import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(repoRoot, '.env') });

/**
 * Starts LiveKit in dev mode via Docker when available, else livekit-server binary.
 * LIVEKIT_NODE_IP / host from LIVEKIT_URL should be your LAN IP for same‑Wi‑Fi demos.
 */
function resolveNodeIp() {
  if (process.env.LIVEKIT_NODE_IP?.trim()) return process.env.LIVEKIT_NODE_IP.trim();
  const url = process.env.LIVEKIT_URL || 'ws://127.0.0.1:7880';
  try {
    return new URL(url.replace(/^ws/i, 'http')).hostname || '127.0.0.1';
  } catch {
    return '127.0.0.1';
  }
}

const nodeIp = resolveNodeIp();
console.log(`LiveKit node-ip: ${nodeIp}`);

// Bind 0.0.0.0 so Docker port-publish reaches the process; node-ip for clients.
const dockerArgs = [
  'run',
  '--rm',
  '-p',
  '7880:7880',
  '-p',
  '7881:7881',
  '-p',
  '7882:7882/udp',
  'livekit/livekit-server',
  '--dev',
  '--bind',
  '0.0.0.0',
  '--node-ip',
  nodeIp,
];

function run(command, args) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    child.on('error', () => resolve(false));
    child.on('exit', (code) => resolve(code === 0));
  });
}

console.log('Starting LiveKit (--dev). Prefer Docker; falls back to livekit-server on PATH.');

const dockerOk = await run('docker', dockerArgs);
if (dockerOk) {
  process.exit(0);
}

console.warn('Docker run failed or unavailable; trying livekit-server --dev …');
const binOk = await run('livekit-server', ['--dev']);
if (!binOk) {
  console.error(
    'Could not start LiveKit. Install Docker or the livekit-server binary, then retry `npm run livekit`.',
  );
  process.exit(1);
}
