const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const request = require('supertest');
const { env, provider } = require('../helpers/testApp');
const { startServer } = require('../../src/server');
const { docx } = require('../fixtures/resumeSamples');
const { mockCoaching } = require('../fixtures/validCoaching');

function upload(server) {
  return request(server).post('/api/resume/analyze').attach('resume', docx, 'fixture.docx');
}

test('shutdown drains an accepted request and is idempotent', { timeout: 15000 }, async t => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  provider.mock.mockImplementation(async (...args) => {
    started.resolve();
    await release.promise;
    return mockCoaching(...args);
  });
  const { app, server, shutdown } = startServer({ ...env, PORT: 0 }, { host: '127.0.0.1' });
  t.after(() => { release.resolve(); server.closeAllConnections(); return shutdown(); });
  await once(server, 'listening');
  const pending = upload(server).then(response => response);
  await started.promise;
  const stopping = shutdown();
  assert.equal(app.locals.analysisReady, false);
  assert.equal(shutdown(), stopping);
  release.resolve();
  assert.equal((await pending).status, 200);
  assert.deepEqual(await stopping, { forced: false });
});

test('shutdown deadline aborts work on an active HTTP connection', { timeout: 15000 }, async t => {
  const started = Promise.withResolvers();
  const aborted = Promise.withResolvers();
  provider.mock.mockImplementation(async (_model, _system, _prompt, _timeout, signal) => {
    started.resolve();
    return new Promise((resolve, reject) => signal.addEventListener('abort', () => {
      aborted.resolve(signal.reason);
      reject(signal.reason);
    }, { once: true }));
  });
  const { server, shutdown } = startServer({ ...env, PORT: 0, SHUTDOWN_GRACE_MS: 100 }, { host: '127.0.0.1' });
  t.after(() => { server.closeAllConnections(); return shutdown(); });
  await once(server, 'listening');
  const pending = upload(server).then(() => null, error => error);
  await started.promise;
  assert.deepEqual(await shutdown(), { forced: true });
  assert.equal((await aborted.promise).category, 'cancelled');
  assert.ok(await pending);
});
