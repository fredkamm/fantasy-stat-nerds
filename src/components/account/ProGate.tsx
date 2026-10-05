import { Link, Outlet, useLocation } from "react-router";
import { rememberReturnTo } from "../../lib/auth/returnTo";
import { useAuth } from "../../lib/auth/useAuth";
import { MainContainer } from "../layout/MainContainer";
import { LoadingState } from "../ui/LoadingState";
import { ProPaywall } from "./ProPaywall";
import { SignInPrompt } from "./SignInPrompt";

export function ProGate() {
  const { status, me } = useAuth();
  const location = useLocation();

  if (status === "loading") return <LoadingState label="Loading your account" />;
  if (status === "signedOut" || !me) return <SignInPrompt />;
  if (!me.sleeper) {
    const returnTo = `${location.pathname}${location.search}`;
    return (
      <MainContainer className="max-w-md px-4 py-8">
        <section className="rounded-lg border border-(--border) bg-(--surface) p-5">
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            Link Sleeper to continue
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
            Tools run on your Sleeper account.
          </p>
          <Link
            to="/link-sleeper"
            className="min-h-touch mt-5 inline-flex w-full items-center justify-center rounded-md bg-(--accent) text-sm font-semibold text-(--accent-contrast)"
            onClick={() => rememberReturnTo(returnTo)}
          >
            Link Sleeper
          </Link>
        </section>
      </MainContainer>
    );
  }
  if (me.proBillingEnabled && me.user.plan !== "pro") {
    return (
      <MainContainer className="max-w-3xl">
        <ProPaywall />
      </MainContainer>
    );
  }
  return <Outlet />;
}
