import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/cn";

export type IconTone = "accent" | "warning" | "neutral" | "info" | "success" | "danger";

export function IconWell({
  icon: Icon,
  tone,
  size = "md",
}: {
  icon: LucideIcon;
  tone: IconTone;
  size?: "md" | "lg";
}) {
  const toneClass: Record<IconTone, string> = {
    accent: "bg-(--accent-soft) text-(--accent)",
    warning: "bg-(--warning-soft) text-(--warning)",
    neutral: "bg-(--surface-elevated) text-(--text-secondary)",
    info: "bg-(--info-soft) text-(--info)",
    success: "bg-(--success-soft) text-(--success)",
    danger: "bg-(--danger-soft) text-(--danger)",
  };

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "lg" ? "size-13 rounded-lg" : "size-10 rounded-md",
        toneClass[tone],
      )}
    >
      <Icon aria-hidden className="size-5" />
    </div>
  );
}
