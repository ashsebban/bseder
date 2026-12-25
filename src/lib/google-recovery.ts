// True when Google vouches that this person owns the one configured address. Used for account
// recovery (BETA_GOOGLE_RECOVERY_EMAIL) and for making the owner an admin (ADMIN_EMAIL).
export function canRecoverWithGoogle(
  accountEmail: string,
  configuredEmail: string | undefined,
  profile: { email?: unknown; email_verified?: unknown; hd?: unknown } | undefined,
): boolean {
  const normalize = (s: string) => s.trim().toLowerCase();
  if (!configuredEmail || !profile || profile.email_verified !== true || typeof profile.email !== "string") return false;
  const email = normalize(profile.email);
  if (email !== normalize(accountEmail) || email !== normalize(configuredEmail)) return false;
  const domain = email.split("@").at(-1);
  return domain === "gmail.com" || (typeof profile.hd === "string" && !!profile.hd && normalize(profile.hd) === domain);
}
