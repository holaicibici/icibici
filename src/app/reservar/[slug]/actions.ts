"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface BookingActionState {
  error?: string;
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
  if (!customerEmail || !customerEmail.includes("@")) {
    return { error: "Ingresa un correo electrónico válido." };
  }
  if (!customerPhone || customerPhone.length < 7) {
    return { error: "Ingresa un teléfono móvil válido para enviarte avisos." };
  }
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

  const { data, error } = await supabase.rpc("create_booking", {
    p_workshop_id: workshopId,
    p_service_slug: serviceSlug,
    p_scheduled_date: scheduledDate,
    p_scheduled_time: scheduledTime,
    p_customer_name: customerName,
    p_customer_email: customerEmail,
    p_customer_phone: customerPhone,
    p_preferred_notification_channel: preferredChannel,
    p_bike_brand: bikeBrand,
    p_bike_model: bikeModel,
    p_bike_type_slug: bikeTypeSlug,
    p_bike_brake_type: bikeBrakeType,
    p_bike_drivetrain_type: bikeDrivetrainType,
    p_notes: notes || undefined,
    p_bike_id: bikeIdNum && Number.isInteger(bikeIdNum) ? bikeIdNum : undefined,
    p_payment_method: paymentMethod,
  });

  if (error) {
    return {
      error: error.message || "No pudimos completar tu reserva. Revisa los datos e inténtalo otra vez.",
    };
  }

  const created = Array.isArray(data) ? data[0] : data;
  if (!created?.guest_token) {
    return {
      error: "La reserva no generó código de seguimiento. Inténtalo nuevamente.",
    };
  }

  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  redirect(`/mi-reserva/${created.guest_token}?nueva=1`);
}
