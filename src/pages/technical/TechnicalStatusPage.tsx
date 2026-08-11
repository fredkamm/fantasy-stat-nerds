import { useEffect, useState } from "react";
import type { HealthResponse } from "../../../shared/types/health";
import { MainContainer } from "../../components/layout/MainContainer";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { PageHeader } from "../../components/ui/PageHeader";
import { fetchHealth } from "../../lib/api/health";

type LoadState =
  | { status: "loading" }
  | { status: "ok"; data: HealthResponse }
  | { status: "error"; message: string };

export function TechnicalStatusPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [requestId, setRequestId] = useState(0);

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
  }, [requestId]);

  return (
    <MainContainer narrow>
      <PageHeader
        title="Technical status"
        description="Worker health check used during local development."
      />
      {state.status === "loading" ? <LoadingState label="Checking API health" /> : null}
      {state.status === "error" ? (
        <ErrorState
          message={state.message}
          onRetry={() => {
            setState({ status: "loading" });
            setRequestId((value) => value + 1);
          }}
        />
      ) : null}
      {state.status === "ok" ? (
        <pre className="overflow-x-auto rounded-lg border border-(--border) bg-(--surface) p-4 font-mono text-sm text-(--success)">
          {JSON.stringify(state.data, null, 2)}
        </pre>
      ) : null}
    </MainContainer>
  );
}
