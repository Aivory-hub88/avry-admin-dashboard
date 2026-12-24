import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, proxyToService, unauthorized } from "@/lib/bff";
import { serviceError } from "@/lib/serviceError";

/** Every distributor's affiliates, from the payments service. */
export async function GET(request: NextRequest) {
  const token = getAccessToken(request);
  if (!token) return unauthorized();

  const result = await proxyToService({
    service: "payments",
    path: "/api/v1/payments/partner/admin/affiliates",
    method: "GET",
    token,
  });
  if (result.status === 401) return unauthorized();
  if (result.notConfigured) {
    return NextResponse.json({ error: "Payments service is not configured" }, { status: 503 });
  }
  if (!result.ok) {
    return NextResponse.json(
      { error: serviceError(result.data, "Could not load affiliates") },
      { status: result.status >= 400 && result.status < 500 ? result.status : 502 }
    );
  }
  // Contact details: not for any cache.
  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
