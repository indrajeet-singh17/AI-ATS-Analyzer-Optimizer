const path = require('path');
const { parseEnvironment } = require('../schemas/environment.schema');

require('dotenv').config({ path: path.join(__dirname, '../../../.env') });
module.exports = parseEnvironment(process.env);
