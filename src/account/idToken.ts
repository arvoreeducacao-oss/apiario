import { fromBase64Url, fromUtf8 } from "@/bytes/bytes";
import { company } from "@/company/company";

export type Person = { email: string; name: string };

export type Credential = { token: string; issuedAt: number; person: Person };

const USABLE_MS = 8 * 60 * 1000;

function claimsOf(token: string): Record<string, unknown> | null {
  const bytes = fromBase64Url(token.split(".")[1] ?? "");
  if (!bytes) {
    return null;
  }
  try {
    const claims: unknown = JSON.parse(fromUtf8(bytes));
    return typeof claims === "object" && claims !== null
      ? (claims as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function readCredential(token: string): Credential | null {
  const claims = claimsOf(token);
  if (typeof claims?.email !== "string" || typeof claims.iat !== "number") {
    return null;
  }
  const name = typeof claims.name === "string" ? claims.name : claims.email;
  return { token, issuedAt: claims.iat * 1000, person: { email: claims.email, name } };
}

export function isUsable({ issuedAt }: Credential, now: number): boolean {
  return now - issuedAt < USABLE_MS;
}

export function isCompanyAccount({ email }: Person): boolean {
  const domain = email.slice(email.lastIndexOf("@") + 1).toLowerCase();
  return company.signIn.domains.includes(domain);
}
