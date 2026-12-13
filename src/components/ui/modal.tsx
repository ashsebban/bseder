"use client";

import { ResponsiveDialog } from "@/components/ui/responsive-dialog";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  panelClassName?: string;
  bodyClassName?: string;
}

export function Modal({ open, onClose, title, description, children, footer, panelClassName, bodyClassName }: ModalProps) {
  return <ResponsiveDialog open={open} onClose={onClose} title={title} description={description}
    footer={footer} panelClassName={panelClassName ? cn("sm:max-w-none sm:w-[calc(100%-2rem)]", panelClassName) : undefined}
    bodyClassName={bodyClassName}>{children}</ResponsiveDialog>;
}

interface KillStreakModalProps {
  open: boolean;
  goalTitle: string;
  onForgive: () => void;
  onBacklog: () => void;
  onTrackFailure: () => void;
  onKillStreak: () => void;
  onStartAgain: () => void;
  onFalseAccusation: () => void;
}

export function KillStreakModal({
  open,
  goalTitle,
  onForgive,
  onBacklog,
  onTrackFailure,
  onKillStreak,
  onStartAgain,
  onFalseAccusation,
}: KillStreakModalProps) {
  const actions = [
    { label: "Forgive", sub: "No penalty, keep going", onClick: onForgive, variant: "secondary" as const },
    { label: "Backlog", sub: "Add to debt counter", onClick: onBacklog, variant: "secondary" as const },
    { label: "Track Failure", sub: "Mark as red on bar", onClick: onTrackFailure, variant: "secondary" as const },
    { label: "Kill Streak", sub: "End the streak", onClick: onKillStreak, variant: "destructive" as const },
    { label: "Start Again", sub: "Reset to zero, keep goal", onClick: onStartAgain, variant: "secondary" as const },
    { label: "I actually did it", sub: "False accusation — log it done", onClick: onFalseAccusation, variant: "primary" as const },
  ];

  return (
    <Modal
      open={open}
      onClose={onForgive}
      title={`Your "${goalTitle}" streak ended.`}
      description="What would you like to do?"
    >
      <div className="grid grid-cols-2 gap-2">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className={cn(
              "flex flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition",
              action.variant === "primary"
                ? "border-brand/40 bg-brand-soft/60 hover:bg-brand-soft"
                : action.variant === "destructive"
                  ? "border-destructive-line bg-destructive-soft hover:bg-destructive-soft/80"
                  : "border-line bg-surface hover:bg-surface-muted",
            )}
          >
            <span className={cn(
              "text-sm font-semibold",
              action.variant === "primary" ? "text-brand" :
              action.variant === "destructive" ? "text-destructive" : "text-text",
            )}>
              {action.label}
            </span>
            <span className="mt-0.5 text-xs text-text-subtle">{action.sub}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
