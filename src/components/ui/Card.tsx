import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  as?: "div" | "article" | "section";
  padded?: boolean;
};

export function Card({
  children,
  className,
  as: Tag = "div",
  padded = true,
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn(
        "shadow-soft rounded-lg border border-(--border) bg-(--surface)",
        padded && "p-4",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
