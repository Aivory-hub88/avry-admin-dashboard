import { NextRequest } from "next/server";
import { distributorService } from "@/lib/distributorService";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  return distributorService(request, `/logins/${encodeURIComponent(id)}`, "PATCH", {
    is_active: body?.is_active,
  });
}
