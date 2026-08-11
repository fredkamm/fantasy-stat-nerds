import { AlertTriangle } from "lucide-react";
import { Button } from "./Button";

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      className="flex flex-col items-start gap-3 rounded-lg border border-(--danger) bg-(--danger-soft) p-6"
      role="alert"
    >
      <AlertTriangle className="size-5 text-(--danger)" aria-hidden />
      <div className="space-y-1">
        <h2 className="font-semibold text-(--danger)">{title}</h2>
        <p className="text-sm text-(--text-primary)">{message}</p>
      </div>
      {onRetry ? (
        <Button type="button" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
