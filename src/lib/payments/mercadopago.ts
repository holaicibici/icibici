import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteBaseUrl } from "@/lib/email/resend";

const MP_API_BASE = "https://api.mercadopago.com";
const MP_AUTH_BASE = "https://auth.mercadopago.cl/authorization";

export interface MpOAuthTokenPayload {
  access_token: string;
  refresh_token?: string;
  public_key?: string;
  user_id?: number | string;
  live_mode?: boolean;
  expires_in?: number;
}

export interface MpPreferenceResult {
  id: string;
  init_point: string;
  sandbox_init_point?: string;
  checkout_url: string;
}

export interface MpPaymentRecord {
  id: number;
  status: string;
  status_detail?: string;
  external_reference?: string;
  transaction_amount?: number;
  metadata?: Record<string, unknown>;
}

export function isMercadoPagoConfigured(): boolean {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN?.trim());
}

export function isMercadoPagoOAuthConfigured(): boolean {
  return Boolean(
    process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() &&
      process.env.MERCADOPAGO_CLIENT_ID?.trim() &&
      process.env.MERCADOPAGO_CLIENT_SECRET?.trim()
  );
}

export function getMercadoPagoOAuthRedirectUri(): string {
  const custom = process.env.MERCADOPAGO_REDIRECT_URI?.trim();
  if (custom) return custom;
  return `${getSiteBaseUrl()}/api/mercadopago/oauth/callback`;
}

function getOAuthStateSecret(): string {
  const secret =
    process.env.MERCADOPAGO_OAUTH_STATE_SECRET?.trim() ||
    process.env.MERCADOPAGO_CLIENT_SECRET?.trim() ||
    process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() ||
    "";
  if (!secret) {
    throw new Error("Falta secreto OAuth de Mercado Pago.");
  }
  return secret;
}

function signStatePayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getOAuthStateSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function buildWorkshopOAuthUrl(input: {
  workshopId: number;
  userId: string;
}): string {
  const clientId = process.env.MERCADOPAGO_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error("Falta MERCADOPAGO_CLIENT_ID.");
  }

  const payload = {
    workshopId: input.workshopId,
    userId: input.userId,
    iat: Date.now(),
    nonce: crypto.randomBytes(8).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signStatePayload(encoded);
  const state = `${encoded}.${sig}`;

  const url = new URL(MP_AUTH_BASE);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("platform_id", "mp");
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", getMercadoPagoOAuthRedirectUri());
  return url.toString();
}

export function verifyWorkshopOAuthState(
  state: string
): { workshopId: number; userId: string } | null {
  try {
    const [encoded, sig] = state.split(".");
    if (!encoded || !sig) return null;

    const expectedSig = signStatePayload(encoded);
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as {
      workshopId?: number;
      userId?: string;
      iat?: number;
    };

    if (
      typeof parsed.workshopId !== "number" ||
      typeof parsed.userId !== "string" ||
      typeof parsed.iat !== "number"
    ) {
      return null;
    }

    const ageMs = Date.now() - parsed.iat;
    if (ageMs < 0 || ageMs > 15 * 60 * 1000) {
      return null;
    }

    return {
      workshopId: parsed.workshopId,
      userId: parsed.userId,
    };
  } catch {
    return null;
  }
}

export async function exchangeOAuthCode(
  code: string
): Promise<MpOAuthTokenPayload> {
  const clientId = process.env.MERCADOPAGO_CLIENT_ID?.trim();
  const clientSecret = process.env.MERCADOPAGO_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Faltan credenciales OAuth de Mercado Pago.");
  }

  const response = await fetch(`${MP_API_BASE}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: getMercadoPagoOAuthRedirectUri(),
    }),
  });

  const data = (await response.json().catch(() => ({}))) as MpOAuthTokenPayload & {
    message?: string;
    error_description?: string;
  };

  if (!response.ok || !data.access_token) {
    throw new Error(
      data.error_description ||
        data.message ||
        "No se pudo intercambiar el código OAuth con Mercado Pago."
    );
  }

  return data;
}

export async function refreshWorkshopAccessToken(
  refreshToken: string
): Promise<MpOAuthTokenPayload> {
  const clientId = process.env.MERCADOPAGO_CLIENT_ID?.trim();
  const clientSecret = process.env.MERCADOPAGO_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Faltan credenciales OAuth de Mercado Pago.");
  }

  const response = await fetch(`${MP_API_BASE}/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as MpOAuthTokenPayload & {
    message?: string;
    error_description?: string;
  };

  if (!response.ok || !data.access_token) {
    throw new Error(
      data.error_description ||
        data.message ||
        "No se pudo renovar el token OAuth de Mercado Pago."
    );
  }

  return data;
}

export async function getValidWorkshopSellerToken(workshopId: number): Promise<{
  accessToken: string;
  mpUserId: string;
  liveMode: boolean;
} | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const { data, error } = await admin.rpc("service_get_workshop_mp_credentials", {
    p_workshop_id: workshopId,
  });

  if (error) {
    console.warn("[icibici mp] Error obteniendo credenciales taller:", error);
    return null;
  }

  const creds = Array.isArray(data) ? data[0] : data;
  if (!creds?.access_token) return null;

  const expiresMs = creds.expires_at ? new Date(creds.expires_at).getTime() : null;
  const expiringSoon =
    expiresMs !== null &&
    !Number.isNaN(expiresMs) &&
    expiresMs - Date.now() <= 10 * 60 * 1000;

  if (expiringSoon && creds.refresh_token && isMercadoPagoOAuthConfigured()) {
    try {
      const refreshed = await refreshWorkshopAccessToken(creds.refresh_token);
      const nextExpiresAt = refreshed.expires_in
        ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
        : null;

      await admin.rpc("service_upsert_workshop_mp_credentials", {
        p_workshop_id: workshopId,
        p_mp_user_id: String(refreshed.user_id ?? creds.mp_user_id),
        p_access_token: refreshed.access_token,
        p_refresh_token: refreshed.refresh_token ?? creds.refresh_token,
        p_public_key: refreshed.public_key ?? creds.public_key ?? undefined,
        p_live_mode: Boolean(refreshed.live_mode ?? creds.live_mode),
        p_expires_at: nextExpiresAt ?? undefined,
      });

      return {
        accessToken: refreshed.access_token,
        mpUserId: String(refreshed.user_id ?? creds.mp_user_id),
        liveMode: Boolean(refreshed.live_mode ?? creds.live_mode),
      };
    } catch (err) {
      console.warn("[icibici mp] Falló renovación de token taller:", err);
    }
  }

  return {
    accessToken: creds.access_token,
    mpUserId: creds.mp_user_id,
    liveMode: Boolean(creds.live_mode),
  };
}

export async function createSplitCheckoutPreference(input: {
  sellerAccessToken: string;
  liveMode: boolean;
  workshopId: number;
  workshopName: string;
  bookingCode: string;
  guestToken: string;
  serviceSlug: string;
  serviceLabel: string;
  priceClp: number;
  platformFeeClp: number;
  customerName: string;
  customerEmail: string;
  expiresAtIso?: string;
}): Promise<MpPreferenceResult> {
  const baseUrl = getSiteBaseUrl();
  const unitPrice = Math.max(1, Math.round(input.priceClp));
  const boundedFee = Math.max(
    0,
    Math.min(unitPrice - 1, Math.round(input.platformFeeClp))
  );
  const expiresTo =
    input.expiresAtIso ?? new Date(Date.now() + 30 * 60 * 1000).toISOString();

  const body = {
    items: [
      {
        id: input.serviceSlug,
        title: `${input.serviceLabel} · ${input.workshopName}`,
        quantity: 1,
        currency_id: "CLP",
        unit_price: unitPrice,
      },
    ],
    payer: {
      name: input.customerName,
      email: input.customerEmail,
    },
    external_reference: input.bookingCode,
    marketplace_fee: boundedFee,
    back_urls: {
      success: `${baseUrl}/mi-reserva/${input.guestToken}?pago=aprobado`,
      pending: `${baseUrl}/mi-reserva/${input.guestToken}?pago=pendiente`,
      failure: `${baseUrl}/mi-reserva/${input.guestToken}?pago=rechazado`,
    },
    auto_return: "approved",
    notification_url: `${baseUrl}/api/mercadopago/webhook?workshop_id=${input.workshopId}`,
    expires: true,
    expiration_date_to: expiresTo,
    statement_descriptor: "ICIBICI",
    metadata: {
      booking_code: input.bookingCode,
      workshop_id: input.workshopId,
      guest_token: input.guestToken,
    },
  };

  const response = await fetch(`${MP_API_BASE}/checkout/preferences`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.sellerAccessToken}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as {
    id?: string;
    init_point?: string;
    sandbox_init_point?: string;
    message?: string;
  };

  if (!response.ok || !data.id || (!data.init_point && !data.sandbox_init_point)) {
    throw new Error(
      data.message || "Mercado Pago no pudo crear la preferencia de pago."
    );
  }

  const useSandbox =
    !input.liveMode || process.env.MERCADOPAGO_USE_SANDBOX === "true";
  const checkoutUrl = useSandbox
    ? data.sandbox_init_point || data.init_point!
    : data.init_point || data.sandbox_init_point!;

  return {
    id: data.id,
    init_point: data.init_point ?? checkoutUrl,
    sandbox_init_point: data.sandbox_init_point,
    checkout_url: checkoutUrl,
  };
}

export async function fetchMercadoPagoPayment(
  paymentId: string,
  accessToken: string
): Promise<MpPaymentRecord> {
  const response = await fetch(
    `${MP_API_BASE}/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  const data = (await response.json().catch(() => ({}))) as MpPaymentRecord & {
    message?: string;
  };

  if (!response.ok || !data.id) {
    throw new Error(
      data.message || `No se pudo consultar el pago ${paymentId} en Mercado Pago.`
    );
  }

  return data;
}

export function verifyMercadoPagoWebhookSignature(input: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
}): boolean {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return true;
  }

  if (!input.xSignature || !input.dataId) {
    return false;
  }

  const parts = input.xSignature.split(",");
  let ts = "";
  let v1 = "";
  for (const part of parts) {
    const [k, ...rest] = part.trim().split("=");
    const val = rest.join("=").trim();
    if (k === "ts") ts = val;
    if (k === "v1") v1 = val;
  }
  if (!ts || !v1) return false;

  const manifestSegments: string[] = [`id:${input.dataId}`];
  if (input.xRequestId) {
    manifestSegments.push(`request-id:${input.xRequestId}`);
  }
  manifestSegments.push(`ts:${ts}`);
  const manifest = `${manifestSegments.join(";")};`;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(manifest)
    .digest("hex");

  const v1Buf = Buffer.from(v1.toLowerCase(), "utf8");
  const expectedBuf = Buffer.from(expected.toLowerCase(), "utf8");
  if (v1Buf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(v1Buf, expectedBuf);
}

export async function refundBookingPaymentIfNeeded(
  bookingId: number,
  refundPct: number
): Promise<{
  refunded: boolean;
  skipped?: boolean;
  refundId?: string;
  amountClp?: number;
  error?: string;
}> {
  if (refundPct <= 0) {
    return { refunded: false, skipped: true };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { refunded: false, skipped: true };
  }

  try {
    const { data: booking } = await admin
      .from("bookings")
      .select("id, workshop_id, price_clp, mp_payment_id, mp_refund_id")
      .eq("id", bookingId)
      .maybeSingle();

    if (!booking?.mp_payment_id || booking.mp_refund_id) {
      return { refunded: false, skipped: true };
    }

    const sellerCreds = await getValidWorkshopSellerToken(booking.workshop_id);
    const accessToken =
      sellerCreds?.accessToken || process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
    if (!accessToken) {
      return { refunded: false, skipped: true };
    }

    const amountClp =
      refundPct >= 100
        ? booking.price_clp
        : Math.max(1, Math.round((booking.price_clp * refundPct) / 100));

    const body = refundPct >= 100 ? {} : { amount: amountClp };
    const response = await fetch(
      `${MP_API_BASE}/v1/payments/${encodeURIComponent(booking.mp_payment_id)}/refunds`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Idempotency-Key": `icibici-refund-${booking.id}-${refundPct}`,
        },
        body: JSON.stringify(body),
      }
    );

    const data = (await response.json().catch(() => ({}))) as {
      id?: number | string;
      status?: string;
      message?: string;
    };

    if (!response.ok || !data.id) {
      const errMsg = data.message || `HTTP ${response.status} al reembolsar en MP.`;
      console.error("[icibici mp] Error al reembolsar reserva:", errMsg);
      return { refunded: false, error: errMsg };
    }

    await admin
      .from("bookings")
      .update({
        mp_refund_id: String(data.id),
        mp_refunded_amount_clp: amountClp,
        mp_payment_status: refundPct >= 100 ? "refunded" : "partial_refund",
      })
      .eq("id", booking.id);

    return {
      refunded: true,
      refundId: String(data.id),
      amountClp,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error inesperado reembolsando pago MP.";
    console.error("[icibici mp] Excepción al reembolsar:", message);
    return { refunded: false, error: message };
  }
}
