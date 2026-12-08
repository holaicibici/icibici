"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Phone,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { BIKE_TYPES, COMMUNES, formatClp } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminReviewWorkshopAction } from "@/app/admin/talleres/actions";

export interface AdminWorkshopRow {
  id: number;
  slug: string;
  name: string;
  commune_slug: string;
  address: string;
  phone: string | null;
  status: string;
  rejection_reason: string | null;
  supported_bike_types: string[];
  rating_avg: number;
  review_count: number;
  services: {
    service_slug: string;
    price_clp: number;
    active: boolean;
  }[];
}

export function AdminWorkshopsClient({
  workshops,
}: {
  workshops: AdminWorkshopRow[];
}) {
  const router = useRouter();
  const [reasons, setReasons] = React.useState<Record<number, string>>({});
  const [feedback, setFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = React.useTransition();

  function handleDecision(
    workshopId: number,
    decision: "approved" | "rejected" | "suspended"
  ) {
    setFeedback({});
    startTransition(async () => {
      const res = await adminReviewWorkshopAction({
        workshopId,
        decision,
        reason: reasons[workshopId],
      });
      setFeedback(res);
      if (res.success) {
        router.refresh();
      }
    });
  }

  const pendingWorkshops = workshops.filter((w) => w.status === "pending");
  const approvedWorkshops = workshops.filter((w) => w.status === "approved");
  const rejectedWorkshops = workshops.filter(
    (w) => w.status === "rejected" || w.status === "suspended"
  );

  function renderWorkshopCard(ws: AdminWorkshopRow) {
    const communeLabel =
      COMMUNES.find((c) => c.slug === ws.commune_slug)?.label ?? ws.commune_slug;
    const activeSvcs = ws.services.filter((s) => s.active);
    const minPrice =
      activeSvcs.length > 0
        ? Math.min(...activeSvcs.map((s) => s.price_clp))
        : null;

    return (
      <article
        key={ws.id}
        className="flex flex-col justify-between gap-4 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[#023E8A]">{ws.name}</h3>
              <p className="flex items-center gap-1.5 text-xs text-[#4A5872]">
                <MapPin className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                {ws.address} · {communeLabel}
              </p>
              {ws.phone && (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4A5872]">
                  <Phone className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                  {ws.phone}
                </p>
              )}
            </div>

            <Badge
              variant={
                ws.status === "approved"
                  ? "success"
                  : ws.status === "pending"
                    ? "warning"
                    : "danger"
              }
            >
              {ws.status === "approved"
                ? "Aprobado"
                : ws.status === "pending"
                  ? "Pendiente"
                  : ws.status === "rejected"
                    ? "Rechazado"
                    : "Suspendido"}
            </Badge>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {ws.supported_bike_types.map((slug) => (
              <span
                key={slug}
                className="rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-2.5 py-0.5 font-semibold text-[#023E8A]"
              >
                {BIKE_TYPES.find((t) => t.slug === slug)?.label ?? slug}
              </span>
            ))}
          </div>

          <p className="text-xs text-[#4A5872]">
            {activeSvcs.length} servicios activos
            {minPrice ? ` · Desde ${formatClp(minPrice)}` : ""}
            {ws.review_count > 0
              ? ` · ★ ${ws.rating_avg.toFixed(1)} (${ws.review_count})`
              : ""}
          </p>

          {ws.rejection_reason && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-900">
              Motivo: {ws.rejection_reason}
            </p>
          )}
        </div>

        <div className="space-y-3 border-t border-[#E6EFF6] pt-4">
          {ws.status !== "rejected" && (
            <input
              type="text"
              value={reasons[ws.id] ?? ""}
              onChange={(e) =>
                setReasons((prev) => ({ ...prev, [ws.id]: e.target.value }))
              }
              placeholder="Motivo opcional si rechazas o suspendes"
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs"
            />
          )}

          <div className="flex flex-wrap gap-2">
            {ws.status !== "approved" && (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => handleDecision(ws.id, "approved")}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Aprobar taller
              </Button>
            )}
            {ws.status === "pending" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleDecision(ws.id, "rejected")}
                className="border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Rechazar
              </Button>
            )}
            {ws.status === "approved" && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isPending}
                onClick={() => handleDecision(ws.id, "suspended")}
                className="text-rose-700 hover:bg-rose-50"
              >
                Suspender
              </Button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
          Administración de talleres
        </h1>
        <p className="text-sm text-[#4A5872] sm:text-base">
          Aprueba nuevas inscripciones para publicarlas en el buscador o gestiona talleres existentes.
        </p>
      </div>

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback.success}</span>
        </div>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#023E8A]">
          Pendientes de revisión ({pendingWorkshops.length})
        </h2>
        {pendingWorkshops.length === 0 ? (
          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 text-sm text-[#4A5872]">
            No hay solicitudes pendientes en este momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {pendingWorkshops.map(renderWorkshopCard)}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#023E8A]">
          Talleres publicados ({approvedWorkshops.length})
        </h2>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {approvedWorkshops.map(renderWorkshopCard)}
        </div>
      </section>

      {rejectedWorkshops.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#023E8A]">
            Rechazados / Suspendidos ({rejectedWorkshops.length})
          </h2>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {rejectedWorkshops.map(renderWorkshopCard)}
          </div>
        </section>
      )}
    </div>
  );
}
