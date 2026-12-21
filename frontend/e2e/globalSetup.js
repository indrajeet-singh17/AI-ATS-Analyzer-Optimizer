import { fork, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export default async function globalSetup() {
  const frontend = fileURLToPath(new URL('../', import.meta.url));
  const build = spawnSync(process.execPath, [
    path.join(frontend, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', '.e2e-dist'
  ], {
    cwd: frontend, env: { ...process.env, VITE_API_URL: 'http://127.0.0.1:4188', VERCEL: '', VERCEL_ENV: '', NODE_ENV: 'production' },
    stdio: 'inherit', timeout: 120_000
  });
  if (build.error || build.status !== 0) throw new Error('Browser test build failed', { cause: build.error });

  // Manage the exact test-server child over IPC, including on Windows.
  const server = fork(path.resolve(frontend, '../backend/tests/helpers/browserServer.js'), [], {
    cwd: frontend, stdio: ['ignore', 'inherit', 'inherit', 'ipc']
  });
  let timer;
  try {
    await new Promise((resolve, reject) => {
      server.once('message', message => message?.ready ? resolve() : reject(new Error('Unexpected browser server startup response')));
      server.once('exit', code => reject(new Error('Browser server exited before readiness: ' + code)));
      server.once('error', reject);
      timer = setTimeout(() => reject(new Error('Browser server startup timed out')), 20_000);
    });
  } catch (error) {
    server.kill();
    throw error;
  } finally {
    clearTimeout(timer);
  }

  return async () => {
    if (server.exitCode !== null || server.signalCode !== null) return;
    const exited = once(server, 'exit');
    let timeout;
    try {
      if (server.connected) server.send({ shutdown: true });
      await Promise.race([exited, new Promise(resolve => {
        timeout = setTimeout(() => {
          server.kill();
          resolve();
        }, 5000);
      })]);
    } finally {
      clearTimeout(timeout);
    }
    await exited;
  };
}
