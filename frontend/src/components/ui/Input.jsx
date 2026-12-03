
import { cn } from "@/lib/utils";

export default function Input({
  label,
  hint,
  error,
  id,
  className,
  ...props
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      {label && (
        <label
          htmlFor={id}
          className="text-sm font-medium text-secondary"
        >
          {label}
        </label>
      )}

      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={cn(
          "h-11 w-full rounded-xl border bg-elevated px-3.5 text-sm text-foreground",
          "placeholder:text-muted",
          "transition-colors duration-200",
          "focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error ? "border-error" : "border-border",
          className
        )}
        {...props}
      />

      {error && (
        <p id={`${id}-error`} className="text-xs text-error">
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
