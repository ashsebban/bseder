import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PlannerModalAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
}

export function PlannerModalCard({
  title,
  subtitle,
  onClose,
  widthClassName = "w-72",
  children,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  widthClassName?: string;
  children?: ReactNode;
  actions?: PlannerModalAction[];
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-shade/25 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={cn("rounded-2xl bg-surface p-5 shadow-2xl ring-1 ring-line", widthClassName)}>
        <p className="text-[13px] font-bold text-text">{title}</p>
        {subtitle ? <div className="mt-1 text-[12px] text-text-muted">{subtitle}</div> : null}
        {children}
        {actions && actions.length > 0 ? (
          <div className="mt-4 flex gap-2">
            {actions.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                disabled={action.disabled}
                className={cn(
                  "flex-1 rounded-lg py-2 text-[12px] font-semibold transition",
                  action.variant === "primary"
                    ? "bg-brand text-onBrand hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-40"
                    : "border border-line text-text-muted hover:bg-surfaceMuted",
                )}
              >
                {action.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
