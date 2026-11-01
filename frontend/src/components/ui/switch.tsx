import * as React from "react";
import { cn } from "@/lib/utils";

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "sm" | "default";
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
}

export function Switch({
  checked: controlledChecked,
  defaultChecked = false,
  onCheckedChange,
  size = "default",
  disabled = false,
  className,
  id,
  "aria-label": ariaLabel,
}: SwitchProps) {
  const [uncontrolledChecked, setUncontrolledChecked] = React.useState(defaultChecked);
  const isControlled = controlledChecked !== undefined;
  const isChecked = isControlled ? controlledChecked : uncontrolledChecked;

  const handleToggle = () => {
    if (disabled) return;
    const next = !isChecked;
    if (!isControlled) {
      setUncontrolledChecked(next);
    }
    onCheckedChange?.(next);
  };

  const isSm = size === "sm";

  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={isChecked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleToggle}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        isSm ? "h-4 w-7" : "h-5 w-9",
        isChecked ? "bg-primary" : "bg-neutral-300 dark:bg-neutral-700",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block rounded-full bg-background shadow-md ring-0 transition duration-200 ease-in-out",
          isSm ? "size-3 mt-0.5" : "size-4 mt-0.5",
          isChecked
            ? isSm
              ? "translate-x-3.5"
              : "translate-x-4.5"
            : "translate-x-0.5"
        )}
      />
    </button>
  );
}
