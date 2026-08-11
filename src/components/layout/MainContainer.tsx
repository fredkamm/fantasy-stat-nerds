import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type MainContainerProps = {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
};

export function MainContainer({
  children,
  className,
  narrow = false,
}: MainContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-8",
        narrow ? "max-w-3xl" : "max-w-content",
        className,
      )}
    >
      {children}
    </div>
  );
}
