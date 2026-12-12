import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteBaseUrl } from "@/lib/email/resend";
import { hasAdminClientEnv } from "@/lib/supabase/admin";
import {
  buildWorkshopOAuthUrl,
  isMercadoPagoOAuthConfigured,
} from "@/lib/payments/mercadopago";

export async function GET() {
  const baseUrl = getSiteBaseUrl();
  const dashboardPagosUrl = `${baseUrl}/talleres?tab=pagos`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      `${baseUrl}/ingresar?next=${encodeURIComponent("/talleres?tab=pagos")}`
    );
  }

  if (!isMercadoPagoOAuthConfigured() || !hasAdminClientEnv()) {
    return NextResponse.redirect(`${dashboardPagosUrl}&mp_error=not_configured`);
  }

  const { data: workshop } = await supabase
    .from("workshops")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!workshop) {
    return NextResponse.redirect(`${baseUrl}/talleres/inscribir`);
  }

  const oauthUrl = buildWorkshopOAuthUrl({
    workshopId: workshop.id,
    userId: user.id,
  });

  return NextResponse.redirect(oauthUrl);
}
