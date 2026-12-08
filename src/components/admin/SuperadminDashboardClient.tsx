"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  History,
  LayoutDashboard,
  MessageSquareWarning,
  ShieldCheck,
  Store,
  Tag,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminOverviewSection } from "@/components/admin/AdminOverviewSection";
import { AdminWorkshopsSection } from "@/components/admin/AdminWorkshopsSection";
import { AdminUsersSection } from "@/components/admin/AdminUsersSection";
import { AdminBookingsSection } from "@/components/admin/AdminBookingsSection";
import { AdminCouponsSection } from "@/components/admin/AdminCouponsSection";
import { AdminReviewsSection } from "@/components/admin/AdminReviewsSection";
import { AdminAuditSection } from "@/components/admin/AdminAuditSection";
import type {
  AdminActionFeedback,
  AdminAuditLogItem,
  AdminBikeItem,
  AdminBookingItem,
  AdminCouponItem,
  AdminReviewItem,
  AdminTabKey,
  AdminUserItem,
  AdminWorkshopItem,
} from "@/components/admin/types";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/bookings";

interface SuperadminDashboardClientProps {
  initialTab: AdminTabKey;
  currentAdminId: string;
  currentAdminEmail: string;
  workshops: AdminWorkshopItem[];
  users: AdminUserItem[];
  bikes: AdminBikeItem[];
  bookings: AdminBookingItem[];
  coupons: AdminCouponItem[];
  reviews: AdminReviewItem[];
  auditLogs: AdminAuditLogItem[];
}

const SECTION_META: Record<
  AdminTabKey,
  { title: string; subtitle: string }
> = {
  resumen: {
    title: "Centro de Control Superadmin",
    subtitle:
      "Visión general de ventas, comisiones, red de talleres, clientes y actividad reciente.",
  },
  talleres: {
    title: "Talleres y comisiones",
    subtitle:
      "Aprueba nuevas postulaciones, ajusta la comisión % por taller y destaca aliados en el buscador.",
  },
  clientes: {
    title: "Clientes y equipo",
    subtitle:
      "Consulta ciclistas, dueños de taller y administradores; suspende cuentas o asigna nuevos admins.",
  },
  reservas: {
    title: "Reservas globales",
    subtitle:
      "Supervisa todas las reservas de la plataforma e interviene disputas o cancelaciones con reembolso.",
  },
  cupones: {
    title: "Cupones y promociones",
    subtitle:
      "Crea descuentos globales o por taller canjeables directamente en el checkout.",
  },
  resenas: {
    title: "Moderación de reseñas",
    subtitle:
      "Oculta o restaura evaluaciones recalculando automáticamente la nota visible del taller.",
  },
  auditoria: {
    title: "Registro de auditoría",
    subtitle:
      "Trazabilidad cronológica de todas las decisiones ejecutadas por el equipo administrador.",
  },
};

export function SuperadminDashboardClient({
  initialTab,
  currentAdminId,
  currentAdminEmail,
  workshops,
  users,
  bikes,
  bookings,
  coupons,
  reviews,
  auditLogs,
}: SuperadminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<AdminTabKey>(initialTab);
  const [feedback, setFeedback] = React.useState<AdminActionFeedback>({});

  const pendingWorkshopsCount = workshops.filter(
    (w) => w.status === "pending"
  ).length;
  const activeBookingsCount = bookings.filter((b) =>
    ACTIVE_BOOKING_STATUSES.has(b.status)
  ).length;

  function selectTab(nextTab: AdminTabKey) {
    setActiveTab(nextTab);
    setFeedback({});
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState(null, "", url.toString());
    }
  }

  const navItems: {
    key: AdminTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: "amber" | "blue";
  }[] = [
    { key: "resumen", label: "Resumen", icon: LayoutDashboard },
    {
      key: "talleres",
      label: "Talleres",
      icon: Store,
      badge: pendingWorkshopsCount > 0 ? pendingWorkshopsCount : undefined,
      badgeTone: "amber",
    },
    { key: "clientes", label: "Clientes y equipo", icon: Users, badge: users.length, badgeTone: "blue" },
    {
      key: "reservas",
      label: "Reservas",
      icon: CalendarCheck,
      badge: activeBookingsCount > 0 ? activeBookingsCount : undefined,
      badgeTone: "blue",
    },
    { key: "cupones", label: "Cupones", icon: Tag, badge: coupons.length, badgeTone: "blue" },
    { key: "resenas", label: "Reseñas", icon: MessageSquareWarning, badge: reviews.length, badgeTone: "blue" },
    { key: "auditoria", label: "Auditoría", icon: History },
  ];

  const meta = SECTION_META[activeTab];

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      {/* Left Sidebar (Desktop) & Top Rail (Mobile/Tablet) */}
      <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64">
        <div className="rounded-3xl border border-[#ADE8F4] bg-white p-4 shadow-[0_10px_30px_rgba(2,62,138,0.06)] space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#E6EFF6] pb-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#023E8A] text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0077B6]">
                Superadmin
              </p>
              <p className="truncate text-xs font-medium text-[#4A5872]">
                {currentAdminEmail}
              </p>
            </div>
          </div>

          <nav
            aria-label="Navegación Superadmin"
            className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  className={cn(
                    "inline-flex shrink-0 items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer lg:w-full",
                    isActive
                      ? "bg-[#023E8A] text-white shadow-sm"
                      : "text-[#0B132B] hover:bg-[#CAF0F8]/60 hover:text-[#023E8A]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                        isActive
                          ? "bg-white/20 text-white"
                          : item.badgeTone === "amber"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-[#CAF0F8] text-[#023E8A]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="hidden border-t border-[#E6EFF6] pt-3 lg:block">
            <Link
              href="/buscar"
              className="inline-flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[#0077B6] hover:bg-[#F7FBFE]"
            >
              <span>Ver buscador público</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
            {meta.title}
          </h1>
          <p className="text-sm text-[#4A5872]">{meta.subtitle}</p>
        </header>

        {feedback.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
          >
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <span>{feedback.error}</span>
          </div>
        )}

        {feedback.success && (
          <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{feedback.success}</span>
          </div>
        )}

        {activeTab === "resumen" && (
          <AdminOverviewSection
            workshops={workshops}
            users={users}
            bookings={bookings}
            coupons={coupons}
            reviews={reviews}
            auditLogs={auditLogs}
            onNavigateTab={selectTab}
          />
        )}

        {activeTab === "talleres" && (
          <AdminWorkshopsSection
            workshops={workshops}
            users={users}
            onFeedback={setFeedback}
            onRefresh={() => router.refresh()}
          />
        )}

        {activeTab === "clientes" && (
          <AdminUsersSection
            users={users}
            bikes={bikes}
            currentAdminId={currentAdminId}
            onFeedback={setFeedback}
            onRefresh={() => router.refresh()}
          />
        )}

        {activeTab === "reservas" && (
          <AdminBookingsSection
            bookings={bookings}
            onFeedback={setFeedback}
            onRefresh={() => router.refresh()}
          />
        )}

        {activeTab === "cupones" && (
          <AdminCouponsSection
            coupons={coupons}
            workshops={workshops}
            onFeedback={setFeedback}
            onRefresh={() => router.refresh()}
          />
        )}

        {activeTab === "resenas" && (
          <AdminReviewsSection
            reviews={reviews}
            onFeedback={setFeedback}
            onRefresh={() => router.refresh()}
          />
        )}

        {activeTab === "auditoria" && <AdminAuditSection logs={auditLogs} />}
      </div>
    </div>
  );
}
