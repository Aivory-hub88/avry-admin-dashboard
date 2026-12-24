import { NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/adminSignIn";

export async function POST() {
  const res = await fetch(`${BACKEND_URL}/api/v1/auth/passkey/login/options`, {
    method: "POST",
    cache: "no-store",
  }).catch(() => null);
  if (!res?.ok) return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  return NextResponse.json(await res.json());
}
