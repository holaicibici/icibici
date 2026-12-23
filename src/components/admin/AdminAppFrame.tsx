"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarCheck,
  ExternalLink,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Store,
  Tag,
  Users,
} from "lucide-react";
import {
  OPEN_PROFILE_DRAWER_EVENT,
  ProfileDrawer,
  type ProfileDrawerTab,
  type ProfileDrawerUser,
} from "@/components/perfil/ProfileDrawer";
import type { AdminTabKey } from "@/components/admin/types";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";

export interface AdminNavCounts {
  pendingWorkshops: number;
  cyclists: number;
  admins: number;
  activeBookings: number;
  activeCoupons: number;
  reviews: number;
}

interface AdminAppFrameProps {
  activeView: AdminTabKey;
  user: ProfileDrawerUser;
  counts: AdminNavCounts;
  onSelectView: (view: AdminTabKey) => void;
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
    // Ignore storage errors gracefully.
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
  return (email || "AD").slice(0, 2).toUpperCase();
}

const ADMIN_NAV_ITEMS: Array<{
  key: AdminTabKey;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "resumen",
    label: "Resumen",
    mobileLabel: "Resumen",
    icon: LayoutDashboard,
  },
  {
    key: "talleres",
    label: "Talleres",
    mobileLabel: "Talleres",
    icon: Store,
  },
  {
    key: "ciclistas",
    label: "Ciclistas",
    mobileLabel: "Ciclistas",
    icon: Users,
  },
  {
    key: "equipo",
    label: "Equipo icibici",
    mobileLabel: "Equipo",
    icon: ShieldCheck,
  },
  {
    key: "reservas",
    label: "Reservas",
    mobileLabel: "Reservas",
    icon: CalendarCheck,
  },
  {
    key: "cupones",
    label: "Cupones",
    mobileLabel: "Cupones",
    icon: Tag,
  },
  {
    key: "resenas",
    label: "Reseñas",
    mobileLabel: "Reseñas",
    icon: MessageSquareWarning,
  },
  {
    key: "auditoria",
    label: "Auditoría",
    mobileLabel: "Auditoría",
    icon: History,
  },
];

/** Shared SaaS App Shell for Superadmin (/admin) matching CyclistAppFrame & WorkshopAppFrame. */
export function AdminAppFrame({
  activeView,
  user,
  counts,
  onSelectView,
  onProfileUpdated,
  children,
}: AdminAppFrameProps) {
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

  function getBadgeMeta(
    key: AdminTabKey
  ): { value: number; tone: "amber" | "blue" } | null {
    if (key === "talleres" && counts.pendingWorkshops > 0) {
      return { value: counts.pendingWorkshops, tone: "amber" };
    }
    if (key === "ciclistas" && counts.cyclists > 0) {
      return { value: counts.cyclists, tone: "blue" };
    }
    if (key === "equipo" && counts.admins > 0) {
      return { value: counts.admins, tone: "blue" };
    }
    if (key === "reservas" && counts.activeBookings > 0) {
      return { value: counts.activeBookings, tone: "blue" };
    }
    if (key === "cupones" && counts.activeCoupons > 0) {
      return { value: counts.activeCoupons, tone: "blue" };
    }
    if (key === "resenas" && counts.reviews > 0) {
      return { value: counts.reviews, tone: "blue" };
    }
    return null;
  }

  const effectiveName = (
    sessionUser.fullName ||
    sessionUser.email ||
    "Superadmin"
  ).trim();
  const initials = computeInitials(sessionUser.fullName, sessionUser.email);

  return (
    <div className="flex min-h-dvh flex-col bg-[#F7FBFE] text-[#0B132B] lg:flex-row">
      {/* Desktop collapsible left sidebar */}
      <aside
        aria-label="Barra lateral Superadmin"
        className={cn(
          "hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:shrink-0 lg:flex-col border-r border-[#ADE8F4]/80 bg-white transition-[width] duration-200",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        {/* Sidebar brand + collapse toggle */}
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

        {/* Sidebar navigation */}
        <nav
          aria-label="Navegación del panel Superadmin"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          {!collapsed && (
            <p className="px-3.5 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0077B6]">
              Superadmin
            </p>
          )}

          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            const badge = getBadgeMeta(item.key);
            const showCollapsedDot =
              item.key === "talleres" && counts.pendingWorkshops > 0;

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

                {!collapsed && badge && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                      isActive
                        ? "bg-white/20 text-white"
                        : badge.tone === "amber"
                          ? "bg-amber-400 text-[#023E8A]"
                          : "bg-[#CAF0F8]/70 text-[#023E8A]"
                    )}
                  >
                    {badge.value}
                  </span>
                )}

                {collapsed && showCollapsedDot && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white"
                  />
                )}
              </button>
            );
          })}

          <div className="my-3 border-t border-[#E6EFF6] pt-3">
            <Link
              href="/buscar"
              title={collapsed ? "Buscador público" : undefined}
              aria-label="Buscador público"
              className={cn(
                "flex min-h-10 w-full items-center rounded-xl text-xs font-semibold text-[#0077B6] transition-colors hover:bg-[#F7FBFE] hover:text-[#023E8A]",
                collapsed ? "justify-center px-2" : "justify-between px-3.5"
              )}
            >
              {!collapsed ? (
                <>
                  <span>Buscador público</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </>
              ) : (
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </Link>
          </div>
        </nav>

        {/* Bottom borderless profile button + sign out */}
        <div className="border-t border-[#E6EFF6] p-3 space-y-1.5">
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

      {/* Mobile sticky top header + scrollable section rail */}
      <div className="sticky top-0 z-30 border-b border-[#ADE8F4]/70 bg-white/95 backdrop-blur-md lg:hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-2.5">
          <Link
            href="/"
            aria-label="icibici - Inicio"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl"
          >
            <Image
              src="/logo_icibici.png"
              alt="icibici"
              width={518}
              height={382}
              className="h-8 w-auto object-contain"
            />
            <span className="rounded-full bg-[#CAF0F8] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#023E8A]">
              Admin
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setProfileDrawerTab("perfil");
                setProfileDrawerOpen(true);
              }}
              aria-label="Abrir Mi perfil"
              className="inline-flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#F7FBFE] cursor-pointer"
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#4A5872] transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </header>

        <nav
          aria-label="Navegación móvil Superadmin"
          className="flex gap-1.5 overflow-x-auto px-4 pb-2.5"
        >
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.key;
            const badge = getBadgeMeta(item.key);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectView(item.key)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "bg-[#023E8A] text-white"
                    : "bg-[#F7FBFE] text-[#4A5872] hover:text-[#023E8A]"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{item.mobileLabel}</span>
                {badge && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : badge.tone === "amber"
                          ? "bg-amber-400 text-[#023E8A]"
                          : "bg-[#CAF0F8] text-[#023E8A]"
                    )}
                  >
                    {badge.value}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main dashboard content */}
      <main className="min-w-0 flex-1 px-4 py-6 pb-14 sm:px-6 sm:py-8 lg:px-10 lg:py-10 xl:px-12">
        <div
          className={cn(
            "mx-auto w-full space-y-6 transition-[max-width] duration-200",
            collapsed ? "max-w-[1400px]" : "max-w-7xl"
          )}
        >
          {children}
        </div>
      </main>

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
