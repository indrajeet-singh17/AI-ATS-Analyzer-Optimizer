const aliases = require('../config/skillAliases.config');

const names = new Map(Object.entries(aliases).flatMap(([name, terms]) =>
  [name, ...terms].map(term => [term.toLowerCase(), name])));

function canonicalSkill(term) {
  const key = term.trim().toLowerCase();
  return names.get(key) || null;
}

module.exports = { canonicalSkill };
