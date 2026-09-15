import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Card } from "./Card";
import { IconWell, type IconTone } from "./IconWell";

export function CollapsibleCard({
  id,
  title,
  icon,
  iconTone = "neutral",
  open,
  onToggle,
  preview,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  icon: LucideIcon;
  iconTone?: IconTone;
  open: boolean;
  onToggle: () => void;
  preview?: ReactNode;
  /** Shown under the title while the card is open. */
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  const panelId = `${id}-panel`;

  return (
    <Card padded={false} className="overflow-hidden">
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="min-h-touch flex w-full items-center gap-3 px-4 py-3 text-left sm:px-5"
        >
          <IconWell icon={icon} tone={iconTone} />
          <span className="min-w-0 flex-1">
            <span className="font-display block text-lg font-semibold text-(--text-primary)">
              {title}
            </span>
            {open && subtitle != null && subtitle !== "" ? (
              <span className="mt-0.5 block text-sm text-(--text-secondary)">
                {subtitle}
              </span>
            ) : null}
            {!open && preview != null && preview !== "" ? (
              typeof preview === "string" ? (
                <span className="mt-0.5 block truncate text-sm text-(--text-secondary)">
                  {preview}
                </span>
              ) : (
                <span className="mt-1 block text-sm text-(--text-secondary)">
                  {preview}
                </span>
              )
            ) : null}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-5 shrink-0 text-(--text-secondary) transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
      </h3>
      {open ? (
        <div
          id={panelId}
          className="border-t border-(--border) px-4 pb-4 sm:px-5 sm:pb-5"
        >
          {children}
        </div>
      ) : null}
    </Card>
  );
}
