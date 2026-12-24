import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";
import { bffFetch } from "@/lib/bff";

export const passkeysSupported = browserSupportsWebAuthn;

/**
 * Aivory passkeys belong to aivory.uk, and browsers refuse them on any other
 * domain. On the older admin.aivory.id address this returns the same sign-in
 * page on aivory.uk, which then asks for the passkey straight away. Null when
 * passkeys work right here.
 */
export function passkeySignInUrl(hostname: string, next: string | null): string | null {
  if (hostname !== "aivory.id" && !hostname.endsWith(".aivory.id")) return null;
  const params = new URLSearchParams({ passkey: "1" });
  if (next) params.set("next", next);
  return `https://aivory.uk/admin/signin?${params}`;
}

/** The sign-in response, or null when the person closed the prompt. */
export async function signInWithPasskey(): Promise<Response | null> {
  const optionsRes = await bffFetch("/api/auth/passkey/options", { method: "POST" });
  if (!optionsRes.ok) throw new Error("Passkey sign-in is unavailable");
  const { options, challenge_token } = await optionsRes.json();
  let credential;
  try {
    credential = await startAuthentication({ optionsJSON: options });
  } catch (e) {
    // Dismissed, timed out, or no passkey on this device.
    if (["NotAllowedError", "AbortError"].includes((e as Error).name)) return null;
    throw e;
  }
  return bffFetch("/api/auth/passkey/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ challenge_token, credential }),
  });
}
