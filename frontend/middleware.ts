import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protect dashboard routes
  if (pathname.startsWith("/dashboard")) {
    const token = request.cookies.get("roadlens_token")?.value;
    
    // In client-side JS we will handle localStorage token, but we can do a secondary check here.
    // If there is no token cookie, we let it pass because client-side useAuth will do a robust verification.
    // To implement a strict server gate, we would require a cookie.
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
