"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Bike,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Settings,
  ShieldCheck,
  Wrench,
  X,
} from "lucide-react";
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
import {
  OPEN_PROFILE_DRAWER_EVENT,
  ProfileDrawer,
  type ProfileDrawerTab,
  type ProfileDrawerUser,
} from "@/components/perfil/ProfileDrawer";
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

export type AccountViewKey = "inicio" | "bicicletas" | "reservas" | "historial";

interface CyclistDashboardShellProps {
  initialView: AccountViewKey;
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

const NAV_ITEMS: Array<{
  key: AccountViewKey;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "inicio", label: "Inicio", mobileLabel: "Inicio", icon: LayoutDashboard },
  { key: "bicicletas", label: "Mis bicicletas", mobileLabel: "Bicis", icon: Bike },
  {
    key: "reservas",
    label: "Mis reservas",
    mobileLabel: "Reservas",
    icon: CalendarCheck,
  },
  { key: "historial", label: "Historial", mobileLabel: "Historial", icon: History },
];

/** Clean SaaS App Shell for /mi-cuenta with collapsible desktop sidebar and mobile bottom nav. */
export function CyclistDashboardShell({
  initialView,
  user,
  bikes,
  componentStatuses,
  bookings,
  pendingTransfers = [],
  bikeServiceHistory = [],
}: CyclistDashboardShellProps) {
  const router = useRouter();
  const [activeView, setActiveView] = React.useState<AccountViewKey>(initialView);
  const [collapsed, setCollapsed] = React.useState(false);
  const [sessionUser, setSessionUser] = React.useState<ProfileDrawerUser>(user);
  const [profileDrawerOpen, setProfileDrawerOpen] = React.useState(false);
  const [profileDrawerTab, setProfileDrawerTab] =
    React.useState<ProfileDrawerTab>("perfil");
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

  React.useEffect(() => {
    function handleOpenDrawer(e: Event) {
      const custom = e as CustomEvent<{ tab?: ProfileDrawerTab }>;
      setProfileDrawerTab(custom.detail?.tab ?? "perfil");
      setProfileDrawerOpen(true);
    }

    window.addEventListener(OPEN_PROFILE_DRAWER_EVENT, handleOpenDrawer);
    return () => {
      window.removeEventListener(OPEN_PROFILE_DRAWER_EVENT, handleOpenDrawer);
    };
  }, []);

  const switchView = React.useCallback(
    (nextView: AccountViewKey) => {
      setActiveView(nextView);
      const targetUrl =
        nextView === "inicio" ? "/mi-cuenta" : `/mi-cuenta?tab=${nextView}`;
      router.replace(targetUrl, { scroll: false });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [router]
  );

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

  function getCountForView(key: AccountViewKey): number | null {
    if (key === "bicicletas") return activeBikes.length;
    if (key === "reservas" && activeBookings.length > 0) {
      return activeBookings.length;
    }
    if (key === "historial" && pastBookings.length > 0) {
      return pastBookings.length;
    }
    return null;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F7FBFE] text-[#0B132B] lg:flex-row">
      {/* Desktop collapsible left sidebar */}
      <aside
        aria-label="Barra lateral de navegación"
        className={cn(
          "hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:shrink-0 lg:flex-col border-r border-[#ADE8F4]/80 bg-white transition-[width] duration-200",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        {/* Sidebar brand + collapse button */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-[#E6EFF6]",
            collapsed ? "justify-center px-2" : "justify-between px-4"
          )}
        >
          {!collapsed && (
            <Link
              href="/"
              aria-label="icibici - Ir al inicio público"
              className="inline-flex items-center rounded-xl transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6]"
            >
              <Image
                src="/logo_icibici.png"
                alt="icibici"
                width={518}
                height={382}
                className="h-9 w-auto object-contain"
              />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={
              collapsed ? "Expandir menú lateral" : "Colapsar menú lateral"
            }
            aria-expanded={!collapsed}
            title={collapsed ? "Expandir menú" : "Colapsar menú"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6EFF6] bg-[#F7FBFE] text-[#4A5872] transition-colors hover:border-[#ADE8F4] hover:text-[#023E8A] cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Sidebar primary navigation */}
        <nav
          aria-label="Navegación de tu cuenta"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            const count = getCountForView(item.key);

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => switchView(item.key)}
                aria-current={isActive ? "page" : undefined}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "relative flex min-h-11 w-full items-center rounded-xl text-sm font-semibold transition-colors cursor-pointer",
                  collapsed
                    ? "justify-center px-2"
                    : "justify-between gap-2.5 px-3.5",
                  isActive
                    ? "bg-[#023E8A] text-white shadow-xs"
                    : "text-[#4A5872] hover:bg-[#F7FBFE] hover:text-[#023E8A]"
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>

                {!collapsed && (
                  <span className="flex items-center gap-1.5">
                    {item.key === "bicicletas" && incomingTransfersCount > 0 && (
                      <span
                        title={`${incomingTransfersCount} transferencia pendiente por responder`}
                        className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-[#023E8A] tabular-nums"
                      >
                        +{incomingTransfersCount}
                      </span>
                    )}
                    {count !== null && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-[#CAF0F8]/70 text-[#023E8A]"
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </span>
                )}

                {collapsed &&
                  ((item.key === "bicicletas" && incomingTransfersCount > 0) ||
                    (count !== null && count > 0)) && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute right-2 top-2 h-2 w-2 rounded-full",
                        item.key === "bicicletas" && incomingTransfersCount > 0
                          ? "bg-amber-400"
                          : isActive
                            ? "bg-[#90E0EF]"
                            : "bg-[#0077B6]"
                      )}
                    />
                  )}
              </button>
            );
          })}

          {(sessionUser.role === "workshop" || sessionUser.role === "admin") && (
            <div className="my-3 border-t border-[#E6EFF6] pt-3 space-y-1.5">
              {sessionUser.role === "workshop" && (
                <Link
                  href="/talleres"
                  title={collapsed ? "Mi taller" : undefined}
                  aria-label="Mi taller"
                  className={cn(
                    "flex min-h-11 w-full items-center rounded-xl text-sm font-semibold text-[#0077B6] transition-colors hover:bg-[#CAF0F8]/40 hover:text-[#023E8A]",
                    collapsed ? "justify-center px-2" : "gap-3 px-3.5"
                  )}
                >
                  <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>Mi taller</span>}
                </Link>
              )}
              {sessionUser.role === "admin" && (
                <Link
                  href="/admin"
                  title={collapsed ? "Panel Admin" : undefined}
                  aria-label="Panel Admin"
                  className={cn(
                    "flex min-h-11 w-full items-center rounded-xl text-sm font-semibold text-[#0077B6] transition-colors hover:bg-[#CAF0F8]/40 hover:text-[#023E8A]",
                    collapsed ? "justify-center px-2" : "gap-3 px-3.5"
                  )}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span>Panel Admin</span>}
                </Link>
              )}
            </div>
          )}
        </nav>

        {/* Sidebar bottom user card + sign out */}
        <div className="border-t border-[#E6EFF6] p-3 space-y-2">
          <button
            type="button"
            onClick={() => {
              setProfileDrawerTab("perfil");
              setProfileDrawerOpen(true);
            }}
            aria-label="Abrir Mi perfil"
            title={collapsed ? `${effectiveName} · Mi perfil` : undefined}
            className={cn(
              "flex w-full items-center rounded-2xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-2 text-left transition-colors hover:border-[#0077B6] hover:bg-[#CAF0F8]/35 cursor-pointer",
              collapsed ? "justify-center" : "gap-2.5"
            )}
          >
            <UserAvatar
              avatarUrl={sessionUser.avatarUrl}
              initials={initials}
              alt={effectiveName}
              size="md"
            />
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-[#023E8A]">
                    {effectiveName}
                  </p>
                  <p className="text-[11px] font-semibold text-[#0077B6]">
                    Mi perfil
                  </p>
                </div>
                <Settings
                  className="h-4 w-4 shrink-0 text-[#4A5872]"
                  aria-hidden="true"
                />
              </>
            )}
          </button>

          <form action="/auth/signout" method="post">
            <button
              type="submit"
              aria-label="Cerrar sesión"
              title={collapsed ? "Cerrar sesión" : undefined}
              className={cn(
                "flex min-h-10 w-full items-center rounded-xl text-xs font-semibold text-[#4A5872] transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer",
                collapsed ? "justify-center px-2" : "gap-2.5 px-3"
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Cerrar sesión</span>}
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile sticky minimal top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#ADE8F4]/70 bg-white/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        <Link
          href="/"
          aria-label="icibici - Inicio"
          className="inline-flex shrink-0 items-center rounded-xl"
        >
          <Image
            src="/logo_icibici.png"
            alt="icibici"
            width={518}
            height={382}
            className="h-9 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-2">
          {sessionUser.role === "workshop" && (
            <Link
              href="/talleres"
              className="rounded-full border border-[#ADE8F4] bg-white px-3 py-1.5 text-xs font-bold text-[#0077B6]"
            >
              Mi taller
            </Link>
          )}
          {sessionUser.role === "admin" && (
            <Link
              href="/admin"
              className="rounded-full border border-[#ADE8F4] bg-white px-3 py-1.5 text-xs font-bold text-[#0077B6]"
            >
              Admin
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setProfileDrawerTab("perfil");
              setProfileDrawerOpen(true);
            }}
            aria-label="Abrir Mi perfil"
            className="inline-flex items-center gap-2 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] py-1 pl-1 pr-3 text-xs font-bold text-[#023E8A] transition-colors hover:border-[#0077B6] hover:bg-[#CAF0F8]/50 cursor-pointer"
          >
            <UserAvatar
              avatarUrl={sessionUser.avatarUrl}
              initials={initials}
              alt={effectiveName}
              size="sm"
            />
            <span>Mi perfil</span>
          </button>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </header>

      {/* Main dashboard content */}
      <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-10 lg:py-10 lg:pb-12">
        <div className="mx-auto w-full max-w-5xl space-y-6">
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
                <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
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
                        className="flex flex-col justify-between gap-2.5 rounded-2xl border border-amber-200 bg-white p-4"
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
            />
          )}
        </div>
      </main>

      {/* Mobile fixed bottom navigation */}
      <nav
        aria-label="Navegación móvil de tu cuenta"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#ADE8F4]/80 bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-4 px-1 pb-[env(safe-area-inset-bottom)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            const count = getCountForView(item.key);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => switchView(item.key)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer",
                  isActive ? "text-[#023E8A]" : "text-[#4A5872]"
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-[#023E8A]"
                  />
                )}
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.key === "bicicletas" && incomingTransfersCount > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-extrabold text-[#023E8A]"
                    >
                      +{incomingTransfersCount}
                    </span>
                  ) : (
                    count !== null &&
                    count > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-2 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0077B6] px-1 text-[9px] font-bold text-white"
                      >
                        {count}
                      </span>
                    )
                  )}
                </span>
                <span>{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ProfileDrawer
        open={profileDrawerOpen}
        onOpenChange={setProfileDrawerOpen}
        activeTab={profileDrawerTab}
        onTabChange={setProfileDrawerTab}
        user={sessionUser}
        onProfileUpdated={(patch) => {
          setSessionUser((prev) => ({
            ...prev,
            ...patch,
          }));
        }}
      />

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
    </div>
  );
}
