import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export default async function SignInPage() {
  const currentUser = await getCurrentActiveUser();
  if (currentUser) {
    redirect(currentUser.user.onboardingComplete ? "/planner" : "/onboarding");
  }

  return (
    <Suspense>
      <SignInForm googleEnabled={Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET)} resetEnabled={Boolean(process.env.RESEND_API_KEY && process.env.NEXTAUTH_URL)} />
    </Suspense>
  );
}
