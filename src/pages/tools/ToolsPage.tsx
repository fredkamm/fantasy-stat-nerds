import { Link } from "react-router";
import { ProPaywall } from "../../components/account/ProPaywall";
import { MainContainer } from "../../components/layout/MainContainer";
import { useAuth } from "../../lib/auth/useAuth";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

const COMING_SOON = [
  { title: "Injuries", detail: "Coming soon" },
  { title: "Scores · Gameday · Waivers", detail: "Coming soon" },
] as const;

export function ToolsPage() {
  useDocumentTitle(formatPageTitle("Tools"));
  const { status, me } = useAuth();
  const isPro = status === "signedIn" && me?.user.plan === "pro";
  return (
    <MainContainer className="max-w-3xl space-y-4">
      {isPro ? null : status === "signedIn" ? (
        <ProPaywall />
      ) : (
        <section className="rounded-lg border border-(--border) bg-(--surface) p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-wide text-(--warning)">PRO</p>
          <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight">
            Sign in to unlock tools
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-(--text-secondary)">
            Lineup and the rest run on your Sleeper account. Free history stays on Home.
          </p>
          <Link
            to="/sign-in"
            className="min-h-touch mt-5 inline-flex w-full items-center justify-center rounded-md bg-(--accent) text-sm font-semibold text-(--accent-contrast)"
          >
            Sign in
          </Link>
          <p className="mt-3 text-center">
            <Link to="/" className="text-sm text-(--text-secondary)">
              Back to Home
            </Link>
          </p>
        </section>
      )}

      <Link
        to="/tools/lineup"
        className="block rounded-lg border border-(--border) bg-(--surface) px-4 py-3 text-(--text-primary)"
      >
        <span className="block text-sm font-medium">Lineup</span>
        <span className="mt-0.5 block text-sm text-(--text-secondary)">
          Flags bad starters across leagues
        </span>
      </Link>

      {COMING_SOON.map((tool) => (
        <div
          key={tool.title}
          className="rounded-lg border border-(--border) bg-(--surface) px-4 py-3"
        >
          <p className="text-sm font-medium text-(--text-secondary)">{tool.title}</p>
          <p className="mt-0.5 text-sm text-(--text-secondary)">{tool.detail}</p>
        </div>
      ))}
    </MainContainer>
  );
}
