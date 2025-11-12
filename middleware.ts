import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
}

export const config = {
  matcher: ["/dashboard", "/patients", "/doctors", "/appointments", "/clinical", "/laboratory", "/radiology", "/pharmacy", "/billing", "/insurance", "/beds", "/inventory", "/admin", "/reports"],
};