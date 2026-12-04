import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseServer } from "@/lib/supabase/server";

/** POST only, so a link or an image on another site cannot sign anyone out. */
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServer();
  await supabase?.auth.signOut();
  // 303 turns the POST into a GET of the landing page.
  return NextResponse.redirect(new URL("/", request.nextUrl.origin), { status: 303 });
}
