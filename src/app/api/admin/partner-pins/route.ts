import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, proxyToService, unauthorized } from "@/lib/bff";
import { serviceError } from "@/lib/serviceError";

/** Distributor PINs live in the payments service, next to the codes they permit. */

const PATH = "/api/v1/payments/partner/admin/pins";

async function forward(request: NextRequest, method: "GET" | "POST", body?: unknown) {
  const token = getAccessToken(request);
  if (!token) return unauthorized();

  const result = await proxyToService({ service: "payments", path: PATH, method, token, body });
  if (result.status === 401) return unauthorized();
  if (result.notConfigured) {
    return NextResponse.json({ error: "Payments service is not configured" }, { status: 503 });
  }
  if (!result.ok) {
    return NextResponse.json(
      { error: serviceError(result.data, "The payments service could not complete that") },
      { status: result.status >= 400 && result.status < 500 ? result.status : 502 }
    );
  }
  // The new PIN is in this response once; it must not be cached anywhere.
  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  return forward(request, "GET");
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  return forward(request, "POST", body);
}
