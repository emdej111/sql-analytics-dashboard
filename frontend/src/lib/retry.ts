import { ApiError } from "../api/client";

// Together these cover the minute or so the free backend needs to wake up.
const MAX_ATTEMPTS = 15;
const RETRY_DELAY_MS = 5000;

interface RetryOptions {
  /** Names the request in console warnings. */
  label: string;
  /** Stops further attempts once the caller no longer needs the result. */
  isCancelled: () => boolean;
  /** Runs after every failed attempt, including the last one. */
  onAttemptFailed?: () => void;
}

// A 4xx means the request itself is wrong (e.g. start date after end date), so
// repeating it can't help. Everything else may be the backend still waking up.
function isRetryable(error: unknown): boolean {
  return !(error instanceof ApiError && error.status >= 400 && error.status < 500);
}

/** Repeats a failing request and throws the last error once it gives up. */
export async function withRetry<T>(
  request: () => Promise<T>,
  { label, isCancelled, onAttemptFailed }: RetryOptions,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await request();
    } catch (error) {
      if (isCancelled()) throw error;
      console.warn(`${label} failed (attempt ${attempt} of ${MAX_ATTEMPTS})`, error);
      onAttemptFailed?.();
      if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      if (isCancelled()) throw error;
    }
  }
}
