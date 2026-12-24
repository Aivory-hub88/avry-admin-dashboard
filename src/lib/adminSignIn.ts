import { NextResponse } from "next/server";

const ALLOWED_ACCOUNT_TYPES = ["superadmin", "admin"];

// Backend service URL — available at runtime inside Docker network
export const BACKEND_URL =
  process.env.BACKEND_SERVICE_URL || "http://avry-backend:8081";

/**
 * Turn the backend's sign-in answer (password or passkey) into ours, refusing
 * accounts without admin access. The backend returns
 * { user: {...}, tokens: { access_token, refresh_token } }.
 */
export function adminTokens(data: {
  user?: { account_type?: string };
  tokens?: { access_token: string; refresh_token: string };
}): NextResponse {
  if (!data.tokens || !ALLOWED_ACCOUNT_TYPES.includes(data.user?.account_type || "")) {
    return NextResponse.json({ error: "insufficient_permissions" }, { status: 403 });
  }
  return NextResponse.json({
    access_token: data.tokens.access_token,
    refresh_token: data.tokens.refresh_token,
    token_type: "bearer",
  });
}
