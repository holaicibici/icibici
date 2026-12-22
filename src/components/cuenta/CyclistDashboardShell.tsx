"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  QrCode,
  X,
} from "lucide-react";
import {
  CyclistAppFrame,
  type AccountViewKey,
} from "@/components/cuenta/CyclistAppFrame";
import { DashboardWorkshopSearchView } from "@/components/cuenta/DashboardWorkshopSearchView";
import { QuickSearchWithSession } from "@/components/cuenta/QuickSearchWithSession";
import {
  useBikeTransfersRealtime,
  type BikeTransferRealtimeNotice,
} from "@/components/cuenta/useBikeTransfersRealtime";
import {
  MiPerfilTabs,
  type BikeRecord,
  type BikeServiceHistoryRecord,
  type ComponentStatusRecord,
  type PendingBikeTransferRecord,
  type ProfileBookingRecord,
} from "@/components/perfil/MiPerfilTabs";
import type { ProfileDrawerUser } from "@/components/perfil/ProfileDrawer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { evaluateBikeMaintenance } from "@/lib/maintenance/wear-engine";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { COMMUNES } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export type { AccountViewKey };

interface CyclistDashboardShellProps {
  initialView: AccountViewKey | "buscar";
  initialSearchQuery?: string;
  initialTaller?: string;
  user: ProfileDrawerUser;
  bikes: BikeRecord[];
  componentStatuses: ComponentStatusRecord[];
  bookings: ProfileBookingRecord[];
  pendingTransfers?: PendingBikeTransferRecord[];
  bikeServiceHistory?: BikeServiceHistoryRecord[];
}

function computeInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  return (email || "IB").slice(0, 2).toUpperCase();
}

/** Main cyclist dashboard view rendered inside the shared `CyclistAppFrame`. */
export function CyclistDashboardShell({
  initialView,
  initialSearchQuery = "",
  initialTaller,
  user,
  bikes,
  componentStatuses,
  bookings,
  pendingTransfers = [],
  bikeServiceHistory = [],
}: CyclistDashboardShellProps) {
  const [activeView, setActiveView] = React.useState<AccountViewKey | "buscar">(
    initialView
  );
  const [searchQueryString, setSearchQueryString] =
    React.useState<string>(initialSearchQuery);
  const [sessionUser, setSessionUser] = React.useState<ProfileDrawerUser>(user);
  const [openMaintenanceBikeId, setOpenMaintenanceBikeId] = React.useState<
    number | null
  >(null);
  const [liveNotice, setLiveNotice] =
    React.useState<BikeTransferRealtimeNotice | null>(null);
  const noticeTimerRef = React.useRef<number | null>(null);

  const dismissLiveNotice = React.useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setLiveNotice(null);
  }, []);

  const handleTransferNotice = React.useCallback(
    (notice: BikeTransferRealtimeNotice) => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
      setLiveNotice(notice);
      noticeTimerRef.current = window.setTimeout(() => {
        noticeTimerRef.current = null;
        setLiveNotice(null);
      }, 7000);
    },
    []
  );

  React.useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useBikeTransfersRealtime(user.id, handleTransferNotice);

  const switchView = React.useCallback((nextView: AccountViewKey) => {
    setActiveView(nextView);
    const targetUrl =
      nextView === "inicio" ? "/mi-cuenta" : `/mi-cuenta?tab=${nextView}`;
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", targetUrl);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const openWorkshopSearch = React.useCallback((params: URLSearchParams) => {
    const clean = new URLSearchParams(params);
    clean.delete("tab");
    const qs = clean.toString();
    setSearchQueryString(qs);
    setActiveView("buscar");
    if (typeof window !== "undefined") {
      const targetUrl = qs
        ? `/mi-cuenta?tab=buscar&${qs}`
        : "/mi-cuenta?tab=buscar";
      window.history.replaceState(null, "", targetUrl);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const activeBikes = bikes.filter((b) => !b.archived_at);
  const maintenanceAlerts = React.useMemo(() => {
    const items: Array<{
      key: string;
      bikeId: number;
      bikeName: string;
      componentLabel: string;
      level: "danger" | "warning";
      statusLabel: string;
      displayPct: number;
      remainingText: string;
    }> = [];

    for (const bike of activeBikes) {
      const report = evaluateBikeMaintenance(
        bike,
        componentStatuses.filter((s) => s.bike_id === bike.id)
      );
      const bikeName =
        bike.nickname || `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`;
      for (const comp of report.components) {
        if (comp.level === "danger" || comp.level === "warning") {
          items.push({
            key: `${bike.id}-${comp.key}`,
            bikeId: bike.id,
            bikeName,
            componentLabel: comp.label,
            level: comp.level,
            statusLabel: comp.statusLabel,
            displayPct: comp.displayPct,
            remainingText: comp.remainingText,
          });
        }
      }
    }

    items.sort((a, b) => {
      if (a.level !== b.level) return a.level === "danger" ? -1 : 1;
      return b.displayPct - a.displayPct;
    });

    return items;
  }, [activeBikes, componentStatuses]);

  const activeBookings = bookings
    .filter((b) => ACTIVE_BOOKING_STATUSES.has(b.status))
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const pastBookings = bookings.filter(
    (b) => !ACTIVE_BOOKING_STATUSES.has(b.status)
  );
  const nextBooking = activeBookings[0] ?? null;
  const incomingTransfersCount = pendingTransfers.filter(
    (t) => t.direction === "incoming"
  ).length;

  const effectiveName = (
    sessionUser.fullName ||
    sessionUser.email ||
    "ciclista"
  ).trim();
  const firstName = effectiveName.split(" ")[0];
  const initials = computeInitials(sessionUser.fullName, sessionUser.email);

  return (
    <CyclistAppFrame
      activeView={activeView}
      user={sessionUser}
      counts={{
        bikes: activeBikes.length,
        activeBookings: activeBookings.length,
        pastBookings: pastBookings.length,
        incomingTransfers: incomingTransfersCount,
      }}
      onSelectView={switchView}
      onProfileUpdated={(patch) => {
        setSessionUser((prev) => ({
          ...prev,
          ...patch,
        }));
      }}
    >
      {activeView === "inicio" ? (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-center gap-4">
              <UserAvatar
                avatarUrl={sessionUser.avatarUrl}
                initials={initials}
                alt={effectiveName}
                size="lg"
              />
              <div className="space-y-1">
                <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
                  Hola, {firstName}
                </h1>
                <p className="text-sm text-[#4A5872] sm:text-base">
                  Agenda una mantención, revisa tus bicicletas guardadas o
                  consulta tus reservas.
                </p>
              </div>
            </div>
          </div>

          {incomingTransfersCount > 0 && (
            <section className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#0077B6]/40 bg-gradient-to-r from-[#EAF7FC] to-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.08)] sm:flex-row sm:items-center sm:p-6">
              <div className="flex items-start gap-3.5">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0077B6] text-white">
                  <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-[#023E8A] sm:text-base">
                    {incomingTransfersCount === 1
                      ? "Tienes 1 transferencia de bicicleta pendiente por responder"
                      : `Tienes ${incomingTransfersCount} transferencias de bicicleta pendientes por responder`}
                  </p>
                  <p className="text-xs text-[#4A5872]">
                    Revisa los detalles de la bicicleta y su hoja de vida técnica para aceptarla o rechazarla.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => switchView("bicicletas")}
                className={cn(
                  buttonVariants({ variant: "primary", size: "md" }),
                  "shrink-0 cursor-pointer"
                )}
              >
                Revisar solicitud
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>
          )}

          <QuickSearchWithSession
            bikes={activeBikes}
            defaultCommune={sessionUser.preferredCommuneSlug ?? ""}
            onManageBikes={() => switchView("bicicletas")}
            onSearch={openWorkshopSearch}
          />

          {nextBooking && (
            <section className="rounded-3xl border border-[#ADE8F4] bg-[#023E8A] p-6 text-white shadow-[0_12px_36px_rgba(2,62,138,0.18)] sm:p-7">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#90E0EF]">
                      Próxima reserva · {nextBooking.booking_code}
                    </span>
                    <Badge variant="ice">
                      {(
                        BOOKING_STATUS_META[
                          nextBooking.status as BookingStatus
                        ] ?? BOOKING_STATUS_META.confirmed
                      ).label}
                    </Badge>
                  </div>
                  <h2 className="text-xl font-extrabold text-white">
                    {nextBooking.service_label} — {nextBooking.workshop_name}
                  </h2>
                  <div className="flex flex-wrap gap-4 text-xs text-[#CAF0F8]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar
                        className="h-3.5 w-3.5 text-[#48CAE4]"
                        aria-hidden="true"
                      />
                      {formatBookingDate(nextBooking.scheduled_date)} ·{" "}
                      {formatBookingTime(nextBooking.scheduled_time)}
                    </span>
                    {nextBooking.workshop_address && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin
                          className="h-3.5 w-3.5 text-[#48CAE4]"
                          aria-hidden="true"
                        />
                        {nextBooking.workshop_address} (
                        {COMMUNES.find(
                          (c) => c.slug === nextBooking.workshop_commune_slug
                        )?.label ?? nextBooking.workshop_commune_slug}
                        )
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 font-mono">
                      <QrCode
                        className="h-3.5 w-3.5 text-[#48CAE4]"
                        aria-hidden="true"
                      />
                      {nextBooking.pickup_qr_code}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/mi-reserva/${nextBooking.guest_token}`}
                  className={cn(
                    buttonVariants({ variant: "white", size: "md" }),
                    "shrink-0"
                  )}
                >
                  Ver reserva y QR
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}

          {maintenanceAlerts.length > 0 ? (
            <section className="rounded-3xl bg-amber-50/70 p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-900">
                  <AlertTriangle
                    className="h-5 w-5 text-amber-600"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold">
                    Componentes por revisar ({maintenanceAlerts.length})
                  </h2>
                </div>
                {maintenanceAlerts.length > 6 && (
                  <button
                    type="button"
                    onClick={() => switchView("bicicletas")}
                    className="text-xs font-bold text-[#0077B6] underline hover:text-[#023E8A] cursor-pointer"
                  >
                    Ver todos en Mis bicicletas
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {maintenanceAlerts.slice(0, 6).map((alert) => (
                  <div
                    key={alert.key}
                    className="flex flex-col justify-between gap-2.5 rounded-2xl bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#023E8A]">
                          {alert.componentLabel}
                        </p>
                        <p className="text-xs text-[#4A5872]">
                          {alert.bikeName} · {alert.remainingText}
                        </p>
                      </div>
                      <Badge
                        variant={
                          alert.level === "danger" ? "danger" : "warning"
                        }
                        className="shrink-0"
                      >
                        {alert.statusLabel}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3">
                      <Progress
                        value={alert.displayPct}
                        tone={alert.level}
                        size="sm"
                        aria-label={`Desgaste de ${alert.componentLabel}: ${alert.displayPct}%`}
                      />
                      <span className="shrink-0 text-xs font-bold text-[#023E8A] tabular-nums">
                        {alert.displayPct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMaintenanceBikeId(alert.bikeId);
                          switchView("bicicletas");
                        }}
                        className="shrink-0 text-xs font-bold text-[#0077B6] underline hover:text-[#023E8A] cursor-pointer"
                      >
                        Ver pauta
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className="flex items-center gap-3 rounded-2xl border border-[#ADE8F4] bg-white p-4 text-sm text-[#4A5872]">
              <CheckCircle2
                className="h-5 w-5 shrink-0 text-[#0077B6]"
                aria-hidden="true"
              />
              <span>
                No tienes alertas de componentes pendientes. Tras cada visita
                al taller, aquí verás el diagnóstico actualizado de tus
                bicicletas.
              </span>
            </section>
          )}
        </>
      ) : activeView === "buscar" ? (
        <DashboardWorkshopSearchView
          queryString={searchQueryString}
          initialTaller={initialTaller}
          onQueryChange={openWorkshopSearch}
          onBackToInicio={() => switchView("inicio")}
        />
      ) : (
        <MiPerfilTabs
          controlledTab={activeView}
          hideTabBar
          defaultCommuneSlug={sessionUser.preferredCommuneSlug}
          bikes={bikes}
          componentStatuses={componentStatuses}
          bookings={bookings}
          pendingTransfers={pendingTransfers}
          bikeServiceHistory={bikeServiceHistory}
          initialTab={activeView}
          initialMaintenanceBikeId={openMaintenanceBikeId}
          onConsumeInitialMaintenanceBikeId={() =>
            setOpenMaintenanceBikeId(null)
          }
          onNavigateSearch={openWorkshopSearch}
        />
      )}

      {liveNotice && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed left-4 right-4 top-4 z-50 mx-auto max-w-md rounded-2xl border bg-white p-4 shadow-[0_18px_45px_rgba(2,62,138,0.2)] lg:left-auto lg:right-6 lg:top-6 lg:mx-0",
            liveNotice.tone === "success"
              ? "border-emerald-300"
              : liveNotice.tone === "warning"
                ? "border-amber-300"
                : "border-[#0077B6]/45"
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                liveNotice.tone === "success"
                  ? "bg-emerald-50 text-emerald-700"
                  : liveNotice.tone === "warning"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-[#EAF7FC] text-[#0077B6]"
              )}
            >
              {liveNotice.tone === "success" ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : liveNotice.tone === "warning" ? (
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
              )}
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-extrabold text-[#023E8A]">
                {liveNotice.title}
              </p>
              <p className="text-xs leading-relaxed text-[#4A5872]">
                {liveNotice.description}
              </p>
              {liveNotice.actionLabel &&
                liveNotice.targetView &&
                activeView !== liveNotice.targetView && (
                  <button
                    type="button"
                    onClick={() => {
                      switchView(liveNotice.targetView!);
                      dismissLiveNotice();
                    }}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#0077B6] hover:text-[#023E8A] underline cursor-pointer"
                  >
                    {liveNotice.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
            </div>

            <button
              type="button"
              onClick={dismissLiveNotice}
              aria-label="Cerrar notificación"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#4A5872] transition-colors hover:bg-[#F7FBFE] hover:text-[#023E8A] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </CyclistAppFrame>
  );
}
