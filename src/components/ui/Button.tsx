import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "md" | "sm";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
};

const variantClass: Record<ButtonVariant, string> = {
  primary: "bg-(--accent) text-(--accent-contrast) hover:brightness-110",
  secondary:
    "border border-(--border) bg-(--surface) text-(--text-primary) hover:bg-(--surface-elevated)",
  ghost: "text-(--text-primary) hover:bg-(--surface-elevated)",
  danger: "bg-(--danger) text-(--accent-contrast) hover:brightness-110",
};

const sizeClass: Record<ButtonSize, string> = {
  md: "min-h-touch px-4 text-sm",
  sm: "min-h-10 px-3 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-md font-medium transition",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variantClass[variant],
        sizeClass[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
