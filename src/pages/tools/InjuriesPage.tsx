import { useEffect, useState } from "react";
import type { InjuriesResponse } from "../../../shared/api/injuries";
import { MainContainer } from "../../components/layout/MainContainer";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { fetchInjuries } from "../../lib/api/injuries";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { InjuriesBoard } from "./injuries/InjuriesBoard";

export function InjuriesPage() {
  useDocumentTitle(formatPageTitle("Injuries"));
  const [data, setData] = useState<InjuriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchInjuries();
        if (!cancelled) setData(result);
      } catch (caught: unknown) {
        if (!cancelled) {
          setData(null);
          setError(
            caught instanceof Error ? caught.message : "Could not check injuries.",
          );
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
      {loading ? <LoadingState label="Checking injuries" /> : null}
      {!loading && error ? (
        <ErrorState message={error} onRetry={() => setAttempt((value) => value + 1)} />
      ) : null}
      {!loading && data ? <InjuriesBoard data={data} /> : null}
    </MainContainer>
  );
}
