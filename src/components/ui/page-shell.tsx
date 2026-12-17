import * as React from "react";
import { cn } from "@/lib/cn";

export function PageShell({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "min-h-screen bg-canvas text-text",
        className,
      )}
      {...props}
    />
  );
}

export function PageContainer({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full min-w-0 max-w-[1360px] px-4 py-3 md:px-8 md:py-6", className)} {...props} />;
}
