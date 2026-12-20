const { performance } = require('node:perf_hooks');

function createDeadline(timeoutMs, { parentSignal, reason } = {}) {
  const controller = new AbortController();
  const expiresAt = performance.now() + Math.max(0, timeoutMs);
  const timeoutReason = reason || new Error('Deadline exceeded');
  const parentAbort = () => controller.abort(parentSignal.reason);
  if (parentSignal?.aborted) parentAbort();
  else parentSignal?.addEventListener('abort', parentAbort, { once: true });
  const timer = setTimeout(() => controller.abort(timeoutReason), Math.max(0, timeoutMs));

  function remainingMs() {
    const remaining = Math.max(0, Math.ceil(expiresAt - performance.now()));
    if (!remaining) controller.abort(timeoutReason);
    return remaining;
  }

  return {
    signal: controller.signal,
    remainingMs,
    check() {
      remainingMs();
      controller.signal.throwIfAborted();
    },
    dispose() {
      clearTimeout(timer);
      parentSignal?.removeEventListener('abort', parentAbort);
    }
  };
}

// The SDK receives the same signal. The race also bounds a non-cooperative
// transport or mock, and observes any eventual rejection.
function raceWithSignal(work, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(() => {
      signal.throwIfAborted();
      return work();
    }).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

function delayWithSignal(ms, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    };
    const abort = () => { cleanup(); reject(signal.reason); };
    signal.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => { cleanup(); resolve(); }, ms);
  });
}

module.exports = { createDeadline, raceWithSignal, delayWithSignal };
