import { Link } from "react-router";

export function SiteHeader() {
  return (
    <header className="border-b border-(--border) bg-(--surface)/90 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="min-h-touch max-w-content mx-auto flex items-center justify-between gap-4 py-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
        <Link
          to="/"
          className="font-display text-lg font-semibold tracking-tight text-(--text-primary)"
        >
          Fantasy Stat Nerds
        </Link>
      </div>
    </header>
  );
}
