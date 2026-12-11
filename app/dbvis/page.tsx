import { notFound } from "next/navigation";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { SchemaVisualizer } from "@/features/dbvis/components/schema-visualizer";

export default async function DbVisPage() {
  const cu = await getCurrentActiveUser();
  if (!cu?.user.isAdmin) notFound();
  return <SchemaVisualizer />;
}
