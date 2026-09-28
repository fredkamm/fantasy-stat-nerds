import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  labelClassName?: string;
  hint?: string;
  error?: string;
};

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { label, labelClassName, hint, error, id, className, ...props },
  ref,
) {
  const inputId = id ?? props.name ?? label.replace(/\s+/g, "-").toLowerCase();

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label
        className={cn("text-sm text-(--text-secondary)", labelClassName)}
        htmlFor={inputId}
      >
        {label}
      </label>
      <input
        id={inputId}
        className={cn(
          "min-h-touch w-full rounded-md border border-(--border) bg-(--surface) px-3 text-base",
          "text-(--text-primary) placeholder:text-(--text-secondary)",
          error && "border-(--danger)",
          className,
        )}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={
          error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
        }
        {...props}
        ref={ref}
      />
      {hint && !error ? (
        <p id={`${inputId}-hint`} className="text-sm text-(--text-secondary)">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className="text-sm text-(--danger)" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});
