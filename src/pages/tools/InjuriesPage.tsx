import { useEffect, useState } from "react";
import type { InjuriesResponse } from "../../../shared/api/injuries";
import { MainContainer } from "../../components/layout/MainContainer";
import { ErrorState } from "../../components/ui/ErrorState";
import { LoadingState } from "../../components/ui/LoadingState";
import { fetchInjuries } from "../../lib/api/injuries";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";
import { InjuriesBoard } from "./injuries/InjuriesBoard";

const REFRESH_MS = 15_000;

export function InjuriesPage() {
  useDocumentTitle(formatPageTitle("Injuries"));
  const [data, setData] = useState<InjuriesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load(background: boolean) {
      if (!background) {
        setLoading(true);
        setError(null);
      }
      try {
        const result = await fetchInjuries();
        if (!cancelled) {
          setData(result);
          if (background) setError(null);
        }
      } catch (caught: unknown) {
        if (!cancelled && !background) {
          setData(null);
          setError(
            caught instanceof Error ? caught.message : "Could not check injuries.",
          );
        }
      } finally {
        if (!cancelled && !background) setLoading(false);
      }
    }

    void load(false);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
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
