import { useEffect, useState } from "react";

const SLOW_AFTER_MS = 30_000;

// The backend runs on a free instance that sleeps when idle, so the first
// request after a quiet period can hang for up to a minute. Without this
// notice the skeletons alone make the dashboard look broken.
//
// The frontend can't tell a sleeping server from a broken one, so after a while
// the text stops claiming that waking up is the only possible reason.
export function ServerWakeNotice() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-lg border border-accent/20 bg-accent-soft px-4 py-3 text-sm text-accent-dark"
    >
      <span
        className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-accent/30 border-t-accent"
        aria-hidden="true"
      />
      {slow ? (
        <p>
          <span className="font-semibold">This is taking longer than usual.</span> The server may still be waking up,
          but something else could be wrong, such as the database being unavailable. Still trying.
        </p>
      ) : (
        <p>
          <span className="font-semibold">Waking up the server.</span> It sleeps when nobody is using it, so the first
          load can take up to a minute.
        </p>
      )}
    </div>
  );
}
