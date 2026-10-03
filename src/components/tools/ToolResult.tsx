import type { ReactNode } from "react";
import { ErrorState } from "../ui/ErrorState";
import { LoadingState } from "../ui/LoadingState";

export function ToolResult<T>({
  loading,
  loadingLabel,
  error,
  onRetry,
  data,
  children,
}: {
  loading: boolean;
  loadingLabel: string;
  error: string | null;
  onRetry: () => void;
  data: T | null;
  children: (data: T) => ReactNode;
}) {
  return (
    <>
      {loading ? <LoadingState label={loadingLabel} /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={onRetry} /> : null}
      {!loading && data ? children(data) : null}
    </>
  );
}
