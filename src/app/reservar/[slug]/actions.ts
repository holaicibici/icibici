"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, hasAdminClientEnv } from "@/lib/supabase/admin";
import {
  isValidChileanMobileDigits,
  isValidEmail,
  sanitizeChileanMobileDigits,
  toStoredChileanPhone,
} from "@/lib/auth/validation";
import {
  notifyBookingConfirmed,
  notifyWorkshopNewBooking,
} from "@/lib/notifications/dispatch";
import {
  createSplitCheckoutPreference,
  getValidWorkshopSellerToken,
  isMercadoPagoConfigured,
} from "@/lib/payments/mercadopago";

export interface BookingActionState {
  error?: string;
}

export interface CouponValidationResult {
  valid: boolean;
  message: string;
  code: string;
  discountType: string | null;
  discountValue: number;
  discountClp: number;
  finalPriceClp: number;
}

export async function validateCouponAction(input: {
  code: string;
  workshopId: number;
  priceClp: number;
}): Promise<CouponValidationResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("validate_coupon", {
    p_code: input.code.trim(),
    p_workshop_id: input.workshopId,
    p_price_clp: input.priceClp,
  });

  if (error) {
    return {
      valid: false,
      message: error.message || "No pudimos validar ese cupón.",
      code: input.code.trim().toUpperCase(),
      discountType: null,
      discountValue: 0,
      discountClp: 0,
      finalPriceClp: input.priceClp,
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    valid: Boolean(row?.valid),
    message: row?.message ?? "No pudimos validar ese cupón.",
    code: row?.code ?? input.code.trim().toUpperCase(),
    discountType: row?.discount_type ?? null,
    discountValue: Number(row?.discount_value ?? 0),
    discountClp: Number(row?.discount_clp ?? 0),
    finalPriceClp: Number(row?.final_price_clp ?? input.priceClp),
  };
}

export async function createBookingAction(
  _prevState: BookingActionState,
  formData: FormData
): Promise<BookingActionState> {
  const workshopId = Number(formData.get("workshop_id"));
  const serviceSlug = String(formData.get("service_slug") ?? "").trim();
  const scheduledDate = String(formData.get("scheduled_date") ?? "").trim();
  const scheduledTime = String(formData.get("scheduled_time") ?? "").trim();

  const customerName = String(formData.get("customer_name") ?? "").trim();
  const customerEmail = String(formData.get("customer_email") ?? "").trim();
  const customerPhone = String(formData.get("customer_phone") ?? "").trim();
  const preferredChannel = String(
    formData.get("preferred_notification_channel") ?? "email"
  ).trim();

  const bikeIdRaw = String(formData.get("bike_id") ?? "").trim();
  const bikeBrandChoice = String(formData.get("bike_brand_choice") ?? "").trim();
  const bikeBrandCustom = String(formData.get("bike_brand_custom") ?? "").trim();
  const bikeBrand =
    bikeBrandChoice === "Otra" ? bikeBrandCustom : bikeBrandChoice;
  const bikeModel = String(formData.get("bike_model") ?? "").trim();
  const bikeTypeSlug = String(formData.get("bike_type_slug") ?? "").trim();
  const bikeBrakeType = String(formData.get("bike_brake_type") ?? "no_se").trim();
  const bikeDrivetrainType = String(
    formData.get("bike_drivetrain_type") ?? "no_se"
  ).trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const paymentMethod = String(formData.get("payment_method") ?? "credito").trim();
  const couponCode = String(formData.get("coupon_code") ?? "").trim().toUpperCase();
  const acceptTerms = formData.get("accept_terms") === "on";

  if (!Number.isInteger(workshopId) || workshopId <= 0 || !serviceSlug) {
    return { error: "Faltan datos del taller o servicio seleccionado." };
  }
  if (!scheduledDate || !scheduledTime) {
    return { error: "Elige un día y horario disponible para dejar tu bicicleta." };
  }
  if (!customerName || customerName.length < 2) {
    return { error: "Ingresa tu nombre completo." };
  }
  if (!customerEmail || !isValidEmail(customerEmail)) {
    return { error: "Ingresa un correo electrónico válido." };
  }
  const phoneDigits = sanitizeChileanMobileDigits(customerPhone);
  if (!isValidChileanMobileDigits(phoneDigits)) {
    return {
      error: "Ingresa un celular chileno válido de 9 dígitos (ej. 9 1234 5678).",
    };
  }
  const normalizedPhone = toStoredChileanPhone(phoneDigits);
  if (!bikeBrand) {
    return { error: "Indica la marca de tu bicicleta." };
  }
  if (!bikeTypeSlug) {
    return { error: "Selecciona el tipo de bicicleta." };
  }
  if (!acceptTerms) {
    return {
      error: "Debes aceptar los términos y políticas de cancelación para confirmar.",
    };
  }

  const supabase = await createClient();
  const bikeIdNum = bikeIdRaw ? Number(bikeIdRaw) : null;

  // Determine whether real Mercado Pago Split Directo is active for this workshop
  let sellerToken: {
    accessToken: string;
    mpUserId: string;
    liveMode: boolean;
  } | null = null;

  if (isMercadoPagoConfigured() && hasAdminClientEnv()) {
    const { data: wsRow } = await supabase
      .from("workshops")
      .select("mp_connected")
      .eq("id", workshopId)
      .maybeSingle();

    if (wsRow?.mp_connected) {
      sellerToken = await getValidWorkshopSellerToken(workshopId);
    }
  }

  const useMercadoPagoSplit = Boolean(sellerToken);
  const initialPaymentStatus = useMercadoPagoSplit ? "pending" : "simulated_paid";

  const { data, error } = await supabase.rpc("create_booking", {
    p_workshop_id: workshopId,
    p_service_slug: serviceSlug,
    p_scheduled_date: scheduledDate,
    p_scheduled_time: scheduledTime,
    p_customer_name: customerName,
    p_customer_email: customerEmail,
    p_customer_phone: normalizedPhone,
    p_preferred_notification_channel: preferredChannel,
    p_bike_brand: bikeBrand,
    p_bike_model: bikeModel,
    p_bike_type_slug: bikeTypeSlug,
    p_bike_brake_type: bikeBrakeType,
    p_bike_drivetrain_type: bikeDrivetrainType,
    p_notes: notes || undefined,
    p_bike_id: bikeIdNum && Number.isInteger(bikeIdNum) ? bikeIdNum : undefined,
    p_payment_method: paymentMethod,
    p_coupon_code: couponCode || undefined,
    p_initial_payment_status: initialPaymentStatus,
  });

  if (error) {
    return {
      error:
        error.message ||
        "No pudimos completar tu reserva. Revisa los datos e inténtalo otra vez.",
    };
  }

  const created = Array.isArray(data) ? data[0] : data;
  if (!created?.guest_token) {
    return {
      error: "La reserva no generó código de seguimiento. Inténtalo nuevamente.",
    };
  }

  const { data: bookingDetailRows } = await supabase.rpc("get_booking_by_token", {
    p_token: created.guest_token,
  });
  const detail = Array.isArray(bookingDetailRows)
    ? bookingDetailRows[0]
    : bookingDetailRows;

  // Real Mercado Pago Split checkout flow (if price > 0 and seller token is available)
  if (
    useMercadoPagoSplit &&
    sellerToken &&
    detail &&
    Number(detail.price_clp) > 0 &&
    detail.status === "pending_payment"
  ) {
    let checkoutUrl: string | null = null;
    try {
      const preference = await createSplitCheckoutPreference({
        sellerAccessToken: sellerToken.accessToken,
        liveMode: sellerToken.liveMode,
        workshopId,
        workshopName: detail.workshop_name,
        bookingCode: detail.booking_code,
        guestToken: created.guest_token,
        serviceSlug,
        serviceLabel: detail.service_label,
        priceClp: Number(detail.price_clp),
        platformFeeClp: Number(detail.platform_fee_clp ?? 0),
        customerName,
        customerEmail,
        expiresAtIso: detail.payment_expires_at ?? undefined,
      });

      const admin = createAdminClient();
      if (admin) {
        await admin
          .from("bookings")
          .update({
            mp_preference_id: preference.id,
            mp_init_point: preference.checkout_url,
          })
          .eq("id", created.booking_id);
      }

      checkoutUrl = preference.checkout_url;
    } catch (mpErr) {
      console.error("[icibici mp checkout] Error creando preferencia:", mpErr);
      await supabase.rpc("cancel_booking", {
        p_booking_id: created.booking_id,
        p_guest_token: created.guest_token,
      });
      return {
        error:
          mpErr instanceof Error
            ? mpErr.message
            : "No pudimos iniciar el checkout en Mercado Pago. Inténtalo nuevamente.",
      };
    }

    if (checkoutUrl) {
      revalidatePath("/mi-cuenta");
      revalidatePath("/mi-perfil");
      redirect(checkoutUrl);
    }
  }

  // Simulated / zero-cost confirmed booking fallback
  if (detail) {
    await Promise.allSettled([
      notifyBookingConfirmed({
        bookingId: created.booking_id,
        email: customerEmail,
        phone: normalizedPhone,
        preferredChannel,
        payload: {
          customerName,
          bookingCode: detail.booking_code,
          workshopName: detail.workshop_name,
          workshopAddress: detail.workshop_address,
          serviceLabel: detail.service_label,
          scheduledDate: detail.scheduled_date,
          scheduledTime: detail.scheduled_time,
          priceClp: Number(detail.price_clp),
          discountClp: Number(detail.discount_clp ?? 0),
          couponCode: couponCode || null,
          pickupQrCode: detail.pickup_qr_code,
          guestToken: created.guest_token,
          bikeBrand: detail.bike_brand,
          bikeModel: detail.bike_model,
          bikeTypeSlug: detail.bike_type_slug,
          bikeBrakeType: detail.bike_brake_type,
          bikeDrivetrainType: detail.bike_drivetrain_type,
          notes: detail.notes,
          paymentMethod: detail.payment_method,
          paymentStatus: detail.payment_status,
        },
      }),
      notifyWorkshopNewBooking({
        bookingId: created.booking_id,
        workshopId,
        payload: {
          workshopName: detail.workshop_name,
          bookingCode: detail.booking_code,
          serviceLabel: detail.service_label,
          scheduledDate: detail.scheduled_date,
          scheduledTime: detail.scheduled_time,
          priceClp: Number(detail.price_clp),
          discountClp: Number(detail.discount_clp ?? 0),
          couponCode: couponCode || null,
          paymentMethod: detail.payment_method,
          paymentStatus: detail.payment_status,
          customerName,
          customerEmail,
          customerPhone: normalizedPhone,
          bikeBrand: detail.bike_brand,
          bikeModel: detail.bike_model,
          bikeTypeSlug: detail.bike_type_slug,
          bikeBrakeType: detail.bike_brake_type,
          bikeDrivetrainType: detail.bike_drivetrain_type,
          notes: detail.notes,
        },
      }),
    ]);
  }

  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  redirect(`/mi-reserva/${created.guest_token}?nueva=1`);
}
