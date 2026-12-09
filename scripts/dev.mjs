import { spawn } from 'node:child_process';
import path from 'node:path';

const nodeBin = process.execPath;
const viteBin = path.resolve('node_modules/vite/bin/vite.js');
const serverEntry = path.resolve('server/index.js');

const apiProc = spawn(nodeBin, ['--env-file-if-exists=.env', serverEntry], { stdio: 'inherit' });
const viteProc = spawn(nodeBin, [viteBin, '--port', '5173'], { stdio: 'inherit' });

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (!apiProc.killed) apiProc.kill();
  if (!viteProc.killed) viteProc.kill();
  process.exit(code);
}

apiProc.on('exit', (code) => {
  if (!shuttingDown && code !== 0) shutdown(code ?? 1);
});

viteProc.on('exit', (code) => {
  shutdown(code ?? 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
