import { Link } from "react-router";
import { cn } from "../../lib/cn";

type SiteHeaderProps = {
  /** Quieter chrome for the homepage landing composition. */
  variant?: "default" | "minimal";
};

export function SiteHeader({ variant = "default" }: SiteHeaderProps) {
  return (
    <header
      className={cn(
        "pt-[env(safe-area-inset-top)]",
        variant === "default" &&
          "border-b border-(--border) bg-(--surface)/90 backdrop-blur",
      )}
    >
      <div className="min-h-touch max-w-content mx-auto flex items-center justify-between gap-4 py-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
        <Link
          to="/"
          className="font-display text-base font-semibold tracking-tight text-(--text-primary) sm:text-lg"
        >
          Fantasy Stat Nerds
        </Link>
      </div>
    </header>
  );
}
