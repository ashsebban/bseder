import type { Metadata } from "next";
import { PublicPage } from "@/components/layout/public-page";
import { ContactForm } from "@/features/contact/components/contact-form";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export const metadata: Metadata = { title: "Contact · Beseder", description: "Send a message to the person who makes Beseder." };

export default async function ContactPage() {
  const current = await getCurrentActiveUser();
  return (
    <PublicPage>
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-text">Send us a message</h1>
      <p className="mt-3 text-base leading-relaxed text-text">A question, a problem, an idea, or something about your information. We’ll write back by email.</p>
      <ContactForm email={current?.user.email ?? ""} />
    </PublicPage>
  );
}
