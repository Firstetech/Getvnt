import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Define public routes that don't require authentication
  const publicRoutes = [
    "/landing",
    "/auth/login",
    "/auth/register",
    "/api",
  ];
  
  // Check if the route is public
  const isPublicRoute = publicRoutes.some(route => 
    pathname.startsWith(route)
  );
  
  // Get the demo user from cookies or localStorage (client-side)
  // For server-side, we check if accessing protected routes without auth
  
  // For landing page and auth routes, always allow access
  if (isPublicRoute) {
    return NextResponse.next();
  }
  
  // Redirect to landing page if no auth
  // Note: In production, this would check actual JWT/session tokens
  const response = NextResponse.next();
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};