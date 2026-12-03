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
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, matchAcceptLanguage } from "@/i18n/config";
import { LOCALE_HEADER, isMarketingPath, localizePath, splitLocale } from "@/i18n/routing";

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
  // Only the proxy may say which language a URL is in (see the language step below).
  request.headers.delete(LOCALE_HEADER);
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

  // Marketing pages have one URL per language: /faq (English), /fr/faq, /pt/faq. The prefixed ones are
  // rewritten to the real route with the language in a request header that getLocale() reads.
  let rewriteTo: URL | undefined;
  let pageLocale: string | undefined;
  const { locale: urlLocale, path: unprefixed } = splitLocale(path);
  if (urlLocale && isMarketingPath(unprefixed)) {
    const url = request.nextUrl.clone();
    url.pathname = unprefixed;
    // /en/faq is a duplicate of /faq.
    if (urlLocale === DEFAULT_LOCALE) return withCsp(NextResponse.redirect(url, 308));
    request.headers.set(LOCALE_HEADER, urlLocale);
    pageLocale = urlLocale;
    rewriteTo = url;
  } else if (isMarketingPath(path)) {
    // Unprefixed = English. Visitors who chose (cookie) or whose browser prefers another language go to
    // that language's URL. Crawlers send neither, so they always get the English page here.
    const chosen = request.cookies.get(LOCALE_COOKIE)?.value;
    const preferred = isLocale(chosen) ? chosen : matchAcceptLanguage(request.headers.get("accept-language"));
    if (preferred && preferred !== DEFAULT_LOCALE) {
      const url = request.nextUrl.clone();
      url.pathname = localizePath(path, preferred);
      return withCsp(NextResponse.redirect(url, 307));
    }
    request.headers.set(LOCALE_HEADER, DEFAULT_LOCALE);
    pageLocale = DEFAULT_LOCALE;
  }
  const pass = () => (rewriteTo ? NextResponse.rewrite(rewriteTo, { request }) : NextResponse.next({ request }));

  let response = pass();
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
          response = pass();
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
  // The language of the marketing page being viewed becomes the remembered choice, so the app pages
  // reached from it (sign-up, sign-in) render in the same language as the layout already on screen.
  // Only when the page is actually opened (a document load). Next prefetches every visible marketing link
  // (Sec-Fetch-Dest: empty), which isn't the user viewing it, and would overwrite a language they picked in
  // the app. Next strips its own prefetch headers before the proxy, so the browser's header is the signal.
  // The language switcher sets the cookie itself (setLocale) and does a full load. No header = old client.
  const fetchDest = request.headers.get("sec-fetch-dest");
  const isDocument = !fetchDest || fetchDest === "document";
  if (pageLocale && isDocument && request.cookies.get(LOCALE_COOKIE)?.value !== pageLocale) {
    response.cookies.set(LOCALE_COOKIE, pageLocale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: false });
  }
  return withCsp(response);
}

export const config = {
  // No `missing: next-router-prefetch` exclusion: any client can send that header, and skipping the
  // proxy for it would bypass the coming-soon gate and the signed-out redirect.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|geo/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
