import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const variants = {
  primary:
    "bg-primary text-white hover:bg-primary-hover shadow-sm shadow-primary/15",
  secondary:
    "bg-elevated text-foreground hover:bg-hover border border-border",
  outline:
    "border border-border bg-transparent text-secondary hover:bg-hover hover:text-foreground",
  destructive:
    "bg-error text-white hover:bg-error/85",
  ghost:
    "bg-transparent text-secondary hover:bg-hover hover:text-foreground",
};

const sizes = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  lg: "h-11 px-5 text-sm",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  block = false,
  className,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium",
        "transition-colors duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50",
        block && "w-full",
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {loading && (
        <LoaderCircle size={16} className="animate-spin" />
      )}
      {children}
    </button>
  );
}
