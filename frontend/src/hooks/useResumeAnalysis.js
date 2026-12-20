import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { analyzeResume } from '../services/api';
import { adaptAnalysisResponse } from '../adapters/analysisResponse';
import { describeApiError, isCancelledRequest } from '../utils/apiErrors';

const initial = { status: 'idle', error: null };
const activeStatuses = new Set(['preparing', 'uploading', 'processing']);

export function useResumeAnalysis({ onStart, onCompleted } = {}) {
  const [state, setState] = useState(initial);
  const [retryAt, setRetryAt] = useState(null);
  const active = useRef(null);
  const retryUntil = useRef(null);

  function cancel() {
    const request = active.current;
    if (!request) return;
    active.current = null;
    request.abort();
    setState({ status: 'cancelled', error: null });
  }

  useLayoutEffect(() => {
    // A page restored from browser history must not resume an abandoned request.
    window.addEventListener('pagehide', cancel);
    return () => {
      window.removeEventListener('pagehide', cancel);
      const request = active.current;
      active.current = null;
      request?.abort();
    };
  }, []);

  useEffect(() => {
    if (retryAt === null) return;
    let timer;
    function releaseWhenDue() {
      if (retryUntil.current !== retryAt) return;
      const remaining = retryAt - Date.now();
      if (remaining <= 0) {
        retryUntil.current = null;
        setRetryAt(null);
      } else {
        timer = setTimeout(releaseWhenDue, Math.min(remaining, 2147483647));
      }
    }
    releaseWhenDue();
    return () => clearTimeout(timer);
  }, [retryAt]);

  async function start(file, jobDescription, analysisMode) {
    // The synchronous lock covers clicks before React renders the disabled button.
    if (active.current || !file || retryUntil.current > Date.now()) return;
    const request = new AbortController();
    active.current = request;
    const isCurrent = () => active.current === request && !request.signal.aborted;
    setState({ status: 'preparing', error: null });

    function fail(error) {
      const description = describeApiError(error);
      if (description.retryAt) {
        retryUntil.current = description.retryAt;
        setRetryAt(description.retryAt);
      }
      setState({ status: 'failed', error: description });
    }

    try {
      onStart?.();
      const response = await analyzeResume(file, jobDescription, analysisMode, {
        signal: request.signal,
        onPhaseChange: status => {
          if (isCurrent() && (status === 'uploading' || status === 'processing')) {
            setState(previous => !isCurrent() || previous.status === 'processing' ? previous : { status, error: null });
          }
        }
      });
      if (!isCurrent()) return;
      if (response?.success === false) {
        fail({ response: { data: response } });
        return;
      }
      let result;
      try {
        result = adaptAnalysisResponse(response);
      } catch {
        fail({ code: 'INVALID_ANALYSIS_RESPONSE' });
        return;
      }
      setState({ status: result.meta.analysisMode === 'partial' ? 'partial' : 'completed', error: null });
      onCompleted?.(result);
    } catch (error) {
      if (!isCurrent()) return;
      if (isCancelledRequest(error)) setState({ status: 'cancelled', error: null });
      else fail(error);
    } finally {
      if (active.current === request) active.current = null;
    }
  }

  function clearFeedback() {
    if (!active.current) setState(initial);
  }

  return {
    ...state, start, cancel, clearFeedback,
    loading: activeStatuses.has(state.status),
    retryBlocked: retryAt !== null && retryAt > Date.now()
  };
}
