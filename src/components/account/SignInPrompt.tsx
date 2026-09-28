import type { ReactNode } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { rememberReturnTo } from "../../lib/auth/returnTo";
import { useAuth } from "../../lib/auth/useAuth";
import { Button } from "../ui/Button";
import { LoadingState } from "../ui/LoadingState";

export function SessionGate({ locked }: { locked: ReactNode }) {
  const { status } = useAuth();
  if (status === "loading") return <LoadingState label="Loading your account" />;
  if (status === "signedIn") return <Outlet />;
  return locked;
}

export function SignInPrompt({
  overlap = false,
  embedded = false,
}: {
  overlap?: boolean;
  /** Sits on top of a peek without adding outer margin. */
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const frame = embedded
    ? "relative z-10 w-full"
    : overlap
      ? "relative z-10 -mt-8"
      : "relative z-10 mt-8";

  return (
    <div className={frame}>
      <div className="shadow-soft mx-auto flex w-full max-w-md flex-col gap-4 rounded-lg border border-(--border) bg-(--surface-elevated) p-6">
        <h2 className="font-display text-center text-2xl font-semibold">
          Sign in to view more
        </h2>
        <Button
          type="button"
          className="w-full font-extrabold"
          onClick={() => {
            rememberReturnTo(`${location.pathname}${location.search}`);
            navigate("/sign-in");
          }}
        >
          Sign in
        </Button>
      </div>
    </div>
  );
}
