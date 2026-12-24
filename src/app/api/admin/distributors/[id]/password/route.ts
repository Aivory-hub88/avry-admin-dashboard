import { NextRequest } from "next/server";
import { distributorService } from "@/lib/distributorService";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return distributorService(request, `/logins/${encodeURIComponent(id)}/password`, "POST");
}
