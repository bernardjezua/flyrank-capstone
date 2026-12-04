import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { ANON_COOKIE } from "@/lib/trial";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Runs before every page and API request. It does three things:
 *
 * 1. Keeps the Supabase session fresh (refreshes the cookie before it expires).
 * 2. Decides what each visitor sees: "/" is the landing page for visitors and the
 *    signed-in home for members (same URL, like ChatGPT); /home, /account and
 *    /api/account need a session; /login and /signup bounce members to "/".
 * 3. Hands every browser a random id cookie so anonymous chat trials can be counted.
 *
 * The demo pages (board, sprints, chat, settings) stay open on purpose: that is the
 * trial. What they can reach is limited where the data lives: Row Level Security on
 * the database, and the trial counter in /api/chat. This file is the front door,
 * not the only lock.
 */
export async function proxy(request: NextRequest) {
  const env = getSupabasePublicEnv();
  // No project configured: plain demo mode, nothing to guard.
  if (!env) return NextResponse.next();

  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Validates the token's signature; refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims;

  // Redirects and rewrites must carry over any refreshed session cookies.
  const carry = (target: NextResponse) => {
    response.cookies.getAll().forEach((c) => target.cookies.set(c));
    return target;
  };
  const toLogin = (next: string) => {
    const url = new URL("/login", request.url);
    if (next !== "/") url.searchParams.set("next", next);
    return carry(NextResponse.redirect(url));
  };

  let result: NextResponse | null = null;

  if (pathname === "/" && signedIn) {
    result = carry(NextResponse.rewrite(new URL("/home", request.url)));
  } else if (pathname === "/home") {
    // /home is an internal route behind "/": members see it at "/", never here.
    result = signedIn ? carry(NextResponse.redirect(new URL("/", request.url))) : toLogin("/");
  } else if ((pathname === "/login" || pathname === "/signup") && signedIn) {
    result = carry(NextResponse.redirect(new URL("/", request.url)));
  } else if ((pathname === "/account" || pathname === "/welcome") && !signedIn) {
    result = toLogin(pathname);
  } else if (pathname.startsWith("/api/account") && !signedIn) {
    result = NextResponse.json({ error: "Sign in to do that." }, { status: 401 });
  }

  const out = result ?? response;
  if (!signedIn && !request.cookies.has(ANON_COOKIE)) {
    out.cookies.set(ANON_COOKIE, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return out;
}

export const config = {
  // Everything except static files and images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
