import { Link } from "react-router";

const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-(--border) bg-(--surface)">
      <div className="max-w-content mx-auto flex flex-col gap-1 px-4 py-6 text-sm text-(--text-secondary) sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <Link
          to="/"
          className="font-display font-semibold text-(--text-primary) hover:opacity-90"
        >
          Fantasy Stat Nerds
        </Link>
        <p>
          © {YEAR} · Not affiliated with Sleeper. Public data only.
        </p>
      </div>
    </footer>
  );
}
