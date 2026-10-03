import type { ReactNode } from "react";

export function PlayerName({
  name,
  meta,
  variant,
}: {
  name: string;
  meta?: string | null;
  variant: "title" | "swap";
}) {
  if (variant === "swap") {
    return (
      <p className="truncate text-sm text-(--text-primary)">
        {name}
        {meta ? <span className="text-(--text-secondary)"> {meta}</span> : null}
      </p>
    );
  }
  return (
    <p className="font-semibold text-(--text-primary)">
      {name}
      {meta ? <span className="font-normal text-(--text-secondary)"> {meta}</span> : null}
    </p>
  );
}

export function PlayerRow({
  name,
  meta,
  detail,
  trailing,
  variant,
}: {
  name: string;
  meta?: string | null;
  detail?: string;
  trailing?: ReactNode;
  variant: "injury" | "swap";
}) {
  const Tag = variant === "swap" ? "li" : "div";
  return (
    <Tag
      className={
        variant === "injury"
          ? "flex items-start justify-between gap-3 px-4 py-3"
          : "flex items-start justify-between gap-3"
      }
    >
      <div className="min-w-0">
        <PlayerName
          name={name}
          meta={meta}
          variant={variant === "swap" ? "swap" : "title"}
        />
        {detail ? (
          <p
            className={
              variant === "injury"
                ? "mt-0.5 text-sm text-(--text-secondary)"
                : "text-sm text-(--text-secondary)"
            }
          >
            {detail}
          </p>
        ) : null}
      </div>
      {trailing}
    </Tag>
  );
}
