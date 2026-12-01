import { useState } from "react";
import { cn } from "../../lib/cn";
import { leagueInitials } from "./leagueIdentity";

const sizes = {
  20: { box: "size-5 rounded-sm", text: "text-[9px]", dim: 20 },
  30: { box: "size-[30px] rounded-[8px]", text: "text-[11px]", dim: 30 },
  44: {
    box: "size-11 rounded-[10px] min-[900px]:size-12",
    text: "text-[15px] min-[900px]:text-base",
    dim: 48,
  },
  48: { box: "size-12 rounded-[10px]", text: "text-base", dim: 48 },
} as const;

export function LeagueAvatar({
  name,
  url,
  size,
}: {
  name: string;
  url: string | null | undefined;
  size: 20 | 30 | 44 | 48;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const spec = sizes[size];
  if (url && !imageFailed) {
    return (
      <img
        src={url}
        alt=""
        width={spec.dim}
        height={spec.dim}
        className={cn("shrink-0 object-cover", spec.box)}
        onError={() => setImageFailed(true)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-(--surface-elevated) font-bold text-(--text-secondary)",
        spec.box,
        spec.text,
      )}
    >
      {leagueInitials(name)}
    </span>
  );
}
