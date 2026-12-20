// Free text models checked against OpenRouter's public model pages. Account
// eligibility and live inference still require deployment-side verification.
const MODEL_PRIORITY_LIST = Object.freeze([
  'meta/muse-ember-1.1:free',
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it:free'
]);

module.exports = { MODEL_PRIORITY_LIST };
