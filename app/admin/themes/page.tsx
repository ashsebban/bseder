import { AppNav } from "@/components/layout/app-nav";
import { PageContainer, PageShell } from "@/components/ui/page-shell";
import { ThemeLab } from "@/features/admin/components/theme-lab";

// app/admin/layout.tsx only lets admins in.
export default function ThemeLabPage() {
  return <PageShell><AppNav pageBar /><PageContainer className="pb-24 md:pb-16"><ThemeLab /></PageContainer></PageShell>;
}
