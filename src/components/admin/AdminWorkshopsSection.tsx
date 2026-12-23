"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Search,
  Sparkles,
  Star,
  Store,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import {
  BIKE_TYPES,
  BRAKE_LABELS,
  COMMUNES,
  DRIVETRAIN_LABELS,
  SERVICES,
  formatClp,
} from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  adminReviewWorkshopAction,
  adminUpdateWorkshopProfileAction,
  adminUpdateWorkshopSettingsAction,
} from "@/app/admin/actions";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/bookings";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminBookingItem,
  AdminUserItem,
  AdminWorkshopItem,
  AdminWorkshopOpeningDay,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminWorkshopsSectionProps {
  workshops: AdminWorkshopItem[];
  users: AdminUserItem[];
  bookings: AdminBookingItem[];
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

const STATUS_META: Record<
  string,
  { label: string; variant: "warning" | "success" | "danger" | "outline" }
> = {
  pending: { label: "Pendiente", variant: "warning" },
  approved: { label: "Aprobado", variant: "success" },
  rejected: { label: "Rechazado", variant: "danger" },
  suspended: { label: "Suspendido", variant: "danger" },
};

const WEEKDAY_ORDER: Array<{ key: string; label: string }> = [
  { key: "mon", label: "Lun" },
  { key: "tue", label: "Mar" },
  { key: "wed", label: "Mié" },
  { key: "thu", label: "Jue" },
  { key: "fri", label: "Vie" },
  { key: "sat", label: "Sáb" },
  { key: "sun", label: "Dom" },
];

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

function formatOpeningHoursSummary(
  openingHours: Record<string, AdminWorkshopOpeningDay> | null
): Array<{ day: string; value: string; closed: boolean }> {
  if (!openingHours) return [];
  const rows: Array<{ day: string; value: string; closed: boolean }> = [];
  for (const d of WEEKDAY_ORDER) {
    const entry = openingHours[d.key];
    if (!entry) continue;
    if (entry.closed) {
      rows.push({ day: d.label, value: "Cerrado", closed: true });
    } else if (entry.open && entry.close) {
      rows.push({
        day: d.label,
        value: `${entry.open} – ${entry.close}`,
        closed: false,
      });
    }
  }
  return rows;
}

interface WorkshopDrawerBodyProps {
  workshop: AdminWorkshopItem;
  owner: AdminUserItem | undefined;
  activeBookings: AdminBookingItem[];
  communeMap: Map<string, string>;
  serviceLabelMap: Map<string, string>;
  bikeTypeMap: Map<string, string>;
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
  onClose: () => void;
}

function WorkshopDrawerBody({
  workshop,
  owner,
  activeBookings,
  communeMap,
  serviceLabelMap,
  bikeTypeMap,
  onInspectBookings,
  onFeedback,
  onRefresh,
  onClose,
}: WorkshopDrawerBodyProps) {
  const [commissionInput, setCommissionInput] = React.useState(
    String(workshop.commission_rate_pct)
  );
  const [isFeatured, setIsFeatured] = React.useState(workshop.is_featured);
  const [reason, setReason] = React.useState(workshop.rejection_reason ?? "");
  const [confirmSuspend, setConfirmSuspend] = React.useState(false);

  const [editingProfile, setEditingProfile] = React.useState(false);
  const [editName, setEditName] = React.useState(workshop.name);
  const [editCommune, setEditCommune] = React.useState(workshop.commune_slug);
  const [editAddress, setEditAddress] = React.useState(workshop.address);
  const [editPhone, setEditPhone] = React.useState(workshop.phone ?? "");
  const [editDescription, setEditDescription] = React.useState(
    workshop.description ?? ""
  );
  const [editMaxDaily, setEditMaxDaily] = React.useState(
    String(workshop.max_daily_bikes || 6)
  );
  const [editMinAdvance, setEditMinAdvance] = React.useState(
    String(workshop.min_advance_hours || 2)
  );
  const [isPending, startTransition] = React.useTransition();

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const maxDaily = Number(editMaxDaily);
    const minAdv = Number(editMinAdvance);
    if (!editName.trim() || !editAddress.trim()) {
      onFeedback({ error: "Nombre y dirección son obligatorios." });
      return;
    }
    if (Number.isNaN(maxDaily) || maxDaily < 1 || maxDaily > 50) {
      onFeedback({ error: "Capacidad diaria debe estar entre 1 y 50." });
      return;
    }
    if (Number.isNaN(minAdv) || minAdv < 0 || minAdv > 168) {
      onFeedback({ error: "Anticipación mínima debe estar entre 0 y 168 horas." });
      return;
    }
    onFeedback({});
    startTransition(async () => {
      const res = await adminUpdateWorkshopProfileAction({
        workshopId: workshop.id,
        name: editName,
        communeSlug: editCommune,
        address: editAddress,
        phone: editPhone,
        description: editDescription,
        maxDailyBikes: Math.round(maxDaily),
        minAdvanceHours: Math.round(minAdv),
      });
      onFeedback(res);
      if (res.success) {
        setEditingProfile(false);
        onRefresh();
      }
    });
  }

  const meta = STATUS_META[workshop.status] ?? {
    label: workshop.status,
    variant: "outline" as const,
  };
  const communeLabel =
    communeMap.get(workshop.commune_slug) ?? workshop.commune_slug;
  const openingSummary = formatOpeningHoursSummary(workshop.opening_hours);
  const activeServicesCount = workshop.services.filter((s) => s.active).length;

  function handleSaveCommercial() {
    const parsed = Number(commissionInput);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 40) {
      onFeedback({ error: "La comisión debe estar entre 0% y 40%." });
      return;
    }
    onFeedback({});
    startTransition(async () => {
      const res = await adminUpdateWorkshopSettingsAction({
        workshopId: workshop.id,
        commissionRatePct: parsed,
        isFeatured,
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
      }
    });
  }

  function handleReview(decision: "approved" | "rejected" | "suspended") {
    onFeedback({});
    startTransition(async () => {
      const res = await adminReviewWorkshopAction({
        workshopId: workshop.id,
        decision,
        reason,
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
        onClose();
      }
    });
  }

  const imageSrc = workshop.photo_path || "/images/eval-puntualidad.jpg";

  return (
    <>
      <DrawerHeader className="flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <DrawerTitle className="truncate">{workshop.name}</DrawerTitle>
            <Badge variant={meta.variant}>{meta.label}</Badge>
            {workshop.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Destacado
              </span>
            )}
          </div>
          <DrawerDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{communeLabel}</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star
                className="h-3 w-3 fill-[#0077B6] text-[#0077B6]"
                aria-hidden="true"
              />
              {workshop.rating_avg.toFixed(1)} ({workshop.review_count})
            </span>
            {workshop.status === "approved" && (
              <Link
                href={`/buscar?comuna=${encodeURIComponent(workshop.commune_slug)}`}
                className="inline-flex items-center gap-1 font-semibold text-[#0077B6] hover:underline"
              >
                Ver en buscador
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </Link>
            )}
          </DrawerDescription>
        </div>

        <DrawerClose
          aria-label="Cerrar panel del taller"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FBFE] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/70 hover:text-[#023E8A] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DrawerClose>
      </DrawerHeader>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 sm:px-6">
        {/* 1. Application overview & contact */}
        <section className="space-y-4">
          <div className="flex items-start gap-4">
            <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#F7FBFE]">
              <Image
                src={imageSrc}
                alt={workshop.name}
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5 text-xs text-[#4A5872]">
              <p className="flex items-start gap-1.5 text-[#0B132B]">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                  aria-hidden="true"
                />
                <span>
                  {workshop.address}, {communeLabel}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Phone
                  className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {workshop.phone || "Sin teléfono declarado"}
                </span>
              </p>
              <p className="flex items-center gap-1.5 truncate">
                <Mail
                  className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {owner
                    ? `${owner.full_name || "Responsable"} · ${owner.email}`
                    : "Propietario no vinculado"}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock
                  className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                  aria-hidden="true"
                />
                <span>
                  Postuló el{" "}
                  {new Date(workshop.created_at).toLocaleDateString("es-CL")}
                </span>
              </p>
            </div>
          </div>

          {workshop.description && (
            <p className="rounded-2xl bg-[#F7FBFE] px-4 py-3 text-xs leading-relaxed text-[#0B132B]">
              {workshop.description}
            </p>
          )}

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#F7FBFE] px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
                Capacidad
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-[#023E8A] tabular-nums">
                {workshop.max_daily_bikes || 0} / día
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7FBFE] px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
                Anticipación
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-[#023E8A] tabular-nums">
                {workshop.min_advance_hours || 0} h
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7FBFE] px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
                Mercado Pago
              </p>
              <p
                className={cn(
                  "mt-0.5 inline-flex items-center justify-center gap-1 text-xs font-extrabold",
                  workshop.mp_connected ? "text-emerald-700" : "text-amber-700"
                )}
              >
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                {workshop.mp_connected
                  ? workshop.mp_live_mode
                    ? "Live"
                    : "Test"
                  : "Pendiente"}
              </p>
            </div>
          </div>
        </section>

        {/* 2. Technical capabilities & brands */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Capacidades técnicas y marcas
          </h3>

          <div className="space-y-2.5 text-xs">
            <div>
              <p className="mb-1 font-semibold text-[#4A5872]">
                Tipos de bicicleta
              </p>
              <div className="flex flex-wrap gap-1.5">
                {workshop.supported_bike_types.length > 0 ? (
                  workshop.supported_bike_types.map((slug) => (
                    <span
                      key={slug}
                      className="rounded-full bg-[#CAF0F8]/70 px-2.5 py-1 text-[11px] font-semibold text-[#023E8A]"
                    >
                      {bikeTypeMap.get(slug) ?? slug}
                    </span>
                  ))
                ) : (
                  <span className="text-[#4A5872]">No especificado</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <p className="mb-1 font-semibold text-[#4A5872]">Frenos</p>
                <p className="font-semibold text-[#0B132B]">
                  {workshop.supported_brakes.length > 0
                    ? workshop.supported_brakes
                        .map((b) => BRAKE_LABELS[b] ?? b)
                        .join(" · ")
                    : "No especificado"}
                </p>
              </div>
              <div>
                <p className="mb-1 font-semibold text-[#4A5872]">Transmisión</p>
                <p className="font-semibold text-[#0B132B]">
                  {workshop.supported_drivetrains.length > 0
                    ? workshop.supported_drivetrains
                        .map((d) => DRIVETRAIN_LABELS[d] ?? d)
                        .join(" · ")
                    : "No especificado"}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1 font-semibold text-[#4A5872]">
                Marcas atendidas
              </p>
              <p className="font-semibold text-[#0B132B]">
                {workshop.all_brands
                  ? "Todas las marcas"
                  : workshop.supported_brands.length > 0
                    ? workshop.supported_brands.join(", ")
                    : "No especificado"}
              </p>
            </div>

            {workshop.authorized_brands.length > 0 && (
              <div>
                <p className="mb-1 inline-flex items-center gap-1 font-semibold text-[#0077B6]">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  Servicio técnico autorizado
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {workshop.authorized_brands.map((brand) => (
                    <span
                      key={brand}
                      className="rounded-full bg-[#023E8A]/8 px-2.5 py-0.5 text-[11px] font-bold text-[#023E8A]"
                    >
                      {brand}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {openingSummary.length > 0 && (
              <div>
                <p className="mb-1.5 font-semibold text-[#4A5872]">
                  Horario declarado
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {openingSummary.map((row) => (
                    <div
                      key={row.day}
                      className={cn(
                        "rounded-xl px-2.5 py-1.5 text-[11px]",
                        row.closed
                          ? "bg-[#F7FBFE] text-[#4A5872]"
                          : "bg-[#F7FBFE] text-[#0B132B]"
                      )}
                    >
                      <span className="font-bold text-[#023E8A]">
                        {row.day}:{" "}
                      </span>
                      <span className="tabular-nums">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Services list (standard + custom) */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
              Servicios y tarifas ({activeServicesCount} activos de{" "}
              {workshop.services.length})
            </h3>
          </div>

          {workshop.services.length === 0 ? (
            <p className="rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#4A5872]">
              Este taller aún no declara servicios.
            </p>
          ) : (
            <div className="divide-y divide-[#E6EFF6] rounded-2xl bg-[#F7FBFE] overflow-hidden">
              {workshop.services.map((srv) => {
                const label = srv.is_custom
                  ? srv.custom_label || srv.service_slug
                  : serviceLabelMap.get(srv.service_slug) ?? srv.service_slug;
                return (
                  <div
                    key={`${srv.service_slug}-${srv.is_custom ? "c" : "s"}`}
                    className={cn(
                      "flex items-start justify-between gap-3 px-4 py-3 text-xs",
                      !srv.active && "opacity-55"
                    )}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#0B132B]">{label}</span>
                        {srv.is_custom && (
                          <span className="rounded-full bg-[#CAF0F8] px-2 py-0.5 text-[10px] font-bold text-[#023E8A]">
                            Personalizado
                          </span>
                        )}
                        {!srv.active && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                            Pausado
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#4A5872]">
                        {srv.is_custom && srv.custom_category
                          ? `${srv.custom_category} · `
                          : ""}
                        {srv.estimated_delivery || "Entrega por confirmar"}
                      </p>
                      {srv.includes_description && (
                        <p className="text-[11px] text-[#4A5872] line-clamp-2">
                          {srv.includes_description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-extrabold text-[#023E8A] tabular-nums">
                      {formatClp(srv.price_clp)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Commercial settings */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Configuración comercial
          </h3>

          <div className="space-y-4 rounded-2xl bg-[#F7FBFE] p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1">
                <span className="block text-[11px] font-bold text-[#023E8A]">
                  Comisión icibici (%)
                </span>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={40}
                  value={commissionInput}
                  onChange={(e) => setCommissionInput(e.target.value)}
                  className="h-10 w-24 rounded-xl border border-[#ADE8F4] bg-white px-3 text-sm font-bold text-[#023E8A] tabular-nums"
                />
              </label>

              <div className="flex min-h-10 flex-1 items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2">
                <div>
                  <p className="text-xs font-bold text-[#023E8A]">
                    Destacar en buscador
                  </p>
                  <p className="text-[11px] text-[#4A5872]">
                    Prioriza este taller en resultados
                  </p>
                </div>
                <Switch
                  checked={isFeatured}
                  onCheckedChange={setIsFeatured}
                  aria-label="Destacar taller en el buscador"
                />
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={handleSaveCommercial}
              className="w-full sm:w-auto"
            >
              Guardar configuración comercial
            </Button>
          </div>
        </section>

        {/* 4.5 Edit basic workshop profile */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
              Ficha básica del taller
            </h3>
            <button
              type="button"
              onClick={() => setEditingProfile((prev) => !prev)}
              className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#F7FBFE] px-3 text-[11px] font-bold text-[#0077B6] transition-colors hover:bg-[#CAF0F8]/60 cursor-pointer"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              {editingProfile ? "Cerrar edición" : "Editar ficha"}
            </button>
          </div>

          {editingProfile && (
            <form
              onSubmit={handleSaveProfile}
              className="space-y-3 rounded-2xl bg-[#F7FBFE] p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Nombre
                  </span>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-xs text-[#0B132B]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Comuna
                  </span>
                  <select
                    value={editCommune}
                    onChange={(e) => setEditCommune(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-2.5 text-xs text-[#0B132B]"
                  >
                    {COMMUNES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Teléfono / WhatsApp
                  </span>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-xs text-[#0B132B]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Dirección
                  </span>
                  <input
                    type="text"
                    required
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-xs text-[#0B132B]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Cupos diarios
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editMaxDaily}
                    onChange={(e) => setEditMaxDaily(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-xs font-bold tabular-nums text-[#0B132B]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Anticipación (h)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={168}
                    value={editMinAdvance}
                    onChange={(e) => setEditMinAdvance(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-xs font-bold tabular-nums text-[#0B132B]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="block text-[11px] font-bold text-[#023E8A]">
                    Descripción
                  </span>
                  <textarea
                    rows={3}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full resize-none rounded-xl border border-[#ADE8F4] bg-white px-3 py-2 text-xs text-[#0B132B]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={isPending}>
                  Guardar ficha
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => setEditingProfile(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* 5. Approval / Moderation decision */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Decisión y estado en plataforma
          </h3>

          {workshop.rejection_reason && (
            <div className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
              <strong>Última observación registrada:</strong>{" "}
              {workshop.rejection_reason}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor={`ws-reason-${workshop.id}`}
              className="block text-xs font-semibold text-[#4A5872]"
            >
              Observación o motivo (se envía por correo al dueño si rechazas o
              suspendes)
            </label>
            <textarea
              id={`ws-reason-${workshop.id}`}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej. Faltan horarios confirmados o foto de fachada..."
              className="w-full resize-none rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-2.5 text-xs text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          {confirmSuspend && workshop.status === "approved" && (
            <div className="space-y-2.5 rounded-2xl bg-amber-50 p-4 text-xs text-amber-950">
              <p className="font-bold">
                Este taller tiene {activeBookings.length}{" "}
                {activeBookings.length === 1
                  ? "reserva activa"
                  : "reservas activas"}
                .
              </p>
              <p className="text-amber-900">
                Suspenderlo lo ocultará de <strong>/buscar</strong>, pero las
                citas existentes no se cancelarán automáticamente para que puedas
                gestionarlas caso a caso:{" "}
                <span className="font-mono font-bold">
                  {activeBookings
                    .slice(0, 6)
                    .map((b) => b.booking_code)
                    .join(", ")}
                  {activeBookings.length > 6 ? "…" : ""}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleReview("suspended")}
                  className="bg-rose-700 hover:bg-rose-800"
                >
                  Confirmar suspensión
                </Button>
                {onInspectBookings && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onClose();
                      onInspectBookings(workshop.name);
                    }}
                  >
                    Ver en Reservas
                  </Button>
                )}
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
          )}

          <div className="flex flex-wrap gap-2">
            {workshop.status !== "approved" && (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => handleReview("approved")}
                className="min-h-10"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {workshop.status === "pending"
                  ? "Aprobar y publicar"
                  : "Reactivar taller"}
              </Button>
            )}
            {workshop.status === "pending" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleReview("rejected")}
                className="min-h-10 border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Rechazar postulación
              </Button>
            )}
            {workshop.status === "approved" && !confirmSuspend && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => {
                  if (activeBookings.length > 0) {
                    setConfirmSuspend(true);
                  } else {
                    handleReview("suspended");
                  }
                }}
                className="min-h-10 border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Suspender taller
              </Button>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

export function AdminWorkshopsSection({
  workshops,
  users,
  bookings,
  onInspectBookings,
  onFeedback,
  onRefresh,
}: AdminWorkshopsSectionProps) {
  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopDrawer,
    getDesktopDrawerSnapshot,
    getDesktopDrawerServerSnapshot
  );
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [communeFilter, setCommuneFilter] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [selectedWorkshopId, setSelectedWorkshopId] = React.useState<
    number | null
  >(null);

  const communeMap = React.useMemo(
    () => new Map(COMMUNES.map((c) => [c.slug, c.label])),
    []
  );
  const serviceLabelMap = React.useMemo(
    () => new Map(SERVICES.map((s) => [s.slug, s.label])),
    []
  );
  const bikeTypeMap = React.useMemo(
    () => new Map(BIKE_TYPES.map((b) => [b.slug, b.label])),
    []
  );
  const ownerMap = React.useMemo(
    () => new Map(users.map((u) => [u.id, u])),
    [users]
  );

  const countsByStatus = React.useMemo(() => {
    const counts = { all: workshops.length, pending: 0, approved: 0, rejected: 0, suspended: 0 };
    for (const w of workshops) {
      if (w.status === "pending") counts.pending += 1;
      else if (w.status === "approved") counts.approved += 1;
      else if (w.status === "rejected") counts.rejected += 1;
      else if (w.status === "suspended") counts.suspended += 1;
    }
    return counts;
  }, [workshops]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return workshops
      .filter((w) => {
        if (statusFilter !== "all" && w.status !== statusFilter) return false;
        if (communeFilter !== "all" && w.commune_slug !== communeFilter) {
          return false;
        }
        if (!q) return true;
        const owner = w.owner_id ? ownerMap.get(w.owner_id) : undefined;
        const communeLabel = (communeMap.get(w.commune_slug) ?? "").toLowerCase();
        return (
          w.name.toLowerCase().includes(q) ||
          w.address.toLowerCase().includes(q) ||
          communeLabel.includes(q) ||
          (owner?.email ?? "").toLowerCase().includes(q) ||
          (owner?.full_name ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aPending = a.status === "pending" ? 0 : 1;
        const bPending = b.status === "pending" ? 0 : 1;
        if (aPending !== bPending) return aPending - bPending;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [workshops, statusFilter, communeFilter, search, ownerMap, communeMap]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const selectedWorkshop = React.useMemo(
    () => workshops.find((w) => w.id === selectedWorkshopId) ?? null,
    [workshops, selectedWorkshopId]
  );

  const statusPills: Array<{ key: string; label: string; count: number }> = [
    { key: "all", label: "Todos", count: countsByStatus.all },
    { key: "pending", label: "Pendientes", count: countsByStatus.pending },
    { key: "approved", label: "Aprobados", count: countsByStatus.approved },
    { key: "rejected", label: "Rechazados", count: countsByStatus.rejected },
    { key: "suspended", label: "Suspendidos", count: countsByStatus.suspended },
  ];

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      {countsByStatus.pending > 0 && statusFilter !== "pending" && (
        <div className="flex flex-col justify-between gap-3 rounded-3xl bg-amber-50 p-4 shadow-[0_8px_24px_rgba(180,83,9,0.08)] sm:flex-row sm:items-center sm:px-5">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-bold text-amber-950">
                {countsByStatus.pending}{" "}
                {countsByStatus.pending === 1
                  ? "postulación espera aprobación"
                  : "postulaciones esperan aprobación"}
              </p>
              <p className="text-xs text-amber-900">
                Las solicitudes pendientes siempre aparecen primero en el listado.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setStatusFilter("pending");
              setPage(1);
            }}
          >
            Ver pendientes ({countsByStatus.pending})
          </Button>
        </div>
      )}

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
              placeholder="Buscar por taller, comuna, dirección o correo del dueño..."
              aria-label="Buscar taller"
              className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] placeholder:text-[#4A5872]/80 focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <select
            value={communeFilter}
            onChange={(e) => {
              setCommuneFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrar por comuna"
            className="h-10 rounded-xl bg-[#F7FBFE] px-3 text-sm font-medium text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6] sm:w-48"
          >
            <option value="all">Todas las comunas</option>
            {COMMUNES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {statusPills.map((pill) => {
            const active = statusFilter === pill.key;
            const highlightPending =
              pill.key === "pending" && pill.count > 0 && !active;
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
                    : highlightPending
                      ? "bg-amber-100 text-amber-950 hover:bg-amber-200"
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

      {/* Compact paginated catalog table */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No hay talleres que coincidan con el filtro aplicado.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          {/* Desktop header row */}
          <div className="hidden lg:grid lg:grid-cols-[minmax(0,2.2fr)_110px_135px_125px_95px_120px] lg:items-center lg:gap-4 border-b border-[#E6EFF6] bg-[#F7FBFE]/80 px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5872]">
            <span>Taller</span>
            <span>Estado</span>
            <span>Servicios</span>
            <span>Comisión · MP</span>
            <span>Nota</span>
            <span className="text-right">Acción</span>
          </div>

          <div className="divide-y divide-[#E6EFF6]">
            {paginated.map((ws) => {
              const meta = STATUS_META[ws.status] ?? {
                label: ws.status,
                variant: "outline" as const,
              };
              const activeServices = ws.services.filter((s) => s.active);
              const customServicesCount = activeServices.filter(
                (s) => s.is_custom
              ).length;
              const minPrice =
                activeServices.length > 0
                  ? Math.min(...activeServices.map((s) => s.price_clp))
                  : null;
              const owner = ws.owner_id ? ownerMap.get(ws.owner_id) : undefined;
              const communeLabel =
                communeMap.get(ws.commune_slug) ?? ws.commune_slug;
              const isPendingReview = ws.status === "pending";

              return (
                <article
                  key={ws.id}
                  className={cn(
                    "flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#F7FBFE]/70 sm:px-5 lg:grid lg:grid-cols-[minmax(0,2.2fr)_110px_135px_125px_95px_120px] lg:items-center lg:gap-4",
                    isPendingReview && "bg-amber-50/35 hover:bg-amber-50/60"
                  )}
                >
                  {/* Name + thumbnail + meta */}
                  <div className="flex min-w-0 items-center gap-3">
                    {ws.photo_path ? (
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F7FBFE]">
                        <Image
                          src={ws.photo_path}
                          alt={ws.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#CAF0F8]/70 text-[#023E8A]">
                        <Store className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-extrabold text-[#023E8A]">
                          {ws.name}
                        </h3>
                        {ws.is_featured && (
                          <span
                            title="Destacado en buscador"
                            className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900"
                          >
                            <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                            Destacado
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[#4A5872]">
                        {communeLabel}
                        {owner?.email ? ` · ${owner.email}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex items-center gap-2 lg:block">
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>

                  {/* Services */}
                  <div className="text-xs text-[#4A5872]">
                    <p className="inline-flex items-center gap-1 font-bold text-[#0B132B] tabular-nums">
                      <Wrench
                        className="h-3.5 w-3.5 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      {activeServices.length}{" "}
                      {activeServices.length === 1 ? "servicio" : "servicios"}
                      {customServicesCount > 0 && (
                        <span className="rounded-full bg-[#CAF0F8]/80 px-1.5 py-0.5 text-[10px] font-bold text-[#023E8A]">
                          +{customServicesCount}
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] tabular-nums">
                      {minPrice !== null
                        ? `desde ${formatClp(minPrice)}`
                        : "Sin tarifas"}
                    </p>
                  </div>

                  {/* Commission & MP */}
                  <div className="text-xs">
                    <p className="font-bold text-[#023E8A] tabular-nums">
                      {ws.commission_rate_pct}%
                    </p>
                    <p
                      className={cn(
                        "inline-flex items-center gap-1.5 text-[11px] font-semibold",
                        ws.mp_connected ? "text-emerald-700" : "text-amber-700"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-2 w-2 rounded-full",
                          ws.mp_connected ? "bg-emerald-500" : "bg-amber-400"
                        )}
                      />
                      {ws.mp_connected ? "MP conectado" : "MP pendiente"}
                    </p>
                  </div>

                  {/* Rating */}
                  <div className="text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 font-bold text-[#023E8A]">
                      <Star
                        className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]"
                        aria-hidden="true"
                      />
                      {ws.rating_avg.toFixed(1)}
                    </span>
                    <span className="ml-1 text-[11px] text-[#4A5872]">
                      ({ws.review_count})
                    </span>
                  </div>

                  {/* Action */}
                  <div className="flex justify-start lg:justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant={isPendingReview ? "primary" : "outline"}
                      onClick={() => setSelectedWorkshopId(ws.id)}
                      className="min-h-9 w-full sm:w-auto"
                    >
                      {isPendingReview ? "Revisar" : "Gestionar"}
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
        itemLabel="talleres"
        scrollTargetRef={listTopRef}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      {/* Slide-over detail & review drawer */}
      <Drawer
        open={selectedWorkshop !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedWorkshopId(null);
        }}
        direction={isDesktop ? "right" : "bottom"}
      >
        <DrawerContent
          className={cn(
            isDesktop ? "max-w-[560px]" : "max-h-[92dvh]"
          )}
        >
          {selectedWorkshop && (
            <WorkshopDrawerBody
              key={selectedWorkshop.id}
              workshop={selectedWorkshop}
              owner={
                selectedWorkshop.owner_id
                  ? ownerMap.get(selectedWorkshop.owner_id)
                  : undefined
              }
              activeBookings={bookings.filter(
                (b) =>
                  b.workshop_id === selectedWorkshop.id &&
                  ACTIVE_BOOKING_STATUSES.has(b.status)
              )}
              communeMap={communeMap}
              serviceLabelMap={serviceLabelMap}
              bikeTypeMap={bikeTypeMap}
              onInspectBookings={onInspectBookings}
              onFeedback={onFeedback}
              onRefresh={onRefresh}
              onClose={() => setSelectedWorkshopId(null)}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
