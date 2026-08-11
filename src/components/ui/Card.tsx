import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

type CardProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  as?: "div" | "article" | "section";
};

export function Card({ children, className, as: Tag = "div", ...props }: CardProps) {
  return (
    <Tag
      className={cn(
        "rounded-lg border border-(--border) bg-(--surface) p-4 shadow-soft",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
