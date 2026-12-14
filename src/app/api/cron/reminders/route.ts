import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyBookingReminder24h } from "@/lib/notifications/dispatch";

function authorizeCron(request: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { ok: false, error: "CRON_SECRET no configurado." },
        { status: 500 }
      );
    }
    return null;
  }

  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const headerBuf = Buffer.from(header, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (
    headerBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(headerBuf, expectedBuf)
  ) {
    return NextResponse.json(
      { ok: false, error: "No autorizado." },
      { status: 401 }
    );
  }

  return null;
}

async function handleReminders(request: NextRequest) {
  const authError = authorizeCron(request);
  if (authError) return authError;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Falta SUPABASE_SECRET_KEY para ejecutar cron." },
      { status: 500 }
    );
  }

  const nowMs = Date.now();
  // Ventana de 24 h (12 h a 36 h hacia adelante) compatible con cron diario en Vercel Hobby
  const windowStart = new Date(nowMs + 12 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(nowMs + 36 * 60 * 60 * 1000).toISOString();

  const { data: candidates, error } = await admin
    .from("bookings")
    .select(
      `
      id,
      booking_code,
      guest_token,
      customer_name,
      customer_email,
      customer_phone,
      preferred_notification_channel,
      service_label,
      scheduled_date,
      scheduled_time,
      workshops(name, address)
    `
    )
    .eq("status", "confirmed")
    .is("reminder_24h_sent_at", null)
    .gte("scheduled_at", windowStart)
    .lte("scheduled_at", windowEnd)
    .limit(100);

  if (error) {
    console.error("[icibici cron reminders] Error consultando reservas:", error);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  let sentCount = 0;
  for (const booking of candidates ?? []) {
    const ws = Array.isArray(booking.workshops)
      ? booking.workshops[0]
      : booking.workshops;

    const result = await notifyBookingReminder24h({
      bookingId: booking.id,
      email: booking.customer_email,
      phone: booking.customer_phone,
      preferredChannel: booking.preferred_notification_channel,
      payload: {
        customerName: booking.customer_name,
        bookingCode: booking.booking_code,
        workshopName: ws?.name ?? "Taller icibici",
        workshopAddress: ws?.address ?? "",
        serviceLabel: booking.service_label,
        scheduledDate: booking.scheduled_date,
        scheduledTime: booking.scheduled_time,
        guestToken: booking.guest_token,
      },
    });

    if (result.emailSent || result.whatsappSent) {
      await admin
        .from("bookings")
        .update({ reminder_24h_sent_at: new Date().toISOString() })
        .eq("id", booking.id);
      sentCount += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    checkedCount: (candidates ?? []).length,
    sentCount,
  });
}

export async function GET(request: NextRequest) {
  return handleReminders(request);
}

export async function POST(request: NextRequest) {
  return handleReminders(request);
}
