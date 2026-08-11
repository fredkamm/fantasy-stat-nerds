import { NavLink, Outlet } from "react-router";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "rounded-md px-3 py-2 text-sm transition-colors",
    isActive
      ? "bg-[color:var(--surface-elevated)] text-[color:var(--text-primary)]"
      : "text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]",
  ].join(" ");

export function AppShell() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[color:var(--border)] bg-[color:var(--surface)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <p className="text-sm font-semibold tracking-wide text-[color:var(--text-primary)]">
            Fantasy Stat Nerds
          </p>
          <nav className="flex gap-1" aria-label="Technical navigation">
            <NavLink to="/" className={linkClass} end>
              Shell
            </NavLink>
            <NavLink to="/technical-status" className={linkClass}>
              API check
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <Outlet />
      </main>
    </div>
  );
}
