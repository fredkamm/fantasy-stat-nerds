import { Link } from "react-router";
import { MainContainer } from "../../components/layout/MainContainer";
import { useDocumentTitle } from "../../lib/seo/useDocumentTitle";
import { formatPageTitle } from "../../lib/seo/site";

export function SignInPlaceholderPage() {
  useDocumentTitle(formatPageTitle("Sign in"));
  return (
    <MainContainer className="max-w-lg">
      <section className="rounded-lg border border-(--border) bg-(--surface) p-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
          Coming in Phase B. Magic-link sign-in is not available yet. History search on
          Home stays free.
        </p>
        <Link to="/" className="mt-4 inline-flex text-sm font-medium">
          Back to Home
        </Link>
      </section>
    </MainContainer>
  );
}
