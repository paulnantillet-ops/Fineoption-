import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

// Protège les pages réservées aux membres connectés.
export async function middleware(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  let ok = false;
  if (token && process.env.AUTH_SECRET) {
    try {
      await jwtVerify(token, new TextEncoder().encode(process.env.AUTH_SECRET));
      ok = true;
    } catch {}
  }
  if (!ok) {
    const url = new URL("/connexion", req.url);
    url.searchParams.set("suite", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/compte/:path*"] };
