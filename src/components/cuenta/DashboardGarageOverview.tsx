"use client";

import * as React from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  Gauge,
  History,
  Plus,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import type { AccountViewKey } from "@/components/cuenta/CyclistAppFrame";
import type {
  BikeRecord,
  BikeServiceHistoryRecord,
  ComponentStatusRecord,
  PendingBikeTransferRecord,
  ProfileBookingRecord,
} from "@/components/perfil/MiPerfilTabs";
import { Badge } from "@/components/ui/badge";
import {
  Progress,
  SegmentedHealthBar,
  type ProgressTone,
} from "@/components/ui/progress";
import { formatBookingDate } from "@/lib/bookings";
import { BIKE_TYPES } from "@/lib/catalog";
import { evaluateBikeMaintenance } from "@/lib/maintenance/wear-engine";
import { cn } from "@/lib/utils";

interface DashboardGarageOverviewProps {
  bikes: BikeRecord[];
  componentStatuses: ComponentStatusRecord[];
  bookings: ProfileBookingRecord[];
  bikeServiceHistory: BikeServiceHistoryRecord[];
  pendingTransfers: PendingBikeTransferRecord[];
  defaultCommuneSlug?: string | null;
  onOpenMaintenance: (bikeId: number) => void;
  onNavigateSearch: (params: URLSearchParams) => void;
  onSwitchView: (view: AccountViewKey) => void;
}

function getBikeDisplayTitle(bike: BikeRecord): string {
  return bike.nickname
    ? `${bike.nickname} (${bike.brand})`
    : `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`;
}

function getTimestampValue(isoOrDate: string | null | undefined): number {
  if (!isoOrDate) return 0;
  const parsed = Date.parse(isoOrDate);
  return Number.isNaN(parsed) ? 0 : parsed;
}

/**
 * Global 4-KPI telemetry row and per-bike diagnostic summary grid for the
 * cyclist dashboard Home (`Inicio`).
 */
export function DashboardGarageOverview({
  bikes,
  componentStatuses,
  bookings,
  bikeServiceHistory,
  pendingTransfers,
  defaultCommuneSlug,
  onOpenMaintenance,
  onNavigateSearch,
  onSwitchView,
}: DashboardGarageOverviewProps) {
  const {
    bikeSummaries,
    totalKm,
    totalComponents,
    totalOk,
    totalWarning,
    totalDanger,
    overallHealthPct,
    totalPendingAlerts,
    completedServicesCount,
    lastGlobalServiceDate,
  } = React.useMemo(() => {
    const summaries = bikes.map((bike) => {
      const report = evaluateBikeMaintenance(
        bike,
        componentStatuses.filter((s) => s.bike_id === bike.id)
      );
      const title = getBikeDisplayTitle(bike);
      const typeLabel =
        BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
        bike.bike_type_slug;

      const topAlerts = report.components
        .filter((comp) => comp.level === "danger" || comp.level === "warning")
        .sort((a, b) => {
          if (a.level !== b.level) return a.level === "danger" ? -1 : 1;
          return b.displayPct - a.displayPct;
        })
        .slice(0, 3);

      const totalAlerts =
        report.summary.dangerCount + report.summary.warningCount;

      const bikeHistory = bikeServiceHistory
        .filter((h) => h.bike_id === bike.id)
        .sort(
          (a, b) =>
            getTimestampValue(b.completed_at ?? b.scheduled_date) -
            getTimestampValue(a.completed_at ?? a.scheduled_date)
        );

      let lastService: { date: string; workshopName: string } | null = null;
      if (bikeHistory.length > 0) {
        lastService = {
          date: bikeHistory[0].scheduled_date,
          workshopName: bikeHistory[0].workshop_name,
        };
      } else {
        const completedBikeBookings = bookings
          .filter((b) => b.bike_id === bike.id && b.status === "completed")
          .sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date));
        if (completedBikeBookings.length > 0) {
          lastService = {
            date: completedBikeBookings[0].scheduled_date,
            workshopName: completedBikeBookings[0].workshop_name,
          };
        }
      }

      const hasPendingOutgoingTransfer = pendingTransfers.some(
        (t) => t.bike_id === bike.id && t.direction === "outgoing"
      );

      return {
        bike,
        report,
        title,
        typeLabel,
        topAlerts,
        totalAlerts,
        lastService,
        hasPendingOutgoingTransfer,
      };
    });

    let kmSum = 0;
    let compSum = 0;
    let okSum = 0;
    let warnSum = 0;
    let dangerSum = 0;

    for (const bike of bikes) {
      kmSum += Math.max(0, Math.round(bike.odometer_km ?? 0));
    }
    for (const entry of summaries) {
      compSum += entry.report.summary.total;
      okSum += entry.report.summary.okCount;
      warnSum += entry.report.summary.warningCount;
      dangerSum += entry.report.summary.dangerCount;
    }

    const completedByBookingId = new Map<number, string>();
    for (const b of bookings) {
      if (b.status === "completed") {
        completedByBookingId.set(b.id, b.scheduled_date);
      }
    }
    for (const h of bikeServiceHistory) {
      if (!h.is_previous_owner && !completedByBookingId.has(h.booking_id)) {
        completedByBookingId.set(h.booking_id, h.scheduled_date);
      }
    }

    let latestDate: string | null = null;
    for (const date of completedByBookingId.values()) {
      if (!latestDate || date.localeCompare(latestDate) > 0) {
        latestDate = date;
      }
    }

    return {
      bikeSummaries: summaries,
      totalKm: kmSum,
      totalComponents: compSum,
      totalOk: okSum,
      totalWarning: warnSum,
      totalDanger: dangerSum,
      overallHealthPct: compSum > 0 ? Math.round((okSum / compSum) * 100) : null,
      totalPendingAlerts: dangerSum + warnSum,
      completedServicesCount: completedByBookingId.size,
      lastGlobalServiceDate: latestDate,
    };
  }, [bikes, componentStatuses, bookings, bikeServiceHistory, pendingTransfers]);

  const healthTone: ProgressTone =
    overallHealthPct === null
      ? "brand"
      : overallHealthPct >= 80
        ? "ok"
        : overallHealthPct >= 50
          ? "warning"
          : "danger";

  const healthIconClasses =
    overallHealthPct === null
      ? "bg-[#EAF7FC] text-[#0077B6]"
      : overallHealthPct >= 80
        ? "bg-emerald-50 text-emerald-700"
        : overallHealthPct >= 50
          ? "bg-amber-50 text-amber-700"
          : "bg-rose-50 text-rose-700";

  const alertIconClasses =
    totalDanger > 0
      ? "bg-rose-50 text-rose-700"
      : totalWarning > 0
        ? "bg-amber-50 text-amber-700"
        : "bg-emerald-50 text-emerald-700";

  return (
    <div className="space-y-6">
      <section
        aria-label="Resumen general de tu garaje"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* KPI 1: Kilómetros totales */}
        <article className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
              Kilómetros totales
            </p>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#EAF7FC] text-[#0077B6]">
              <Gauge className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {totalKm.toLocaleString("es-CL")} km
            </p>
            <p className="text-xs text-[#4A5872]">
              {bikes.length === 0
                ? "Agrega tu primera bici"
                : `en ${bikes.length} ${bikes.length === 1 ? "bicicleta activa" : "bicicletas activas"}`}
            </p>
          </div>
        </article>

        {/* KPI 2: Salud del garaje */}
        <article className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
              Salud del garaje
            </p>
            <span
              className={cn(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl",
                healthIconClasses
              )}
            >
              <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-2">
            <div className="space-y-1">
              <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
                {overallHealthPct !== null ? `${overallHealthPct}%` : "—"}
              </p>
              <p className="text-xs text-[#4A5872] tabular-nums">
                {totalComponents > 0
                  ? `${totalOk} de ${totalComponents} piezas al día`
                  : "Sin piezas evaluadas aún"}
              </p>
            </div>
            {overallHealthPct !== null && (
              <Progress
                value={overallHealthPct}
                tone={healthTone}
                size="sm"
                aria-label={`Salud promedio del garaje: ${overallHealthPct}%`}
              />
            )}
          </div>
        </article>

        {/* KPI 3: Piezas por atender */}
        <article className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
              Piezas por atender
            </p>
            <span
              className={cn(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl",
                alertIconClasses
              )}
            >
              {totalPendingAlerts > 0 ? (
                <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {totalPendingAlerts}
            </p>
            {totalPendingAlerts > 0 ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-semibold tabular-nums">
                {totalDanger > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-rose-700">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-rose-600"
                    />
                    {totalDanger} urgente{totalDanger > 1 ? "s" : ""}
                  </span>
                )}
                {totalWarning > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full bg-amber-500"
                    />
                    {totalWarning} por revisar
                  </span>
                )}
              </div>
            ) : bikes.length > 0 ? (
              <p className="text-xs font-semibold text-emerald-700">
                Todo tu garaje al día
              </p>
            ) : (
              <p className="text-xs text-[#4A5872]">Sin alertas pendientes</p>
            )}
          </div>
        </article>

        {/* KPI 4: Mantenciones realizadas */}
        <button
          type="button"
          onClick={() => onSwitchView("historial")}
          className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-5 text-left shadow-[0_10px_28px_rgba(2,62,138,0.06)] transition-shadow hover:shadow-[0_14px_34px_rgba(2,62,138,0.11)] cursor-pointer"
        >
          <div className="flex w-full items-start justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
              Mantenciones realizadas
            </p>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#EAF7FC] text-[#023E8A]">
              <Wrench className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {completedServicesCount}
            </p>
            <p className="text-xs text-[#4A5872]">
              {lastGlobalServiceDate
                ? `Última: ${formatBookingDate(lastGlobalServiceDate)}`
                : "Aún sin visitas registradas"}
            </p>
          </div>
        </button>
      </section>

      <section aria-label="Resumen por bicicleta" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-xl font-extrabold tracking-tight text-[#023E8A] sm:text-2xl">
              Tu garaje
            </h2>
            <p className="text-xs text-[#4A5872] sm:text-sm">
              Kilometraje, salud de pauta y prioridades de cada bicicleta.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchView("bicicletas")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0077B6] transition-colors hover:text-[#023E8A] cursor-pointer sm:text-sm"
          >
            Administrar bicicletas
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {bikes.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-white p-7 shadow-[0_10px_28px_rgba(2,62,138,0.06)] sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF7FC] text-[#0077B6]">
                <Bike className="h-6 w-6" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-[#023E8A]">
                  Aún no tienes bicicletas registradas
                </h3>
                <p className="max-w-lg text-xs leading-relaxed text-[#4A5872] sm:text-sm">
                  Agrega tus bicicletas para llevar el control de kilometraje,
                  desgaste por pieza y su hoja de vida técnica.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSwitchView("bicicletas")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#023E8A] px-5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(2,62,138,0.16)] transition-colors hover:bg-[#033270] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar bicicleta
            </button>
          </div>
        ) : (
          <div
            className={cn(
              "grid grid-cols-1 gap-5",
              bikeSummaries.length > 1 && "lg:grid-cols-2"
            )}
          >
            {bikeSummaries.map(
              ({
                bike,
                report,
                title,
                typeLabel,
                topAlerts,
                totalAlerts,
                lastService,
                hasPendingOutgoingTransfer,
              }) => {
                const { dangerCount, warningCount, okCount, total } =
                  report.summary;

                return (
                  <article
                    key={bike.id}
                    className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-[0_12px_32px_rgba(2,62,138,0.07)] sm:p-6"
                  >
                    <div className="space-y-4">
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#EAF7FC]">
                            {bike.photo_path ? (
                              <Image
                                src={bike.photo_path}
                                alt={title}
                                fill
                                unoptimized
                                sizes="80px"
                                className="object-cover"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-[#0077B6]">
                                <Bike className="h-6 w-6" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <h3 className="truncate text-lg font-extrabold tracking-tight text-[#023E8A]">
                              {title}
                            </h3>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4A5872]">
                              <span>{typeLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#023E8A] tabular-nums">
                                {report.odometerKm.toLocaleString("es-CL")} km
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                Uso{" "}
                                {report.usageCondition === "severo"
                                  ? "severo"
                                  : "normal"}
                              </span>
                            </p>
                            {hasPendingOutgoingTransfer && (
                              <p className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                Transferencia pendiente
                              </p>
                            )}
                          </div>
                        </div>

                        {dangerCount > 0 ? (
                          <Badge variant="danger" className="shrink-0">
                            {dangerCount} por cambiar
                          </Badge>
                        ) : warningCount > 0 ? (
                          <Badge variant="warning" className="shrink-0">
                            {warningCount} por revisar
                          </Badge>
                        ) : (
                          <Badge variant="success" className="shrink-0">
                            Pauta al día
                          </Badge>
                        )}
                      </div>

                      {/* Health bar + Rojo -> Amarillo -> Verde counts */}
                      <div className="space-y-2">
                        <SegmentedHealthBar
                          okCount={okCount}
                          warningCount={warningCount}
                          dangerCount={dangerCount}
                        />
                        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-semibold tabular-nums">
                          {dangerCount > 0 && (
                            <span className="inline-flex items-center gap-1.5 text-rose-700">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-rose-600"
                              />
                              {dangerCount} urgente
                              {dangerCount > 1 ? "s" : ""}
                            </span>
                          )}
                          {warningCount > 0 && (
                            <span className="inline-flex items-center gap-1.5 text-amber-700">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-amber-500"
                              />
                              {warningCount} revisar
                            </span>
                          )}
                          {okCount > 0 && (
                            <span className="inline-flex items-center gap-1.5 text-emerald-700">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full bg-emerald-500"
                              />
                              {okCount} al día
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Priority components preview */}
                      {topAlerts.length > 0 ? (
                        <div className="space-y-2.5 rounded-2xl bg-[#F7FBFE] p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
                              Prioridades de esta bici
                            </p>
                            {totalAlerts > topAlerts.length && (
                              <span className="text-[11px] font-semibold text-[#0077B6] tabular-nums">
                                +{totalAlerts - topAlerts.length} más en pauta
                              </span>
                            )}
                          </div>
                          <ul className="space-y-2">
                            {topAlerts.map((comp) => (
                              <li
                                key={comp.key}
                                className="flex items-center justify-between gap-3"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "h-2 w-2 shrink-0 rounded-full",
                                      comp.level === "danger"
                                        ? "bg-rose-600"
                                        : "bg-amber-500"
                                    )}
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-[#023E8A]">
                                      {comp.label}
                                    </p>
                                    <p className="truncate text-[11px] text-[#4A5872]">
                                      {comp.remainingText}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                  <Progress
                                    value={comp.displayPct}
                                    tone={comp.level}
                                    size="sm"
                                    className="w-16 shrink-0"
                                    aria-label={`Desgaste de ${comp.label}: ${comp.displayPct}%`}
                                  />
                                  <span className="w-9 text-right text-[11px] font-bold text-[#023E8A] tabular-nums">
                                    {comp.displayPct}%
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-50/75 px-3.5 py-3 text-xs text-emerald-900">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>
                            Todas las piezas ({total}) están al día.{" "}
                            {report.nextVisit.summaryText}.
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-1">
                      {/* Service context line */}
                      <p className="flex items-center gap-1.5 text-xs text-[#4A5872]">
                        {lastService ? (
                          <>
                            <History
                              className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                              aria-hidden="true"
                            />
                            <span>
                              Última mantención:{" "}
                              {formatBookingDate(lastService.date)} ·{" "}
                              {lastService.workshopName}
                            </span>
                          </>
                        ) : topAlerts.length > 0 ? (
                          <>
                            <Clock
                              className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                              aria-hidden="true"
                            />
                            <span>{report.nextVisit.summaryText}</span>
                          </>
                        ) : (
                          <>
                            <Clock
                              className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                              aria-hidden="true"
                            />
                            <span>Sin visitas a taller registradas aún</span>
                          </>
                        )}
                      </p>

                      {/* Quick actions */}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onOpenMaintenance(bike.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#023E8A] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(2,62,138,0.16)] transition-colors hover:bg-[#033270] cursor-pointer"
                        >
                          <ClipboardList
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Ver pauta de mantención
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const sp = new URLSearchParams();
                            sp.set("tipo", bike.bike_type_slug);
                            if (defaultCommuneSlug) {
                              sp.set("comuna", defaultCommuneSlug);
                            }
                            sp.set("bici", String(bike.id));
                            if (totalAlerts > 0) sp.set("pauta", "1");
                            onNavigateSearch(sp);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7FC] px-4 py-2.5 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#CAF0F8] cursor-pointer"
                        >
                          <CalendarPlus
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Agendar mantención
                        </button>
                      </div>
                    </div>
                  </article>
                );
              }
            )}
          </div>
        )}
      </section>
    </div>
  );
}
