"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signUpWithEmail } from "@/features/auth/actions/auth-actions";
import { cn } from "@/lib/cn";

export function SignUpForm({ googleEnabled = false }: { googleEnabled?: boolean } = {}) {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Simple password strength indicator
  const strength =
    password.length === 0 ? null
    : password.length < 8 ? "weak"
    : password.length < 12 ? "fair"
    : "strong";

  async function handleGoogleSignIn() {
    setGoogleLoading(true);
    await signIn("google", { callbackUrl: "/onboarding" });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await signUpWithEmail(displayName, email, password, inviteCode);
    if (result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    // Sign them in immediately after signup
    const res = await signIn("credentials", {
      email,
      password,
      callbackUrl: "/onboarding",
      redirect: false,
    });

    if (res?.error) {
      setError("Account created but sign-in failed. Please sign in manually.");
      setLoading(false);
      return;
    }

    window.location.href = res?.url ?? "/onboarding";
  }

  return (
    <div className="rounded-3xl border border-line/60 bg-surface p-8 shadow-panel">
      <h1 className="mb-1 text-2xl font-bold text-text">Create account</h1>
      <p className="mb-6 text-sm text-text-muted">Start keeping everything B&apos;Seder.</p>

      {googleEnabled && <>
      <Button
        variant="secondary"
        className="mb-4 w-full gap-3"
        onClick={handleGoogleSignIn}
        disabled={googleLoading}
      >
        <GoogleIcon />
        {googleLoading ? "Redirecting…" : "Sign up with Google"}
      </Button>

      <div className="my-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-line/60" />
        <span className="text-xs text-text-subtle">or</span>
        <div className="h-px flex-1 bg-line/60" />
      </div>

      </>}
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="text"
          placeholder="Your name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          required
          className={inputClass}
        />

        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className={inputClass}
        />

        <div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password (min. 12 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={12}
              className={cn(inputClass, "pr-11")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password strength bar */}
          {strength && (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="flex flex-1 gap-1">
                {(["weak", "fair", "strong"] as const).map((level, i) => (
                  <div
                    key={level}
                    className={cn(
                      "h-1 flex-1 rounded-full transition-colors",
                      strengthIndex(strength) >= i
                        ? level === "weak" ? "bg-red-400"
                          : level === "fair" ? "bg-amber-400"
                          : "bg-success"
                        : "bg-line",
                    )}
                  />
                ))}
              </div>
              <span className="text-xs text-text-subtle capitalize">{strength}</span>
            </div>
          )}
        </div>

        <input type="password" placeholder="Beta invitation code (if required)" value={inviteCode} onChange={e => setInviteCode(e.target.value)} autoComplete="off" className={inputClass} />

        {error && (
          <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>
        )}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-text-muted">
        Already have an account?{" "}
        <Link href="/auth/sign-in" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

const inputClass = cn(
  "h-12 w-full rounded-2xl border px-4 text-sm text-text placeholder:text-text-subtle",
  "bg-surface outline-none transition-colors",
  "focus:border-brand focus:ring-2 focus:ring-brand/20",
  "border-line/80",
);

function strengthIndex(s: "weak" | "fair" | "strong") {
  return s === "weak" ? 0 : s === "fair" ? 1 : 2;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
