import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

// Encrypts the key Google gives us, so a copy of the database alone can't open anyone's calendar.
// It is tied to the account, so it can't be moved to another one. Changing AUTH_SECRET makes
// everyone connect again.
const keyFrom = (secret: string) => Buffer.from(hkdfSync("sha256", secret, "", "beseder google calendar v1", 32));

export function seal(text: string, userId: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(secret), iv);
  cipher.setAAD(Buffer.from(userId));
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

/** Null when it was changed, belongs to someone else, or was sealed with another secret. */
export function open(sealed: string, userId: string, secret: string): string | null {
  try {
    const all = Buffer.from(sealed, "base64");
    const decipher = createDecipheriv("aes-256-gcm", keyFrom(secret), all.subarray(0, 12), { authTagLength: 16 });
    decipher.setAAD(Buffer.from(userId));
    decipher.setAuthTag(all.subarray(12, 28));
    return Buffer.concat([decipher.update(all.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
