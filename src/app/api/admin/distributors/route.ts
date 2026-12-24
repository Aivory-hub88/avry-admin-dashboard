import { NextRequest } from "next/server";
import { distributorService } from "@/lib/distributorService";

export async function GET(request: NextRequest) {
  return distributorService(request, "", "GET");
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  return distributorService(request, "/logins", "POST", {
    company_name: body?.company_name,
    email: body?.email,
  });
}
