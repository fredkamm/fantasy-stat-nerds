import { NavLink } from "react-router";

export function SignedOutCard({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="rounded-lg border border-(--border) bg-(--background) p-3">
      <p className="text-sm font-semibold text-(--text-primary)">Not signed in</p>
      <p className="mt-1 text-sm leading-snug text-(--text-secondary)">
        Sign in to save leagues and unlock Pro tools.
      </p>
      <NavLink
        to="/sign-in"
        onClick={onNavigate}
        className="min-h-touch mt-3 inline-flex w-full items-center justify-center rounded-md bg-(--accent) text-sm font-semibold text-(--accent-contrast)"
      >
        Sign in
      </NavLink>
    </div>
  );
}
