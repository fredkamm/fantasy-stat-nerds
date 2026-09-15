import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";
import {
  managerSubtitle,
  managerTitle,
  type ManagerIdentityInput,
} from "../../lib/format/managerIdentity";
import { Select, type SelectOption } from "../ui/Select";
import { ManagerAvatar } from "./ManagerAvatar";

export type ManagerPickerIdentity = ManagerIdentityInput & {
  avatarUrl?: string | null;
};

export function ManagerPicker({
  id,
  label,
  manager,
  value,
  options,
  onChange,
  align = "left",
  className,
  subtitle,
  stackWhenTight = false,
}: {
  id: string;
  label: string;
  manager: ManagerPickerIdentity | null;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  align?: "left" | "right";
  className?: string;
  subtitle?: string | null;
  /** Avatar on top, name under it, below the `narrow` breakpoint. */
  stackWhenTight?: boolean;
}) {
  const title = manager ? managerTitle(manager) : "Choose manager";
  const line =
    subtitle === undefined ? (manager ? managerSubtitle(manager) : null) : subtitle;

  return (
    <Select
      id={id}
      label={label}
      labelHidden
      className={className}
      value={value}
      onChange={onChange}
      options={options}
      menuAlign={align === "right" ? "end" : "start"}
      triggerClassName={cn(
        "gap-2 p-1 sm:gap-3",
        align === "right" && "flex-row-reverse",
        stackWhenTight &&
          "max-narrow:flex-col! max-narrow:items-center max-narrow:justify-center max-narrow:gap-1",
      )}
    >
      <ManagerAvatar
        url={manager?.avatarUrl}
        displayName={manager?.displayName ?? null}
        username={manager?.username ?? null}
        size="md"
      />
      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          align === "right" ? "items-end" : "items-start",
          stackWhenTight && "max-narrow:w-full max-narrow:items-center",
        )}
      >
        <span
          className={cn(
            "font-display flex max-w-full min-w-0 items-center gap-1 text-base font-semibold text-(--text-primary) sm:text-lg",
            align === "right" && "justify-end",
            stackWhenTight && "max-narrow:justify-center",
          )}
        >
          <span className="min-w-0 truncate">{title}</span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-(--text-secondary)" />
        </span>
        {line ? (
          <span className="mt-0.5 max-w-full truncate text-xs text-(--text-secondary) sm:text-sm">
            {line}
          </span>
        ) : null}
      </span>
    </Select>
  );
}
