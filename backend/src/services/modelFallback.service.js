const AnalysisError = require('../errors/AnalysisError');
const ProviderError = require('../errors/ProviderError');
const { createDeadline, raceWithSignal, delayWithSignal } = require('../utils/requestDeadline');
const { classifyProviderError } = require('../utils/retryPolicy');
const logger = require('../utils/logger');
const { performance } = require('node:perf_hooks');

function publicFailure(error) {
  if (error instanceof AnalysisError) return error;
  const failure = classifyProviderError(error);
  return failure.category === 'cancelled' ? failure : new AnalysisError(failure.analysisCode);
}

async function runModelFallback({ models, runtime, parentDeadline, requestId, requestModel, validate }) {
  const total = createDeadline(Math.min(runtime.totalTimeoutMs, parentDeadline?.remainingMs() ?? Infinity), {
    parentSignal: parentDeadline?.signal, reason: new ProviderError('timeout')
  });
  let lastFailure = new ProviderError('unavailable');
  try {
    for (let index = 0; index < models.length; index++) {
      total.check();
      const model = models[index];
      const modelDeadline = createDeadline(Math.min(runtime.modelTimeoutMs, total.remainingMs()), {
        parentSignal: total.signal, reason: new ProviderError('timeout')
      });
      let retryNotBefore = 0;
      try {
        for (let attempt = 0; attempt <= runtime.maxRetriesPerModel; attempt++) {
          total.check();
          try {
            modelDeadline.check();
            const raw = await raceWithSignal(() => requestModel(model, modelDeadline.remainingMs(), modelDeadline.signal), modelDeadline.signal);
            modelDeadline.check();
            total.check();
            let validated;
            try { validated = validate(raw); }
            catch { throw new ProviderError('invalid_response'); }
            modelDeadline.check();
            total.check();
            return { ...validated, modelUsed: model };
          } catch (error) {
            total.check();
            lastFailure = classifyProviderError(modelDeadline.signal.aborted ? modelDeadline.signal.reason : error);
            logger.warn('Provider attempt failed', { requestId, model, attempt: attempt + 1, category: lastFailure.category });
            if (lastFailure.terminal) throw lastFailure;
            const delay = lastFailure.retryAfterMs ?? runtime.retryDelayMs * (attempt + 1);
            if (lastFailure.category === 'rate_limit' || lastFailure.retryAfterMs !== null) {
              retryNotBefore = performance.now() + delay;
            }
            if (lastFailure.retryable && attempt < runtime.maxRetriesPerModel &&
                delay < modelDeadline.remainingMs() && delay < total.remainingMs()) {
              await delayWithSignal(delay, modelDeadline.signal);
              continue;
            }
            break;
          }
        }
      } catch (error) {
        total.check();
        lastFailure = classifyProviderError(error);
        if (lastFailure.terminal) throw lastFailure;
      } finally {
        modelDeadline.dispose();
      }
      // Account-wide rate limits can apply to the next model as well.
      const waitBeforeFallback = Math.max(0, Math.ceil(retryNotBefore - performance.now()));
      if (index < models.length - 1 && waitBeforeFallback > 0) {
        total.check();
        if (waitBeforeFallback >= total.remainingMs()) throw lastFailure;
        await delayWithSignal(waitBeforeFallback, total.signal);
      }
    }
    total.check();
    throw lastFailure;
  } catch (error) {
    throw publicFailure(total.signal.aborted ? total.signal.reason : error);
  } finally {
    total.dispose();
  }
}

module.exports = { runModelFallback };
