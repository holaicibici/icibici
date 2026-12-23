"use client";

import * as React from "react";
import {
  Ban,
  Bike,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldPlus,
  X,
} from "lucide-react";
import { BIKE_TYPES, COMMUNES, formatClp } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  adminSetUserSuspensionAction,
  adminUpdateUserRoleAction,
} from "@/app/admin/actions";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminBikeItem,
  AdminBookingItem,
  AdminUserItem,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminCyclistsSectionProps {
  users: AdminUserItem[];
  bikes: AdminBikeItem[];
  bookings: AdminBookingItem[];
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

const USAGE_CONDITION_LABELS: Record<string, string> = {
  normal: "Uso normal",
  severo: "Uso severo / lluvia / barro",
};

type CyclistSortKey = "recent" | "spent" | "bookings" | "bikes";

function subscribeDesktopDrawer(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopDrawerSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopDrawerServerSnapshot() {
  return true;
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
  return (email || "CL").slice(0, 2).toUpperCase();
}

interface CyclistDrawerBodyProps {
  cyclist: AdminUserItem;
  bikes: AdminBikeItem[];
  bookings: AdminBookingItem[];
  communeMap: Map<string, string>;
  bikeTypeMap: Map<string, string>;
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
  onClose: () => void;
}

function CyclistDrawerBody({
  cyclist,
  bikes,
  bookings,
  communeMap,
  bikeTypeMap,
  onInspectBookings,
  onFeedback,
  onRefresh,
  onClose,
}: CyclistDrawerBodyProps) {
  const [reason, setReason] = React.useState(cyclist.suspended_reason ?? "");
  const [confirmPromote, setConfirmPromote] = React.useState(false);
  const [confirmSuspend, setConfirmSuspend] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const activeBikes = bikes.filter((b) => !b.archived_at);
  const activeBookings = bookings.filter((b) =>
    ACTIVE_BOOKING_STATUSES.has(b.status)
  );
  const communeLabel = cyclist.preferred_commune_slug
    ? communeMap.get(cyclist.preferred_commune_slug) ??
      cyclist.preferred_commune_slug
    : "Sin comuna preferida";

  function handleSuspension(suspend: boolean) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminSetUserSuspensionAction({
        targetUserId: cyclist.id,
        suspend,
        reason,
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
        onClose();
      }
    });
  }

  function handlePromoteToAdmin() {
    onFeedback({});
    startTransition(async () => {
      const res = await adminUpdateUserRoleAction({
        targetUserId: cyclist.id,
        newRole: "admin",
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
        onClose();
      }
    });
  }

  return (
    <>
      <DrawerHeader className="flex-row items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#CAF0F8] text-sm font-extrabold text-[#023E8A]">
            {computeInitials(cyclist.full_name, cyclist.email)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <DrawerTitle className="truncate">
                {cyclist.full_name || "Sin nombre"}
              </DrawerTitle>
              <Badge variant={cyclist.is_suspended ? "danger" : "success"}>
                {cyclist.is_suspended ? "Suspendida" : "Activa"}
              </Badge>
            </div>
            <DrawerDescription className="truncate">
              Registrado el{" "}
              {new Date(cyclist.created_at).toLocaleDateString("es-CL")}
            </DrawerDescription>
          </div>
        </div>

        <DrawerClose
          aria-label="Cerrar ficha de ciclista"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FBFE] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/70 hover:text-[#023E8A] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DrawerClose>
      </DrawerHeader>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 sm:px-6">
        {/* Contact info */}
        <div className="space-y-2 rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#0B132B]">
          <p className="flex items-center gap-2 truncate">
            <Mail className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            <span className="truncate font-semibold">{cyclist.email}</span>
          </p>
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            <span className="tabular-nums">
              {cyclist.phone || "Sin teléfono registrado"}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
            <span>{communeLabel}</span>
          </p>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-[#F7FBFE] px-3 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
              Bicicletas
            </p>
            <p className="mt-0.5 text-lg font-extrabold text-[#023E8A] tabular-nums">
              {activeBikes.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7FBFE] px-3 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
              Reservas
            </p>
            <p className="mt-0.5 text-lg font-extrabold text-[#023E8A] tabular-nums">
              {cyclist.bookings_count}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F7FBFE] px-3 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
              Total gastado
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-[#023E8A] tabular-nums">
              {formatClp(cyclist.total_spent_clp)}
            </p>
          </div>
        </div>

        {/* Active bikes */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Bicicletas registradas ({activeBikes.length})
          </h3>

          {activeBikes.length === 0 ? (
            <p className="rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#4A5872]">
              Este ciclista aún no tiene bicicletas activas en su garaje.
            </p>
          ) : (
            <div className="space-y-2.5">
              {activeBikes.map((bike) => (
                <div
                  key={bike.id}
                  className="flex items-start justify-between gap-3 rounded-2xl bg-[#F7FBFE] px-4 py-3"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0077B6]">
                      <Bike className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#023E8A]">
                        {bike.nickname ? `${bike.nickname} · ` : ""}
                        {bike.brand} {bike.model ?? ""}
                      </p>
                      <p className="text-[11px] text-[#4A5872]">
                        {bikeTypeMap.get(bike.bike_type_slug) ??
                          bike.bike_type_slug}{" "}
                        ·{" "}
                        {USAGE_CONDITION_LABELS[bike.usage_condition] ??
                          bike.usage_condition}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#023E8A] tabular-nums">
                    {bike.odometer_km.toLocaleString("es-CL")} km
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent bookings */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
              Últimas reservas ({bookings.length})
            </h3>
            {onInspectBookings && bookings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInspectBookings(cyclist.email);
                }}
                className="text-[11px] font-bold text-[#0077B6] hover:underline cursor-pointer"
              >
                Ver todas en Reservas
              </button>
            )}
          </div>

          {bookings.length === 0 ? (
            <p className="rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#4A5872]">
              Aún no registra reservas en la plataforma.
            </p>
          ) : (
            <div className="space-y-2">
              {bookings.slice(0, 8).map((bk) => {
                const st =
                  BOOKING_STATUS_META[bk.status as BookingStatus] ?? {
                    label: bk.status,
                    variant: "outline" as const,
                  };
                return (
                  <div
                    key={bk.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F7FBFE] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-bold text-[#023E8A]">
                          {bk.booking_code}
                        </span>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#4A5872]">
                        {bk.workshop_name} · {bk.service_label} ·{" "}
                        {formatBookingDate(bk.scheduled_date)}{" "}
                        {formatBookingTime(bk.scheduled_time)}
                      </p>
                    </div>
                    <span className="shrink-0 font-extrabold text-[#023E8A] tabular-nums">
                      {formatClp(bk.price_clp)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Moderation */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Moderación de cuenta
          </h3>

          {cyclist.is_suspended && cyclist.suspended_reason && (
            <p className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
              <strong>Motivo de suspensión:</strong> {cyclist.suspended_reason}
            </p>
          )}

          {!cyclist.is_suspended ? (
            <div className="space-y-2.5">
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Motivo de suspensión (opcional, visible para el usuario)..."
                aria-label="Motivo de suspensión"
                className="w-full resize-none rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-2.5 text-xs text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
              />
              {confirmSuspend ? (
                <div className="space-y-2.5 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-950">
                  <p className="font-bold">
                    Este ciclista tiene {activeBookings.length}{" "}
                    {activeBookings.length === 1
                      ? "reserva activa"
                      : "reservas activas"}
                    .
                  </p>
                  <p className="text-amber-900">
                    No se cancelarán automáticamente:{" "}
                    <span className="font-mono font-bold">
                      {activeBookings
                        .slice(0, 6)
                        .map((b) => b.booking_code)
                        .join(", ")}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleSuspension(true)}
                      className="bg-rose-700 hover:bg-rose-800"
                    >
                      Confirmar suspensión
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmSuspend(false)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => {
                    if (activeBookings.length > 0) {
                      setConfirmSuspend(true);
                    } else {
                      handleSuspension(true);
                    }
                  }}
                  className="min-h-10 border-rose-200 text-rose-700 hover:bg-rose-50"
                >
                  <Ban className="h-4 w-4" aria-hidden="true" />
                  Suspender cuenta
                </Button>
              )}
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => handleSuspension(false)}
              className="min-h-10"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Reactivar cuenta
            </Button>
          )}
        </section>

        {/* Optional team promotion */}
        {!cyclist.is_suspended && (
          <section className="space-y-2.5 border-t border-[#E6EFF6] pt-5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#4A5872]">
              Permisos avanzados
            </h3>
            {!confirmPromote ? (
              <button
                type="button"
                onClick={() => setConfirmPromote(true)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#0077B6] transition-colors hover:bg-[#CAF0F8]/50 hover:text-[#023E8A] cursor-pointer"
              >
                <ShieldPlus className="h-4 w-4" aria-hidden="true" />
                Promover a Superadmin
              </button>
            ) : (
              <div className="space-y-2.5 rounded-2xl bg-amber-50 p-3.5">
                <p className="text-xs font-semibold text-amber-950">
                  Esta cuenta tendrá acceso total al panel Superadmin de icibici.
                  ¿Confirmar promoción?
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={handlePromoteToAdmin}
                  >
                    Confirmar Superadmin
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => setConfirmPromote(false)}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}

export function AdminCyclistsSection({
  users,
  bikes,
  bookings,
  onInspectBookings,
  onFeedback,
  onRefresh,
}: AdminCyclistsSectionProps) {
  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopDrawer,
    getDesktopDrawerSnapshot,
    getDesktopDrawerServerSnapshot
  );
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "active" | "suspended">("all");
  const [sortBy, setSortBy] = React.useState<CyclistSortKey>("recent");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [selectedCyclistId, setSelectedCyclistId] = React.useState<string | null>(
    null
  );

  const communeMap = React.useMemo(
    () => new Map(COMMUNES.map((c) => [c.slug, c.label])),
    []
  );
  const bikeTypeMap = React.useMemo(
    () => new Map(BIKE_TYPES.map((b) => [b.slug, b.label])),
    []
  );

  const cyclists = React.useMemo(
    () => users.filter((u) => u.role === "cyclist"),
    [users]
  );

  const bikesByUser = React.useMemo(() => {
    const map = new Map<string, AdminBikeItem[]>();
    for (const b of bikes) {
      const list = map.get(b.user_id) ?? [];
      list.push(b);
      map.set(b.user_id, list);
    }
    return map;
  }, [bikes]);

  const counts = React.useMemo(() => {
    let active = 0;
    let suspended = 0;
    for (const c of cyclists) {
      if (c.is_suspended) suspended += 1;
      else active += 1;
    }
    return { all: cyclists.length, active, suspended };
  }, [cyclists]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return cyclists
      .filter((c) => {
        if (statusFilter === "active" && c.is_suspended) return false;
        if (statusFilter === "suspended" && !c.is_suspended) return false;
        if (!q) return true;
        const communeLabel = c.preferred_commune_slug
          ? (communeMap.get(c.preferred_commune_slug) ?? "").toLowerCase()
          : "";
        return (
          c.full_name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.phone ?? "").toLowerCase().includes(q) ||
          communeLabel.includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "spent") return b.total_spent_clp - a.total_spent_clp;
        if (sortBy === "bookings") return b.bookings_count - a.bookings_count;
        if (sortBy === "bikes") return b.bikes_count - a.bikes_count;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [cyclists, statusFilter, search, sortBy, communeMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const selectedCyclist = React.useMemo(
    () => cyclists.find((c) => c.id === selectedCyclistId) ?? null,
    [cyclists, selectedCyclistId]
  );

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      {/* Compact filter bar */}
      <div className="rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077B6]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar ciclista por nombre, correo, teléfono o comuna..."
              aria-label="Buscar ciclista"
              className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] placeholder:text-[#4A5872]/80 focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as CyclistSortKey);
              setPage(1);
            }}
            aria-label="Ordenar ciclistas"
            className="h-10 rounded-xl bg-[#F7FBFE] px-3 text-sm font-medium text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6] sm:w-48"
          >
            <option value="recent">Más recientes</option>
            <option value="spent">Mayor gasto</option>
            <option value="bookings">Más reservas</option>
            <option value="bikes">Más bicicletas</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "all", label: "Todos", count: counts.all },
              { key: "active", label: "Activos", count: counts.active },
              {
                key: "suspended",
                label: "Suspendidos",
                count: counts.suspended,
              },
            ] as const
          ).map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.key);
                  setPage(1);
                }}
                aria-pressed={active}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#023E8A] text-white"
                    : "bg-[#F7FBFE] text-[#4A5872] hover:bg-[#CAF0F8]/60 hover:text-[#023E8A]"
                )}
              >
                <span>{pill.label}</span>
                <span
                  className={cn(
                    "tabular-nums text-[11px]",
                    active ? "text-white/80" : "opacity-80"
                  )}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact paginated catalog */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No encontramos ciclistas con ese filtro.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="hidden lg:grid lg:grid-cols-[minmax(0,2.2fr)_130px_80px_85px_120px_100px_105px] lg:items-center lg:gap-4 border-b border-[#E6EFF6] bg-[#F7FBFE]/80 px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5872]">
            <span>Ciclista</span>
            <span>Comuna</span>
            <span>Bicis</span>
            <span>Reservas</span>
            <span>Gastado</span>
            <span>Estado</span>
            <span className="text-right">Acción</span>
          </div>

          <div className="divide-y divide-[#E6EFF6]">
            {paginated.map((c) => {
              const communeLabel = c.preferred_commune_slug
                ? communeMap.get(c.preferred_commune_slug) ??
                  c.preferred_commune_slug
                : "—";
              const activeBikesCount = (bikesByUser.get(c.id) ?? []).filter(
                (b) => !b.archived_at
              ).length;

              return (
                <article
                  key={c.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#F7FBFE]/70 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2.2fr)_130px_80px_85px_120px_100px_105px] lg:items-center lg:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CAF0F8]/80 text-xs font-extrabold text-[#023E8A]">
                      {computeInitials(c.full_name, c.email)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#023E8A]">
                        {c.full_name || "Sin nombre"}
                      </p>
                      <p className="truncate text-xs text-[#4A5872]">
                        {c.email}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </p>
                    </div>
                  </div>

                  <p className="truncate text-xs font-medium text-[#4A5872]">
                    {communeLabel}
                  </p>

                  <p className="text-xs font-bold text-[#0B132B] tabular-nums">
                    <span className="lg:hidden font-medium text-[#4A5872]">
                      Bicis:{" "}
                    </span>
                    {activeBikesCount || c.bikes_count}
                  </p>

                  <p className="text-xs font-bold text-[#0B132B] tabular-nums">
                    <span className="lg:hidden font-medium text-[#4A5872]">
                      Reservas:{" "}
                    </span>
                    {c.bookings_count}
                  </p>

                  <p className="text-xs font-extrabold text-[#023E8A] tabular-nums">
                    <span className="lg:hidden font-medium text-[#4A5872]">
                      Gastado:{" "}
                    </span>
                    {formatClp(c.total_spent_clp)}
                  </p>

                  <div>
                    <Badge variant={c.is_suspended ? "danger" : "success"}>
                      {c.is_suspended ? "Suspendida" : "Activa"}
                    </Badge>
                  </div>

                  <div className="flex justify-start lg:justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedCyclistId(c.id)}
                      className="min-h-9 w-full sm:w-auto"
                    >
                      Ver ficha
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <AdminPaginationBar
        totalItems={filtered.length}
        currentPage={safePage}
        pageSize={pageSize}
        itemLabel="ciclistas"
        scrollTargetRef={listTopRef}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <Drawer
        open={selectedCyclist !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedCyclistId(null);
        }}
        direction={isDesktop ? "right" : "bottom"}
      >
        <DrawerContent
          className={cn(isDesktop ? "max-w-[500px]" : "max-h-[92dvh]")}
        >
          {selectedCyclist && (
            <CyclistDrawerBody
              key={selectedCyclist.id}
              cyclist={selectedCyclist}
              bikes={bikesByUser.get(selectedCyclist.id) ?? []}
              bookings={bookings.filter(
                (b) =>
                  b.user_id === selectedCyclist.id ||
                  b.customer_email.toLowerCase() ===
                    selectedCyclist.email.toLowerCase()
              )}
              communeMap={communeMap}
              bikeTypeMap={bikeTypeMap}
              onInspectBookings={onInspectBookings}
              onFeedback={onFeedback}
              onRefresh={onRefresh}
              onClose={() => setSelectedCyclistId(null)}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
