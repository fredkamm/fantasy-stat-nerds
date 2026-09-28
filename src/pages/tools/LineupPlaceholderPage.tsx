import { Link } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function LineupPlaceholderPage() {
  useDocumentTitle(formatPageTitle("Lineup"));
  return (
    <MainContainer className="max-w-3xl space-y-4">
      <section className="rounded-lg border border-(--border) bg-(--surface) p-5">
        <p className="text-xs font-semibold tracking-wide text-(--warning)">PRO</p>
        <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight">
          Pro tool — Phase E
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
          Lineup will flag bad starters across your linked Sleeper leagues. The checker is
          not wired up yet.
        </p>
        <Link to="/tools" className="mt-4 inline-flex text-sm font-medium">
          Back to Tools
        </Link>
      </section>
    </MainContainer>
  );
}
