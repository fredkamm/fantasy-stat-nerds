import { Link } from "react-router";

export function SiteHeader() {
  return (
    <header className="border-b border-(--border) bg-(--surface)/90 backdrop-blur">
      <div className="min-h-touch max-w-content mx-auto flex items-center justify-between gap-4 px-4 py-3">
        <Link
          to="/"
          className="font-display text-lg font-semibold tracking-tight text-(--text-primary)"
        >
          Fantasy Stat Nerds
        </Link>
        <p className="hidden text-sm text-(--text-secondary) sm:block">
          Historical Sleeper analytics
        </p>
      </div>
    </header>
  );
}
