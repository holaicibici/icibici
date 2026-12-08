"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendBookingCancelledEmail } from "@/lib/email/resend";

export async function rescheduleBookingAction(input: {
  bookingId: number;
  guestToken: string;
  newDate: string;
  newTime: string;
}): Promise<{ error?: string; success?: string }> {
  if (!input.bookingId || !input.guestToken || !input.newDate || !input.newTime) {
    return { error: "Selecciona un nuevo día y horario disponible." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("reschedule_booking", {
    p_booking_id: input.bookingId,
    p_new_date: input.newDate,
    p_new_time: input.newTime,
    p_guest_token: input.guestToken,
  });

  if (error) {
    return {
      error: error.message || "No pudimos reagendar tu reserva.",
    };
  }

  revalidatePath(`/mi-reserva/${input.guestToken}`);
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  return { success: "Tu hora fue reagendada correctamente." };
}

export async function cancelBookingAction(input: {
  bookingId: number;
  guestToken: string;
}): Promise<{ error?: string; success?: string; refundPct?: number }> {
  if (!input.bookingId || !input.guestToken) {
    return { error: "Reserva no válida." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_booking", {
    p_booking_id: input.bookingId,
    p_guest_token: input.guestToken,
  });

  if (error) {
    return {
      error: error.message || "No pudimos cancelar la reserva.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  const refundPct = row?.refund_pct ?? 100;

  const { data: bookingDetailRows } = await supabase.rpc("get_booking_by_token", {
    p_token: input.guestToken,
  });
  const detail = Array.isArray(bookingDetailRows)
    ? bookingDetailRows[0]
    : bookingDetailRows;

  if (detail?.customer_email) {
    await sendBookingCancelledEmail(detail.customer_email, {
      customerName: detail.customer_name,
      bookingCode: detail.booking_code,
      workshopName: detail.workshop_name,
      serviceLabel: detail.service_label,
      refundPct,
      cancelledBy: "ciclista",
    });
  }

  revalidatePath(`/mi-reserva/${input.guestToken}`);
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  return {
    success: `Reserva cancelada. Reembolso correspondiente: ${refundPct}%.`,
    refundPct,
  };
}

export async function claimGuestBookingAction(
  guestToken: string
): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Inicia sesión primero para vincular esta reserva a tu cuenta." };
  }

  const { data, error } = await supabase.rpc("claim_guest_booking", {
    p_guest_token: guestToken,
  });

  if (error || !data) {
    return {
      error: "No pudimos vincular esta reserva o ya pertenece a una cuenta.",
    };
  }

  revalidatePath(`/mi-reserva/${guestToken}`);
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
  return { success: "Reserva vinculada a tu cuenta icibici." };
}

export async function submitWorkshopReviewAction(input: {
  bookingId: number;
  guestToken: string;
  punctuality: number;
  responseTime: number;
  workQuality: number;
  kindness: number;
  trust: number;
  comment: string;
}): Promise<{ error?: string; success?: string }> {
  const scores = [
    input.punctuality,
    input.responseTime,
    input.workQuality,
    input.kindness,
    input.trust,
  ];
  if (scores.some((s) => !Number.isInteger(s) || s < 1 || s > 5)) {
    return { error: "Califica las 5 dimensiones con una nota del 1 al 5." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_workshop_review", {
    p_booking_id: input.bookingId,
    p_punctuality: input.punctuality,
    p_response_time: input.responseTime,
    p_work_quality: input.workQuality,
    p_kindness: input.kindness,
    p_trust: input.trust,
    p_comment: input.comment.trim() || undefined,
    p_guest_token: input.guestToken,
  });

  if (error) {
    return {
      error: error.message || "No pudimos guardar tu evaluación.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  revalidatePath(`/mi-reserva/${input.guestToken}`);
  revalidatePath("/buscar");
  revalidatePath("/mi-perfil");
  return {
    success: `¡Gracias! Evaluación registrada con nota ${Number(row?.overall_rating ?? 5).toFixed(1)}.`,
  };
}
