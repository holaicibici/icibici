"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarX2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Link2Off,
  Pencil,
  QrCode,
  X,
} from "lucide-react";
import type { ProfileDrawerUser } from "@/components/perfil/ProfileDrawer";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  WorkshopAppFrame,
  type WorkshopViewKey,
} from "@/components/talleres/WorkshopAppFrame";
import { WorkshopBookingsWorkspace } from "@/components/talleres/WorkshopBookingsWorkspace";
import { WorkshopServicesManager } from "@/components/talleres/WorkshopServicesManager";
import type {
  BookingReportItemRow,
  WorkshopBikeContext,
  WorkshopBookingRow,
} from "@/components/talleres/WorkshopWorkOrderDrawer";
import { COMMUNES } from "@/lib/catalog";
import {
  ACTIVE_BOOKING_STATUSES,
  formatBookingDate,
} from "@/lib/bookings";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  confirmPickupQrAction,
  disconnectWorkshopMpAction,
  resubmitRejectedWorkshopAction,
  toggleBlockedDateAction,
  toggleScheduleSlotAction,
  updateWorkshopAgendaSettingsAction,
  updateWorkshopOpeningHoursAction,
} from "@/app/talleres/actions";
import {
  ORDERED_DAYS,
  type DayKey,
  type WeeklyOpeningHours,
} from "@/lib/opening-hours";

export interface WorkshopDashboardProps {
  user: ProfileDrawerUser;
  workshop: {
    id: number;
    slug: string;
    name: string;
    commune_slug: string;
    address: string;
    phone: string | null;
    description: string | null;
    status: string;
    rejection_reason: string | null;
    rating_avg: number;
    review_count: number;
    min_advance_hours: number;
    max_daily_bikes: number;
    commission_rate_pct: number;
    opening_hours: WeeklyOpeningHours;
    mp_connected: boolean;
    mp_account_id: string | null;
    mp_connected_at: string | null;
    mp_live_mode: boolean;
  };
  bookings: WorkshopBookingRow[];
  bookingReports: BookingReportItemRow[];
  bikeContext: WorkshopBikeContext;
  services: {
    service_slug: string;
    price_clp: number;
    estimated_delivery: string;
    includes_description: string;
    active: boolean;
    is_custom: boolean;
    custom_label: string | null;
    custom_category: string | null;
  }[];
  schedules: {
    day_of_week: number;
    slot_time: string;
    capacity: number;
    active: boolean;
  }[];
  blockedDates: {
    id: number;
    blocked_date: string;
    reason: string | null;
  }[];
  mpOAuthConfigured?: boolean;
  initialTab?: string;
  mpConnectedParam?: boolean;
  mpErrorParam?: string;
}

const WEEKDAYS = [
  { dow: 1, label: "Lunes" },
  { dow: 2, label: "Martes" },
  { dow: 3, label: "Miércoles" },
  { dow: 4, label: "Jueves" },
  { dow: 5, label: "Viernes" },
  { dow: 6, label: "Sábado" },
  { dow: 0, label: "Domingo" },
];

const DEFAULT_SLOT_TIMES = ["09:30", "11:30", "15:00", "17:00"];

function subscribeDesktopMedia(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopMediaSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopMediaServerSnapshot() {
  return true;
}

interface ResubmitWorkshopDrawerBodyProps {
  workshop: WorkshopDashboardProps["workshop"];
  onFeedback: (fb: { error?: string; success?: string }) => void;
  onSuccess: () => void;
  onClose: () => void;
}

function ResubmitWorkshopDrawerBody({
  workshop,
  onFeedback,
  onSuccess,
  onClose,
}: ResubmitWorkshopDrawerBodyProps) {
  const [name, setName] = React.useState(workshop.name);
  const [communeSlug, setCommuneSlug] = React.useState(workshop.commune_slug);
  const [address, setAddress] = React.useState(workshop.address);
  const [phone, setPhone] = React.useState(workshop.phone ?? "");
  const [description, setDescription] = React.useState(
    workshop.description ?? ""
  );
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError(null);
    startTransition(async () => {
      const res = await resubmitRejectedWorkshopAction({
        workshopId: workshop.id,
        name,
        communeSlug,
        address,
        phone,
        description,
      });
      if (res.error) {
        setLocalError(res.error);
        return;
      }
      onFeedback(res);
      onSuccess();
      onClose();
    });
  }

  return (
    <>
      <DrawerHeader className="flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <DrawerTitle>Corregir y reenviar postulación</DrawerTitle>
          <DrawerDescription>
            Ajusta los datos observados y vuelve a enviar tu taller a revisión.
          </DrawerDescription>
        </div>
        <DrawerClose
          aria-label="Cerrar formulario"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FBFE] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/70 hover:text-[#023E8A] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DrawerClose>
      </DrawerHeader>

      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col overflow-y-auto px-5 py-5 space-y-4 sm:px-6"
      >
        {workshop.rejection_reason && (
          <div className="rounded-2xl bg-rose-50 px-4 py-3 text-xs text-rose-900">
            <strong>Observación del equipo icibici:</strong>{" "}
            {workshop.rejection_reason}
          </div>
        )}

        {localError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900"
          >
            {localError}
          </div>
        )}

        <label className="block space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
            Nombre del taller *
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
            Comuna *
          </span>
          <select
            value={communeSlug}
            onChange={(e) => setCommuneSlug(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
          >
            {COMMUNES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
            Dirección *
          </span>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
            Teléfono / WhatsApp *
          </span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
            Descripción del taller
          </span>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe tu especialidad, experiencia y qué incluye tu atención..."
            className="w-full resize-none rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 py-2.5 text-sm text-[#0B132B]"
          />
        </label>

        <div className="mt-auto flex flex-wrap gap-2 border-t border-[#E6EFF6] pt-4">
          <Button type="submit" size="md" disabled={isPending} className="min-h-10">
            {isPending ? "Reenviando..." : "Reenviar a revisión"}
          </Button>
          <Button
            type="button"
            size="md"
            variant="ghost"
            disabled={isPending}
            onClick={onClose}
            className="min-h-10"
          >
            Cancelar
          </Button>
        </div>
      </form>
    </>
  );
}

export function WorkshopDashboardClient({
  user,
  workshop,
  bookings,
  bookingReports,
  bikeContext,
  services,
  schedules,
  blockedDates,
  mpOAuthConfigured = false,
  initialTab,
  mpConnectedParam = false,
  mpErrorParam,
}: WorkshopDashboardProps) {
  const router = useRouter();
  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopMediaSnapshot,
    getDesktopMediaServerSnapshot
  );
  const [resubmitDrawerOpen, setResubmitDrawerOpen] = React.useState(false);
  const [sessionUser, setSessionUser] = React.useState<ProfileDrawerUser>(user);
  const [activeTab, setActiveTab] = React.useState<WorkshopViewKey>(() => {
    if (
      initialTab === "reservas" ||
      initialTab === "retiro-qr" ||
      initialTab === "agenda" ||
      initialTab === "servicios" ||
      initialTab === "pagos"
    ) {
      return initialTab;
    }
    return "reservas";
  });
  const switchTab = React.useCallback((nextTab: WorkshopViewKey) => {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const targetUrl =
        nextTab === "reservas" ? "/talleres" : `/talleres?tab=${nextTab}`;
      window.history.replaceState(null, "", targetUrl);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);
  const [feedback, setFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = React.useTransition();

  // T9 QR input
  const [qrInput, setQrInput] = React.useState("");

  // T6 Agenda settings
  const [minAdvanceHours, setMinAdvanceHours] = React.useState(
    String(workshop.min_advance_hours)
  );
  const [maxDailyBikes, setMaxDailyBikes] = React.useState(
    String(workshop.max_daily_bikes)
  );
  const [blockDateInput, setBlockDateInput] = React.useState("");
  const [blockReasonInput, setBlockReasonInput] = React.useState("");
  const [openingHoursDraft, setOpeningHoursDraft] =
    React.useState<WeeklyOpeningHours>(() => workshop.opening_hours);

  function handleConfirmQr(codeOverride?: string) {
    setFeedback({});
    const codeToUse = codeOverride ?? qrInput;
    startTransition(async () => {
      const res = await confirmPickupQrAction({
        workshopId: workshop.id,
        qrCode: codeToUse,
      });
      setFeedback(res);
      if (res.success) {
        setQrInput("");
        router.refresh();
      }
    });
  }

  function handleSaveAgendaSettings(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await updateWorkshopAgendaSettingsAction({
        workshopId: workshop.id,
        minAdvanceHours: Number(minAdvanceHours),
        maxDailyBikes: Number(maxDailyBikes),
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleSaveOpeningHours(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await updateWorkshopOpeningHoursAction({
        workshopId: workshop.id,
        openingHours: openingHoursDraft,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleToggleOpeningDay(dayKey: DayKey) {
    setOpeningHoursDraft((prev) => ({
      ...prev,
      [dayKey]: prev[dayKey] ? null : { open: "09:30", close: "19:00" },
    }));
  }

  function handleChangeOpeningTime(
    dayKey: DayKey,
    field: "open" | "close",
    value: string
  ) {
    setOpeningHoursDraft((prev) => {
      const current = prev[dayKey] ?? { open: "09:30", close: "19:00" };
      return {
        ...prev,
        [dayKey]: {
          ...current,
          [field]: value,
        },
      };
    });
  }

  function handleToggleSlot(dayOfWeek: number, slotTime: string, active: boolean) {
    setFeedback({});
    startTransition(async () => {
      const res = await toggleScheduleSlotAction({
        workshopId: workshop.id,
        dayOfWeek,
        slotTime,
        active,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  function handleAddBlockedDate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await toggleBlockedDateAction({
        workshopId: workshop.id,
        blockedDate: blockDateInput,
        reason: blockReasonInput,
        remove: false,
      });
      setFeedback(res);
      if (res.success) {
        setBlockDateInput("");
        setBlockReasonInput("");
        router.refresh();
      }
    });
  }

  function handleRemoveBlockedDate(blockedDate: string) {
    setFeedback({});
    startTransition(async () => {
      const res = await toggleBlockedDateAction({
        workshopId: workshop.id,
        blockedDate,
        remove: true,
      });
      setFeedback(res);
      if (res.success) router.refresh();
    });
  }

  const activeBookings = bookings.filter((b) => ACTIVE_BOOKING_STATUSES.has(b.status));
  const readyForPickupBookings = bookings.filter(
    (b) => b.status === "ready_for_pickup"
  );
  const activeServicesCount = services.filter((s) => s.active).length;
  const communeLabel =
    COMMUNES.find((c) => c.slug === workshop.commune_slug)?.label ??
    workshop.commune_slug;

  return (
    <WorkshopAppFrame
      activeView={activeTab}
      user={sessionUser}
      counts={{
        activeBookings: activeBookings.length,
        readyForPickup: readyForPickupBookings.length,
        activeServices: activeServicesCount,
        mpConnected: workshop.mp_connected,
      }}
      onSelectView={switchTab}
      onProfileUpdated={(patch) => {
        setSessionUser((prev) => ({
          ...prev,
          ...patch,
        }));
      }}
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
            {workshop.name}
          </h1>
          <p className="text-sm text-[#4A5872] sm:text-base">
            {workshop.address} · {communeLabel}
            {workshop.review_count > 0 && ` · ★ ${workshop.rating_avg.toFixed(1)} (${workshop.review_count})`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge
            variant={
              workshop.status === "approved"
                ? "success"
                : workshop.status === "pending"
                  ? "warning"
                  : "danger"
            }
            className="px-3 py-1 text-xs"
          >
            {workshop.status === "approved"
              ? "Publicado y activo"
              : workshop.status === "pending"
                ? "Pendiente de aprobación"
                : "Rechazado / Suspendido"}
          </Badge>
        </div>
      </div>

      {workshop.status === "pending" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Tu taller está en revisión por el equipo de icibici. Mientras tanto puedes ajustar tus horarios, cupos y tarifas.
        </div>
      )}

      {workshop.status === "rejected" && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 sm:flex-row sm:items-center">
          <div>
            <p className="font-bold">Inscripción rechazada</p>
            <p className="text-xs text-rose-800">
              {workshop.rejection_reason
                ? `Motivo indicado: ${workshop.rejection_reason}`
                : "Revisa los datos de tu taller y vuelve a enviarlo a revisión."}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setResubmitDrawerOpen(true)}
            className="min-h-10 shrink-0"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Corregir y reenviar a revisión
          </Button>
        </div>
      )}

      {feedback.error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{feedback.error}</span>
        </div>
      )}

      {feedback.success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback.success}</span>
        </div>
      )}

      {mpConnectedParam && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>
            ¡Cuenta de Mercado Pago vinculada correctamente! Ya puedes recibir pagos con Split directo.
          </span>
        </div>
      )}

      {mpErrorParam && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            {mpErrorParam === "not_configured"
              ? "Faltan credenciales de Mercado Pago (MERCADOPAGO_CLIENT_ID / CLIENT_SECRET / SUPABASE_SECRET_KEY) en el entorno."
              : `No pudimos completar la vinculación con Mercado Pago (${mpErrorParam}).`}
          </span>
        </div>
      )}

      {/* TAB 1: Reservas (Agenda operativa + Calendario + Historial + Orden de Trabajo) */}
      {activeTab === "reservas" && (
        <section aria-label="Reservas del taller">
          <WorkshopBookingsWorkspace
            workshopName={workshop.name}
            maxDailyBikes={workshop.max_daily_bikes}
            bookings={bookings}
            schedules={schedules}
            blockedDates={blockedDates}
            bookingReports={bookingReports}
            bikeContext={bikeContext}
            onGoToPickupQr={(qrCode) => {
              setQrInput(qrCode);
              switchTab("retiro-qr");
            }}
            onFeedback={setFeedback}
          />
        </section>
      )}

      {/* TAB 2: Confirmar retiro QR (T9) */}
      {activeTab === "retiro-qr" && (
        <section
          aria-label="Confirmar retiro por QR"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-6"
        >
          <div className="max-w-xl space-y-2">
            <h2 className="text-xl font-bold text-[#023E8A]">
              Confirmar entrega con código QR
            </h2>
            <p className="text-sm text-[#4A5872]">
              Escanea o escribe el código de retiro presentado por el ciclista (ej.{" "}
              <code className="font-mono font-bold text-[#023E8A]">
                IB-XXXXXX-RETIRO
              </code>
              ). Al validar, se registra la entrega, se publica la pauta de desgaste en su perfil y se habilita su evaluación.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleConfirmQr();
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end max-w-xl"
          >
            <div className="flex-1 space-y-1.5">
              <label
                htmlFor="qr-code-input"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Código QR de retiro
              </label>
              <input
                id="qr-code-input"
                type="text"
                required
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="IB-XXXXXX-RETIRO"
                className="h-12 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-4 font-mono text-sm font-bold uppercase text-[#023E8A]"
              />
            </div>

            <Button type="submit" size="lg" disabled={isPending}>
              <QrCode className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Validando..." : "Validar retiro"}
            </Button>
          </form>

          {readyForPickupBookings.length > 0 && (
            <div className="space-y-3 border-t border-[#E6EFF6] pt-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[#023E8A]">
                Bicicletas listas esperando retiro ({readyForPickupBookings.length})
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {readyForPickupBookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#023E8A]">
                        {b.customer_name} · {b.bike_brand}
                      </p>
                      <p className="font-mono font-semibold text-[#0077B6]">
                        {b.pickup_qr_code}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setQrInput(b.pickup_qr_code)}
                    >
                      Cargar código
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Horarios y cupos (T6) */}
      {activeTab === "agenda" && (
        <section
          aria-label="Horarios y cupos"
          className="space-y-6"
        >
          <form
            onSubmit={handleSaveAgendaSettings}
            className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Capacidad diaria y anticipación mínima
              </h2>
              <p className="text-sm text-[#4A5872]">
                Controla cuántas bicicletas recibe tu taller al día y con cuántas horas de anticipación se puede reservar.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end max-w-2xl">
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-min-advance"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Anticipación mínima (horas)
                </label>
                <input
                  id="ws-min-advance"
                  type="number"
                  min={0}
                  max={72}
                  value={minAdvanceHours}
                  onChange={(e) => setMinAdvanceHours(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ws-max-daily"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Máximo bicis por día
                </label>
                <input
                  id="ws-max-daily"
                  type="number"
                  min={1}
                  max={100}
                  value={maxDailyBikes}
                  onChange={(e) => setMaxDailyBikes(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm"
                />
              </div>

              <Button type="submit" size="md" disabled={isPending}>
                Guardar capacidad
              </Button>
            </div>
          </form>

          <form
            onSubmit={handleSaveOpeningHours}
            className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#023E8A]">
                  Horario de atención al público
                </h2>
                <p className="text-sm text-[#4A5872]">
                  Se muestra en los resultados de búsqueda y en la ficha pública de tu taller para indicar si está abierto ahora.
                </p>
              </div>
              <Button
                type="submit"
                size="md"
                disabled={isPending}
                className="shrink-0 self-start sm:self-auto"
              >
                Guardar horario de atención
              </Button>
            </div>

            <div className="divide-y divide-[#E6EFF6] rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE]">
              {ORDERED_DAYS.map((day) => {
                const slot = openingHoursDraft[day.key];
                const isOpenDay = Boolean(slot);
                return (
                  <div
                    key={day.key}
                    className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center justify-between gap-3 sm:w-56">
                      <span className="text-sm font-bold text-[#023E8A]">
                        {day.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleOpeningDay(day.key)}
                        aria-pressed={isOpenDay}
                        className={cn(
                          "cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors",
                          isOpenDay
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            : "border-[#ADE8F4] bg-white text-[#4A5872] hover:bg-[#CAF0F8]/50"
                        )}
                      >
                        {isOpenDay ? "Abierto" : "Cerrado"}
                      </button>
                    </div>

                    {isOpenDay && slot ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <label
                          htmlFor={`opening-${day.key}-open`}
                          className="font-semibold text-[#4A5872]"
                        >
                          Abre
                        </label>
                        <input
                          id={`opening-${day.key}-open`}
                          type="time"
                          required
                          value={slot.open}
                          onChange={(e) =>
                            handleChangeOpeningTime(
                              day.key,
                              "open",
                              e.target.value
                            )
                          }
                          className="h-9 rounded-xl border border-[#ADE8F4] bg-white px-2.5 text-sm font-medium text-[#0B132B]"
                        />
                        <span className="font-semibold text-[#4A5872]">a</span>
                        <label
                          htmlFor={`opening-${day.key}-close`}
                          className="font-semibold text-[#4A5872]"
                        >
                          Cierra
                        </label>
                        <input
                          id={`opening-${day.key}-close`}
                          type="time"
                          required
                          value={slot.close}
                          onChange={(e) =>
                            handleChangeOpeningTime(
                              day.key,
                              "close",
                              e.target.value
                            )
                          }
                          className="h-9 rounded-xl border border-[#ADE8F4] bg-white px-2.5 text-sm font-medium text-[#0B132B]"
                        />
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-[#4A5872]">
                        Cerrado todo el día
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </form>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
            <h2 className="text-xl font-bold text-[#023E8A]">
              Bloques horarios de recepción semanal
            </h2>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {WEEKDAYS.map((day) => (
                <div
                  key={day.dow}
                  className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4 space-y-3"
                >
                  <p className="text-sm font-bold text-[#023E8A]">{day.label}</p>
                  <div className="flex flex-wrap gap-2">
                    {DEFAULT_SLOT_TIMES.map((timeLabel) => {
                      const existing = schedules.find(
                        (s) =>
                          s.day_of_week === day.dow &&
                          s.slot_time.slice(0, 5) === timeLabel
                      );
                      const isActive = Boolean(existing?.active);
                      return (
                        <button
                          key={timeLabel}
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            handleToggleSlot(day.dow, timeLabel, !isActive)
                          }
                          className={cn(
                            "min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors",
                            isActive
                              ? "border-[#023E8A] bg-[#023E8A] text-white"
                              : "border-[#ADE8F4] bg-white text-[#4A5872]"
                          )}
                        >
                          <Clock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                          {timeLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Días bloqueados (feriados o vacaciones)
              </h2>
              <p className="text-sm text-[#4A5872]">
                No se pueden bloquear días que ya tengan reservas activas.
              </p>
            </div>

            <form
              onSubmit={handleAddBlockedDate}
              className="flex flex-col gap-3 sm:flex-row sm:items-end max-w-2xl"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-block-date"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Fecha
                </label>
                <input
                  id="ws-block-date"
                  type="date"
                  required
                  value={blockDateInput}
                  onChange={(e) => setBlockDateInput(e.target.value)}
                  className="h-11 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm"
                />
              </div>
              <div className="flex-1 space-y-1.5">
                <label
                  htmlFor="ws-block-reason"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Motivo (opcional)
                </label>
                <input
                  id="ws-block-reason"
                  type="text"
                  value={blockReasonInput}
                  onChange={(e) => setBlockReasonInput(e.target.value)}
                  placeholder="Ej: Feriado o inventario"
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm"
                />
              </div>
              <Button type="submit" variant="outline" size="md" disabled={isPending}>
                <CalendarX2 className="h-4 w-4" aria-hidden="true" />
                Bloquear fecha
              </Button>
            </form>

            {blockedDates.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {blockedDates.map((bd) => (
                  <div
                    key={bd.id}
                    className="inline-flex items-center gap-2 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-1.5 text-xs text-[#023E8A]"
                  >
                    <span>
                      <strong>{formatBookingDate(bd.blocked_date)}</strong>
                      {bd.reason ? ` · ${bd.reason}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlockedDate(bd.blocked_date)}
                      aria-label={`Quitar bloqueo ${bd.blocked_date}`}
                      className="text-rose-700 hover:text-rose-900 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: Servicios y tarifas */}
      {activeTab === "servicios" && (
        <section aria-label="Servicios y tarifas">
          <WorkshopServicesManager
            workshopId={workshop.id}
            services={services}
            onFeedback={setFeedback}
          />
        </section>
      )}

      {/* TAB 5: Pagos Mercado Pago Split directo */}
      {activeTab === "pagos" && (
        <section
          aria-label="Pagos Mercado Pago"
          className="space-y-6"
        >
          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6EFF6] pb-5">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[#023E8A]">
                  Mercado Pago Split directo
                </h2>
                <p className="text-sm text-[#4A5872]">
                  Al vincular tu cuenta de Mercado Pago, los cobros de reservas ingresan directamente a tu cuenta descontando la comisión de icibici ({workshop.commission_rate_pct}%).
                </p>
              </div>
              <Badge variant={workshop.mp_connected ? "success" : "warning"}>
                {workshop.mp_connected ? "Conectado" : "No vinculado"}
              </Badge>
            </div>

            {workshop.mp_connected ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[#F7FBFE] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                      Cuenta Mercado Pago
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-[#023E8A]">
                      {workshop.mp_account_id || "Vinculada"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7FBFE] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                      Modo
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#023E8A]">
                      {workshop.mp_live_mode ? "Producción (Live)" : "Sandbox / Pruebas"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F7FBFE] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                      Comisión icibici
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#023E8A]">
                      {workshop.commission_rate_pct}% por reserva
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {mpOAuthConfigured && (
                    <a
                      href="/api/mercadopago/oauth/start"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "md" })
                      )}
                    >
                      Reautorizar cuenta MP
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    disabled={isPending}
                    onClick={() => {
                      setFeedback({});
                      startTransition(async () => {
                        const res = await disconnectWorkshopMpAction(workshop.id);
                        setFeedback(res);
                        if (res.success) router.refresh();
                      });
                    }}
                    className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                  >
                    <Link2Off className="h-4 w-4" aria-hidden="true" />
                    Desvincular cuenta
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 text-sm text-[#0B132B]">
                  Mientras tu taller no esté vinculado a Mercado Pago o falten credenciales de plataforma, las reservas seguirán operando en modo confirmado sin cobro en tarjeta.
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="/api/mercadopago/oauth/start"
                    className={cn(
                      buttonVariants({ variant: "primary", size: "md" })
                    )}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Conectar con Mercado Pago
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                  {!mpOAuthConfigured && (
                    <span className="text-xs font-medium text-[#4A5872]">
                      Requiere configurar las variables OAuth de Mercado Pago en el servidor.
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <Drawer
        open={resubmitDrawerOpen}
        onOpenChange={setResubmitDrawerOpen}
        direction={isDesktop ? "right" : "bottom"}
      >
        <DrawerContent
          className={cn(isDesktop ? "max-w-[500px]" : "max-h-[92dvh]")}
        >
          <ResubmitWorkshopDrawerBody
            key={`${workshop.id}-${resubmitDrawerOpen ? "open" : "closed"}`}
            workshop={workshop}
            onFeedback={setFeedback}
            onSuccess={() => router.refresh()}
            onClose={() => setResubmitDrawerOpen(false)}
          />
        </DrawerContent>
      </Drawer>
    </WorkshopAppFrame>
  );
}
