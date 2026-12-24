import { NextRequest, NextResponse } from "next/server";
import { adminTokens, BACKEND_URL } from "@/lib/adminSignIn";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body?.challenge_token || !body?.credential) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/passkey/login/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ challenge_token: body.challenge_token, credential: body.credential }),
  }).catch(() => null);
  if (!res) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  if (!res.ok) {
    return NextResponse.json({ error: "Authentication failed" }, { status: res.status });
  }
  return adminTokens(await res.json());
}
