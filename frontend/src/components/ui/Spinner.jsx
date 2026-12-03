
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Spinner({
  size = 20,
  className,
  label = "Loading",
}) {
  return (
    <span
      role="status"
      aria-label={label}
      className="inline-flex items-center justify-center"
    >
      <LoaderCircle
        size={size}
        className={cn("animate-spin text-primary", className)}
      />
    </span>
  );
}
