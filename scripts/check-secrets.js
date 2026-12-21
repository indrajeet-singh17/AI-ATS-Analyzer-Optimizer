const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function git(args, input) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', input, maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status > 1 || result.status === null) throw new Error('Git secret check failed');
  return result.stdout.trim();
}

// Split literal prefixes to avoid matching this scanner. Output file names only.
const patterns = [
  'sk-' + 'or-v1-[A-Za-z0-9_-]{20,}',
  'sk-' + '(proj-)?[A-Za-z0-9_-]{32,}',
  'gh' + '[pousr]_[A-Za-z0-9]{30,}',
  'github_' + 'pat_[A-Za-z0-9_]{40,}',
  '(AKIA|ASIA)' + '[A-Z0-9]{16}',
  '-----BEGIN (RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----'
];
const forbiddenFile = /(^|\/)(\.env(?!\.example$)(\.|$)|\.npmrc$|id_(rsa|ed25519)$)|\.(pem|p12|pfx|key)$/i;
const revisions = git(['rev-list', 'HEAD']).split('\n').filter(Boolean);
const checks = [{ label: 'working tree', files: ['ls-files', '-z'], grep: [] },
  ...revisions.map(revision => ({ label: revision.slice(0, 12), files: ['ls-tree', '-rz', '--name-only', revision], grep: [revision] }))];
let failed = false;
for (const check of checks) {
  const files = git(check.files).split('\0').filter(name => forbiddenFile.test(name));
  const matches = git(['grep', '-I', '-l', '-E', '-e', patterns.join('|'), ...check.grep, '--', '.']);
  if (files.length || matches) {
    failed = true;
    console.error('Potential tracked credential in ' + check.label + ': ' + [...files, ...matches.split('\n').filter(Boolean)].join(', '));
  }
}

// In a developer checkout, ensure actual configured secret values do not appear in tracked files.
const config = path.join(root, '.env');
if (fs.existsSync(config)) {
  const values = require('../backend/node_modules/dotenv').parse(fs.readFileSync(config));
  const secrets = Object.entries(values)
    .filter(([key, value]) => /(KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)/i.test(key) &&
      value.length >= 12 && !['your_openrouter_api_key_here', 'dummy_key'].includes(value))
    .map(([, value]) => value).filter(value => !/[\r\n]/.test(value));
  if (secrets.length) {
    for (const check of checks) {
      const matches = git(['grep', '-I', '-l', '-F', '-f', '-', ...check.grep, '--', '.'], secrets.join('\n') + '\n');
      if (matches) {
        failed = true;
        console.error('Configured secret detected in tracked files in ' + check.label + ': ' + matches);
      }
    }
  }
}
if (failed) process.exitCode = 1;
else console.log('Tracked credential checks passed (working tree and reachable commits).');
