import type { DirectoryManagerCard } from "../../../../shared/api/overview";
import { cn } from "../../../lib/cn";

export const monoWide =
  "font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tracking-[0.12em] uppercase";

export const monoState =
  "font-['JetBrains_Mono',ui-monospace,monospace] text-[11px] font-medium tracking-widest uppercase whitespace-nowrap";

export const ringLg = "size-10! bg-transparent! text-sm ring-[#243141] sm:size-10!";
export const ringSm = "size-8! bg-transparent! text-xs ring-[#243141] sm:size-8!";

export function managerAvatarUrl(
  managers: readonly DirectoryManagerCard[],
  ref: {
    managerId?: string | null;
    displayName?: string | null;
    username?: string | null;
  },
): string | null {
  const byId = ref.managerId
    ? managers.find((manager) => manager.managerId === ref.managerId)
    : undefined;
  const byName =
    byId ??
    (ref.displayName
      ? managers.find((manager) => manager.displayName === ref.displayName)
      : undefined) ??
    (ref.username
      ? managers.find((manager) => manager.username === ref.username)
      : undefined);
  return byName?.avatarUrl ?? null;
}

export function panelEdge(index: number, count: number): string {
  return cn(
    "py-4 min-[900px]:py-4.5",
    index > 0 && "border-t border-[#1c2633]",
    index === count - 1 && "border-b border-[#1c2633]",
  );
}
