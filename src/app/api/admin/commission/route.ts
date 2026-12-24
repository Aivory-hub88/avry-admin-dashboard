import { NextRequest, NextResponse } from "next/server";
import { getAccessToken, proxyToService, unauthorized } from "@/lib/bff";
import { serviceError } from "@/lib/serviceError";

/** Distributor commission, worked out by the payments service from its ledger. */

const PATH = "/api/v1/payments/partner/admin/commission";

async function forward(request: NextRequest, method: "GET" | "POST", path: string, body?: unknown) {
  const token = getAccessToken(request);
  if (!token) return unauthorized();

  const result = await proxyToService({ service: "payments", path, method, token, body });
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
  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  return forward(request, "GET", PATH);
}

/** Mark a month as paid, or with `undo` take that mark away. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const { undo, ...payout } = body;
  return forward(request, "POST", `${PATH}/payouts${undo === true ? "/undo" : ""}`, payout);
}
