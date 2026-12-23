"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import {
  CUSTOM_SERVICE_CATEGORIES,
  SERVICES,
} from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  notifyBikeReadyQr,
  notifyBookingCancelled,
  notifyPickupReviewInvite,
} from "@/lib/notifications/dispatch";
import { notifySuperadminsNewWorkshopApplication } from "@/lib/notifications/admin-alerts";
import { refundBookingPaymentIfNeeded } from "@/lib/payments/mercadopago";
import type { Json } from "@/types/database";
import {
  ORDERED_DAYS,
  isValidTimeHHMM,
  type WeeklyOpeningHours,
} from "@/lib/opening-hours";
import type { RecommendedTimeframe } from "@/lib/maintenance/wear-engine";

export async function workshopBookingStatusAction(input: {
  bookingId: number;
  action: "mark_received" | "mark_no_show" | "cancel_by_workshop";
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_workshop_booking_status", {
    p_booking_id: input.bookingId,
    p_action: input.action,
  });

  if (error) {
    return {
      error: error.message || "No pudimos actualizar el estado de la reserva.",
    };
  }

  if (input.action === "cancel_by_workshop") {
    await refundBookingPaymentIfNeeded(input.bookingId, 100);

    const { data: bookingRow } = await supabase
      .from("bookings")
      .select(
        "booking_code, customer_name, customer_email, customer_phone, preferred_notification_channel, service_label, workshops(name)"
      )
      .eq("id", input.bookingId)
      .maybeSingle();

    if (bookingRow?.customer_email) {
      const ws = Array.isArray(bookingRow.workshops)
        ? bookingRow.workshops[0]
        : bookingRow.workshops;
      await notifyBookingCancelled({
        bookingId: input.bookingId,
        email: bookingRow.customer_email,
        phone: bookingRow.customer_phone,
        preferredChannel: bookingRow.preferred_notification_channel,
        payload: {
          customerName: bookingRow.customer_name,
          bookingCode: bookingRow.booking_code,
          workshopName: ws?.name ?? "Taller icibici",
          serviceLabel: bookingRow.service_label,
          refundPct: 100,
          cancelledBy: "taller",
        },
      });
    }
  }

  revalidatePath("/talleres");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  return {
    success:
      input.action === "mark_received"
        ? "Bicicleta marcada como recibida en taller."
        : input.action === "mark_no_show"
          ? "Reserva marcada como no asistió."
          : "Reserva cancelada con reembolso 100%.",
  };
}

export interface ChecklistItemInput {
  component_key: string;
  component_label: string;
  status: "bien" | "revisar_pronto" | "cambiar_ahora";
  action_performed?: "inspeccion" | "servicio" | "cambio";
  recommended_timeframe?: RecommendedTimeframe | null;
  note?: string;
}

export async function saveBookingChecklistDraftAction(input: {
  bookingId: number;
  items: ChecklistItemInput[];
  mechanicNotes?: string;
}): Promise<{ error?: string; success?: string; savedCount?: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_booking_checklist_draft", {
    p_booking_id: input.bookingId,
    p_items: input.items as unknown as Json,
    p_mechanic_notes: input.mechanicNotes || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos guardar el avance del checklist.",
    };
  }

  revalidatePath("/talleres");
  const savedCount = typeof data === "number" ? data : input.items.length;
  return {
    success: `Avance guardado (${savedCount} ${savedCount === 1 ? "pieza" : "piezas"}).`,
    savedCount,
  };
}

export async function closeBookingChecklistAction(input: {
  bookingId: number;
  items: ChecklistItemInput[];
  mechanicNotes?: string;
}): Promise<{ error?: string; success?: string; qrCode?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("close_booking_with_checklist", {
    p_booking_id: input.bookingId,
    p_items: input.items as unknown as Json,
    p_mechanic_notes: input.mechanicNotes || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos cerrar el servicio con la pauta.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;

  const { data: bookingRow } = await supabase
    .from("bookings")
    .select(
      "booking_code, guest_token, customer_name, customer_email, customer_phone, preferred_notification_channel, service_label, pickup_qr_code, workshops(name, address)"
    )
    .eq("id", input.bookingId)
    .maybeSingle();

  if (bookingRow?.customer_email && bookingRow.guest_token) {
    const ws = Array.isArray(bookingRow.workshops)
      ? bookingRow.workshops[0]
      : bookingRow.workshops;
    await notifyBikeReadyQr({
      bookingId: input.bookingId,
      email: bookingRow.customer_email,
      phone: bookingRow.customer_phone,
      preferredChannel: bookingRow.preferred_notification_channel,
      payload: {
        customerName: bookingRow.customer_name,
        bookingCode: bookingRow.booking_code,
        workshopName: ws?.name ?? "Taller icibici",
        workshopAddress: ws?.address ?? "",
        serviceLabel: bookingRow.service_label,
        pickupQrCode: row?.pickup_qr_code ?? bookingRow.pickup_qr_code,
        mechanicNotes: input.mechanicNotes || null,
        items: input.items.map((i) => ({
          component_label: i.component_label,
          status: i.status,
          note: i.note,
        })),
        guestToken: bookingRow.guest_token,
      },
    });
  }

  revalidatePath("/talleres");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  return {
    success: `Servicio cerrado. Código QR de retiro habilitado: ${row?.pickup_qr_code ?? ""}`,
    qrCode: row?.pickup_qr_code,
  };
}

export async function confirmPickupQrAction(input: {
  workshopId: number;
  qrCode: string;
}): Promise<{ error?: string; success?: string }> {
  const cleanQr = input.qrCode.trim();
  if (!cleanQr) {
    return { error: "Ingresa o escanea el código QR de retiro." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("confirm_pickup_qr", {
    p_workshop_id: input.workshopId,
    p_qr_code: cleanQr,
  });

  if (error) {
    return {
      error: error.message || "No pudimos validar ese código QR.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;

  if (row?.booking_id) {
    const { data: bookingRow } = await supabase
      .from("bookings")
      .select(
        "booking_code, guest_token, customer_name, customer_email, customer_phone, preferred_notification_channel, service_label, workshops(name)"
      )
      .eq("id", row.booking_id)
      .maybeSingle();

    if (bookingRow?.customer_email && bookingRow.guest_token) {
      const ws = Array.isArray(bookingRow.workshops)
        ? bookingRow.workshops[0]
        : bookingRow.workshops;
      await notifyPickupReviewInvite({
        bookingId: row.booking_id,
        email: bookingRow.customer_email,
        phone: bookingRow.customer_phone,
        preferredChannel: bookingRow.preferred_notification_channel,
        payload: {
          customerName: bookingRow.customer_name,
          bookingCode: bookingRow.booking_code,
          workshopName: ws?.name ?? "Taller icibici",
          serviceLabel: bookingRow.service_label,
          guestToken: bookingRow.guest_token,
        },
      });
    }
  }

  revalidatePath("/talleres");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  return {
    success: `Retiro confirmado para ${row?.customer_name ?? "ciclista"} (${row?.booking_code ?? ""}). La ficha técnica quedó actualizada.`,
  };
}

export async function updateWorkshopAgendaSettingsAction(input: {
  workshopId: number;
  minAdvanceHours: number;
  maxDailyBikes: number;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { error } = await supabase
    .from("workshops")
    .update({
      min_advance_hours: Math.max(0, Math.min(72, Math.round(input.minAdvanceHours))),
      max_daily_bikes: Math.max(1, Math.min(100, Math.round(input.maxDailyBikes))),
    })
    .eq("id", input.workshopId)
    .eq("owner_id", user.id);

  if (error) {
    return { error: "No pudimos guardar la configuración de agenda." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return { success: "Capacidad diaria y anticipación mínima actualizadas." };
}

export async function updateWorkshopOpeningHoursAction(input: {
  workshopId: number;
  openingHours: WeeklyOpeningHours;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", input.workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) return { error: "No tienes permisos sobre este taller." };

  const sanitized = {} as WeeklyOpeningHours;
  for (const day of ORDERED_DAYS) {
    const slot = input.openingHours?.[day.key] ?? null;
    if (slot === null) {
      sanitized[day.key] = null;
      continue;
    }
    if (
      !slot ||
      typeof slot.open !== "string" ||
      typeof slot.close !== "string" ||
      !isValidTimeHHMM(slot.open) ||
      !isValidTimeHHMM(slot.close)
    ) {
      return {
        error: `Ingresa horas válidas para ${day.label} (formato HH:MM).`,
      };
    }
    if (slot.open >= slot.close) {
      return {
        error: `En ${day.label}, la hora de cierre debe ser posterior a la de apertura.`,
      };
    }
    sanitized[day.key] = { open: slot.open, close: slot.close };
  }

  const { error } = await supabase
    .from("workshops")
    .update({ opening_hours: sanitized as unknown as NonNullable<Json> })
    .eq("id", input.workshopId)
    .eq("owner_id", user.id);

  if (error) {
    return { error: "No pudimos guardar el horario de atención." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return { success: "Horario de atención actualizado." };
}

export async function toggleScheduleSlotAction(input: {
  workshopId: number;
  dayOfWeek: number;
  slotTime: string;
  active: boolean;
  capacity?: number;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", input.workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) return { error: "No tienes permisos sobre este taller." };

  const { error } = await supabase.from("workshop_schedules").upsert(
    {
      workshop_id: input.workshopId,
      day_of_week: input.dayOfWeek,
      slot_time: input.slotTime,
      capacity: input.capacity ?? 2,
      active: input.active,
    },
    { onConflict: "workshop_id,day_of_week,slot_time" }
  );

  if (error) {
    return { error: "No pudimos actualizar ese bloque horario." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return { success: "Horario actualizado." };
}

export async function toggleBlockedDateAction(input: {
  workshopId: number;
  blockedDate: string;
  reason?: string;
  remove?: boolean;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", input.workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) return { error: "No tienes permisos sobre este taller." };

  if (input.remove) {
    const { error } = await supabase
      .from("workshop_blocked_dates")
      .delete()
      .eq("workshop_id", input.workshopId)
      .eq("blocked_date", input.blockedDate);

    if (error) return { error: "No pudimos quitar el bloqueo." };
    revalidatePath("/talleres");
    return { success: "Día habilitado nuevamente." };
  }

  if (!input.blockedDate) {
    return { error: "Selecciona una fecha válida para bloquear." };
  }

  // Prevent blocking a day with existing active bookings
  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("workshop_id", input.workshopId)
    .eq("scheduled_date", input.blockedDate)
    .in("status", ["confirmed", "received", "ready_for_pickup"]);

  if ((count ?? 0) > 0) {
    return {
      error:
        "No puedes bloquear una fecha que ya tiene reservas activas. Reprograma o cancela esas reservas primero.",
    };
  }

  const { error } = await supabase.from("workshop_blocked_dates").upsert(
    {
      workshop_id: input.workshopId,
      blocked_date: input.blockedDate,
      reason: input.reason?.trim() || null,
    },
    { onConflict: "workshop_id,blocked_date" }
  );

  if (error) {
    return { error: "No pudimos guardar el bloqueo de fecha." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return { success: "Fecha bloqueada correctamente." };
}

function slugifyServiceName(value: string): string {
  const normalized = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42);
  return normalized || "servicio";
}

export async function saveWorkshopServiceAction(input: {
  workshopId: number;
  serviceSlug?: string;
  priceClp: number;
  estimatedDelivery: string;
  includesDescription: string;
  active: boolean;
  isCustom?: boolean;
  customLabel?: string;
  customCategory?: string;
}): Promise<{ error?: string; success?: string; serviceSlug?: string }> {
  if (!Number.isFinite(input.priceClp) || input.priceClp < 1000) {
    return { error: "Ingresa un precio válido (mínimo $1.000 CLP)." };
  }

  const trimmedIncludes = (input.includesDescription ?? "").trim();
  if (trimmedIncludes.length > 200) {
    return { error: "La descripción no puede superar los 200 caracteres." };
  }

  const delivery = (input.estimatedDelivery ?? "").trim() || "24 horas";
  const roundedPrice = Math.round(input.priceClp);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", input.workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) return { error: "No tienes permisos sobre este taller." };

  if (input.isCustom) {
    const label = (input.customLabel ?? "").trim();
    if (label.length < 2 || label.length > 80) {
      return {
        error: "El nombre del servicio debe tener entre 2 y 80 caracteres.",
      };
    }
    const category = (input.customCategory ?? "").trim();
    if (
      !CUSTOM_SERVICE_CATEGORIES.includes(
        category as (typeof CUSTOM_SERVICE_CATEGORIES)[number]
      )
    ) {
      return { error: "Selecciona una categoría válida." };
    }

    const existingSlug = (input.serviceSlug ?? "").trim();
    if (existingSlug && existingSlug.startsWith("custom-")) {
      const { error } = await supabase
        .from("workshop_services")
        .update({
          custom_label: label,
          custom_category: category,
          price_clp: roundedPrice,
          estimated_delivery: delivery,
          includes_description: trimmedIncludes,
          active: input.active,
        })
        .eq("workshop_id", input.workshopId)
        .eq("service_slug", existingSlug)
        .eq("is_custom", true);

      if (error) {
        return { error: "No pudimos actualizar ese servicio propio." };
      }

      revalidatePath("/talleres");
      revalidatePath("/buscar");
      return {
        success: "Servicio propio actualizado correctamente.",
        serviceSlug: existingSlug,
      };
    }

    const suffix = randomBytes(2).toString("hex");
    const newSlug = `custom-${slugifyServiceName(label)}-${suffix}`;

    const { error } = await supabase.from("workshop_services").insert({
      workshop_id: input.workshopId,
      service_slug: newSlug,
      is_custom: true,
      custom_label: label,
      custom_category: category,
      price_clp: roundedPrice,
      estimated_delivery: delivery,
      includes_description: trimmedIncludes,
      active: input.active,
    });

    if (error) {
      return { error: "No pudimos crear el servicio propio." };
    }

    revalidatePath("/talleres");
    revalidatePath("/buscar");
    return {
      success: "Servicio propio agregado a tu ficha.",
      serviceSlug: newSlug,
    };
  }

  const slug = (input.serviceSlug ?? "").trim();
  if (!SERVICES.some((s) => s.slug === slug)) {
    return { error: "Servicio estándar no válido." };
  }

  const { error } = await supabase.from("workshop_services").upsert(
    {
      workshop_id: input.workshopId,
      service_slug: slug,
      is_custom: false,
      custom_label: null,
      custom_category: null,
      price_clp: roundedPrice,
      estimated_delivery: delivery,
      includes_description: trimmedIncludes,
      active: input.active,
    },
    { onConflict: "workshop_id,service_slug" }
  );

  if (error) {
    return { error: "No pudimos actualizar ese servicio." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return {
    success: "Servicio actualizado correctamente.",
    serviceSlug: slug,
  };
}

export async function toggleWorkshopServiceActiveAction(input: {
  workshopId: number;
  serviceSlug: string;
  active: boolean;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", input.workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) return { error: "No tienes permisos sobre este taller." };

  const { data: updated, error } = await supabase
    .from("workshop_services")
    .update({ active: input.active })
    .eq("workshop_id", input.workshopId)
    .eq("service_slug", input.serviceSlug)
    .select("service_slug")
    .maybeSingle();

  if (error) {
    return { error: "No pudimos actualizar el estado del servicio." };
  }
  if (!updated) {
    return {
      error: "Configura primero el precio de este servicio antes de activarlo.",
    };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return {
    success: input.active ? "Servicio activado." : "Servicio desactivado.",
  };
}

export async function deleteCustomWorkshopServiceAction(input: {
  workshopId: number;
  serviceSlug: string;
}): Promise<{ error?: string; success?: string }> {
  if (!input.serviceSlug.startsWith("custom-")) {
    return { error: "Solo se pueden eliminar servicios propios del taller." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", input.workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) return { error: "No tienes permisos sobre este taller." };

  const { error } = await supabase
    .from("workshop_services")
    .delete()
    .eq("workshop_id", input.workshopId)
    .eq("service_slug", input.serviceSlug)
    .eq("is_custom", true);

  if (error) {
    return { error: "No pudimos eliminar ese servicio propio." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return { success: "Servicio propio eliminado." };
}

export async function disconnectWorkshopMpAction(
  workshopId: number
): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Tu sesión expiró." };

  const { data: ws } = await supabase
    .from("workshops")
    .select("id")
    .eq("id", workshopId)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!ws) {
    return { error: "No tienes permisos sobre este taller." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      error: "Falta configurar SUPABASE_SECRET_KEY en el servidor.",
    };
  }

  const { error } = await admin.rpc("service_disconnect_workshop_mp", {
    p_workshop_id: workshopId,
  });

  if (error) {
    return { error: "No pudimos desvincular la cuenta de Mercado Pago." };
  }

  revalidatePath("/talleres");
  revalidatePath("/buscar");
  return { success: "Cuenta de Mercado Pago desvinculada del taller." };
}

export async function resubmitRejectedWorkshopAction(input: {
  workshopId: number;
  name: string;
  communeSlug: string;
  address: string;
  phone: string;
  description: string;
}): Promise<{ error?: string; success?: string }> {
  if (!input.name.trim() || !input.address.trim() || !input.phone.trim()) {
    return {
      error: "Completa el nombre, dirección y teléfono de tu taller.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Debes iniciar sesión para reenviar tu postulación." };
  }

  const { error } = await supabase.rpc("workshop_resubmit_application", {
    p_workshop_id: input.workshopId,
    p_name: input.name.trim(),
    p_commune_slug: input.communeSlug,
    p_address: input.address.trim(),
    p_phone: input.phone.trim(),
    p_description: input.description.trim(),
  });

  if (error) {
    return {
      error:
        error.message || "No pudimos reenviar la postulación de tu taller.",
    };
  }

  const { count: servicesCount } = await supabase
    .from("workshop_services")
    .select("id", { count: "exact", head: true })
    .eq("workshop_id", input.workshopId)
    .eq("active", true);

  const ownerName =
    typeof user.user_metadata?.full_name === "string" &&
    user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : input.name.trim();

  await notifySuperadminsNewWorkshopApplication({
    workshopName: input.name.trim(),
    communeSlug: input.communeSlug,
    address: input.address.trim(),
    phone: input.phone.trim(),
    ownerName,
    ownerEmail: user.email ?? "Sin correo",
    servicesCount: servicesCount ?? 0,
    isResubmission: true,
  });

  revalidatePath("/talleres");
  revalidatePath("/admin");
  return {
    success:
      "Postulación corregida y reenviada a revisión. Te avisaremos por correo apenas el equipo de icibici la valide.",
  };
}
