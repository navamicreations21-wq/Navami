import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const server = spawn(isWin ? 'node.exe' : 'node', ['server/index.js'], { stdio: 'inherit' });
const client = spawn(isWin ? 'npm.cmd' : 'npm', ['--prefix', 'client', 'run', 'dev'], { stdio: 'inherit' });

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
