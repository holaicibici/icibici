import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  BookingDetailManager,
  type BookingReportPayload,
  type BookingTokenRecord,
} from "@/components/reservas/BookingDetailManager";
import { buttonVariants } from "@/components/ui/button";
import { generatePickupQrDataUrl } from "@/lib/qr";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

interface MiReservaPageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ nueva?: string; pago?: string }>;
}

async function MiReservaContent({ params, searchParams }: MiReservaPageProps) {
  await io();
  const { token } = await params;
  const query = await searchParams;
  const supabase = await createClient();

  const [{ data: rows }, { data: authData }] = await Promise.all([
    supabase.rpc("get_booking_by_token", {
      p_token: token,
    }),
    supabase.auth.getUser(),
  ]);

  const isSignedIn = Boolean(authData.user);
  const backLink = isSignedIn
    ? { href: "/mi-cuenta?tab=reservas", label: "Volver a Mis reservas" }
    : { href: "/buscar", label: "Buscar otros talleres" };

  const booking = (Array.isArray(rows) ? rows[0] : rows) as
    | BookingTokenRecord
    | undefined;

  if (!booking) {
    return (
      <div className="space-y-6">
        <div>
          <Link
            href={backLink.href}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLink.label}
          </Link>
        </div>

        <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#023E8A]">
            No encontramos esta reserva
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#4A5872]">
            El enlace puede estar incompleto o haber expirado. Si creaste una
            cuenta, revisa tus reservas desde Mi cuenta.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/buscar"
              className={cn(buttonVariants({ variant: "primary", size: "md" }))}
            >
              Buscar talleres
            </Link>
            <Link
              href="/mi-cuenta?tab=reservas"
              className={cn(buttonVariants({ variant: "outline", size: "md" }))}
            >
              Ir a Mis reservas
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [{ data: slots }, { data: reportRaw }, pickupQrDataUrl] = await Promise.all([
    booking.status === "confirmed"
      ? supabase.rpc("get_workshop_available_slots", {
          p_workshop_id: booking.workshop_id,
          p_days: 14,
        })
      : Promise.resolve({ data: [] }),
    supabase.rpc("get_booking_report_by_token", {
      p_token: token,
    }),
    generatePickupQrDataUrl(booking.pickup_qr_code),
  ]);

  const report = (reportRaw ?? {}) as BookingReportPayload;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={backLink.href}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLink.label}
        </Link>
      </div>

      <BookingDetailManager
        booking={booking}
        pickupQrDataUrl={pickupQrDataUrl}
        availableSlots={slots ?? []}
        report={{
          mechanic_notes: report.mechanic_notes ?? null,
          items: Array.isArray(report.items) ? report.items : [],
          review: report.review ?? null,
        }}
        isNew={query.nueva === "1"}
        paymentReturnStatus={query.pago}
        isSignedIn={isSignedIn}
      />
    </div>
  );
}

export default function MiReservaPage({
  params,
  searchParams,
}: MiReservaPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando detalles de tu reserva...
              </div>
            }
          >
            <MiReservaContent params={params} searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
