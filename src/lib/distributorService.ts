import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, proxyToService, unauthorized } from "@/lib/bff";
import { serviceError } from "@/lib/serviceError";

/** Distributor logins live in the payments service, apart from Aivory accounts. */
export async function distributorService(
  request: NextRequest,
  path: string,
  method: "GET" | "POST" | "PATCH",
  body?: unknown
) {
  const token = getAccessToken(request);
  if (!token) return unauthorized();

  const result = await proxyToService({
    service: "payments",
    path: `/api/v1/payments/partner/admin/distributors${path}`,
    method,
    token,
    body,
  });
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
  // May hold a new password, which is shown once and must not be cached.
  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
