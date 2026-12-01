import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  COMING_SOON_PATH,
  PREVIEW_COOKIE,
  PREVIEW_PARAM,
  isAlwaysAllowed,
  isComingSoon,
  matchesBypassToken,
} from "@/lib/coming-soon";

// Refreshes the Supabase session cookie and performs an optimistic redirect for signed-out users.
// This is NOT the authorization boundary: every page, action and service re-validates on the server.
function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    // 'strict-dynamic' lets Next's nonce'd bootstrap load its chunks; nothing else can run.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Radix/sonner set inline style attributes, which nonces cannot cover.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(nonce);
  // Next.js reads the nonce from the request's CSP header and applies it to its own scripts.
  request.headers.set("x-nonce", nonce);
  request.headers.set("Content-Security-Policy", csp);
  const withCsp = (res: NextResponse) => {
    res.headers.set("Content-Security-Policy", csp);
    return res;
  };

  const path = request.nextUrl.pathname;

  // Pre-launch gate (COMING_SOON=true). Runs before anything else so no app route is reachable.
  if (isComingSoon() && !isAlwaysAllowed(path)) {
    const preview = request.nextUrl.searchParams.get(PREVIEW_PARAM);
    if (matchesBypassToken(preview)) {
      // Remember the bypass, then drop the token from the address bar.
      const url = request.nextUrl.clone();
      url.searchParams.delete(PREVIEW_PARAM);
      const res = NextResponse.redirect(url);
      res.cookies.set(PREVIEW_COOKIE, preview!, {
        httpOnly: true,
        secure: process.env.NODE_ENV !== "development",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
      return withCsp(res);
    }
    if (!matchesBypassToken(request.cookies.get(PREVIEW_COOKIE)?.value)) {
      if (path.startsWith("/api/")) {
        return NextResponse.json({ error: "coming_soon" }, { status: 503, headers: { "Retry-After": "86400" } });
      }
      const url = request.nextUrl.clone();
      url.pathname = COMING_SOON_PATH;
      url.search = "";
      const res = NextResponse.rewrite(url, { request });
      res.headers.set("X-Robots-Tag", "noindex, nofollow");
      return withCsp(res);
    }
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected = path.startsWith("/workspace/") || path.startsWith("/onboarding") || path.startsWith("/admin");
  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("next", path);
    return withCsp(NextResponse.redirect(url));
  }
  return withCsp(response);
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|geo/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
  ],
};
