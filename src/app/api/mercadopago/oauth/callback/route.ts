import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteBaseUrl } from "@/lib/email/resend";
import {
  exchangeOAuthCode,
  verifyWorkshopOAuthState,
} from "@/lib/payments/mercadopago";

export async function GET(request: NextRequest) {
  const baseUrl = getSiteBaseUrl();
  const pagosUrl = `${baseUrl}/talleres?tab=pagos`;
  const searchParams = request.nextUrl.searchParams;

  const mpError = searchParams.get("error");
  if (mpError) {
    return NextResponse.redirect(
      `${pagosUrl}&mp_error=${encodeURIComponent(mpError)}`
    );
  }

  const code = searchParams.get("code")?.trim();
  const state = searchParams.get("state")?.trim();
  if (!code || !state) {
    return NextResponse.redirect(`${pagosUrl}&mp_error=missing_params`);
  }

  const parsedState = verifyWorkshopOAuthState(state);
  if (!parsedState) {
    return NextResponse.redirect(`${pagosUrl}&mp_error=invalid_state`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.id !== parsedState.userId) {
    return NextResponse.redirect(`${pagosUrl}&mp_error=session_mismatch`);
  }

  const { data: workshop } = await supabase
    .from("workshops")
    .select("id, owner_id")
    .eq("id", parsedState.workshopId)
    .maybeSingle();

  if (!workshop || workshop.owner_id !== user.id) {
    return NextResponse.redirect(`${pagosUrl}&mp_error=workshop_forbidden`);
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.redirect(`${pagosUrl}&mp_error=not_configured`);
  }

  try {
    const tokenData = await exchangeOAuthCode(code);
    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      : null;

    const { error: saveError } = await admin.rpc(
      "service_upsert_workshop_mp_credentials",
      {
        p_workshop_id: workshop.id,
        p_mp_user_id: String(tokenData.user_id ?? "connected"),
        p_access_token: tokenData.access_token,
        p_refresh_token: tokenData.refresh_token ?? undefined,
        p_public_key: tokenData.public_key ?? undefined,
        p_live_mode: Boolean(tokenData.live_mode),
        p_expires_at: expiresAt ?? undefined,
      }
    );

    if (saveError) {
      console.error("[icibici mp oauth] Error guardando tokens:", saveError);
      return NextResponse.redirect(`${pagosUrl}&mp_error=save_failed`);
    }

    return NextResponse.redirect(`${pagosUrl}&mp_connected=1`);
  } catch (err) {
    console.error("[icibici mp oauth] Error callback:", err);
    return NextResponse.redirect(`${pagosUrl}&mp_error=oauth_exchange_failed`);
  }
}
