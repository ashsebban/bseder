import { redirect } from "next/navigation";
import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function ForgotPasswordPage() {
  const currentUser = await getCurrentActiveUser();
  if (currentUser) {
    redirect(currentUser.user.onboardingComplete ? "/planner" : "/onboarding");
  }

  if (!process.env.RESEND_API_KEY || !process.env.NEXTAUTH_URL) {
    return <div className="rounded-3xl border border-line/60 bg-surface p-8 shadow-panel"><h1 className="text-xl font-bold text-text mb-3">Account recovery</h1><p className="text-sm text-text-muted mb-5">Password reset emails are not available in this beta yet. Use your linked Google account if enabled, or contact the beta administrator for recovery.</p><Link href="/auth/sign-in" className="text-sm font-medium text-brand hover:underline">Back to sign in</Link></div>;
  }
  return <ForgotPasswordForm />;
}
