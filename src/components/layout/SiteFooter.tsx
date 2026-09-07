const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <div className="mt-auto border-t border-(--border) px-[max(1rem,env(safe-area-inset-left))] pt-8 pr-[max(1rem,env(safe-area-inset-right))] pb-5 text-xs text-(--text-secondary)/55">
      <p>© {YEAR} · Not affiliated with Sleeper.</p>
    </div>
  );
}
