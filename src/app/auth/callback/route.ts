import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/mi-cuenta";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const target = request.nextUrl.clone();
      target.pathname = nextPath;
      target.search = "";
      return NextResponse.redirect(target);
    }
  }

  const errorUrl = request.nextUrl.clone();
  errorUrl.pathname = "/ingresar";
  errorUrl.searchParams.set("error", "link-invalido");
  return NextResponse.redirect(errorUrl);
}
