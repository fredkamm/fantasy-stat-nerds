import { useEffect, useState } from "react";
import type { LineupResponse } from "../../../shared/api/lineup";
import { MainContainer } from "../../components/layout/MainContainer";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { fetchLineup } from "../../lib/api/lineup";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { LineupBoard } from "./lineup/LineupBoard";

export function LineupPage() {
  useDocumentTitle(formatPageTitle("Lineup"));
  const [data, setData] = useState<LineupResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchLineup();
        if (!cancelled) setData(result);
      } catch (caught: unknown) {
        if (!cancelled) {
          setData(null);
          setError(caught instanceof Error ? caught.message : "Could not check lineups.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <MainContainer className="max-w-3xl space-y-4">
      {loading ? <LoadingState label="Checking lineups" /> : null}
      {!loading && error ? (
        <ErrorState message={error} onRetry={() => setAttempt((value) => value + 1)} />
      ) : null}
      {!loading && data ? <LineupBoard data={data} /> : null}
    </MainContainer>
  );
}
