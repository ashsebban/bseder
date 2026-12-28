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
