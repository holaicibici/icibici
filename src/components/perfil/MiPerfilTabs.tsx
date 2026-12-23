"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeftRight,
  Bike,
  Calendar,
  CalendarCheck,
  Camera,
  Check,
  ClipboardList,
  Clock,
  Cog,
  Disc,
  Gauge,
  History,
  Loader2,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  Wrench,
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
import { optimizeBikePhotoImage } from "@/lib/media/bike-photo-optimizer";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { SegmentedHealthBar } from "@/components/ui/progress";
import { BikeMaintenanceDrawer } from "@/components/perfil/BikeMaintenanceDrawer";
import { evaluateBikeMaintenance } from "@/lib/maintenance/wear-engine";
import { cn } from "@/lib/utils";
import {
  archiveBikeAction,
  cancelBikeTransferAction,
  initiateBikeTransferAction,
  respondBikeTransferAction,
  restoreBikeAction,
  saveBikeAction,
} from "@/app/mi-perfil/actions";

export type PerfilTabKey = "bicicletas" | "reservas" | "historial";

export interface BikeRecord {
  id: number;
  nickname: string | null;
  brand: string;
  model: string | null;
  bike_type_slug: string;
  brake_type: string;
  drivetrain_type: string;
  photo_path: string | null;
  archived_at: string | null;
  odometer_km?: number | null;
  odometer_source?: string | null;
  odometer_updated_at?: string | null;
  usage_condition?: string | null;
  maintenance_started_at?: string | null;
  maintenance_baseline_km?: number | null;
  equipment_flags?: Record<string, unknown> | null;
  strava_gear_id?: string | null;
  created_at?: string | null;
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
  source?: string | null;
  last_serviced_km?: number | null;
  last_serviced_at?: string | null;
  action_performed?: string | null;
  recommended_timeframe?: string | null;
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

export interface PendingBikeTransferRecord {
  id: number;
  direction: "incoming" | "outgoing";
  bike_id: number;
  to_email: string;
  message: string | null;
  expires_at: string;
  created_at: string;
  sender_name: string;
  bike_nickname: string | null;
  bike_brand: string;
  bike_model: string | null;
  bike_type_slug: string;
  bike_brake_type: string;
  bike_drivetrain_type: string;
  bike_photo_path: string | null;
  completed_services_count: number;
}

export interface BikeServiceHistoryReportItem {
  component_label: string;
  status: string;
  note: string | null;
}

export interface BikeServiceHistoryRecord {
  booking_id: number;
  bike_id: number;
  service_label: string;
  scheduled_date: string;
  completed_at: string | null;
  workshop_name: string;
  workshop_commune_slug: string;
  mechanic_notes: string | null;
  is_previous_owner: boolean;
  component_reports: BikeServiceHistoryReportItem[];
}

interface MiPerfilTabsProps {
  defaultCommuneSlug?: string | null;
  bikes: BikeRecord[];
  componentStatuses: ComponentStatusRecord[];
  bookings: ProfileBookingRecord[];
  pendingTransfers?: PendingBikeTransferRecord[];
  bikeServiceHistory?: BikeServiceHistoryRecord[];
  initialTab: PerfilTabKey;
  controlledTab?: PerfilTabKey;
  hideTabBar?: boolean;
  initialMaintenanceBikeId?: number | null;
  onConsumeInitialMaintenanceBikeId?: () => void;
  onNavigateSearch?: (params: URLSearchParams) => void;
}

const TRANSFER_BLOCKING_STATUSES: ReadonlySet<string> = new Set([
  "pending_payment",
  "confirmed",
  "received",
  "ready_for_pickup",
]);

function formatShortIsoDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatBikeDisplayTitle(bike: {
  nickname: string | null;
  brand: string;
  model: string | null;
}): string {
  return bike.nickname
    ? `${bike.nickname} (${bike.brand})`
    : `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`;
}

function useAccessibleDialog(
  dialogRef: React.RefObject<HTMLDivElement | null>,
  onClose: () => void
) {
  React.useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(
      "select, input, textarea, button, [tabindex]:not([tabindex='-1'])"
    );
    firstFocusable?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          "select, input, textarea, button, a[href], [tabindex]:not([tabindex='-1'])"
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
  }, [dialogRef, onClose]);
}

export const SELECT_ACCOUNT_TAB_EVENT = "icibici:select-account-tab";

export function focusAccountTab(tab: PerfilTabKey) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<PerfilTabKey>(SELECT_ACCOUNT_TAB_EVENT, { detail: tab })
  );
  const el = document.getElementById("mi-actividad");
  el?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const TAB_DEFINITIONS: {
  key: PerfilTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "bicicletas", label: "Mis bicicletas", icon: Bike },
  { key: "reservas", label: "Mis reservas", icon: CalendarCheck },
  { key: "historial", label: "Historial", icon: History },
];

function BikePhotoThumbnail({
  photoUrl,
  alt,
  compact = false,
}: {
  photoUrl: string | null | undefined;
  alt: string;
  compact?: boolean;
}) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const showImage = Boolean(photoUrl) && failedUrl !== photoUrl;

  if (showImage && photoUrl) {
    return (
      <>
        <Image
          key={photoUrl}
          src={photoUrl}
          alt={alt}
          fill
          unoptimized
          sizes={compact ? "80px" : "(max-width: 640px) 100vw, 176px"}
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setFailedUrl(photoUrl)}
        />
        {!compact && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#023E8A]/80 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 shadow-sm backdrop-blur-xs transition-opacity group-hover:opacity-100"
          >
            <Camera className="h-3 w-3" />
            Cambiar
          </span>
        )}
      </>
    );
  }

  return (
    <span className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#EAF7FC] to-[#CAF0F8]/80 px-3 text-center">
      <Bike
        className={cn(
          "text-[#0077B6]/75 transition-transform duration-300 group-hover:scale-105",
          compact ? "h-5 w-5" : "h-9 w-9"
        )}
        aria-hidden="true"
      />
      {!compact && (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#023E8A]/80">
          <Camera className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
          Subir foto
        </span>
      )}
    </span>
  );
}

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
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const photoInputRef = React.useRef<HTMLInputElement>(null);
  const [selectedPhotoFile, setSelectedPhotoFile] = React.useState<File | null>(
    null
  );
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = React.useState(false);
  const [isOptimizingPhoto, setIsOptimizingPhoto] = React.useState(false);
  const [photoStatus, setPhotoStatus] = React.useState<{
    error?: string;
    info?: string;
  }>({});

  const dialogRef = React.useRef<HTMLDivElement>(null);

  const displayedPhotoUrl =
    previewUrl ?? (!removeExistingPhoto ? (bike?.photo_path ?? null) : null);

  React.useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useAccessibleDialog(dialogRef, onClose);

  async function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPhotoStatus({});
    setIsOptimizingPhoto(true);
    try {
      const optimized = await optimizeBikePhotoImage(file);
      const nextPreviewUrl = URL.createObjectURL(optimized.file);
      const kb = Math.max(1, Math.round(optimized.sizeBytes / 1024));
      setSelectedPhotoFile(optimized.file);
      setPreviewUrl(nextPreviewUrl);
      setRemoveExistingPhoto(false);
      setPhotoStatus({
        info: `Foto lista (${kb} KB · ${optimized.width}×${optimized.height} px).`,
      });
    } catch (err) {
      setPhotoStatus({
        error:
          err instanceof Error
            ? err.message
            : "No pudimos procesar la imagen seleccionada.",
      });
    } finally {
      setIsOptimizingPhoto(false);
    }
  }

  function handleRemovePhoto() {
    setSelectedPhotoFile(null);
    setPreviewUrl(null);
    setRemoveExistingPhoto(true);
    setPhotoStatus({
      info: bike?.photo_path
        ? "La foto se quitará al guardar los cambios."
        : undefined,
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isOptimizingPhoto || isSubmitting) return;

    setFormError(null);
    setIsSubmitting(true);
    try {
      const fd = new FormData(e.currentTarget);
      if (selectedPhotoFile) {
        fd.set("photo", selectedPhotoFile);
      } else if (removeExistingPhoto && bike?.photo_path) {
        fd.set("remove_photo", "1");
      }

      const res = await saveBikeAction({}, fd);
      if (res.error) {
        setFormError(res.error);
        return;
      }

      router.refresh();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  }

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
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#ADE8F4] bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E6EFF6] px-6 py-4 sm:px-7 sm:py-5">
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="ici-modal-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4 sm:px-7 sm:py-5">
            {formError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
              >
                {formError}
              </div>
            )}

            {bike && <input type="hidden" name="bike_id" value={String(bike.id)} />}

          {/* Foto de la bicicleta */}
          <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-3.5">
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={isOptimizingPhoto || isSubmitting}
                aria-label="Seleccionar foto de la bicicleta"
                className="group relative h-28 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-[#ADE8F4] bg-white sm:h-24 sm:w-32 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {displayedPhotoUrl ? (
                  <Image
                    key={displayedPhotoUrl}
                    src={displayedPhotoUrl}
                    alt="Vista previa de bicicleta"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[#EAF7FC]/70 text-[#023E8A]">
                    <Bike className="h-6 w-6 text-[#0077B6]" aria-hidden="true" />
                    <span className="text-[11px] font-semibold">Sin foto</span>
                  </span>
                )}
              </button>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Foto de tu bicicleta (opcional)
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={handlePhotoSelect}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isOptimizingPhoto || isSubmitting}
                    onClick={() => photoInputRef.current?.click()}
                  >
                    {isOptimizingPhoto ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isOptimizingPhoto
                      ? "Optimizando..."
                      : displayedPhotoUrl
                        ? "Cambiar foto"
                        : "Subir foto"}
                  </Button>

                  {displayedPhotoUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isOptimizingPhoto || isSubmitting}
                      onClick={handleRemovePhoto}
                      className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Quitar foto
                    </Button>
                  )}
                </div>
                <p className="text-[11px] leading-snug text-[#4A5872]">
                  JPG, PNG o WebP. Se optimiza automáticamente para verse nítida en tu tarjeta.
                </p>
                {photoStatus.error && (
                  <p className="text-[11px] font-semibold text-rose-700">
                    {photoStatus.error}
                  </p>
                )}
                {photoStatus.info && !photoStatus.error && (
                  <p className="text-[11px] font-semibold text-[#0077B6]">
                    {photoStatus.info}
                  </p>
                )}
              </div>
            </div>
          </div>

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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="bike-odometer"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Kilometraje actual (opcional)
              </label>
              <input
                id="bike-odometer"
                name="odometer_km"
                type="number"
                min={0}
                max={500000}
                step={1}
                defaultValue={
                  bike && bike.odometer_km !== null && bike.odometer_km !== undefined
                    ? String(bike.odometer_km)
                    : ""
                }
                placeholder="Ej. 0 (parte hoy)"
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B] tabular-nums"
              />
              <p className="text-[11px] text-[#4A5872]">
                Si no lo sabes, déjalo vacío y la pauta partirá desde hoy.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bike-usage-condition"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Condición de uso
              </label>
              <select
                id="bike-usage-condition"
                name="usage_condition"
                defaultValue={
                  bike?.usage_condition === "severo" ? "severo" : "normal"
                }
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
              >
                <option value="normal">Normal</option>
                <option value="severo">Severo (lluvia, barro, carga o carrera)</option>
              </select>
            </div>
          </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[#E6EFF6] bg-white px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" size="md" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="submit"
              size="md"
              disabled={isSubmitting || isOptimizingPhoto}
            >
              {isSubmitting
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

function TransferBikeModal({
  bike,
  onClose,
  onSuccess,
}: {
  bike: BikeRecord;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [recipientEmail, setRecipientEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const dialogRef = React.useRef<HTMLDivElement>(null);

  useAccessibleDialog(dialogRef, onClose);

  const bikeTitle = formatBikeDisplayTitle(bike);
  const bikeTypeLabel =
    BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
    bike.bike_type_slug;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      const res = await initiateBikeTransferAction(
        bike.id,
        recipientEmail,
        message
      );
      if (res.error) {
        setError(res.error);
        return;
      }
      onSuccess(
        res.success ||
          "Solicitud enviada. La otra persona debe aceptarla desde su cuenta."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#023E8A]/55 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-[#ADE8F4] bg-white shadow-2xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E6EFF6] px-6 py-4 sm:px-7 sm:py-5">
          <div>
            <h2
              id="transfer-modal-title"
              className="text-xl font-extrabold text-[#023E8A]"
            >
              Transferir bicicleta
            </h2>
            <p className="mt-1 text-xs text-[#4A5872]">
              Envía la ficha técnica de esta bicicleta a otro ciclista registrado en icibici.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/50 hover:text-[#023E8A] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="ici-modal-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4 sm:px-7 sm:py-5">
            <div className="flex items-center gap-3.5 rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-3">
              <span className="group relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#CAF0F8]/70">
                <BikePhotoThumbnail
                  photoUrl={bike.photo_path}
                  alt={bikeTitle}
                  compact
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#023E8A]">
                  {bikeTitle}
                </p>
                <p className="text-xs text-[#4A5872]">
                  {bikeTypeLabel}
                  {bike.model ? ` · ${bike.model}` : ""}
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
              >
                {error}
              </div>
            )}
          <div className="space-y-1.5">
            <label
              htmlFor="transfer-recipient-email"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Correo del ciclista destinatario *
            </label>
            <input
              id="transfer-recipient-email"
              type="email"
              required
              autoComplete="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="ejemplo@correo.com"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
            />
            <p className="text-[11px] text-[#4A5872]">
              Debe ser una cuenta de ciclista activa ya inscrita en icibici.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="transfer-message"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Mensaje opcional
            </label>
            <textarea
              id="transfer-message"
              rows={2}
              maxLength={300}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ej. Te traspaso la bici con su mantención reciente."
              className="w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-2.5 text-sm text-[#0B132B]"
            />
          </div>

          <div className="rounded-2xl border border-[#ADE8F4] bg-[#EAF7FC]/60 p-3.5 text-xs leading-relaxed text-[#023E8A] space-y-1">
            <p className="font-bold">¿Qué sucede al transferir?</p>
            <ul className="list-disc space-y-0.5 pl-4 text-[#4A5872]">
              <li>
                Se transfiere la bicicleta, sus componentes y su hoja de vida técnica (mantenciones completadas y diagnósticos).
              </li>
              <li>
                No se comparten tus datos personales, precios pagados ni códigos QR.
              </li>
              <li>
                Cuando acepte, la bici saldrá de tu cuenta (tus boletas/reservas antiguas siguen en tu Historial). La solicitud vence en 7 días.
              </li>
            </ul>
          </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-[#E6EFF6] bg-white px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" size="md" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" size="md" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Enviando...
                </>
              ) : (
                <>
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  Enviar transferencia
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MiPerfilTabs({
  defaultCommuneSlug,
  bikes,
  componentStatuses,
  bookings,
  pendingTransfers = [],
  bikeServiceHistory = [],
  initialTab,
  controlledTab,
  hideTabBar = false,
  initialMaintenanceBikeId = null,
  onConsumeInitialMaintenanceBikeId,
  onNavigateSearch,
}: MiPerfilTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<PerfilTabKey>(initialTab);
  const currentTab = controlledTab ?? activeTab;
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingBike, setEditingBike] = React.useState<BikeRecord | null>(null);
  const [transferringBike, setTransferringBike] =
    React.useState<BikeRecord | null>(null);
  const [maintenanceBikeId, setMaintenanceBikeId] = React.useState<number | null>(
    null
  );
  const [showArchived, setShowArchived] = React.useState(false);
  const [lastArchivedBike, setLastArchivedBike] = React.useState<{
    id: number;
    label: string;
  } | null>(null);
  const [transferFeedback, setTransferFeedback] = React.useState<{
    error?: string;
    success?: string;
  } | null>(null);
  const [busyTransferId, setBusyTransferId] = React.useState<number | null>(
    null
  );
  const [historyBikeFilter, setHistoryBikeFilter] = React.useState<string>("all");

  const activeMaintenanceBikeId =
    initialMaintenanceBikeId ?? maintenanceBikeId;
  const activeMaintenanceBike = React.useMemo(
    () =>
      activeMaintenanceBikeId !== null
        ? bikes.find((b) => b.id === activeMaintenanceBikeId) ?? null
        : null,
    [activeMaintenanceBikeId, bikes]
  );

  const activeBikes = bikes.filter((b) => !b.archived_at);
  const archivedBikes = bikes.filter((b) => Boolean(b.archived_at));
  const ownedBikeIds = React.useMemo(
    () => new Set(bikes.map((b) => b.id)),
    [bikes]
  );
  const incomingTransfers = React.useMemo(
    () => pendingTransfers.filter((t) => t.direction === "incoming"),
    [pendingTransfers]
  );
  const outgoingTransfersByBikeId = React.useMemo(() => {
    const map = new Map<number, PendingBikeTransferRecord>();
    for (const t of pendingTransfers) {
      if (t.direction === "outgoing") {
        map.set(t.bike_id, t);
      }
    }
    return map;
  }, [pendingTransfers]);
  const blockingBikeIds = React.useMemo(() => {
    const set = new Set<number>();
    for (const booking of bookings) {
      if (
        booking.bike_id !== null &&
        TRANSFER_BLOCKING_STATUSES.has(booking.status)
      ) {
        set.add(booking.bike_id);
      }
    }
    return set;
  }, [bookings]);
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
  const defaultCommune = defaultCommuneSlug || "providencia";

  const switchTab = React.useCallback(
    (nextTab: PerfilTabKey) => {
      setActiveTab(nextTab);
      router.replace(`/mi-cuenta?tab=${nextTab}`, { scroll: false });
    },
    [router]
  );

  React.useEffect(() => {
    function handleSelectTab(e: Event) {
      const custom = e as CustomEvent<PerfilTabKey>;
      if (custom.detail) {
        switchTab(custom.detail);
      }
    }

    window.addEventListener(SELECT_ACCOUNT_TAB_EVENT, handleSelectTab);
    return () => {
      window.removeEventListener(SELECT_ACCOUNT_TAB_EVENT, handleSelectTab);
    };
  }, [switchTab]);

  async function handleArchive(bike: BikeRecord) {
    const label = bike.nickname || `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`;
    setTransferFeedback(null);
    const res = await archiveBikeAction(bike.id);
    if (res.error) {
      setTransferFeedback({ error: res.error });
      return;
    }
    setLastArchivedBike({ id: bike.id, label });
    router.refresh();
  }

  async function handleRespondTransfer(transferId: number, accept: boolean) {
    if (busyTransferId !== null) return;
    setTransferFeedback(null);
    setBusyTransferId(transferId);
    try {
      const res = await respondBikeTransferAction(transferId, accept);
      if (res.error) {
        setTransferFeedback({ error: res.error });
        router.refresh();
        return;
      }
      setTransferFeedback({ success: res.success });
      router.refresh();
    } finally {
      setBusyTransferId(null);
    }
  }

  async function handleCancelTransfer(transferId: number) {
    if (busyTransferId !== null) return;
    setTransferFeedback(null);
    setBusyTransferId(transferId);
    try {
      const res = await cancelBikeTransferAction(transferId);
      if (res.error) {
        setTransferFeedback({ error: res.error });
        return;
      }
      setTransferFeedback({ success: res.success });
      router.refresh();
    } finally {
      setBusyTransferId(null);
    }
  }

  async function handleRestore(bikeId: number) {
    const res = await restoreBikeAction(bikeId);
    if (!res.error) {
      setLastArchivedBike(null);
      router.refresh();
    }
  }

  return (
    <section
      id="mi-actividad"
      aria-label="Actividad de tu cuenta"
      className="scroll-mt-24 space-y-6"
    >
      {!hideTabBar && (
        <div
          role="tablist"
          aria-label="Secciones de mi cuenta"
          className="flex flex-wrap gap-2 rounded-2xl border border-[#ADE8F4] bg-white p-1.5 shadow-[0_6px_24px_rgba(2,62,138,0.04)]"
        >
          {TAB_DEFINITIONS.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.key;
            const countLabel =
              tab.key === "bicicletas"
                ? ` (${activeBikes.length})`
                : tab.key === "reservas" && activeBookings.length > 0
                  ? ` (${activeBookings.length})`
                  : tab.key === "historial" && pastBookings.length > 0
                    ? ` (${pastBookings.length})`
                    : "";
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
                  "inline-flex min-h-[44px] flex-1 min-w-[140px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors duration-200 cursor-pointer",
                  isActive
                    ? "bg-[#023E8A] text-white shadow-sm"
                    : "text-[#4A5872] hover:bg-[#CAF0F8]/50 hover:text-[#023E8A]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {tab.label}
                  {countLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* TAB 1: Mis reservas (PF3) */}
      {currentTab === "reservas" && (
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
      {currentTab === "bicicletas" && (
        <section
          id="panel-bicicletas"
          role="tabpanel"
          aria-labelledby="tab-bicicletas"
          className="space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
                Mis bicicletas ({activeBikes.length})
              </h2>
              <p className="text-sm text-[#4A5872]">
                Controla el desgaste de cada pieza según kilometraje, tiempo y revisiones de taller.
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

          {transferFeedback?.error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900"
            >
              <span>{transferFeedback.error}</span>
              <button
                type="button"
                onClick={() => setTransferFeedback(null)}
                aria-label="Cerrar aviso"
                className="text-xs font-bold underline cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {transferFeedback?.success && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
            >
              <span>{transferFeedback.success}</span>
              <button
                type="button"
                onClick={() => setTransferFeedback(null)}
                aria-label="Cerrar aviso"
                className="text-xs font-bold underline cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          {incomingTransfers.length > 0 && (
            <div className="space-y-3" aria-label="Solicitudes de transferencia recibidas">
              {incomingTransfers.map((transfer) => {
                const transferBikeTitle = formatBikeDisplayTitle({
                  nickname: transfer.bike_nickname,
                  brand: transfer.bike_brand,
                  model: transfer.bike_model,
                });
                const transferBikeType =
                  BIKE_TYPES.find((t) => t.slug === transfer.bike_type_slug)
                    ?.label ?? transfer.bike_type_slug;
                const isBusy = busyTransferId === transfer.id;
                const servicesText =
                  transfer.completed_services_count === 1
                    ? "1 mantención completada en hoja de vida"
                    : `${transfer.completed_services_count} mantenciones completadas en hoja de vida`;

                return (
                  <article
                    key={transfer.id}
                    className="flex flex-col justify-between gap-5 rounded-3xl border-2 border-[#0077B6]/40 bg-gradient-to-br from-[#EAF7FC] to-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.08)] sm:p-6 lg:flex-row lg:items-center"
                  >
                    <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-start">
                      <span className="group relative h-32 w-full shrink-0 overflow-hidden rounded-2xl border border-[#ADE8F4] bg-white sm:h-28 sm:w-36">
                        <BikePhotoThumbnail
                          photoUrl={transfer.bike_photo_path}
                          alt={transferBikeTitle}
                          compact
                        />
                      </span>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="ice">Transferencia recibida</Badge>
                          <span className="text-xs font-semibold text-[#0077B6]">
                            Vence el {formatShortIsoDate(transfer.expires_at)}
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold text-[#023E8A]">
                          {transferBikeTitle}
                        </h3>
                        <p className="text-xs text-[#4A5872]">
                          Enviada por{" "}
                          <strong className="text-[#0B132B]">
                            {transfer.sender_name}
                          </strong>{" "}
                          · {transferBikeType} ·{" "}
                          {BRAKE_LABELS[transfer.bike_brake_type] ??
                            transfer.bike_brake_type}{" "}
                          ·{" "}
                          {DRIVETRAIN_LABELS[transfer.bike_drivetrain_type] ??
                            transfer.bike_drivetrain_type}
                        </p>
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#023E8A]">
                          <Wrench
                            className="h-3.5 w-3.5 text-[#0077B6]"
                            aria-hidden="true"
                          />
                          {servicesText}
                        </p>
                        {transfer.message && (
                          <p className="rounded-xl border border-[#ADE8F4] bg-white/90 px-3 py-2 text-xs italic text-[#0B132B]">
                            &ldquo;{transfer.message}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 border-t border-[#ADE8F4]/70 pt-4 lg:w-56 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        disabled={busyTransferId !== null}
                        onClick={() => handleRespondTransfer(transfer.id, true)}
                        className="flex-1 lg:w-full"
                      >
                        {isBusy ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        )}
                        Aceptar bicicleta
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        disabled={busyTransferId !== null}
                        onClick={() => handleRespondTransfer(transfer.id, false)}
                        className="flex-1 lg:w-full"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        Rechazar
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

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
            <div className="space-y-4">
              {activeBikes.map((bike) => {
                const bikeTypeLabel =
                  BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
                  bike.bike_type_slug;
                const statuses = componentStatuses.filter((s) => s.bike_id === bike.id);
                const report = evaluateBikeMaintenance(bike, statuses);
                const bikeTitle = formatBikeDisplayTitle(bike);
                const outgoingTransfer = outgoingTransfersByBikeId.get(bike.id);
                const isTransferPending = Boolean(outgoingTransfer);
                const hasBlockingBooking = blockingBikeIds.has(bike.id);

                return (
                  <article
                    key={bike.id}
                    className={cn(
                      "flex flex-col gap-5 overflow-hidden rounded-3xl bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.06)] transition-shadow hover:shadow-[0_12px_32px_rgba(2,62,138,0.1)] sm:p-6",
                      isTransferPending && "border border-amber-300"
                    )}
                  >
                    <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                      <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-start">
                        <button
                          type="button"
                          disabled={isTransferPending}
                          onClick={() => {
                            setEditingBike(bike);
                            setModalOpen(true);
                          }}
                          aria-label={
                            isTransferPending
                              ? `Foto de ${bikeTitle}`
                              : bike.photo_path
                                ? `Cambiar foto de ${bikeTitle}`
                                : `Subir foto para ${bikeTitle}`
                          }
                          className={cn(
                            "group relative h-44 w-full shrink-0 overflow-hidden rounded-2xl bg-[#CAF0F8]/70 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6] sm:h-36 sm:w-44",
                            isTransferPending
                              ? "cursor-default opacity-85"
                              : "cursor-pointer"
                          )}
                        >
                          <BikePhotoThumbnail
                            photoUrl={bike.photo_path}
                            alt={bikeTitle}
                            compact={isTransferPending}
                          />
                        </button>

                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="text-2xl font-extrabold tracking-tight text-[#023E8A]">
                              {bikeTitle}
                            </h3>
                            {isTransferPending && (
                              <Badge variant="warning">
                                Transferencia pendiente
                              </Badge>
                            )}
                            {report.summary.dangerCount > 0 ? (
                              <Badge variant="danger">
                                {report.summary.dangerCount} por cambiar
                              </Badge>
                            ) : report.summary.warningCount > 0 ? (
                              <Badge variant="warning">
                                {report.summary.warningCount} por revisar
                              </Badge>
                            ) : (
                              <Badge variant="success">Pauta al día</Badge>
                            )}
                          </div>

                          <p className="text-sm text-[#4A5872]">
                            {bike.model
                              ? `Modelo ${bike.model}`
                              : "Modelo por confirmar en taller"}
                          </p>

                          {outgoingTransfer && (
                            <p className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                              <ShieldAlert
                                className="h-3.5 w-3.5 shrink-0 text-amber-700"
                                aria-hidden="true"
                              />
                              <span>
                                Enviada a <strong>{outgoingTransfer.to_email}</strong> · vence el{" "}
                                {formatShortIsoDate(outgoingTransfer.expires_at)}
                              </span>
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-1 text-xs text-[#4A5872]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#0B132B]">
                              <Bike
                                className="h-3.5 w-3.5 text-[#0077B6]"
                                aria-hidden="true"
                              />
                              {bikeTypeLabel}
                            </span>

                            <span aria-hidden="true" className="text-[#ADE8F4]">
                              ·
                            </span>

                            <span className="inline-flex items-center gap-1 font-medium text-[#0B132B]">
                              <Disc
                                className="h-3.5 w-3.5 text-[#0077B6]"
                                aria-hidden="true"
                              />
                              Frenos:{" "}
                              {BRAKE_LABELS[bike.brake_type] ?? bike.brake_type}
                            </span>

                            <span aria-hidden="true" className="text-[#ADE8F4]">
                              ·
                            </span>

                            <span className="inline-flex items-center gap-1 font-medium text-[#0B132B]">
                              <Cog
                                className="h-3.5 w-3.5 text-[#0077B6]"
                                aria-hidden="true"
                              />
                              Transmisión:{" "}
                              {DRIVETRAIN_LABELS[bike.drivetrain_type] ??
                                bike.drivetrain_type}
                            </span>

                            <span aria-hidden="true" className="text-[#ADE8F4]">
                              ·
                            </span>

                            <span className="inline-flex items-center gap-1 font-medium text-[#0B132B] tabular-nums">
                              <Gauge
                                className="h-3.5 w-3.5 text-[#0077B6]"
                                aria-hidden="true"
                              />
                              {report.odometerKm.toLocaleString("es-CL")} km ·{" "}
                              {report.usageCondition === "severo"
                                ? "Uso severo"
                                : "Uso normal"}
                            </span>
                          </div>

                          <div className="mt-2.5 space-y-1.5">
                            <SegmentedHealthBar
                              okCount={report.summary.okCount}
                              warningCount={report.summary.warningCount}
                              dangerCount={report.summary.dangerCount}
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4A5872]">
                              <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
                                {report.summary.dangerCount > 0 && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-rose-800">
                                    <span
                                      aria-hidden="true"
                                      className="h-2 w-2 rounded-full bg-rose-600"
                                    />
                                    {report.summary.dangerCount} urgente
                                    {report.summary.dangerCount > 1 ? "s" : ""}
                                  </span>
                                )}
                                {report.summary.warningCount > 0 && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-900">
                                    <span
                                      aria-hidden="true"
                                      className="h-2 w-2 rounded-full bg-amber-500"
                                    />
                                    {report.summary.warningCount} revisar
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-full bg-emerald-500"
                                  />
                                  {report.summary.okCount} al día
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-2">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => setMaintenanceBikeId(bike.id)}
                              className="gap-1.5 bg-[#3350d3] font-bold hover:bg-[#2942b8]"
                            >
                              <ClipboardList
                                className="h-3.5 w-3.5 text-white"
                                aria-hidden="true"
                              />
                              Ver pauta de mantención
                            </Button>

                            <span
                              aria-hidden="true"
                              className="mx-1 hidden h-4 w-px bg-[#DDECF5] sm:inline-block"
                            />

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isTransferPending}
                              onClick={() => {
                                setEditingBike(bike);
                                setModalOpen(true);
                              }}
                              className="px-2.5 text-[#4A5872] hover:bg-[#CAF0F8]/40 hover:text-[#023E8A]"
                            >
                              <Pencil
                                className="h-3.5 w-3.5 text-[#0077B6]"
                                aria-hidden="true"
                              />
                              Editar
                            </Button>

                            {outgoingTransfer ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={busyTransferId === outgoingTransfer.id}
                                onClick={() =>
                                  handleCancelTransfer(outgoingTransfer.id)
                                }
                                className="border-amber-300 bg-amber-50/60 text-amber-900 hover:bg-amber-100/70"
                              >
                                {busyTransferId === outgoingTransfer.id ? (
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                Cancelar transferencia
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={hasBlockingBooking}
                                title={
                                  hasBlockingBooking
                                    ? "Completa o cancela la reserva activa antes de transferir"
                                    : undefined
                                }
                                onClick={() => {
                                  setTransferFeedback(null);
                                  setTransferringBike(bike);
                                }}
                                className="px-2.5 text-[#4A5872] hover:bg-[#CAF0F8]/40 hover:text-[#023E8A]"
                              >
                                <ArrowLeftRight
                                  className="h-3.5 w-3.5 text-[#0077B6]"
                                  aria-hidden="true"
                                />
                                Transferir
                              </Button>
                            )}

                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isTransferPending}
                              onClick={() => handleArchive(bike)}
                              className="px-2.5 text-[#4A5872] hover:bg-[#F1F5F9] hover:text-[#023E8A]"
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              Archivar
                            </Button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2.5 border-t border-[#E6EFF6] pt-4 sm:flex-row sm:items-center sm:justify-between lg:w-52 lg:shrink-0 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                        {isTransferPending ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="md"
                            disabled
                            className="w-full"
                          >
                            Transferencia pendiente
                          </Button>
                        ) : onNavigateSearch ? (
                          <button
                            type="button"
                            onClick={() => {
                              const sp = new URLSearchParams();
                              sp.set("servicio", "mantencion-general");
                              sp.set("tipo", bike.bike_type_slug);
                              sp.set("comuna", defaultCommune);
                              sp.set("bici", String(bike.id));
                              if (
                                report.summary.dangerCount +
                                  report.summary.warningCount >
                                0
                              ) {
                                sp.set("pauta", "1");
                              }
                              onNavigateSearch(sp);
                            }}
                            className={cn(
                              buttonVariants({ variant: "primary", size: "md" }),
                              "w-full cursor-pointer"
                            )}
                          >
                            Agendar mantención
                          </button>
                        ) : (
                          <Link
                            href={`/buscar?tipo=${bike.bike_type_slug}&comuna=${defaultCommune}&bici=${bike.id}${
                              report.summary.dangerCount +
                                report.summary.warningCount >
                              0
                                ? "&pauta=1"
                                : ""
                            }`}
                            className={cn(
                              buttonVariants({ variant: "primary", size: "md" }),
                              "w-full"
                            )}
                          >
                            Agendar mantención
                          </Link>
                        )}
                      </div>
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
                      <div className="flex items-center gap-3">
                        <span className="group relative h-11 w-14 shrink-0 overflow-hidden rounded-xl bg-[#CAF0F8]/70">
                          <BikePhotoThumbnail
                            photoUrl={bike.photo_path}
                            alt={bike.nickname || bike.brand}
                            compact
                          />
                        </span>
                        <span className="text-[#4A5872]">
                          <strong className="text-[#023E8A]">
                            {bike.brand}
                            {bike.model ? ` ${bike.model}` : ""}
                          </strong>{" "}
                          ·{" "}
                          {BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
                            bike.bike_type_slug}
                        </span>
                      </div>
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
      {currentTab === "historial" && (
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
                        {booking.bike_id !== null &&
                          !ownedBikeIds.has(booking.bike_id) && (
                            <Badge variant="outline">Bici transferida</Badge>
                          )}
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

      {transferringBike && (
        <TransferBikeModal
          key={`transfer-${transferringBike.id}`}
          bike={transferringBike}
          onClose={() => setTransferringBike(null)}
          onSuccess={(successMsg) => {
            setTransferFeedback({ success: successMsg });
            setTransferringBike(null);
            router.refresh();
          }}
        />
      )}

      <BikeMaintenanceDrawer
        bike={activeMaintenanceBike}
        componentStatuses={
          activeMaintenanceBike
            ? componentStatuses.filter(
                (s) => s.bike_id === activeMaintenanceBike.id
              )
            : []
        }
        bikeServiceHistory={
          activeMaintenanceBike
            ? bikeServiceHistory.filter(
                (h) => h.bike_id === activeMaintenanceBike.id
              )
            : []
        }
        defaultCommuneSlug={defaultCommune}
        isTransferPending={
          activeMaintenanceBike
            ? outgoingTransfersByBikeId.has(activeMaintenanceBike.id)
            : false
        }
        open={Boolean(activeMaintenanceBike)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setMaintenanceBikeId(null);
            onConsumeInitialMaintenanceBikeId?.();
          }
        }}
        onNavigateSearch={onNavigateSearch}
      />
    </section>
  );
}
