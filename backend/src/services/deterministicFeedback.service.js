function deterministicFeedback(quality, job) {
  const feedback = [];
  for (const item of quality.categories) {
    if (item.score === null) feedback.push(item.key + ': ' + item.explanation);
    else if (item.numerator < item.denominator) feedback.push(item.explanation);
  }
  for (const item of job.categories) {
    if (item.denominator && item.numerator < item.denominator) feedback.push(item.key + ': ' + item.explanation);
  }
  if (job.unassessedCount) feedback.push(job.unassessedCount + ' identified requirements could not be reliably assessed.');
  return feedback;
}

module.exports = { deterministicFeedback };
