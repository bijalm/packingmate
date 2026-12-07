export class ProviderError extends Error {
  constructor(message, { retryAfterMs = 0 } = {}) {
    super(message);
    this.name = 'ProviderError';
    this.retryAfterMs = retryAfterMs;
  }
}

export function abortableDelay(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Canceled', 'AbortError'));
    const abort = () => { clearTimeout(timer); reject(new DOMException('Canceled', 'AbortError')); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', abort); resolve(); }, milliseconds);
    signal?.addEventListener('abort', abort, { once: true });
  });
}

// Only adapters construct URLs, never user-supplied endpoints. At most two
// eight-second attempts; cancellation/429/invalid JSON never retry in a loop.
export async function requestJson(url, { signal, fetchImpl = fetch, timeoutMs = 8000, delay = abortableDelay } = {}) {
  for (let attempt = 0; attempt < 2; attempt++) {
    signal?.throwIfAborted();
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(abort, timeoutMs);
    try {
      const response = await fetchImpl(url, { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (response.status === 429) {
        const header = response.headers.get('Retry-After');
        const seconds = Number(header);
        const wait = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
        throw new ProviderError('The service is busy. Please wait and retry.', { retryAfterMs: Number.isFinite(wait) ? Math.min(30000, Math.max(0, wait)) : 0 });
      }
      if (response.status >= 500 && attempt === 0) {
        clearTimeout(timer);
        await delay(250, signal);
        continue;
      }
      if (!response.ok) throw new ProviderError('The service is unavailable. Please retry.');
      try { return await response.json(); }
      catch { throw new ProviderError('The service returned invalid data. Please retry.'); }
    } catch (error) {
      if (signal?.aborted) throw new DOMException('Canceled', 'AbortError');
      if (error instanceof ProviderError) throw error;
      if (attempt === 1) throw new ProviderError('The service could not be reached. Please retry.');
      clearTimeout(timer);
      await delay(250, signal);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }
}
