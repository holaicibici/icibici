import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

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

async function handleExpirePayments(request: NextRequest) {
  const authError = authorizeCron(request);
  if (authError) return authError;

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Falta SUPABASE_SECRET_KEY para ejecutar cron." },
      { status: 500 }
    );
  }

  const { data, error } = await admin.rpc("expire_pending_bookings");
  if (error) {
    console.error("[icibici cron expire-payments] Error:", error);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }

  const expired = Array.isArray(data) ? data : [];
  return NextResponse.json({
    ok: true,
    expiredCount: expired.length,
    expiredCodes: expired.map((r) => r.booking_code),
  });
}

export async function GET(request: NextRequest) {
  return handleExpirePayments(request);
}

export async function POST(request: NextRequest) {
  return handleExpirePayments(request);
}
