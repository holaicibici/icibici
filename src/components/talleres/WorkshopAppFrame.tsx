"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bike,
  Calendar,
  CalendarCheck,
  CreditCard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Settings,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  OPEN_PROFILE_DRAWER_EVENT,
  ProfileDrawer,
  type ProfileDrawerTab,
  type ProfileDrawerUser,
} from "@/components/perfil/ProfileDrawer";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";

export type WorkshopViewKey =
  | "reservas"
  | "retiro-qr"
  | "agenda"
  | "servicios"
  | "pagos";

export interface WorkshopNavCounts {
  activeBookings: number;
  readyForPickup: number;
  activeServices: number;
  mpConnected: boolean;
}

interface WorkshopAppFrameProps {
  activeView: WorkshopViewKey;
  user: ProfileDrawerUser;
  counts: WorkshopNavCounts;
  onSelectView: (view: WorkshopViewKey) => void;
  onProfileUpdated?: (patch: Partial<ProfileDrawerUser>) => void;
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = "icibici:sidebar-collapsed";
const SIDEBAR_CHANGE_EVENT = "icibici:sidebar-collapsed-change";

function subscribeSidebarCollapsed(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, handler);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function setSidebarCollapsedPersisted(next: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Ignore storage quota/privacy errors gracefully.
  }
  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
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

const WORKSHOP_NAV_ITEMS: Array<{
  key: WorkshopViewKey;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "reservas",
    label: "Reservas",
    mobileLabel: "Reservas",
    icon: CalendarCheck,
  },
  {
    key: "retiro-qr",
    label: "Confirmar retiro QR",
    mobileLabel: "Retiro QR",
    icon: QrCode,
  },
  {
    key: "agenda",
    label: "Horarios y cupos",
    mobileLabel: "Agenda",
    icon: Calendar,
  },
  {
    key: "servicios",
    label: "Servicios y tarifas",
    mobileLabel: "Servicios",
    icon: Wrench,
  },
  {
    key: "pagos",
    label: "Pagos MP",
    mobileLabel: "Pagos",
    icon: CreditCard,
  },
];

/** Shared SaaS App Shell for authenticated workshop views (/talleres). */
export function WorkshopAppFrame({
  activeView,
  user,
  counts,
  onSelectView,
  onProfileUpdated,
  children,
}: WorkshopAppFrameProps) {
  const collapsed = React.useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot
  );
  const [profilePatch, setProfilePatch] = React.useState<
    Partial<ProfileDrawerUser>
  >({});
  const [profileDrawerOpen, setProfileDrawerOpen] = React.useState(false);
  const [profileDrawerTab, setProfileDrawerTab] =
    React.useState<ProfileDrawerTab>("perfil");

  const sessionUser = React.useMemo(
    () => ({
      ...user,
      ...profilePatch,
    }),
    [user, profilePatch]
  );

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

  function getCountForView(key: WorkshopViewKey): number | null {
    if (key === "reservas" && counts.activeBookings > 0) {
      return counts.activeBookings;
    }
    if (key === "retiro-qr" && counts.readyForPickup > 0) {
      return counts.readyForPickup;
    }
    if (key === "servicios" && counts.activeServices > 0) {
      return counts.activeServices;
    }
    return null;
  }

  const effectiveName = (
    sessionUser.fullName ||
    sessionUser.email ||
    "taller"
  ).trim();
  const initials = computeInitials(sessionUser.fullName, sessionUser.email);

  return (
    <div className="flex min-h-dvh flex-col bg-[#F7FBFE] text-[#0B132B] lg:flex-row">
      {/* Desktop collapsible left sidebar */}
      <aside
        aria-label="Barra lateral de navegación del taller"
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
            onClick={() => setSidebarCollapsedPersisted(!collapsed)}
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
          aria-label="Navegación del panel de taller"
          className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
        >
          {WORKSHOP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            const count = getCountForView(item.key);
            const showCollapsedDot =
              (item.key === "reservas" && counts.activeBookings > 0) ||
              (item.key === "retiro-qr" && counts.readyForPickup > 0) ||
              item.key === "pagos";

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectView(item.key)}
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

                {!collapsed && item.key !== "pagos" && count !== null && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                      isActive
                        ? "bg-white/20 text-white"
                        : item.key === "retiro-qr"
                          ? "bg-amber-400 text-[#023E8A]"
                          : "bg-[#CAF0F8]/70 text-[#023E8A]"
                    )}
                  >
                    {count}
                  </span>
                )}

                {!collapsed && item.key === "pagos" && (
                  <span
                    aria-hidden="true"
                    title={
                      counts.mpConnected
                        ? "Mercado Pago conectado"
                        : "Mercado Pago pendiente de conectar"
                    }
                    className={cn(
                      "h-2.5 w-2.5 shrink-0 rounded-full",
                      counts.mpConnected ? "bg-emerald-500" : "bg-amber-400"
                    )}
                  />
                )}

                {collapsed && showCollapsedDot && (
                  <span
                    aria-hidden="true"
                    title={
                      item.key === "pagos"
                        ? counts.mpConnected
                          ? "Mercado Pago conectado"
                          : "Mercado Pago pendiente de conectar"
                        : undefined
                    }
                    className={cn(
                      "absolute right-2 top-2 h-2 w-2 rounded-full",
                      item.key === "retiro-qr"
                        ? "bg-amber-400"
                        : item.key === "pagos"
                          ? counts.mpConnected
                            ? "bg-emerald-500"
                            : "bg-amber-400"
                          : isActive
                            ? "bg-[#90E0EF]"
                            : "bg-[#0077B6]"
                    )}
                  />
                )}
              </button>
            );
          })}

          <div className="my-3 border-t border-[#E6EFF6] pt-3 space-y-1.5">
            <Link
              href="/mi-cuenta"
              title={collapsed ? "Mi cuenta" : undefined}
              aria-label="Mi cuenta"
              className={cn(
                "flex min-h-11 w-full items-center rounded-xl text-sm font-semibold text-[#0077B6] transition-colors hover:bg-[#CAF0F8]/40 hover:text-[#023E8A]",
                collapsed ? "justify-center px-2" : "gap-3 px-3.5"
              )}
            >
              <Bike className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>Mi cuenta</span>}
            </Link>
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
              "flex w-full items-center rounded-2xl p-2 text-left transition-colors hover:bg-[#F7FBFE] cursor-pointer",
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
          <Link
            href="/mi-cuenta"
            className="rounded-full border border-[#ADE8F4] bg-white px-3 py-1.5 text-xs font-bold text-[#0077B6]"
          >
            Mi cuenta
          </Link>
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
      <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 lg:px-10 lg:py-10 lg:pb-12 xl:px-12">
        <div
          className={cn(
            "mx-auto w-full space-y-6 transition-[max-width] duration-200",
            collapsed ? "max-w-[1400px]" : "max-w-7xl"
          )}
        >
          {children}
        </div>
      </main>

      {/* Mobile fixed bottom navigation */}
      <nav
        aria-label="Navegación móvil del taller"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#ADE8F4]/80 bg-white/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)]">
          {WORKSHOP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            const count =
              item.key === "reservas" && counts.activeBookings > 0
                ? counts.activeBookings
                : item.key === "retiro-qr" && counts.readyForPickup > 0
                  ? counts.readyForPickup
                  : null;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectView(item.key)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer",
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
                  {item.key === "pagos" ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute -right-1.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white",
                        counts.mpConnected ? "bg-emerald-500" : "bg-amber-400"
                      )}
                    />
                  ) : (
                    count !== null && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute -right-2 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold",
                          item.key === "retiro-qr"
                            ? "bg-amber-400 font-extrabold text-[#023E8A]"
                            : "bg-[#0077B6] text-white"
                        )}
                      >
                        {count}
                      </span>
                    )
                  )}
                </span>
                <span className="truncate max-w-full px-0.5">
                  {item.mobileLabel}
                </span>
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
          setProfilePatch((prev) => ({
            ...prev,
            ...patch,
          }));
          onProfileUpdated?.(patch);
        }}
      />
    </div>
  );
}
