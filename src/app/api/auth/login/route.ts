import { NextRequest, NextResponse } from "next/server";
import { adminTokens, BACKEND_URL } from "@/lib/adminSignIn";

export async function POST(request: NextRequest) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required" },
      { status: 400 }
    );
  }

  try {
    // Call the backend auth service
    const backendRes = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!backendRes.ok) {
      const status = backendRes.status;
      if (status === 401 || status === 400) {
        return NextResponse.json(
          { error: "Invalid email or password" },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: "Authentication failed" },
        { status: status }
      );
    }

    return adminTokens(await backendRes.json());
  } catch (err) {
    console.error("[admin/auth/login] Backend error:", err);
    return NextResponse.json(
      { error: "Service unavailable" },
      { status: 503 }
    );
  }
}
