"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Bike,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  History,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  User,
  X,
} from "lucide-react";
import {
  BIKE_BRANDS,
  BIKE_TYPES,
  BRAKE_LABELS,
  COMMUNES,
  DRIVETRAIN_LABELS,
  formatClp,
} from "@/lib/catalog";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  archiveBikeAction,
  restoreBikeAction,
  saveBikeAction,
  updateProfileAction,
  type BikeActionState,
  type ProfileActionState,
} from "@/app/mi-perfil/actions";

export type PerfilTabKey = "reservas" | "bicicletas" | "historial" | "datos";

export interface ProfileData {
  id: string;
  full_name: string;
  phone: string | null;
  preferred_commune_slug: string | null;
  preferred_notification_channel: string;
}

export interface BikeRecord {
  id: number;
  nickname: string | null;
  brand: string;
  model: string | null;
  bike_type_slug: string;
  brake_type: string;
  drivetrain_type: string;
  archived_at: string | null;
}

export interface ComponentStatusRecord {
  id: number;
  bike_id: number;
  component_key: string;
  component_label: string;
  status: string;
  note: string | null;
  workshop_name: string | null;
  checked_at: string;
}

export interface ProfileBookingRecord {
  id: number;
  booking_code: string;
  guest_token: string;
  service_label: string;
  price_clp: number;
  estimated_delivery: string;
  scheduled_date: string;
  scheduled_time: string;
  scheduled_at: string;
  bike_id: number | null;
  bike_brand: string;
  bike_model: string | null;
  bike_type_slug: string;
  status: string;
  reschedule_count: number;
  pickup_qr_code: string;
  cancellation_refund_pct: number | null;
  workshop_name: string;
  workshop_commune_slug: string;
  workshop_address: string;
}

interface MiPerfilTabsProps {
  userEmail: string;
  profile: ProfileData;
  bikes: BikeRecord[];
  componentStatuses: ComponentStatusRecord[];
  bookings: ProfileBookingRecord[];
  initialTab: PerfilTabKey;
}

const TAB_DEFINITIONS: {
  key: PerfilTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "reservas", label: "Mis reservas", icon: CalendarCheck },
  { key: "bicicletas", label: "Mis bicicletas", icon: Bike },
  { key: "historial", label: "Historial", icon: History },
  { key: "datos", label: "Mis datos", icon: User },
];

const initialProfileState: ProfileActionState = {};
const initialBikeState: BikeActionState = {};

function BikeFormModal({
  bike,
  onClose,
}: {
  bike: BikeRecord | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const isKnownBrand = bike
    ? BIKE_BRANDS.some((b) => b !== "Otra" && b === bike.brand)
    : true;
  const [brandChoice, setBrandChoice] = React.useState<string>(
    bike ? (isKnownBrand ? bike.brand : "Otra") : "Specialized"
  );
  const [customBrand, setCustomBrand] = React.useState<string>(
    bike && !isKnownBrand ? bike.brand : ""
  );
  const [state, formAction, isPending] = React.useActionState(
    saveBikeAction,
    initialBikeState
  );
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(
      "select, input, button, [tabindex]:not([tabindex='-1'])"
    );
    firstFocusable?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          "select, input, button, a[href], textarea, [tabindex]:not([tabindex='-1'])"
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  React.useEffect(() => {
    if (state.success) {
      router.refresh();
      onClose();
    }
  }, [state.success, router, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bike-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#023E8A]/55 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="bike-modal-title" className="text-xl font-extrabold text-[#023E8A]">
            {bike ? "Editar bicicleta" : "Agregar bicicleta"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/50 hover:text-[#023E8A] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {state.error && (
          <div
            role="alert"
            className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
          >
            {state.error}
          </div>
        )}

        <form action={formAction} className="mt-5 space-y-4">
          {bike && <input type="hidden" name="bike_id" value={String(bike.id)} />}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="bike-brand"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Marca *
              </label>
              <select
                id="bike-brand"
                name="brand"
                value={brandChoice}
                onChange={(e) => setBrandChoice(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
              >
                {BIKE_BRANDS.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bike-type"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Tipo de bicicleta *
              </label>
              <select
                id="bike-type"
                name="bike_type_slug"
                required
                defaultValue={bike?.bike_type_slug ?? "urbana"}
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
              >
                {BIKE_TYPES.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {brandChoice === "Otra" && (
            <div className="space-y-1.5">
              <label
                htmlFor="bike-custom-brand"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Nombre de la marca *
              </label>
              <input
                id="bike-custom-brand"
                name="custom_brand"
                type="text"
                required
                value={customBrand}
                onChange={(e) => setCustomBrand(e.target.value)}
                placeholder="Ej. Bianchi, Orbea, Kona"
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="bike-model"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Modelo (opcional)
              </label>
              <input
                id="bike-model"
                name="model"
                type="text"
                defaultValue={bike?.model ?? ""}
                placeholder="Ej. Tarmac SL7"
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bike-nickname"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Apodo (opcional)
              </label>
              <input
                id="bike-nickname"
                name="nickname"
                type="text"
                defaultValue={bike?.nickname ?? ""}
                placeholder="Ej. La de ruta"
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="bike-brakes"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Frenos
              </label>
              <select
                id="bike-brakes"
                name="brake_type"
                defaultValue={bike?.brake_type ?? "no_se"}
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
              >
                <option value="mecanico">Mecánicos</option>
                <option value="hidraulico">Hidráulicos</option>
                <option value="no_se">No sé</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bike-drivetrain"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Transmisión
              </label>
              <select
                id="bike-drivetrain"
                name="drivetrain_type"
                defaultValue={bike?.drivetrain_type ?? "no_se"}
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
              >
                <option value="mecanica">Mecánica</option>
                <option value="electronica">Electrónica</option>
                <option value="no_se">No sé</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E6EFF6] pt-4">
            <Button type="button" variant="outline" size="md" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" size="md" disabled={isPending}>
              {isPending
                ? "Guardando..."
                : bike
                  ? "Guardar cambios"
                  : "Agregar bicicleta"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MiPerfilTabs({
  userEmail,
  profile,
  bikes,
  componentStatuses,
  bookings,
  initialTab,
}: MiPerfilTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<PerfilTabKey>(initialTab);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingBike, setEditingBike] = React.useState<BikeRecord | null>(null);
  const [expandedBikeId, setExpandedBikeId] = React.useState<number | null>(null);
  const [showArchived, setShowArchived] = React.useState(false);
  const [lastArchivedBike, setLastArchivedBike] = React.useState<{
    id: number;
    label: string;
  } | null>(null);
  const [historyBikeFilter, setHistoryBikeFilter] = React.useState<string>("all");
  const [profileState, setProfileState] =
    React.useState<ProfileActionState>(initialProfileState);
  const [isProfilePending, startProfileTransition] = React.useTransition();
  const [profileFullName, setProfileFullName] = React.useState(profile.full_name);
  const [profilePhone, setProfilePhone] = React.useState(profile.phone ?? "");
  const [profileCommune, setProfileCommune] = React.useState(
    profile.preferred_commune_slug ?? ""
  );
  const [profileChannel, setProfileChannel] = React.useState(
    profile.preferred_notification_channel
  );

  const activeBikes = bikes.filter((b) => !b.archived_at);
  const archivedBikes = bikes.filter((b) => Boolean(b.archived_at));
  const activeBookings = bookings.filter((b) =>
    ACTIVE_BOOKING_STATUSES.has(b.status)
  );
  const pastBookings = bookings.filter(
    (b) => !ACTIVE_BOOKING_STATUSES.has(b.status)
  );
  const filteredPastBookings =
    historyBikeFilter === "all"
      ? pastBookings
      : pastBookings.filter((b) => String(b.bike_id ?? "") === historyBikeFilter);
  const defaultCommune = profile.preferred_commune_slug ?? "providencia";

  function switchTab(nextTab: PerfilTabKey) {
    setActiveTab(nextTab);
    router.replace(`/mi-perfil?tab=${nextTab}`, { scroll: false });
  }

  async function handleArchive(bike: BikeRecord) {
    const label = bike.nickname || `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`;
    const res = await archiveBikeAction(bike.id);
    if (!res.error) {
      setLastArchivedBike({ id: bike.id, label });
      router.refresh();
    }
  }

  async function handleRestore(bikeId: number) {
    const res = await restoreBikeAction(bikeId);
    if (!res.error) {
      setLastArchivedBike(null);
      router.refresh();
    }
  }

  function handleProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startProfileTransition(async () => {
      const result = await updateProfileAction({}, formData);
      setProfileState(result);
      if (result.success) {
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
            Mi perfil
          </h1>
          <p className="text-sm text-[#4A5872] sm:text-base">
            Administra tus reservas, bicicletas, historial técnico y datos de contacto.
          </p>
        </div>

        <Link
          href="/mi-cuenta"
          className={cn(buttonVariants({ variant: "outline", size: "md" }))}
        >
          Volver a Mi cuenta
        </Link>
      </div>

      {/* 4 mobile-first tabs */}
      <div
        role="tablist"
        aria-label="Secciones de mi perfil"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#ADE8F4] bg-white p-1.5 shadow-[0_6px_24px_rgba(2,62,138,0.04)]"
      >
        {TAB_DEFINITIONS.map((tab, index) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              id={`tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.key}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => switchTab(tab.key)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  const next = TAB_DEFINITIONS[(index + 1) % TAB_DEFINITIONS.length];
                  switchTab(next.key);
                  document.getElementById(`tab-${next.key}`)?.focus();
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  const prev =
                    TAB_DEFINITIONS[
                      (index - 1 + TAB_DEFINITIONS.length) % TAB_DEFINITIONS.length
                    ];
                  switchTab(prev.key);
                  document.getElementById(`tab-${prev.key}`)?.focus();
                }
              }}
              className={cn(
                "inline-flex min-h-[44px] flex-1 min-w-[130px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-200 cursor-pointer",
                isActive
                  ? "bg-[#023E8A] text-white shadow-sm"
                  : "text-[#4A5872] hover:bg-[#CAF0F8]/50 hover:text-[#023E8A]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Mis reservas (PF3) */}
      {activeTab === "reservas" && (
        <section
          id="panel-reservas"
          role="tabpanel"
          aria-labelledby="tab-reservas"
          className="space-y-5"
        >
          {activeBookings.length === 0 ? (
            <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center shadow-[0_10px_30px_rgba(2,62,138,0.05)] space-y-4">
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#CAF0F8] text-[#023E8A]">
                <CalendarCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="mx-auto max-w-md space-y-2">
                <h2 className="text-xl font-bold text-[#023E8A]">
                  Aún no tienes reservas activas
                </h2>
                <p className="text-sm leading-relaxed text-[#4A5872]">
                  Cuando agendes una hora en un taller, aquí verás su estado en vivo, podrás reagendar hasta 24 h antes y mostrar tu código QR al retirar.
                </p>
              </div>
              <Link
                href="/buscar"
                className={cn(buttonVariants({ variant: "primary", size: "lg" }))}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Buscar taller y agendar
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#023E8A]">
                  Mis reservas activas ({activeBookings.length})
                </h2>
                <Link
                  href="/buscar"
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Nueva reserva
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {activeBookings.map((booking) => {
                  const meta =
                    BOOKING_STATUS_META[booking.status as BookingStatus] ??
                    BOOKING_STATUS_META.confirmed;
                  const bikeTypeLabel =
                    BIKE_TYPES.find((t) => t.slug === booking.bike_type_slug)
                      ?.label ?? booking.bike_type_slug;
                  const communeLabel =
                    COMMUNES.find((c) => c.slug === booking.workshop_commune_slug)
                      ?.label ?? booking.workshop_commune_slug;

                  return (
                    <article
                      key={booking.id}
                      className="flex flex-col justify-between gap-4 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                              {booking.booking_code}
                            </p>
                            <h3 className="text-lg font-bold text-[#023E8A]">
                              {booking.service_label}
                            </h3>
                          </div>
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </div>

                        <p className="text-sm font-semibold text-[#0B132B]">
                          {booking.workshop_name} ·{" "}
                          <span className="font-normal text-[#4A5872]">
                            {communeLabel}
                          </span>
                        </p>

                        <div className="flex flex-wrap gap-3 text-xs text-[#4A5872]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                            {formatBookingDate(booking.scheduled_date)}{" "}
                            {formatBookingTime(booking.scheduled_time)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                            Entrega: {booking.estimated_delivery}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#023E8A]">
                            <QrCode className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                            {booking.pickup_qr_code}
                          </span>
                        </div>

                        <p className="text-xs text-[#4A5872]">
                          {booking.bike_brand}
                          {booking.bike_model ? ` ${booking.bike_model}` : ""} ·{" "}
                          {bikeTypeLabel}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-[#E6EFF6] pt-4">
                        <span className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#023E8A]">
                          {formatClp(booking.price_clp)}
                        </span>
                        <Link
                          href={`/mi-reserva/${booking.guest_token}`}
                          className={cn(
                            buttonVariants({ variant: "primary", size: "sm" })
                          )}
                        >
                          Gestionar / Ver QR
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Mis bicicletas (PF5 + PF2 + A4 + Q14 + M5) */}
      {activeTab === "bicicletas" && (
        <section
          id="panel-bicicletas"
          role="tabpanel"
          aria-labelledby="tab-bicicletas"
          className="space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Mis bicicletas ({activeBikes.length})
              </h2>
              <p className="text-sm text-[#4A5872]">
                El estado de los componentes se actualiza cuando un taller cierra tu servicio.
              </p>
            </div>
            <Button
              type="button"
              size="md"
              onClick={() => {
                setEditingBike(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Agregar bicicleta
            </Button>
          </div>

          {lastArchivedBike && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#90E0EF] bg-[#CAF0F8]/50 px-4 py-3 text-sm text-[#023E8A]">
              <span>
                Bicicleta <strong>{lastArchivedBike.label}</strong> archivada. Su historial se mantiene intacto.
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleRestore(lastArchivedBike.id)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Deshacer
              </Button>
            </div>
          )}

          {activeBikes.length === 0 ? (
            <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center space-y-4">
              <p className="text-lg font-bold text-[#023E8A]">
                Aún no tienes bicicletas registradas
              </p>
              <p className="mx-auto max-w-md text-sm text-[#4A5872]">
                Guarda los datos de tu bicicleta (incluyendo su tipo, frenos y transmisión) para filtrar talleres compatibles al instante.
              </p>
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  setEditingBike(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Agregar mi primera bicicleta
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {activeBikes.map((bike) => {
                const bikeTypeLabel =
                  BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
                  bike.bike_type_slug;
                const statuses = componentStatuses.filter((s) => s.bike_id === bike.id);
                const urgentCount = statuses.filter(
                  (s) => s.status === "cambiar_ahora"
                ).length;
                const soonCount = statuses.filter(
                  (s) => s.status === "revisar_pronto"
                ).length;
                const isExpanded = expandedBikeId === bike.id;

                return (
                  <article
                    key={bike.id}
                    className="flex flex-col justify-between gap-5 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
                  >
                    <div className="space-y-4">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0 space-y-1.5">
                          <h3 className="text-xl font-bold text-[#023E8A]">
                            {bike.nickname
                              ? `${bike.nickname} (${bike.brand})`
                              : `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs text-[#4A5872]">
                              {bike.model ? `Modelo ${bike.model}` : "Modelo por confirmar en taller"}
                            </span>
                            {urgentCount > 0 ? (
                              <Badge variant="danger">
                                {urgentCount} componente por cambiar
                              </Badge>
                            ) : soonCount > 0 ? (
                              <Badge variant="warning">
                                {soonCount} por revisar pronto
                              </Badge>
                            ) : statuses.length > 0 ? (
                              <Badge variant="success">Componentes al día</Badge>
                            ) : (
                              <Badge variant="outline">Sin revisión todavía</Badge>
                            )}
                          </div>
                        </div>

                        <Link
                          href={`/buscar?tipo=${bike.bike_type_slug}&comuna=${defaultCommune}&bici=${bike.id}`}
                          className={cn(buttonVariants({ variant: "primary", size: "md" }), "shrink-0")}
                        >
                          Agendar
                        </Link>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="rounded-xl bg-[#F7FBFE] px-3.5 py-2.5">
                          <p className="text-[11px] font-semibold text-[#4A5872]">Tipo</p>
                          <p className="text-sm font-bold text-[#023E8A]">{bikeTypeLabel}</p>
                        </div>
                        <div className="rounded-xl bg-[#F7FBFE] px-3.5 py-2.5">
                          <p className="text-[11px] font-semibold text-[#4A5872]">Frenos</p>
                          <p className="text-sm font-bold text-[#023E8A]">
                            {BRAKE_LABELS[bike.brake_type] ?? bike.brake_type}
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#F7FBFE] px-3.5 py-2.5">
                          <p className="text-[11px] font-semibold text-[#4A5872]">Transmisión</p>
                          <p className="text-sm font-bold text-[#023E8A]">
                            {DRIVETRAIN_LABELS[bike.drivetrain_type] ?? bike.drivetrain_type}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center gap-2 border-t border-[#E6EFF6] pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedBikeId(isExpanded ? null : bike.id)
                          }
                        >
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 transition-transform",
                            isExpanded && "rotate-180"
                          )}
                          aria-hidden="true"
                        />
                        Visualizar estado
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingBike(bike);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Editar
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleArchive(bike)}
                        className="text-[#4A5872]"
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        Archivar
                      </Button>
                    </div>

                    {isExpanded && (
                      <div className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4 space-y-2.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#023E8A]">
                          Estado de componentes
                        </p>
                        {statuses.length === 0 ? (
                          <p className="text-xs text-[#4A5872]">
                            Esta bicicleta aún no tiene revisiones registradas en talleres icibici. Cuando completes una atención, aquí aparecerán sus componentes en tres niveles: Bien, Revisar pronto o Cambiar ahora.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {statuses.map((item) => (
                              <div
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs"
                              >
                                <div>
                                  <p className="font-bold text-[#023E8A]">
                                    {item.component_label}
                                  </p>
                                  {item.workshop_name && (
                                    <p className="text-[11px] text-[#4A5872]">
                                      Revisado en {item.workshop_name}
                                    </p>
                                  )}
                                </div>
                                <Badge
                                  variant={
                                    item.status === "cambiar_ahora"
                                      ? "danger"
                                      : item.status === "revisar_pronto"
                                        ? "warning"
                                        : "success"
                                  }
                                >
                                  {item.status === "cambiar_ahora"
                                    ? "Cambiar ahora"
                                    : item.status === "revisar_pronto"
                                      ? "Revisar pronto"
                                      : "Bien"}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {archivedBikes.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowArchived((prev) => !prev)}
                className="text-xs font-semibold text-[#0077B6] hover:text-[#023E8A] underline cursor-pointer"
              >
                {showArchived
                  ? "Ocultar bicicletas archivadas"
                  : `Ver bicicletas archivadas (${archivedBikes.length})`}
              </button>

              {showArchived && (
                <div className="mt-3 space-y-2.5">
                  {archivedBikes.map((bike) => (
                    <div
                      key={bike.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EFF6] bg-white/70 px-4 py-3 text-sm"
                    >
                      <span className="text-[#4A5872]">
                        <strong className="text-[#023E8A]">
                          {bike.brand}
                          {bike.model ? ` ${bike.model}` : ""}
                        </strong>{" "}
                        ·{" "}
                        {BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
                          bike.bike_type_slug}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRestore(bike.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Restaurar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Historial (PF4) */}
      {activeTab === "historial" && (
        <section
          id="panel-historial"
          role="tabpanel"
          aria-labelledby="tab-historial"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Historial de visitas
              </h2>
              <p className="text-sm text-[#4A5872]">
                Lo que realizó cada taller, el diagnóstico de piezas y tu evaluación.
              </p>
            </div>

            {bikes.length > 0 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="history-bike-filter"
                  className="text-xs font-bold text-[#023E8A]"
                >
                  Bicicleta:
                </label>
                <select
                  id="history-bike-filter"
                  value={historyBikeFilter}
                  onChange={(e) => setHistoryBikeFilter(e.target.value)}
                  className="h-10 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  <option value="all">Todas</option>
                  {bikes.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      {b.nickname || `${b.brand}${b.model ? ` ${b.model}` : ""}`}
                      {b.archived_at ? " (Archivada)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {filteredPastBookings.length === 0 ? (
            <div className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-8 text-center space-y-3">
              <p className="text-base font-bold text-[#023E8A]">
                Aún no registras visitas o cancelaciones en este filtro
              </p>
              <p className="mx-auto max-w-md text-sm text-[#4A5872]">
                Cuando completes o canceles una atención, aquí aparecerá el detalle de cada visita, incluso si archivas la bicicleta después.
              </p>
              <Link
                href="/buscar"
                className={cn(buttonVariants({ variant: "primary", size: "md" }))}
              >
                Buscar talleres disponibles
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPastBookings.map((booking) => {
                const meta =
                  BOOKING_STATUS_META[booking.status as BookingStatus] ??
                  BOOKING_STATUS_META.completed;
                return (
                  <article
                    key={booking.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#0077B6]">
                          {booking.booking_code}
                        </span>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <p className="text-sm font-bold text-[#023E8A]">
                        {booking.service_label} · {booking.workshop_name}
                      </p>
                      <p className="text-xs text-[#4A5872]">
                        {formatBookingDate(booking.scheduled_date)}{" "}
                        {formatBookingTime(booking.scheduled_time)} ·{" "}
                        {booking.bike_brand}
                        {booking.bike_model ? ` ${booking.bike_model}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="font-bold text-[#023E8A]">
                        {formatClp(booking.price_clp)}
                      </span>
                      <Link
                        href={`/mi-reserva/${booking.guest_token}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" })
                        )}
                      >
                        Ver detalle
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: Mis datos (PF1 + C6) */}
      {activeTab === "datos" && (
        <section
          id="panel-datos"
          role="tabpanel"
          aria-labelledby="tab-datos"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-10 space-y-6"
        >
          <div>
            <h2 className="text-xl font-bold text-[#023E8A]">
              Mis datos personales
            </h2>
            <p className="text-sm text-[#4A5872]">
              Los usamos para prellenar tus reservas y enviarte avisos cuando tu bicicleta esté lista.
            </p>
          </div>

          {profileState.error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900"
            >
              {profileState.error}
            </div>
          )}

          {profileState.success && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{profileState.success}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-name"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Nombre completo *
                </label>
                <input
                  id="profile-name"
                  name="full_name"
                  type="text"
                  required
                  value={profileFullName}
                  onChange={(e) => setProfileFullName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-email"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Correo electrónico
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={userEmail}
                  disabled
                  className="h-11 w-full rounded-xl border border-[#E6EFF6] bg-[#F7FBFE]/70 px-3.5 text-sm text-[#4A5872]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-phone"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Teléfono móvil (WhatsApp)
                </label>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="+56 9 1234 5678"
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-commune"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Comuna habitual
                </label>
                <select
                  id="profile-commune"
                  name="preferred_commune_slug"
                  value={profileCommune}
                  onChange={(e) => setProfileCommune(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  <option value="">Selecciona una comuna</option>
                  {COMMUNES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="profile-channel"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Canal de aviso preferido
              </label>
              <select
                id="profile-channel"
                name="preferred_notification_channel"
                value={profileChannel}
                onChange={(e) => setProfileChannel(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B] sm:max-w-xs"
              >
                <option value="email">Correo electrónico</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="both">Correo y WhatsApp</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6EFF6] pt-4">
              <Link
                href="/recuperar-clave/nueva"
                className="text-xs font-bold text-[#0077B6] hover:text-[#023E8A] underline"
              >
                Cambiar mi contraseña
              </Link>

              <Button type="submit" size="md" disabled={isProfilePending}>
                {isProfilePending ? "Guardando..." : "Guardar datos"}
              </Button>
            </div>
          </form>

          <div className="flex items-center justify-between border-t border-[#E6EFF6] pt-5">
            <p className="text-xs text-[#4A5872]">
              ¿Quieres salir de tu cuenta en este dispositivo?
            </p>
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Cerrar sesión
              </Button>
            </form>
          </div>
        </section>
      )}

      {modalOpen && (
        <BikeFormModal
          key={editingBike ? `edit-${editingBike.id}` : "new-bike"}
          bike={editingBike}
          onClose={() => {
            setModalOpen(false);
            setEditingBike(null);
          }}
        />
      )}
    </div>
  );
}
