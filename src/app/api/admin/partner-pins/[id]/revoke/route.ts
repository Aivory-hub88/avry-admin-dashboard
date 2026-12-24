import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, proxyToService, unauthorized } from "@/lib/bff";
import { serviceError } from "@/lib/serviceError";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = getAccessToken(request);
  if (!token) return unauthorized();

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const result = await proxyToService({
    service: "payments",
    path: `/api/v1/payments/partner/admin/pins/${encodeURIComponent(id)}/revoke`,
    method: "POST",
    token,
    body: { deactivate_codes: body?.deactivate_codes === true },
  });

  if (result.status === 401) return unauthorized();
  if (!result.ok) {
    return NextResponse.json(
      { error: serviceError(result.data, "Could not revoke this PIN") },
      { status: result.status >= 400 && result.status < 500 ? result.status : 502 }
    );
  }
  return NextResponse.json(result.data);
}
