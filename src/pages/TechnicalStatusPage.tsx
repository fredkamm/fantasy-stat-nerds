import { useEffect, useState } from "react";
import type { HealthResponse } from "../../shared/types/health";
import { fetchHealth } from "../lib/api/health";

type LoadState =
  | { status: "loading" }
  | { status: "ok"; data: HealthResponse }
  | { status: "error"; message: string };

export function TechnicalStatusPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const data = await fetchHealth();
        if (!cancelled) {
          setState({ status: "ok", data });
        }
      } catch (error) {
        if (!cancelled) {
          setState({
            status: "error",
            message: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">Worker API status</h1>
      <p className="text-[color:var(--text-secondary)]">
        Calls <code className="font-[family-name:var(--font-mono)]">GET /api/health</code>{" "}
        through the Cloudflare Worker.
      </p>

      {state.status === "loading" ? (
        <p className="text-[color:var(--text-secondary)]">Loading…</p>
      ) : null}

      {state.status === "error" ? (
        <p className="text-[color:var(--danger)]" role="alert">
          {state.message}
        </p>
      ) : null}

      {state.status === "ok" ? (
        <pre className="overflow-x-auto rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-sm text-[color:var(--success)]">
          {JSON.stringify(state.data, null, 2)}
        </pre>
      ) : null}
    </section>
  );
}
