import { spawn } from 'node:child_process';

const services = [
  { name: 'backend', args: ['run', 'dev', '--prefix', 'backend'] },
  { name: 'frontend', args: ['run', 'dev', '--prefix', 'frontend'] },
];

const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  process.exit(exitCode);
}

for (const service of services) {
  const child = spawn('npm', service.args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
  });

  child.stdout?.on('data', (chunk) => {
    process.stdout.write(`[${service.name}] ${chunk}`);
  });

  child.stderr?.on('data', (chunk) => {
    process.stderr.write(`[${service.name}] ${chunk}`);
  });

  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      shutdown(code ?? 1);
    }
  });

  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
