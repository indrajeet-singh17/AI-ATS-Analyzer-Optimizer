const path = require('path');
const { parseEnvironment } = require('../schemas/environment.schema');

const [major, minor] = process.versions.node.split('.').map(Number);
if (major !== 22 || minor < 13) {
  throw Object.assign(new Error('Node.js 22.13 or newer in the 22.x series is required'), { code: 'UNSUPPORTED_NODE' });
}

require('dotenv').config({ path: path.join(__dirname, '../../../.env') });
module.exports = parseEnvironment(process.env);
