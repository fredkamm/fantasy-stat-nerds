import { useState } from "react";
import { cn } from "../../lib/cn";
import { initials } from "../../lib/format/managerLabel";

const sizes = {
  row: { box: "size-6", text: "text-[10px]", dim: 24 },
  xs: { box: "size-8 sm:size-9", text: "text-xs", dim: 36 },
  nav: { box: "size-7.5", text: "text-xs", dim: 30 },
  match: { box: "size-8.5", text: "text-xs", dim: 34 },
  identity: { box: "size-12", text: "text-lg", dim: 48 },
  board: { box: "size-9", text: "text-xs", dim: 36 },
  faceoff: {
    box: "size-16 min-[900px]:size-18",
    text: "text-lg min-[900px]:text-[22px]",
    dim: 72,
  },
  sm: { box: "size-10 sm:size-12", text: "text-sm", dim: 48 },
  md: { box: "size-12 sm:size-16", text: "text-sm sm:text-lg", dim: 64 },
  lg: { box: "size-16 sm:size-20", text: "text-xl sm:text-2xl", dim: 80 },
} as const;

export function ManagerAvatar({
  url,
  displayName,
  username,
  size = "sm",
  className,
}: {
  url: string | null | undefined;
  displayName: string | null;
  username: string | null;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const spec = sizes[size];
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  if (url && failedUrl !== url) {
    return (
      <img
        src={url}
        alt=""
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-(--border)",
          spec.box,
          className,
        )}
        width={spec.dim}
        height={spec.dim}
        onError={() => setFailedUrl(url)}
      />
    );
  }
  return (
    <div
      className={cn(
        "font-display flex shrink-0 items-center justify-center rounded-full bg-(--accent-soft) font-semibold text-(--accent) ring-1 ring-(--border)",
        spec.box,
        spec.text,
        className,
      )}
      aria-hidden
    >
      {initials(displayName, username)}
    </div>
  );
}
