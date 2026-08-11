import { Link } from "react-router";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-(--border) bg-(--surface)">
      <div className="max-w-content mx-auto flex flex-col gap-2 px-4 py-6 text-sm text-(--text-secondary) sm:flex-row sm:items-center sm:justify-between">
        <p>Read-only Sleeper companion. No accounts. No edits.</p>
        <Link to="/technical-status" className="hover:text-(--text-primary)">
          Technical status
        </Link>
      </div>
    </footer>
  );
}
