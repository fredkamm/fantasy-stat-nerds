import { Link } from "react-router";

export function HomePage() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-[color:var(--text-primary)]">
        Technical app shell
      </h1>
      <p className="max-w-2xl text-[color:var(--text-secondary)]">
        Phase 01 foundation only. This page proves React, React Router, and Tailwind are
        wired. Product pages arrive in later phases.
      </p>
      <p>
        <Link
          className="inline-flex rounded-md bg-[color:var(--accent)] px-4 py-2 text-sm font-medium text-[color:var(--background)]"
          to="/technical-status"
        >
          Check Worker API
        </Link>
      </p>
    </section>
  );
}
