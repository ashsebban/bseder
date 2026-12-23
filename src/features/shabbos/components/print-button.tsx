"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton() {
  return (
    <Button type="button" variant="secondary" className="min-h-11 gap-1.5 print:hidden" onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden="true" />Print for Shabbos
    </Button>
  );
}
