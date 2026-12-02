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
  layout = "row",
  avatarSize,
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
  /** Stacked avatar and name, or a horizontal row. */
  layout?: "stack" | "row";
  avatarSize?: "faceoff" | "identity" | "board";
}) {
  const stacked = layout === "stack";
  const title = manager ? managerTitle(manager) : "Choose manager";
  const line =
    subtitle === undefined ? (manager ? managerSubtitle(manager) : null) : subtitle;
  const size = avatarSize ?? (stacked ? "faceoff" : "identity");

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
        "min-h-0! bg-transparent! p-0! hover:bg-transparent!",
        stacked
          ? "flex-col! items-center! justify-center gap-2"
          : "items-center justify-start gap-3",
      )}
    >
      <ManagerAvatar
        url={manager?.avatarUrl}
        displayName={manager?.displayName ?? null}
        username={manager?.username ?? null}
        size={size}
      />
      <span
        className={cn(
          "flex min-w-0 flex-col",
          stacked ? "w-full items-center" : "min-w-0 items-start",
        )}
      >
        <span
          className={cn(
            "font-display flex max-w-full min-w-0 items-center gap-1.5 font-bold tracking-[-0.02em] text-(--text-primary)",
            stacked
              ? "justify-center text-[16px] min-[900px]:text-[20px]"
              : "text-[18px]",
          )}
        >
          <span className="min-w-0 truncate">{title}</span>
          <PickerCaret />
        </span>
        {!stacked && line ? (
          <span className="mt-0.75 block max-w-full truncate text-[13px] text-[#76879b]">
            {line}
          </span>
        ) : null}
      </span>
    </Select>
  );
}

export function PickerCaret() {
  return (
    <span
      aria-hidden
      className="-mt-0.75 inline-block size-1.75 shrink-0 rotate-45 border-r-[1.5px] border-b-[1.5px] border-(--text-secondary)"
    />
  );
}
