// Playwright-only loopback server. The production app is loaded after testApp
// installs its environment, logger and OpenRouter boundary replacements.
const { provider, env } = require('./testApp');
const { createApp } = require('../../src/app');
const express = require('express');
const path = require('node:path');
const { mockCoaching } = require('../fixtures/validCoaching');

const frontend = path.resolve(__dirname, '../../../frontend');
const output = path.join(frontend, '.e2e-dist');

let cancellations = 0;
provider.mock.mockImplementation(async (model, system, prompt, timeout, signal) => {
  if (prompt.includes('Fixture provider outage')) {
    throw Object.assign(new Error('Synthetic provider outage'), { status: 401 });
  }
  if (prompt.includes('Fixture cancellation hold')) {
    return new Promise((resolve, reject) => {
      const abort = () => { cancellations++; reject(signal.reason); };
      if (signal.aborted) abort();
      else signal.addEventListener('abort', abort, { once: true });
    });
  }
  const coaching = JSON.parse(await mockCoaching(model, system, prompt));
  const marker = '\nSOURCE REFERENCES JSON:\n';
  const start = prompt.lastIndexOf(marker) + marker.length;
  const sources = JSON.parse(prompt.slice(start, prompt.indexOf('\nEND SOURCE REFERENCES', start)));
  const reviewed = sources.find(source => source.original === 'Reviewed reports.');
  if (reviewed) {
    coaching.improvedBulletPoints = [{
      sourceId: reviewed.sourceId, original: reviewed.original, improved: 'Evaluated reports.', metricSuggestions: ['impact']
    }];
  }
  return JSON.stringify(coaching);
});

const app = express();
const port = 4187;
app.get('/__test/ready', (req, res) => res.json({ ready: true }));
app.get('/__test/provider', (req, res) => res.json({ calls: provider.mock.callCount(), cancellations }));
const api = createApp({
  ...env, FRONTEND_URL: 'http://127.0.0.1:' + port,
  API_MAX_REQUESTS: 500, ANALYSIS_MAX_REQUESTS: 100, ANALYSIS_MAX_CONCURRENT: 1
});
app.use(express.static(output));
for (const { source } of require('../../../frontend/vercel.json').rewrites) {
  app.get(source, (req, res) => res.sendFile(path.join(output, 'index.html')));
}
let listening = 0;
function ready() {
  if (++listening !== 2) return;
  console.log('Synthetic browser test server ready');
  process.send?.({ ready: true });
}
const servers = [app.listen(port, '127.0.0.1', ready), api.listen(4188, '127.0.0.1', ready)];

let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  let remaining = servers.length;
  for (const server of servers) {
    server.close(() => {
      if (--remaining === 0 && process.connected) process.disconnect();
    });
    server.closeAllConnections();
  }
}
process.on('message', message => { if (message?.shutdown) shutdown(); });
process.once('disconnect', shutdown);
