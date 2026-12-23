"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bike,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  QrCode,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  closeBookingChecklistAction,
  saveBookingChecklistDraftAction,
  workshopBookingStatusAction,
  type ChecklistItemInput,
} from "@/app/talleres/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import {
  BIKE_TYPES,
  BRAKE_LABELS,
  DRIVETRAIN_LABELS,
  formatClp,
} from "@/lib/catalog";
import {
  RECOMMENDED_TIMEFRAME_OPTIONS,
  evaluateBikeMaintenance,
  formatRecommendedTimeframeShort,
  type BikeMaintenanceInput,
  type ComponentStatusInput,
  type RecommendedTimeframe,
} from "@/lib/maintenance/wear-engine";
import { cn } from "@/lib/utils";

export interface WorkshopBookingRow {
  id: number;
  booking_code: string;
  service_slug: string;
  service_label: string;
  price_clp: number;
  estimated_delivery: string;
  scheduled_date: string;
  scheduled_time: string;
  scheduled_at: string;
  bike_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  bike_brand: string;
  bike_model: string | null;
  bike_type_slug: string;
  bike_brake_type: string;
  bike_drivetrain_type: string;
  notes: string | null;
  mechanic_notes: string | null;
  status: string;
  pickup_qr_code: string;
  ready_at: string | null;
  completed_at: string | null;
}

export interface BookingReportItemRow {
  booking_id: number;
  component_key: string;
  component_label: string;
  status: string;
  note: string | null;
  action_performed: string | null;
  recommended_timeframe: string | null;
}

export interface WorkshopLinkedBikeRow extends BikeMaintenanceInput {
  nickname: string | null;
  brand: string;
  model: string | null;
  photo_path: string | null;
}

export interface WorkshopBikeContext {
  bikes: WorkshopLinkedBikeRow[];
  componentStatuses: ComponentStatusInput[];
}

interface WorkshopWorkOrderDrawerProps {
  workshopName: string;
  booking: WorkshopBookingRow | null;
  existingReports: BookingReportItemRow[];
  linkedBike: WorkshopLinkedBikeRow | null;
  linkedBikeStatuses: ComponentStatusInput[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGoToPickupQr: (qrCode: string) => void;
  onFeedback: (fb: { error?: string; success?: string }) => void;
}

type ChecklistStatus = "bien" | "revisar_pronto" | "cambiar_ahora";
type ChecklistAction = "inspeccion" | "servicio" | "cambio";

interface ChecklistEntry {
  included: boolean;
  component_key: string;
  component_label: string;
  status: ChecklistStatus | null;
  action_performed: ChecklistAction;
  recommended_timeframe: RecommendedTimeframe | null;
  note: string;
  initialLevel: "danger" | "warning" | "ok";
  displayPct: number;
  remainingText: string;
  systemKey: string;
  systemLabel: string;
  hasReplaceRule: boolean;
}

const DESKTOP_MQ = "(min-width: 768px)";

function subscribeDesktop(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(DESKTOP_MQ);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia(DESKTOP_MQ).matches;
}

function getDesktopServerSnapshot(): boolean {
  return true;
}

function useIsDesktop(): boolean {
  return React.useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
}

function buildWhatsAppUrl(phone: string, message: string): string | null {
  const digits = phone.replace(/\D+/g, "");
  if (digits.length < 8) return null;
  let normalized = digits;
  if (digits.length === 9 && digits.startsWith("9")) {
    normalized = `56${digits}`;
  } else if (digits.length === 8) {
    normalized = `569${digits}`;
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

function normalizeStatus(raw: string | null | undefined): ChecklistStatus {
  if (raw === "revisar_pronto" || raw === "cambiar_ahora") return raw;
  return "bien";
}

function normalizeTimeframe(
  raw: string | null | undefined,
  status: ChecklistStatus
): RecommendedTimeframe | null {
  if (status !== "revisar_pronto") return null;
  if (
    raw === "proxima_mantencion" ||
    raw === "500_km" ||
    raw === "1000_km" ||
    raw === "1_3_meses"
  ) {
    return raw;
  }
  return "proxima_mantencion";
}

function normalizeAction(
  raw: string | null | undefined,
  status: ChecklistStatus,
  hasReplaceRule: boolean
): ChecklistAction {
  if (raw === "inspeccion" || raw === "servicio" || raw === "cambio") {
    return raw;
  }
  if (status === "bien") {
    return hasReplaceRule ? "cambio" : "servicio";
  }
  return "inspeccion";
}

function buildInitialChecklist(
  booking: WorkshopBookingRow,
  existingReports: BookingReportItemRow[],
  linkedBike: WorkshopLinkedBikeRow | null,
  linkedBikeStatuses: ComponentStatusInput[]
): {
  entries: Record<string, ChecklistEntry>;
  systemLabels: Record<string, string>;
  hasLinkedBike: boolean;
  bikeOdometerKm: number;
  bikeUsageCondition: string;
} {
  const syntheticBike: BikeMaintenanceInput = linkedBike ?? {
    id: -booking.id,
    bike_type_slug: booking.bike_type_slug,
    brake_type: booking.bike_brake_type || "no_se",
    drivetrain_type: booking.bike_drivetrain_type || "no_se",
    odometer_km: 0,
    usage_condition: "normal",
    equipment_flags: {},
  };

  const report = evaluateBikeMaintenance(
    syntheticBike,
    linkedBike ? linkedBikeStatuses : []
  );

  const systemLabels: Record<string, string> = {};
  for (const sys of report.systems) {
    systemLabels[sys.key] = sys.label;
  }

  const reportByKey = new Map<string, BookingReportItemRow>();
  for (const row of existingReports) {
    reportByKey.set(row.component_key, row);
  }

  const pendingCount = report.components.filter(
    (c) => c.level === "danger" || c.level === "warning"
  ).length;
  const fallbackBaseKeys = new Set(
    pendingCount === 0 && existingReports.length === 0
      ? report.components
          .filter((c) => c.isBase)
          .slice(0, 6)
          .map((c) => c.key)
      : []
  );

  const entries: Record<string, ChecklistEntry> = {};

  for (const comp of report.components) {
    const saved = reportByKey.get(comp.key);
    const isPendingAlert =
      Boolean(linkedBike) &&
      (comp.level === "danger" || comp.level === "warning");
    const isIncluded =
      Boolean(saved) || isPendingAlert || fallbackBaseKeys.has(comp.key);

    const status: ChecklistStatus | null = saved
      ? normalizeStatus(saved.status)
      : null;

    const action_performed: ChecklistAction = saved && status
      ? normalizeAction(
          saved.action_performed,
          status,
          Boolean(comp.replaceRule)
        )
      : comp.replaceRule
        ? "cambio"
        : "servicio";
    const recommended_timeframe =
      saved && status
        ? normalizeTimeframe(saved.recommended_timeframe, status)
        : null;

    entries[comp.key] = {
      included: isIncluded,
      component_key: comp.key,
      component_label: comp.label,
      status,
      action_performed,
      recommended_timeframe,
      note: saved?.note ?? "",
      initialLevel: linkedBike ? comp.level : "ok",
      displayPct: linkedBike ? comp.displayPct : 0,
      remainingText: linkedBike ? comp.remainingText : "",
      systemKey: comp.systemKey,
      systemLabel: systemLabels[comp.systemKey] ?? "Otros",
      hasReplaceRule: Boolean(comp.replaceRule),
    };
  }

  // Preserve any legacy saved report keys that aren't in the current catalog
  for (const saved of existingReports) {
    if (!entries[saved.component_key]) {
      const status = normalizeStatus(saved.status);
      entries[saved.component_key] = {
        included: true,
        component_key: saved.component_key,
        component_label: saved.component_label,
        status,
        action_performed: normalizeAction(saved.action_performed, status, false),
        recommended_timeframe: normalizeTimeframe(
          saved.recommended_timeframe,
          status
        ),
        note: saved.note ?? "",
        initialLevel: "ok",
        displayPct: 0,
        remainingText: "",
        systemKey: "otros",
        systemLabel: "Otros puntos",
        hasReplaceRule: false,
      };
    }
  }

  return {
    entries,
    systemLabels,
    hasLinkedBike: Boolean(linkedBike),
    bikeOdometerKm: report.odometerKm,
    bikeUsageCondition: report.usageCondition,
  };
}

interface WorkOrderDrawerBodyProps {
  workshopName: string;
  booking: WorkshopBookingRow;
  existingReports: BookingReportItemRow[];
  linkedBike: WorkshopLinkedBikeRow | null;
  linkedBikeStatuses: ComponentStatusInput[];
  onClose: () => void;
  onGoToPickupQr: (qrCode: string) => void;
  onFeedback: (fb: { error?: string; success?: string }) => void;
}

function WorkOrderDrawerBody({
  workshopName,
  booking,
  existingReports,
  linkedBike,
  linkedBikeStatuses,
  onClose,
  onGoToPickupQr,
  onFeedback,
}: WorkOrderDrawerBodyProps) {
  const router = useRouter();
  const initialData = React.useMemo(
    () =>
      buildInitialChecklist(
        booking,
        existingReports,
        linkedBike,
        linkedBikeStatuses
      ),
    [booking, existingReports, linkedBike, linkedBikeStatuses]
  );

  const [entries, setEntries] = React.useState<Record<string, ChecklistEntry>>(
    initialData.entries
  );
  const [expandedNotes, setExpandedNotes] = React.useState<Set<string>>(
    () =>
      new Set(
        Object.values(initialData.entries)
          .filter((e) => e.note.trim().length > 0)
          .map((e) => e.component_key)
      )
  );
  const [showOtherParts, setShowOtherParts] = React.useState(false);
  const [mechanicNotes, setMechanicNotes] = React.useState(
    booking.mechanic_notes ?? ""
  );
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [confirmingCancel, setConfirmingCancel] = React.useState(false);

  const isEditable =
    booking.status === "confirmed" || booking.status === "received";

  const meta =
    BOOKING_STATUS_META[booking.status as BookingStatus] ??
    BOOKING_STATUS_META.confirmed;
  const bikeTypeLabel =
    BIKE_TYPES.find((t) => t.slug === booking.bike_type_slug)?.label ??
    booking.bike_type_slug;

  const includedEntries = React.useMemo(() => {
    const list = Object.values(entries).filter((e) => e.included);
    const levelWeight = (level: ChecklistEntry["initialLevel"]) =>
      level === "danger" ? 0 : level === "warning" ? 1 : 2;
    return list.sort((a, b) => {
      const diff = levelWeight(a.initialLevel) - levelWeight(b.initialLevel);
      if (diff !== 0) return diff;
      if (b.displayPct !== a.displayPct) return b.displayPct - a.displayPct;
      return a.component_label.localeCompare(b.component_label, "es");
    });
  }, [entries]);

  const otherEntriesBySystem = React.useMemo(() => {
    const groups = new Map<
      string,
      { systemKey: string; systemLabel: string; items: ChecklistEntry[] }
    >();
    for (const entry of Object.values(entries)) {
      if (entry.included) continue;
      const existing = groups.get(entry.systemKey);
      if (existing) {
        existing.items.push(entry);
      } else {
        groups.set(entry.systemKey, {
          systemKey: entry.systemKey,
          systemLabel: entry.systemLabel,
          items: [entry],
        });
      }
    }
    return Array.from(groups.values());
  }, [entries]);

  const remainingOtherCount = otherEntriesBySystem.reduce(
    (sum, g) => sum + g.items.length,
    0
  );
  const reviewedIncludedCount = includedEntries.filter(
    (e) => e.status !== null
  ).length;

  const waMessage = `Hola ${booking.customer_name}, te escribimos desde ${workshopName} sobre tu reserva ${booking.booking_code} (${booking.service_label}).`;
  const whatsappUrl = buildWhatsAppUrl(booking.customer_phone, waMessage);

  function setItemStatus(key: string, nextStatus: ChecklistStatus) {
    const currentStatus = entries[key]?.status ?? null;
    const isDeselecting = currentStatus === nextStatus;

    setEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      if (isDeselecting) {
        return {
          ...prev,
          [key]: {
            ...current,
            status: null,
            recommended_timeframe: null,
          },
        };
      }
      const nextAction: ChecklistAction =
        nextStatus === "bien"
          ? current.status === "bien"
            ? current.action_performed
            : current.initialLevel === "danger" && current.hasReplaceRule
              ? "cambio"
              : "servicio"
          : "inspeccion";
      const nextTimeframe: RecommendedTimeframe | null =
        nextStatus === "revisar_pronto"
          ? (current.recommended_timeframe ?? "proxima_mantencion")
          : null;
      return {
        ...prev,
        [key]: {
          ...current,
          status: nextStatus,
          action_performed: nextAction,
          recommended_timeframe: nextTimeframe,
        },
      };
    });
  }

  function setItemAction(key: string, nextAction: ChecklistAction) {
    setEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: { ...current, action_performed: nextAction },
      };
    });
  }

  function setItemTimeframe(key: string, nextTimeframe: RecommendedTimeframe) {
    setEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: { ...current, recommended_timeframe: nextTimeframe },
      };
    });
  }

  function setItemNote(key: string, note: string) {
    setEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: { ...current, note },
      };
    });
  }

  function includeExtraPart(key: string) {
    setEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: { ...current, included: true },
      };
    });
  }

  function removeExtraPart(key: string) {
    setEntries((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: {
          ...current,
          included: false,
          status: null,
          recommended_timeframe: null,
          note: "",
        },
      };
    });
  }

  function markAllAttended() {
    setEntries((prev) => {
      const next = { ...prev };
      for (const entry of Object.values(next)) {
        if (!entry.included) continue;
        next[entry.component_key] = {
          ...entry,
          status: "bien",
          recommended_timeframe: null,
          action_performed:
            entry.initialLevel === "danger" && entry.hasReplaceRule
              ? "cambio"
              : entry.action_performed === "cambio"
                ? "cambio"
                : "servicio",
        };
      }
      return next;
    });
  }

  function serializeChecklistItems(): ChecklistItemInput[] {
    return includedEntries
      .filter((entry): entry is ChecklistEntry & { status: ChecklistStatus } =>
        entry.status !== null
      )
      .map((entry) => ({
        component_key: entry.component_key,
        component_label: entry.component_label,
        status: entry.status,
        action_performed: entry.action_performed,
        recommended_timeframe:
          entry.status === "revisar_pronto"
            ? (entry.recommended_timeframe ?? "proxima_mantencion")
            : null,
        note: entry.note.trim() || undefined,
      }));
  }

  async function handleStatusAction(
    action: "mark_received" | "mark_no_show" | "cancel_by_workshop"
  ) {
    setLocalError(null);
    setLocalSuccess(null);
    setBusyAction(action);
    try {
      const res = await workshopBookingStatusAction({
        bookingId: booking.id,
        action,
      });
      if (res.error) {
        setLocalError(res.error);
        return;
      }
      onFeedback({ success: res.success });
      router.refresh();
      if (action === "mark_no_show" || action === "cancel_by_workshop") {
        onClose();
      } else {
        setLocalSuccess(res.success ?? "Estado actualizado.");
      }
    } finally {
      setBusyAction(null);
      setConfirmingCancel(false);
    }
  }

  async function handleSaveDraft() {
    setLocalError(null);
    setLocalSuccess(null);
    setBusyAction("draft");
    try {
      const items = serializeChecklistItems();
      const res = await saveBookingChecklistDraftAction({
        bookingId: booking.id,
        items,
        mechanicNotes,
      });
      if (res.error) {
        setLocalError(res.error);
        return;
      }
      setLocalSuccess(res.success ?? "Avance guardado.");
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCloseService() {
    const items = serializeChecklistItems();
    if (items.length === 0) {
      setLocalError(
        "Marca el estado de al menos una pieza (o usa «Marcar todas al día») antes de cerrar."
      );
      return;
    }

    setLocalError(null);
    setLocalSuccess(null);
    setBusyAction("close");
    try {
      const res = await closeBookingChecklistAction({
        bookingId: booking.id,
        items,
        mechanicNotes,
      });
      if (res.error) {
        setLocalError(res.error);
        return;
      }
      onFeedback({ success: res.success });
      router.refresh();
      onClose();
    } finally {
      setBusyAction(null);
    }
  }

  const readOnlyReports = existingReports;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Header */}
      <DrawerHeader className="shrink-0 bg-white pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-extrabold uppercase tracking-wide text-[#0077B6]">
                {booking.booking_code}
              </span>
              <Badge variant={meta.variant}>{meta.label}</Badge>
            </div>
            <DrawerTitle className="text-lg sm:text-xl">
              {booking.service_label}
            </DrawerTitle>
            <DrawerDescription className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#023E8A]">
                <Calendar className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                {formatBookingDate(booking.scheduled_date)} ·{" "}
                {formatBookingTime(booking.scheduled_time)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-extrabold text-[#023E8A] tabular-nums">
                {formatClp(booking.price_clp)}
              </span>
            </DrawerDescription>
          </div>

          <DrawerClose
            aria-label="Cerrar orden de trabajo"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/50 hover:text-[#023E8A] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DrawerClose>
        </div>
      </DrawerHeader>

      {/* Scrollable Body */}
      <div className="ici-modal-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4 sm:px-6">
        {localError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
              aria-hidden="true"
            />
            <span>{localError}</span>
          </div>
        )}

        {localSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
          >
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600"
              aria-hidden="true"
            />
            <span>{localSuccess}</span>
          </div>
        )}

        {/* Client & Quick Contact */}
        <section className="rounded-2xl bg-[#F7FBFE] p-4 space-y-3">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
                Ciclista
              </p>
              <p className="truncate text-sm font-extrabold text-[#023E8A]">
                {booking.customer_name}
              </p>
              <p className="truncate text-xs text-[#4A5872]">
                {booking.customer_phone} · {booking.customer_email}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
              )}
              <a
                href={`tel:${booking.customer_phone}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-[#023E8A] shadow-xs transition-colors hover:bg-[#EAF7FC]"
              >
                <Phone className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                Llamar
              </a>
            </div>
          </div>
        </section>

        {/* Bike technical card + Cyclist notes */}
        <section className="space-y-3 rounded-2xl bg-white p-4 shadow-[0_6px_20px_rgba(2,62,138,0.06)]">
          <div className="flex items-center gap-3.5">
            <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#EAF7FC]">
              {linkedBike?.photo_path ? (
                <Image
                  src={linkedBike.photo_path}
                  alt={`${booking.bike_brand} ${booking.bike_model ?? ""}`}
                  fill
                  unoptimized
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-[#0077B6]">
                  <Bike className="h-5 w-5" aria-hidden="true" />
                </span>
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="truncate text-sm font-extrabold text-[#023E8A]">
                {linkedBike?.nickname
                  ? `${linkedBike.nickname} (${booking.bike_brand})`
                  : `${booking.bike_brand}${booking.bike_model ? ` ${booking.bike_model}` : ""}`}
              </p>
              <p className="text-xs text-[#4A5872]">
                {bikeTypeLabel} · Frenos:{" "}
                {BRAKE_LABELS[booking.bike_brake_type] ??
                  booking.bike_brake_type}{" "}
                · Transmisión:{" "}
                {DRIVETRAIN_LABELS[booking.bike_drivetrain_type] ??
                  booking.bike_drivetrain_type}
              </p>
              {initialData.hasLinkedBike && (
                <p className="text-[11px] font-semibold text-[#0077B6] tabular-nums">
                  {Math.round(initialData.bikeOdometerKm).toLocaleString("es-CL")}{" "}
                  km registrados · Uso{" "}
                  {initialData.bikeUsageCondition === "severo"
                    ? "severo"
                    : "normal"}
                </p>
              )}
            </div>
          </div>

          {booking.notes && (
            <div className="rounded-xl bg-[#EAF7FC]/65 px-3.5 py-2.5 text-xs text-[#023E8A]">
              <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-[#0077B6]">
                Notas del ciclista
              </p>
              <p className="whitespace-pre-line leading-relaxed text-[#0B132B]">
                {booking.notes}
              </p>
            </div>
          )}
        </section>

        {/* Step 1: Reception banner right above the checklist */}
        {booking.status === "confirmed" && (
          <section
            aria-label="Paso 1: Recepción de la bicicleta"
            className="flex flex-col gap-3 rounded-2xl bg-[#EAF7FC] p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#0077B6]">
                Paso 1 · Recepción
              </span>
              <h3 className="text-sm font-extrabold text-[#023E8A]">
                ¿Ya llegó la bicicleta al taller?
              </h3>
              <p className="text-xs leading-relaxed text-[#4A5872]">
                Márcala como recibida para pasarla a «En taller ahora» y
                comenzar el checklist.
              </p>
            </div>
            <Button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleStatusAction("mark_received")}
              className="shrink-0 rounded-full bg-[#023E8A] text-white hover:bg-[#033270]"
            >
              {busyAction === "mark_received" ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Marcar recibida
            </Button>
          </section>
        )}

        {booking.status === "received" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50/75 px-4 py-2.5 text-xs font-bold text-emerald-900">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              Bicicleta recibida en taller · Orden en proceso
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
              {reviewedIncludedCount}/{includedEntries.length} revisadas
            </span>
          </div>
        )}

        {/* Checklist Section */}
        {isEditable ? (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#023E8A]">
                  <ClipboardCheck
                    className="h-4 w-4 text-[#0077B6]"
                    aria-hidden="true"
                  />
                  Checklist de entrega
                </h3>
                <p className="text-xs text-[#4A5872] tabular-nums">
                  Indica en qué estado sale cada pieza ({reviewedIncludedCount} de{" "}
                  {includedEntries.length} revisadas). Lo que marques «Al día»
                  reinicia su contador a 0% en la pauta del ciclista.
                </p>
              </div>

              {includedEntries.length > 0 && (
                <button
                  type="button"
                  onClick={markAllAttended}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#EAF7FC] px-3 text-[11px] font-bold text-[#023E8A] transition-colors hover:bg-[#CAF0F8] cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Marcar todas al día
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {includedEntries.map((item) => {
                const isNoteOpen = expandedNotes.has(item.component_key);
                const canRemove =
                  item.initialLevel === "ok" && !existingReports.some((r) => r.component_key === item.component_key);
                return (
                  <article
                    key={item.component_key}
                    className={cn(
                      "space-y-2.5 rounded-2xl border-l-[4px] bg-white p-3.5 shadow-[0_3px_12px_rgba(2,62,138,0.06)]",
                      item.status === "cambiar_ahora"
                        ? "border-l-rose-600"
                        : item.status === "revisar_pronto"
                          ? "border-l-amber-500"
                          : item.status === "bien"
                            ? "border-l-emerald-500"
                            : "border-l-slate-300"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-[#023E8A]">
                            {item.component_label}
                          </p>
                          {item.initialLevel === "danger" && (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 tabular-nums">
                              {item.displayPct}% · Por cambiar
                            </span>
                          )}
                          {item.initialLevel === "warning" && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 tabular-nums">
                              {item.displayPct}% · Revisar
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#4A5872]">
                          {item.systemLabel}
                          {item.remainingText ? ` · ${item.remainingText}` : ""}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedNotes((prev) => {
                              const next = new Set(prev);
                              if (next.has(item.component_key)) {
                                next.delete(item.component_key);
                              } else {
                                next.add(item.component_key);
                              }
                              return next;
                            })
                          }
                          className="rounded-full px-2 py-1 text-[11px] font-semibold text-[#0077B6] hover:bg-[#EAF7FC] cursor-pointer"
                        >
                          {isNoteOpen ? "Ocultar nota" : "+ Nota"}
                        </button>
                        {canRemove && (
                          <button
                            type="button"
                            aria-label={`Quitar ${item.component_label} del checklist`}
                            onClick={() => removeExtraPart(item.component_key)}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#4A5872] hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 3 status buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          {
                            key: "bien" as const,
                            label: "Al día",
                            activeClass: "bg-emerald-600 text-white",
                          },
                          {
                            key: "revisar_pronto" as const,
                            label: "Próxima mantención",
                            activeClass: "bg-amber-500 text-[#0B132B]",
                          },
                          {
                            key: "cambiar_ahora" as const,
                            label: "Urgente (cambiar ya)",
                            activeClass: "bg-rose-600 text-white",
                          },
                        ] as const
                      ).map((opt) => {
                        const selected = item.status === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              setItemStatus(item.component_key, opt.key)
                            }
                            className={cn(
                              "inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-[11px] font-bold transition-colors cursor-pointer",
                              selected
                                ? opt.activeClass
                                : "bg-[#F1F7FB] text-[#4A5872] hover:bg-[#E2EFF7] hover:text-[#023E8A]"
                            )}
                          >
                            {selected && (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            )}
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Context-specific detail strip */}
                    {item.status === "bien" && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-2">
                        <span className="text-[11px] font-semibold text-emerald-950">
                          ¿Qué se hizo?
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {(
                            [
                              { key: "inspeccion" as const, label: "Solo revisión" },
                              { key: "servicio" as const, label: "Mantención / ajuste" },
                              { key: "cambio" as const, label: "Pieza nueva" },
                            ] as const
                          ).map((act) => (
                            <button
                              key={act.key}
                              type="button"
                              aria-pressed={item.action_performed === act.key}
                              onClick={() =>
                                setItemAction(item.component_key, act.key)
                              }
                              className={cn(
                                "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer",
                                item.action_performed === act.key
                                  ? "bg-[#023E8A] text-white"
                                  : "bg-white text-[#4A5872] hover:text-[#023E8A]"
                              )}
                            >
                              {act.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {item.status === "revisar_pronto" && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50/80 px-3 py-2">
                        <span className="text-[11px] font-semibold text-amber-950">
                          ¿Cuándo revisar?
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {RECOMMENDED_TIMEFRAME_OPTIONS.map((opt) => {
                            const selected =
                              (item.recommended_timeframe ??
                                "proxima_mantencion") === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                aria-pressed={selected}
                                onClick={() =>
                                  setItemTimeframe(item.component_key, opt.key)
                                }
                                className={cn(
                                  "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer",
                                  selected
                                    ? "bg-amber-600 text-white"
                                    : "bg-white text-amber-950 hover:bg-amber-100"
                                )}
                              >
                                {opt.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {item.status === "cambiar_ahora" && (
                      <p className="rounded-xl bg-rose-50/80 px-3 py-2 text-[11px] font-medium text-rose-900">
                        Queda en alerta roja en la pauta del ciclista como cambio prioritario.
                      </p>
                    )}

                    {isNoteOpen && (
                      <input
                        type="text"
                        maxLength={200}
                        value={item.note}
                        onChange={(e) =>
                          setItemNote(item.component_key, e.target.value)
                        }
                        placeholder="Ej. Se cambió por cadena Shimano 11v o se reguló tensión."
                        className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs text-[#0B132B]"
                      />
                    )}
                  </article>
                );
              })}
            </div>

            {/* Collapsible other pauta parts */}
            {remainingOtherCount > 0 && (
              <div className="overflow-hidden rounded-2xl bg-[#F7FBFE]">
                <button
                  type="button"
                  aria-expanded={showOtherParts}
                  onClick={() => setShowOtherParts((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#EAF7FC] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                    Sumar otras piezas revisadas ({remainingOtherCount})
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-[#4A5872] transition-transform",
                      showOtherParts && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {showOtherParts && (
                  <div className="space-y-3 border-t border-[#E6EFF6] p-4">
                    {otherEntriesBySystem.map((group) => (
                      <div key={group.systemKey} className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
                          {group.systemLabel}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {group.items.map((part) => (
                            <button
                              key={part.component_key}
                              type="button"
                              onClick={() => includeExtraPart(part.component_key)}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#023E8A] shadow-2xs transition-colors hover:bg-[#CAF0F8] cursor-pointer"
                            >
                              <Plus className="h-3 w-3 text-[#0077B6]" aria-hidden="true" />
                              {part.component_label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Mechanic notes */}
            <div className="space-y-1.5">
              <label
                htmlFor="wo-mechanic-notes"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Observaciones técnicas para el ciclista (opcional)
              </label>
              <textarea
                id="wo-mechanic-notes"
                rows={3}
                value={mechanicNotes}
                onChange={(e) => setMechanicNotes(e.target.value)}
                placeholder="Ej. Se reguló transmisión, se cambió cadena y se recomienda revisar pastillas traseras en 500 km."
                className="w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] p-3 text-sm text-[#0B132B]"
              />
            </div>
          </section>
        ) : (
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#023E8A]">
              <ClipboardCheck
                className="h-4 w-4 text-[#0077B6]"
                aria-hidden="true"
              />
              Resumen del trabajo ({readOnlyReports.length})
            </h3>
            {readOnlyReports.length === 0 ? (
              <p className="rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#4A5872]">
                No se registraron ítems de checklist para esta orden.
              </p>
            ) : (
              <div className="space-y-2">
                {readOnlyReports.map((rep) => {
                  const timeframeShort = formatRecommendedTimeframeShort(
                    rep.recommended_timeframe
                  );
                  return (
                    <div
                      key={rep.component_key}
                      className="flex flex-wrap items-start justify-between gap-2 rounded-2xl bg-white p-3.5 shadow-[0_3px_12px_rgba(2,62,138,0.05)]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-[#023E8A]">
                          {rep.component_label}
                        </p>
                        {rep.status === "bien" && rep.action_performed && (
                          <p className="text-[11px] font-medium text-[#4A5872]">
                            {rep.action_performed === "cambio"
                              ? "Pieza nueva"
                              : rep.action_performed === "servicio"
                                ? "Mantención / ajuste"
                                : "Solo revisión"}
                          </p>
                        )}
                        {rep.status === "revisar_pronto" && timeframeShort && (
                          <p className="text-[11px] font-semibold text-amber-800">
                            Sugerido: {timeframeShort}
                          </p>
                        )}
                        {rep.note && (
                          <p className="text-xs text-[#4A5872]">{rep.note}</p>
                        )}
                      </div>
                      <Badge
                        variant={
                          rep.status === "cambiar_ahora"
                            ? "danger"
                            : rep.status === "revisar_pronto"
                              ? "warning"
                              : "success"
                        }
                        className="border-0"
                      >
                        {rep.status === "cambiar_ahora"
                          ? "Urgente"
                          : rep.status === "revisar_pronto"
                            ? "Próxima mantención"
                            : "Al día"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}

            {booking.mechanic_notes && (
              <div className="rounded-2xl bg-[#F7FBFE] p-4 text-xs text-[#0B132B]">
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wide text-[#0077B6]">
                  Observaciones del mecánico
                </p>
                <p className="whitespace-pre-line leading-relaxed">
                  {booking.mechanic_notes}
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Sticky Footer */}
      <DrawerFooter className="shrink-0 bg-white">
        {booking.status === "confirmed" && (
          <div className="flex w-full flex-col gap-3">
            {confirmingCancel ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5">
                <span className="text-xs font-bold text-rose-900">
                  ¿Cancelar esta reserva con reembolso 100%?
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyAction !== null}
                    onClick={() => void handleStatusAction("cancel_by_workshop")}
                    className="rounded-full bg-rose-600 text-white hover:bg-rose-700"
                  >
                    {busyAction === "cancel_by_workshop" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      "Confirmar"
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmingCancel(false)}
                    className="rounded-full text-[#4A5872]"
                  >
                    Volver
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleStatusAction("mark_no_show")}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-[#4A5872] transition-colors hover:bg-[#F7FBFE] hover:text-[#023E8A] cursor-pointer"
                  >
                    No asistió
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => setConfirmingCancel(true)}
                    className="rounded-full px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 cursor-pointer"
                  >
                    Cancelar reserva
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyAction !== null}
                    onClick={() => void handleSaveDraft()}
                    className="rounded-full"
                  >
                    {busyAction === "draft" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Guardar avance
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyAction !== null}
                    onClick={() => void handleCloseService()}
                    className="rounded-full"
                  >
                    {busyAction === "close" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      "Cerrar + QR"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {booking.status === "received" && (
          <div className="flex w-full flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busyAction !== null}
              onClick={() => void handleSaveDraft()}
              className="rounded-full"
            >
              {busyAction === "draft" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Guardar avance
            </Button>
            <Button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleCloseService()}
              className="rounded-full bg-[#023E8A] text-white hover:bg-[#033270]"
            >
              {busyAction === "close" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Cerrar servicio y habilitar QR
            </Button>
          </div>
        )}

        {booking.status === "ready_for_pickup" && (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-[#EAF7FC] px-3.5 py-1.5 font-mono text-xs font-extrabold text-[#023E8A]">
              QR: {booking.pickup_qr_code}
            </span>
            <Button
              type="button"
              onClick={() => {
                onClose();
                onGoToPickupQr(booking.pickup_qr_code);
              }}
              className="rounded-full bg-[#023E8A] text-white hover:bg-[#033270]"
            >
              <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
              Ir a validar retiro QR
            </Button>
          </div>
        )}

        {booking.status !== "confirmed" &&
          booking.status !== "received" &&
          booking.status !== "ready_for_pickup" && (
            <div className="flex w-full items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#4A5872]">
                Orden en modo solo lectura · {meta.label}
              </span>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="rounded-full"
              >
                Cerrar
              </Button>
            </div>
          )}
      </DrawerFooter>
    </div>
  );
}

/**
 * Slide-over Work Order drawer connected to each bike's real maintenance pauta,
 * allowing mechanics to save drafts, distinguish adjusted vs replaced parts,
 * contact the cyclist, and close the service with a pickup QR.
 */
export function WorkshopWorkOrderDrawer({
  workshopName,
  booking,
  existingReports,
  linkedBike,
  linkedBikeStatuses,
  open,
  onOpenChange,
  onGoToPickupQr,
  onFeedback,
}: WorkshopWorkOrderDrawerProps) {
  const isDesktop = useIsDesktop();

  return (
    <Drawer
      open={open && Boolean(booking)}
      onOpenChange={onOpenChange}
      direction={isDesktop ? "right" : "bottom"}
    >
      <DrawerContent
        className={cn(
          isDesktop
            ? "md:max-w-[620px]"
            : "max-h-[94dvh] max-w-none rounded-t-3xl"
        )}
      >
        {booking && (
          <WorkOrderDrawerBody
            key={`${booking.id}-${booking.status}`}
            workshopName={workshopName}
            booking={booking}
            existingReports={existingReports}
            linkedBike={linkedBike}
            linkedBikeStatuses={linkedBikeStatuses}
            onClose={() => onOpenChange(false)}
            onGoToPickupQr={onGoToPickupQr}
            onFeedback={onFeedback}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}
