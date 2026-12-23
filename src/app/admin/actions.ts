"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendWorkshopDecisionEmail } from "@/lib/email/resend";
import { notifyBookingCancelled } from "@/lib/notifications/dispatch";
import { refundBookingPaymentIfNeeded } from "@/lib/payments/mercadopago";
import type { AdminBookingDiagnostics } from "@/components/admin/types";

function revalidateAdminSurfaces() {
  revalidatePath("/admin");
  revalidatePath("/buscar");
  revalidatePath("/talleres");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");
}

export async function adminReviewWorkshopAction(input: {
  workshopId: number;
  decision: "approved" | "rejected" | "suspended";
  reason?: string;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_workshop", {
    p_workshop_id: input.workshopId,
    p_decision: input.decision,
    p_reason: input.reason?.trim() || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos actualizar el estado del taller.",
    };
  }

  const [{ data: wsRow }, { data: adminUsers }] = await Promise.all([
    supabase
      .from("workshops")
      .select("name, owner_id")
      .eq("id", input.workshopId)
      .maybeSingle(),
    supabase.rpc("admin_list_users"),
  ]);

  if (wsRow?.owner_id) {
    const owner = (adminUsers ?? []).find((u) => u.id === wsRow.owner_id);
    if (owner?.email) {
      await sendWorkshopDecisionEmail(owner.email, {
        workshopName: wsRow.name,
        decision: input.decision,
        reason: input.reason?.trim() || null,
      });
    }
  }

  revalidateAdminSurfaces();
  return {
    success:
      input.decision === "approved"
        ? "Taller aprobado y publicado en el buscador."
        : input.decision === "rejected"
          ? "Taller marcado como rechazado."
          : "Taller suspendido del buscador.",
  };
}

export async function adminUpdateWorkshopSettingsAction(input: {
  workshopId: number;
  commissionRatePct: number;
  isFeatured: boolean;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_workshop_settings", {
    p_workshop_id: input.workshopId,
    p_commission_rate_pct: input.commissionRatePct,
    p_is_featured: input.isFeatured,
  });

  if (error) {
    return {
      error: error.message || "No pudimos guardar la configuración del taller.",
    };
  }

  revalidateAdminSurfaces();
  return { success: "Configuración comercial del taller actualizada." };
}

export async function adminUpdateWorkshopProfileAction(input: {
  workshopId: number;
  name: string;
  communeSlug: string;
  address: string;
  phone: string;
  description: string;
  maxDailyBikes: number;
  minAdvanceHours: number;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_workshop_profile", {
    p_workshop_id: input.workshopId,
    p_name: input.name.trim(),
    p_commune_slug: input.communeSlug,
    p_address: input.address.trim(),
    p_phone: input.phone.trim(),
    p_description: input.description.trim(),
    p_max_daily_bikes: input.maxDailyBikes,
    p_min_advance_hours: input.minAdvanceHours,
  });

  if (error) {
    return {
      error: error.message || "No pudimos actualizar la ficha del taller.",
    };
  }

  revalidateAdminSurfaces();
  return { success: "Ficha básica del taller actualizada correctamente." };
}

export async function adminGetBookingDiagnosticsAction(
  bookingId: number
): Promise<{ data?: AdminBookingDiagnostics; error?: string }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_get_booking_diagnostics", {
    p_booking_id: bookingId,
  });

  if (error) {
    return {
      error: error.message || "No pudimos cargar el diagnóstico de la reserva.",
    };
  }

  const raw =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as {
          notifications?: unknown[];
          payment_events?: unknown[];
        })
      : {};

  return {
    data: {
      notifications: (Array.isArray(raw.notifications)
        ? raw.notifications
        : []) as AdminBookingDiagnostics["notifications"],
      payment_events: (Array.isArray(raw.payment_events)
        ? raw.payment_events
        : []) as AdminBookingDiagnostics["payment_events"],
    },
  };
}

export async function adminSetUserSuspensionAction(input: {
  targetUserId: string;
  suspend: boolean;
  reason?: string;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_user_suspension", {
    p_target_user_id: input.targetUserId,
    p_suspend: input.suspend,
    p_reason: input.reason?.trim() || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos actualizar el estado de la cuenta.",
    };
  }

  revalidateAdminSurfaces();
  return {
    success: input.suspend
      ? "Cuenta suspendida. Si administraba un taller, también fue ocultado automáticamente del buscador."
      : "Cuenta reactivada correctamente.",
  };
}

export async function adminUpdateUserRoleAction(input: {
  targetUserId: string;
  newRole: "cyclist" | "workshop" | "admin";
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_user_role", {
    p_target_user_id: input.targetUserId,
    p_new_role: input.newRole,
  });

  if (error) {
    return {
      error: error.message || "No pudimos cambiar el rol de la cuenta.",
    };
  }

  revalidateAdminSurfaces();
  return { success: `Rol actualizado a ${input.newRole}.` };
}

export async function adminInterveneBookingAction(input: {
  bookingId: number;
  action: "force_cancel_refund" | "force_complete" | "force_no_show";
  reason?: string;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_intervene_booking", {
    p_booking_id: input.bookingId,
    p_action: input.action,
    p_reason: input.reason?.trim() || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos intervenir la reserva.",
    };
  }

  if (input.action === "force_cancel_refund") {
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
          cancelledBy: "admin",
          reason: input.reason?.trim() || null,
        },
      });
    }
  }

  revalidateAdminSurfaces();
  return {
    success:
      input.action === "force_cancel_refund"
        ? "Reserva cancelada con reembolso del 100%."
        : input.action === "force_complete"
          ? "Reserva marcada como completada."
          : "Reserva marcada como no-show.",
  };
}

export async function adminCreateCouponAction(input: {
  code: string;
  description?: string;
  discountType: "percentage" | "fixed_clp";
  discountValue: number;
  minBookingClp?: number;
  maxUses?: number | null;
  workshopId?: number | null;
  expiresAt?: string | null;
  requiresAuth?: boolean;
  firstBookingOnly?: boolean;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_create_coupon", {
    p_code: input.code.trim().toUpperCase(),
    p_description: input.description?.trim() || "",
    p_discount_type: input.discountType,
    p_discount_value: input.discountValue,
    p_min_booking_clp: input.minBookingClp ?? 0,
    p_max_uses: input.maxUses && input.maxUses > 0 ? input.maxUses : undefined,
    p_workshop_id: input.workshopId ?? undefined,
    p_expires_at: input.expiresAt ? new Date(input.expiresAt).toISOString() : undefined,
    p_requires_auth: Boolean(input.requiresAuth || input.firstBookingOnly),
    p_first_booking_only: Boolean(input.firstBookingOnly),
  });

  if (error) {
    return {
      error: error.message || "No pudimos crear el cupón.",
    };
  }

  revalidateAdminSurfaces();
  return { success: `Cupón ${input.code.trim().toUpperCase()} creado correctamente.` };
}

export async function adminToggleCouponAction(input: {
  couponId: number;
  active: boolean;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_toggle_coupon", {
    p_coupon_id: input.couponId,
    p_active: input.active,
  });

  if (error) {
    return {
      error: error.message || "No pudimos actualizar el estado del cupón.",
    };
  }

  revalidateAdminSurfaces();
  return {
    success: input.active ? "Cupón activado." : "Cupón desactivado.",
  };
}

export async function adminModerateReviewAction(input: {
  reviewId: number;
  hide: boolean;
  reason?: string;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_moderate_review", {
    p_review_id: input.reviewId,
    p_hide: input.hide,
    p_reason: input.reason?.trim() || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos moderar la reseña.",
    };
  }

  revalidateAdminSurfaces();
  return {
    success: input.hide
      ? "Reseña ocultada y calificación del taller recalculada."
      : "Reseña restaurada y calificación del taller recalculada.",
  };
}
