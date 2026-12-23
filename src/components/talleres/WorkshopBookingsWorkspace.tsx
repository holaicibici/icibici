"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bike,
  Calendar as CalendarIcon,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  ListChecks,
  Loader2,
  QrCode,
  Search,
  Wrench,
} from "lucide-react";
import { workshopBookingStatusAction } from "@/app/talleres/actions";
import {
  WorkshopWorkOrderDrawer,
  type BookingReportItemRow,
  type WorkshopBikeContext,
  type WorkshopBookingRow,
  type WorkshopLinkedBikeRow,
} from "@/components/talleres/WorkshopWorkOrderDrawer";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS_META,
  formatBookingDate,
  formatBookingTime,
  type BookingStatus,
} from "@/lib/bookings";
import { BIKE_TYPES, formatClp } from "@/lib/catalog";
import { evaluateBikeMaintenance } from "@/lib/maintenance/wear-engine";
import { cn } from "@/lib/utils";

interface WorkshopBookingsWorkspaceProps {
  workshopName: string;
  maxDailyBikes: number;
  bookings: WorkshopBookingRow[];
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
  bookingReports: BookingReportItemRow[];
  bikeContext: WorkshopBikeContext;
  onGoToPickupQr: (qrCode: string) => void;
  onFeedback: (fb: { error?: string; success?: string }) => void;
}

type WorkspaceMode = "agenda" | "calendario" | "historial";
type CalendarGranularity = "day" | "week" | "month";
type AgendaFilter = "all" | "confirmed" | "received" | "ready_for_pickup";
type HistoryFilter = "all" | "completed" | "cancelled";

const WEEKDAY_SHORT_LABELS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function getSantiagoTodayStr(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Santiago",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
}

function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

function toDateStr(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(dateStr: string, delta: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + delta);
  return toDateStr(d);
}

function addMonths(dateStr: string, delta: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(1);
  d.setMonth(d.getMonth() + delta);
  return toDateStr(d);
}

function getWeekStartMonday(dateStr: string): string {
  const d = parseDateStr(dateStr);
  const diffToMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diffToMonday);
  return toDateStr(d);
}

function getMonthGridDays(anchorDateStr: string): string[] {
  const d = parseDateStr(anchorDateStr);
  const firstOfMonth = new Date(d.getFullYear(), d.getMonth(), 1, 12, 0, 0);
  const startStr = getWeekStartMonday(toDateStr(firstOfMonth));
  const lastOfMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12, 0, 0);
  const endMonday = getWeekStartMonday(toDateStr(lastOfMonth));
  const endStr = addDays(endMonday, 6);

  const days: string[] = [];
  let cursor = startStr;
  while (cursor <= endStr && days.length < 42) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

function normalizeTimeHHMM(raw: string): string {
  return raw.slice(0, 5);
}

function formatMonthTitle(dateStr: string): string {
  const formatted = new Intl.DateTimeFormat("es-CL", {
    month: "long",
    year: "numeric",
  }).format(parseDateStr(dateStr));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function formatWeekTitle(mondayStr: string): string {
  const sundayStr = addDays(mondayStr, 6);
  const startFmt = new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
  }).format(parseDateStr(mondayStr));
  const endFmt = new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseDateStr(sundayStr));
  return `${startFmt} – ${endFmt}`;
}

function getCalendarPillClasses(status: string): string {
  if (status === "received") {
    return "bg-sky-100 text-sky-950 hover:bg-sky-200/80 border-l-[3px] border-l-[#0077B6]";
  }
  if (status === "ready_for_pickup") {
    return "bg-emerald-100 text-emerald-950 hover:bg-emerald-200/80 border-l-[3px] border-l-emerald-600";
  }
  if (status === "confirmed") {
    return "bg-[#EAF7FC] text-[#023E8A] hover:bg-[#CAF0F8] border-l-[3px] border-l-[#023E8A]";
  }
  if (status === "completed") {
    return "bg-slate-100 text-slate-700 hover:bg-slate-200/80 border-l-[3px] border-l-slate-400";
  }
  return "bg-rose-50 text-rose-800 hover:bg-rose-100 border-l-[3px] border-l-rose-400";
}

function countsTowardCapacity(status: string): boolean {
  return (
    status === "confirmed" ||
    status === "received" ||
    status === "ready_for_pickup" ||
    status === "pending_payment"
  );
}

function getVisiblePageNumbers(
  current: number,
  total: number
): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

/**
 * Workshop bookings workspace combining Operational Agenda, Clinic-style Calendar
 * (Day / Week / Month), History tab, and the live Work Order drawer.
 */
export function WorkshopBookingsWorkspace({
  workshopName,
  maxDailyBikes,
  bookings,
  schedules,
  blockedDates,
  bookingReports,
  bikeContext,
  onGoToPickupQr,
  onFeedback,
}: WorkshopBookingsWorkspaceProps) {
  const router = useRouter();
  const todayStr = React.useMemo(() => getSantiagoTodayStr(), []);
  const [receivingBookingId, setReceivingBookingId] = React.useState<
    number | null
  >(null);
  const [mode, setMode] = React.useState<WorkspaceMode>("agenda");
  const [agendaFilter, setAgendaFilter] = React.useState<AgendaFilter>("all");
  const [historyFilter, setHistoryFilter] =
    React.useState<HistoryFilter>("all");
  const [historyPage, setHistoryPage] = React.useState(1);
  const [historyPageSize, setHistoryPageSize] = React.useState<5 | 10 | 20>(5);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [granularity, setGranularity] =
    React.useState<CalendarGranularity>("week");
  const [anchorDate, setAnchorDate] = React.useState<string>(todayStr);
  const [selectedBookingId, setSelectedBookingId] = React.useState<
    number | null
  >(null);

  const bikesById = React.useMemo(() => {
    const map = new Map<number, WorkshopLinkedBikeRow>();
    for (const bike of bikeContext.bikes) {
      map.set(bike.id, bike);
    }
    return map;
  }, [bikeContext.bikes]);

  const statusesByBikeId = React.useMemo(() => {
    const map = new Map<number, WorkshopBikeContext["componentStatuses"]>();
    for (const st of bikeContext.componentStatuses) {
      const existing = map.get(st.bike_id);
      if (existing) existing.push(st);
      else map.set(st.bike_id, [st]);
    }
    return map;
  }, [bikeContext.componentStatuses]);

  const alertsByBikeId = React.useMemo(() => {
    const map = new Map<number, { danger: number; warning: number }>();
    for (const bike of bikeContext.bikes) {
      const report = evaluateBikeMaintenance(
        bike,
        statusesByBikeId.get(bike.id) ?? []
      );
      map.set(bike.id, {
        danger: report.summary.dangerCount,
        warning: report.summary.warningCount,
      });
    }
    return map;
  }, [bikeContext.bikes, statusesByBikeId]);

  const reportsByBookingId = React.useMemo(() => {
    const map = new Map<number, BookingReportItemRow[]>();
    for (const rep of bookingReports) {
      const existing = map.get(rep.booking_id);
      if (existing) existing.push(rep);
      else map.set(rep.booking_id, [rep]);
    }
    return map;
  }, [bookingReports]);

  const blockedByDate = React.useMemo(() => {
    const map = new Map<string, string | null>();
    for (const bd of blockedDates) {
      map.set(bd.blocked_date, bd.reason);
    }
    return map;
  }, [blockedDates]);

  const activeBookings = React.useMemo(
    () => bookings.filter((b) => ACTIVE_BOOKING_STATUSES.has(b.status)),
    [bookings]
  );
  const pastBookings = React.useMemo(
    () =>
      bookings
        .filter((b) => !ACTIVE_BOOKING_STATUSES.has(b.status))
        .sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at)),
    [bookings]
  );

  // KPIs
  const todayCapacityUsed = React.useMemo(
    () =>
      bookings.filter(
        (b) => b.scheduled_date === todayStr && countsTowardCapacity(b.status)
      ).length,
    [bookings, todayStr]
  );
  const receivedCount = activeBookings.filter(
    (b) => b.status === "received"
  ).length;
  const readyCount = activeBookings.filter(
    (b) => b.status === "ready_for_pickup"
  ).length;
  const confirmedCount = activeBookings.filter(
    (b) => b.status === "confirmed"
  ).length;
  const todayOccupancyPct =
    maxDailyBikes > 0
      ? Math.min(100, Math.round((todayCapacityUsed / maxDailyBikes) * 100))
      : 0;

  const normalizedQuery = searchTerm.trim().toLowerCase();

  function matchesSearch(b: WorkshopBookingRow): boolean {
    if (!normalizedQuery) return true;
    const haystack = [
      b.booking_code,
      b.customer_name,
      b.customer_email,
      b.service_label,
      b.bike_brand,
      b.bike_model ?? "",
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  }

  const filteredAgendaBookings = React.useMemo(() => {
    return activeBookings.filter((b) => {
      if (agendaFilter !== "all" && b.status !== agendaFilter) return false;
      return matchesSearch(b);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBookings, agendaFilter, normalizedQuery]);

  const receivedGroup = filteredAgendaBookings.filter(
    (b) => b.status === "received"
  );
  const todayConfirmedGroup = filteredAgendaBookings.filter(
    (b) => b.status === "confirmed" && b.scheduled_date === todayStr
  );
  const otherConfirmedGroup = filteredAgendaBookings.filter(
    (b) => b.status === "confirmed" && b.scheduled_date !== todayStr
  );
  const readyGroup = filteredAgendaBookings.filter(
    (b) => b.status === "ready_for_pickup"
  );

  const upcomingConfirmedByDate = React.useMemo(() => {
    const map = new Map<string, WorkshopBookingRow[]>();
    for (const b of otherConfirmedGroup) {
      const list = map.get(b.scheduled_date);
      if (list) list.push(b);
      else map.set(b.scheduled_date, [b]);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [otherConfirmedGroup]);

  const filteredHistoryBookings = React.useMemo(() => {
    return pastBookings.filter((b) => {
      if (historyFilter === "completed" && b.status !== "completed") {
        return false;
      }
      if (historyFilter === "cancelled" && b.status === "completed") {
        return false;
      }
      return matchesSearch(b);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pastBookings, historyFilter, normalizedQuery]);

  const totalHistoryPages = Math.max(
    1,
    Math.ceil(filteredHistoryBookings.length / historyPageSize)
  );
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const historyStartIdx = (safeHistoryPage - 1) * historyPageSize;
  const paginatedHistoryBookings = filteredHistoryBookings.slice(
    historyStartIdx,
    historyStartIdx + historyPageSize
  );
  const visibleHistoryPages = getVisiblePageNumbers(
    safeHistoryPage,
    totalHistoryPages
  );

  function goToHistoryPage(targetPage: number) {
    const clamped = Math.max(1, Math.min(totalHistoryPages, targetPage));
    setHistoryPage(clamped);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const bookingsByDate = React.useMemo(() => {
    const map = new Map<string, WorkshopBookingRow[]>();
    for (const b of bookings) {
      const list = map.get(b.scheduled_date);
      if (list) list.push(b);
      else map.set(b.scheduled_date, [b]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.scheduled_time.localeCompare(b.scheduled_time));
    }
    return map;
  }, [bookings]);

  const selectedBooking =
    selectedBookingId !== null
      ? bookings.find((b) => b.id === selectedBookingId) ?? null
      : null;

  function shiftCalendar(dir: -1 | 1) {
    if (granularity === "day") setAnchorDate((d) => addDays(d, dir));
    else if (granularity === "week") setAnchorDate((d) => addDays(d, dir * 7));
    else setAnchorDate((d) => addMonths(d, dir));
  }

  function openDayView(dateStr: string) {
    setAnchorDate(dateStr);
    setGranularity("day");
  }

  const weekMonday = getWeekStartMonday(anchorDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekMonday, i));
  const monthGridDays = getMonthGridDays(anchorDate);
  const currentMonthIndex = parseDateStr(anchorDate).getMonth();

  const calendarTitle =
    granularity === "day"
      ? formatBookingDate(anchorDate)
      : granularity === "week"
        ? formatWeekTitle(weekMonday)
        : formatMonthTitle(anchorDate);

  // Day view slots
  const dayWeekday = parseDateStr(anchorDate).getDay();
  const dayBookings = bookingsByDate.get(anchorDate) ?? [];
  const periodBookingsCount =
    granularity === "day"
      ? dayBookings.length
      : granularity === "week"
        ? weekDays.reduce(
            (sum, d) => sum + (bookingsByDate.get(d)?.length ?? 0),
            0
          )
        : monthGridDays.reduce(
            (sum, d) =>
              parseDateStr(d).getMonth() === currentMonthIndex
                ? sum + (bookingsByDate.get(d)?.length ?? 0)
                : sum,
            0
          );
  const dayCapacityUsed = dayBookings.filter((b) =>
    countsTowardCapacity(b.status)
  ).length;
  const dayBlockedReason = blockedByDate.get(anchorDate);
  const dayActiveSchedules = schedules
    .filter((s) => s.day_of_week === dayWeekday && s.active)
    .sort((a, b) => a.slot_time.localeCompare(b.slot_time));
  const scheduledTimesSet = new Set(
    dayActiveSchedules.map((s) => normalizeTimeHHMM(s.slot_time))
  );
  const extraSlotTimes = Array.from(
    new Set(
      dayBookings
        .map((b) => normalizeTimeHHMM(b.scheduled_time))
        .filter((t) => !scheduledTimesSet.has(t))
    )
  ).sort();
  const dayTimelineSlots = [
    ...dayActiveSchedules.map((s) => ({
      time: normalizeTimeHHMM(s.slot_time),
      capacity: s.capacity,
      isExtra: false,
    })),
    ...extraSlotTimes.map((t) => ({
      time: t,
      capacity: 0,
      isExtra: true,
    })),
  ].sort((a, b) => a.time.localeCompare(b.time));

  async function handleQuickReceive(e: React.MouseEvent, bookingId: number) {
    e.stopPropagation();
    if (receivingBookingId !== null) return;
    setReceivingBookingId(bookingId);
    onFeedback({});
    try {
      const res = await workshopBookingStatusAction({
        bookingId,
        action: "mark_received",
      });
      onFeedback(res);
      if (res.success) {
        router.refresh();
      }
    } finally {
      setReceivingBookingId(null);
    }
  }

  function renderBookingRow(booking: WorkshopBookingRow, showDate = false) {
    const meta =
      BOOKING_STATUS_META[booking.status as BookingStatus] ??
      BOOKING_STATUS_META.confirmed;
    const bikeTypeLabel =
      BIKE_TYPES.find((t) => t.slug === booking.bike_type_slug)?.label ??
      booking.bike_type_slug;
    const bikeAlert = booking.bike_id
      ? alertsByBikeId.get(booking.bike_id)
      : undefined;
    const savedReportsCount =
      reportsByBookingId.get(booking.id)?.length ?? 0;

    return (
      <article
        key={booking.id}
        onClick={() => setSelectedBookingId(booking.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setSelectedBookingId(booking.id);
          }
        }}
        className="flex flex-col justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_6px_20px_rgba(2,62,138,0.05)] transition-shadow hover:shadow-[0_10px_28px_rgba(2,62,138,0.1)] cursor-pointer sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
          <div className="flex w-20 shrink-0 flex-col items-center justify-center rounded-xl bg-[#EAF7FC] px-2 py-2 text-center">
            <span className="text-sm font-extrabold text-[#023E8A] tabular-nums">
              {formatBookingTime(booking.scheduled_time)}
            </span>
            {showDate && (
              <span className="text-[10px] font-semibold text-[#0077B6]">
                {formatBookingDate(booking.scheduled_date).replace(/,\s*\d{4}$/, "")}
              </span>
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-sm font-extrabold text-[#023E8A]">
                {booking.customer_name}
              </p>
              <span className="font-mono text-[11px] font-bold text-[#0077B6]">
                {booking.booking_code}
              </span>
              <Badge variant={meta.variant} className="border-0 px-2.5 py-0.5 text-[11px]">
                {meta.label}
              </Badge>
            </div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4A5872]">
              <span className="font-semibold text-[#0B132B]">
                {booking.service_label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Bike className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                {booking.bike_brand}
                {booking.bike_model ? ` ${booking.bike_model}` : ""} ({bikeTypeLabel})
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {savedReportsCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 tabular-nums">
                  <ListChecks className="h-3 w-3" aria-hidden="true" />
                  {savedReportsCount}{" "}
                  {savedReportsCount === 1 ? "pieza marcada" : "piezas marcadas"}
                </span>
              )}
              {bikeAlert &&
                (bikeAlert.danger > 0 || bikeAlert.warning > 0) &&
                savedReportsCount === 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900 tabular-nums">
                    <AlertTriangle className="h-3 w-3 text-amber-600" aria-hidden="true" />
                    {bikeAlert.danger > 0 && `${bikeAlert.danger} urgente${bikeAlert.danger > 1 ? "s" : ""}`}
                    {bikeAlert.danger > 0 && bikeAlert.warning > 0 && " · "}
                    {bikeAlert.warning > 0 && `${bikeAlert.warning} revisar`}
                  </span>
                )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span className="mr-1 text-sm font-extrabold text-[#023E8A] tabular-nums">
            {formatClp(booking.price_clp)}
          </span>
          {booking.status === "confirmed" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={receivingBookingId === booking.id}
                onClick={(e) => void handleQuickReceive(e, booking.id)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#023E8A] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#033270] disabled:opacity-60 cursor-pointer"
              >
                {receivingBookingId === booking.id ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Marcar recibida
              </button>
              <span className="inline-flex min-h-9 items-center rounded-full bg-[#EAF7FC] px-3 text-xs font-bold text-[#023E8A]">
                Abrir orden
              </span>
            </div>
          ) : booking.status === "received" ? (
            <span className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#023E8A] px-3.5 text-xs font-bold text-white tabular-nums">
              <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
              {savedReportsCount > 0
                ? `Checklist (${savedReportsCount})`
                : "Abrir checklist"}
            </span>
          ) : booking.status === "ready_for_pickup" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onGoToPickupQr(booking.pickup_qr_code);
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-bold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                Validar QR
              </button>
              <span className="inline-flex min-h-9 items-center rounded-full bg-[#EAF7FC] px-3 text-xs font-bold text-[#023E8A]">
                Ver orden
              </span>
            </div>
          ) : (
            <span className="inline-flex min-h-9 items-center rounded-full bg-[#EAF7FC] px-3.5 text-xs font-bold text-[#023E8A]">
              Ver orden
            </span>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      {/* Operational KPIs */}
      <section
        aria-label="Indicadores operativos del día"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <article className="flex flex-col justify-between gap-2.5 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)] sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
              Citas hoy
            </p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF7FC] text-[#0077B6]">
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-1.5">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {todayCapacityUsed}
              <span className="text-base font-bold text-[#4A5872]">
                {" "}
                / {maxDailyBikes}
              </span>
            </p>
            <Progress
              value={todayOccupancyPct}
              tone={
                todayOccupancyPct >= 100
                  ? "danger"
                  : todayOccupancyPct >= 75
                    ? "warning"
                    : "brand"
              }
              size="sm"
              aria-label={`Ocupación de hoy: ${todayOccupancyPct}%`}
            />
          </div>
        </article>

        <button
          type="button"
          onClick={() => {
            setMode("agenda");
            setAgendaFilter(agendaFilter === "received" ? "all" : "received");
          }}
          className="flex flex-col justify-between gap-2.5 rounded-3xl bg-white p-4 text-left shadow-[0_10px_28px_rgba(2,62,138,0.06)] transition-shadow hover:shadow-[0_14px_34px_rgba(2,62,138,0.11)] cursor-pointer sm:p-5"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
              En taller ahora
            </p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-[#0077B6]">
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-0.5">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {receivedCount}
            </p>
            <p className="text-xs text-[#4A5872]">
              {receivedCount === 1 ? "bici en banco" : "bicis en banco"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("agenda");
            setAgendaFilter(
              agendaFilter === "ready_for_pickup" ? "all" : "ready_for_pickup"
            );
          }}
          className="flex flex-col justify-between gap-2.5 rounded-3xl bg-white p-4 text-left shadow-[0_10px_28px_rgba(2,62,138,0.06)] transition-shadow hover:shadow-[0_14px_34px_rgba(2,62,138,0.11)] cursor-pointer sm:p-5"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
              Listas para retiro
            </p>
            <span
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-xl",
                readyCount > 0
                  ? "bg-amber-50 text-amber-700"
                  : "bg-emerald-50 text-emerald-700"
              )}
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-0.5">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {readyCount}
            </p>
            <p className="text-xs text-[#4A5872]">esperando retiro QR</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode("agenda");
            setAgendaFilter(agendaFilter === "confirmed" ? "all" : "confirmed");
          }}
          className="flex flex-col justify-between gap-2.5 rounded-3xl bg-white p-4 text-left shadow-[0_10px_28px_rgba(2,62,138,0.06)] transition-shadow hover:shadow-[0_14px_34px_rgba(2,62,138,0.11)] cursor-pointer sm:p-5"
        >
          <div className="flex w-full items-start justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#4A5872]">
              Próximas confirmadas
            </p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EAF7FC] text-[#023E8A]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="space-y-0.5">
            <p className="text-2xl font-extrabold tracking-tight text-[#023E8A] tabular-nums">
              {confirmedCount}
            </p>
            <p className="text-xs text-[#4A5872]">por recibir</p>
          </div>
        </button>
      </section>

      {/* Workspace Mode Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div
          role="group"
          aria-label="Modo de visualización de reservas"
          className="inline-flex flex-wrap items-center gap-1.5"
        >
          {(
            [
              {
                key: "agenda" as const,
                label: `Agenda operativa (${activeBookings.length})`,
                icon: ListChecks,
              },
              {
                key: "calendario" as const,
                label: "Calendario",
                icon: CalendarIcon,
              },
              {
                key: "historial" as const,
                label: `Historial (${pastBookings.length})`,
                icon: History,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(tab.key)}
                className={cn(
                  "inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors cursor-pointer tabular-nums",
                  active
                    ? "bg-[#023E8A] text-white shadow-xs"
                    : "bg-white text-[#4A5872] shadow-[0_2px_10px_rgba(2,62,138,0.05)] hover:text-[#023E8A]"
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {(mode === "agenda" || mode === "historial") && (
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setHistoryPage(1);
              }}
              placeholder="Buscar cliente, código o bici..."
              aria-label="Buscar reservas"
              className="h-10 w-full rounded-full bg-white pl-10 pr-4 text-xs font-medium text-[#0B132B] shadow-[0_2px_10px_rgba(2,62,138,0.05)] placeholder:text-[#4A5872]/70 focus:outline-2 focus:outline-[#0077B6]"
            />
          </div>
        )}
      </div>

      {/* MODE 1: AGENDA OPERATIVA */}
      {mode === "agenda" && (
        <div className="space-y-5">
          {/* Status filter pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "all" as const, label: `Todas (${activeBookings.length})` },
                {
                  key: "received" as const,
                  label: `En taller (${receivedCount})`,
                },
                {
                  key: "confirmed" as const,
                  label: `Confirmadas (${confirmedCount})`,
                },
                {
                  key: "ready_for_pickup" as const,
                  label: `Listas retiro (${readyCount})`,
                },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                aria-pressed={agendaFilter === pill.key}
                onClick={() => setAgendaFilter(pill.key)}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer tabular-nums",
                  agendaFilter === pill.key
                    ? "bg-[#CAF0F8] text-[#023E8A]"
                    : "bg-white/80 text-[#4A5872] hover:bg-white hover:text-[#023E8A]"
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {filteredAgendaBookings.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.05)]">
              {normalizedQuery
                ? "No encontramos reservas que coincidan con tu búsqueda."
                : "No tienes reservas activas en esta vista."}
            </div>
          ) : (
            <div className="space-y-6">
              {receivedGroup.length > 0 && (
                <section className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#0077B6]">
                    <Wrench className="h-4 w-4" aria-hidden="true" />
                    En taller ahora ({receivedGroup.length})
                  </h3>
                  <div className="space-y-2.5">
                    {receivedGroup.map((b) => renderBookingRow(b, true))}
                  </div>
                </section>
              )}

              {todayConfirmedGroup.length > 0 && (
                <section className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#023E8A]">
                    <CalendarCheck className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                    Llegan hoy ({todayConfirmedGroup.length})
                  </h3>
                  <div className="space-y-2.5">
                    {todayConfirmedGroup.map((b) => renderBookingRow(b, false))}
                  </div>
                </section>
              )}

              {readyGroup.length > 0 && (
                <section className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-emerald-800">
                    <QrCode className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Listas para retiro ({readyGroup.length})
                  </h3>
                  <div className="space-y-2.5">
                    {readyGroup.map((b) => renderBookingRow(b, true))}
                  </div>
                </section>
              )}

              {upcomingConfirmedByDate.length > 0 && (
                <section className="space-y-4">
                  <h3 className="text-sm font-extrabold uppercase tracking-wide text-[#4A5872]">
                    Próximos días
                  </h3>
                  {upcomingConfirmedByDate.map(([dateStr, items]) => {
                    const dayUsed = (bookingsByDate.get(dateStr) ?? []).filter(
                      (b) => countsTowardCapacity(b.status)
                    ).length;
                    return (
                      <div key={dateStr} className="space-y-2">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <button
                            type="button"
                            onClick={() => {
                              openDayView(dateStr);
                              setMode("calendario");
                            }}
                            className="text-xs font-extrabold text-[#023E8A] hover:text-[#0077B6] cursor-pointer"
                          >
                            {formatBookingDate(dateStr)}
                          </button>
                          <span className="rounded-full bg-[#EAF7FC] px-2.5 py-0.5 text-[10px] font-bold text-[#0077B6] tabular-nums">
                            {dayUsed}/{maxDailyBikes} cupos
                          </span>
                        </div>
                        <div className="space-y-2">
                          {items.map((b) => renderBookingRow(b, false))}
                        </div>
                      </div>
                    );
                  })}
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: CALENDARIO (Día / Semana / Mes) */}
      {mode === "calendario" && (
        <div className="space-y-4">
          {/* Calendar sub-toolbar */}
          <div className="flex flex-col justify-between gap-3 rounded-3xl bg-[#023E8A] p-4 text-white shadow-[0_12px_30px_rgba(2,62,138,0.18)] sm:flex-row sm:items-center sm:px-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full bg-white/15 p-1">
                <button
                  type="button"
                  aria-label="Anterior"
                  onClick={() => shiftCalendar(-1)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnchorDate(todayStr)}
                  className="min-h-8 rounded-full px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/20 cursor-pointer"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  aria-label="Siguiente"
                  onClick={() => shiftCalendar(1)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors hover:bg-white/20 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <h3 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                {calendarTitle}
              </h3>
            </div>

            <div
              role="group"
              aria-label="Escala del calendario"
              className="inline-flex rounded-full bg-white/15 p-1"
            >
              {(
                [
                  { key: "day" as const, label: "Día" },
                  { key: "week" as const, label: "Semana" },
                  { key: "month" as const, label: "Mes" },
                ] as const
              ).map((g) => (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={granularity === g.key}
                  onClick={() => setGranularity(g.key)}
                  className={cn(
                    "min-h-8 rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                    granularity === g.key
                      ? "bg-white text-[#023E8A] shadow-xs"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status legend + period counter */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#4A5872]">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#023E8A]" />
                Confirmada
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#0077B6]" />
                En taller
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-600" />
                Lista para retiro
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-slate-400" />
                Completada
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose-600" />
                Piezas urgentes
              </span>
            </div>
            <span className="rounded-full bg-[#EAF7FC] px-3 py-1 font-bold text-[#023E8A] tabular-nums">
              {periodBookingsCount}{" "}
              {periodBookingsCount === 1 ? "cita" : "citas"} en{" "}
              {granularity === "day"
                ? "este día"
                : granularity === "week"
                  ? "esta semana"
                  : "este mes"}
            </span>
          </div>

          {/* VISTA DÍA */}
          {granularity === "day" && (
            <div className="space-y-4 rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                    Ocupación del día
                  </p>
                  <p className="text-sm font-extrabold text-[#023E8A] tabular-nums">
                    {dayCapacityUsed} de {maxDailyBikes} cupos ocupados
                  </p>
                </div>
                <div className="w-40">
                  <Progress
                    value={
                      maxDailyBikes > 0
                        ? Math.min(100, (dayCapacityUsed / maxDailyBikes) * 100)
                        : 0
                    }
                    tone={
                      dayCapacityUsed >= maxDailyBikes
                        ? "danger"
                        : dayCapacityUsed / Math.max(1, maxDailyBikes) >= 0.75
                          ? "warning"
                          : "brand"
                    }
                    size="sm"
                    aria-label={`Cupos ocupados: ${dayCapacityUsed} de ${maxDailyBikes}`}
                  />
                </div>
              </div>

              {dayBlockedReason !== undefined && (
                <div className="rounded-2xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                  Fecha bloqueada en tu agenda
                  {dayBlockedReason ? `: ${dayBlockedReason}` : "."}
                </div>
              )}

              {dayTimelineSlots.length === 0 ? (
                <p className="rounded-2xl bg-[#F7FBFE] p-6 text-center text-xs text-[#4A5872]">
                  No hay bloques horarios ni reservas programadas para este día.
                </p>
              ) : (
                <div className="divide-y divide-[#E6EFF6]">
                  {dayTimelineSlots.map((slot) => {
                    const slotBookings = dayBookings.filter(
                      (b) => normalizeTimeHHMM(b.scheduled_time) === slot.time
                    );
                    const slotActiveCount = slotBookings.filter((b) =>
                      countsTowardCapacity(b.status)
                    ).length;
                    const slotFull =
                      !slot.isExtra &&
                      slot.capacity > 0 &&
                      slotActiveCount >= slot.capacity;
                    return (
                      <div
                        key={slot.time}
                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-start"
                      >
                        <div className="flex w-28 shrink-0 flex-row items-center gap-2 sm:flex-col sm:items-start sm:gap-1.5">
                          <span className="inline-flex rounded-xl bg-[#EAF7FC] px-2.5 py-1 text-xs font-extrabold text-[#023E8A] tabular-nums">
                            {slot.time}
                          </span>
                          {!slot.isExtra && (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums",
                                slotFull
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-emerald-50 text-emerald-700"
                              )}
                            >
                              {slotActiveCount}/{slot.capacity} cupos
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          {slotBookings.length === 0 ? (
                            <div className="rounded-xl bg-[#F7FBFE] px-3.5 py-2.5 text-xs text-[#4A5872]">
                              Disponible · {slot.capacity}{" "}
                              {slot.capacity === 1 ? "cupo" : "cupos"}
                            </div>
                          ) : (
                            slotBookings.map((b) => renderBookingRow(b, false))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* VISTA SEMANA */}
          {granularity === "week" && (
            <div className="overflow-x-auto pb-1">
              <div className="grid min-w-[760px] grid-cols-7 gap-2.5">
                {weekDays.map((dateStr, idx) => {
                  const isToday = dateStr === todayStr;
                  const items = bookingsByDate.get(dateStr) ?? [];
                  const dayUsed = items.filter((b) =>
                    countsTowardCapacity(b.status)
                  ).length;
                  const isBlocked = blockedByDate.has(dateStr);
                  const dayNum = parseDateStr(dateStr).getDate();
                  const occupancyPct =
                    maxDailyBikes > 0
                      ? Math.min(100, Math.round((dayUsed / maxDailyBikes) * 100))
                      : 0;

                  return (
                    <div
                      key={dateStr}
                      className={cn(
                        "flex h-[390px] flex-col rounded-2xl bg-white p-3 shadow-[0_6px_18px_rgba(2,62,138,0.05)]",
                        isToday && "ring-2 ring-[#023E8A]/85"
                      )}
                    >
                      <div className="shrink-0 space-y-2 border-b border-[#E6EFF6] pb-2.5">
                        <button
                          type="button"
                          onClick={() => openDayView(dateStr)}
                          className="flex w-full items-center justify-between gap-1 text-left cursor-pointer"
                        >
                          <div className="space-y-0.5">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-[#4A5872]">
                              {WEEKDAY_SHORT_LABELS[idx]}
                            </p>
                            {isToday ? (
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#023E8A] text-sm font-extrabold text-white tabular-nums">
                                {dayNum}
                              </span>
                            ) : (
                              <p className="text-base font-extrabold text-[#023E8A] tabular-nums">
                                {dayNum}
                              </p>
                            )}
                          </div>
                          {isBlocked ? (
                            <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-800">
                              Bloq.
                            </span>
                          ) : (
                            <span
                              className={cn(
                                "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                                dayUsed >= maxDailyBikes && maxDailyBikes > 0
                                  ? "bg-rose-100 text-rose-800"
                                  : dayUsed > 0
                                    ? "bg-[#EAF7FC] text-[#0077B6]"
                                    : "bg-slate-100 text-slate-500"
                              )}
                            >
                              {dayUsed}/{maxDailyBikes}
                            </span>
                          )}
                        </button>
                        {!isBlocked && (
                          <div
                            aria-hidden="true"
                            className="h-1 w-full overflow-hidden rounded-full bg-[#EAF7FC]"
                          >
                            <div
                              className={cn(
                                "h-full rounded-full transition-[width] duration-200",
                                occupancyPct >= 100
                                  ? "bg-rose-500"
                                  : occupancyPct >= 75
                                    ? "bg-amber-500"
                                    : "bg-[#0077B6]"
                              )}
                              style={{ width: `${occupancyPct}%` }}
                            />
                          </div>
                        )}
                      </div>

                      <div className="ici-modal-scroll mt-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
                        {items.length === 0 ? (
                          <p className="pt-8 text-center text-[11px] text-[#4A5872]/60">
                            Libre
                          </p>
                        ) : (
                          items.map((b) => {
                            const alert = b.bike_id
                              ? alertsByBikeId.get(b.bike_id)
                              : undefined;
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setSelectedBookingId(b.id)}
                                className={cn(
                                  "w-full shrink-0 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer",
                                  getCalendarPillClasses(b.status)
                                )}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[10px] font-extrabold tabular-nums">
                                    {formatBookingTime(b.scheduled_time)}
                                  </span>
                                  {alert && alert.danger > 0 && (
                                    <span
                                      aria-label="Piezas urgentes en pauta"
                                      className="h-1.5 w-1.5 rounded-full bg-rose-600"
                                    />
                                  )}
                                </div>
                                <p className="truncate text-[11px] font-bold">
                                  {b.customer_name}
                                </p>
                                <p className="truncate text-[10px] opacity-80">
                                  {b.service_label} · {b.bike_brand}
                                </p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VISTA MES */}
          {granularity === "month" && (
            <div className="overflow-x-auto rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
              <div className="min-w-[640px] space-y-2">
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAY_SHORT_LABELS.map((label) => (
                    <div
                      key={label}
                      className="pb-1 text-center text-[11px] font-bold uppercase tracking-wide text-[#4A5872]"
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {monthGridDays.map((dateStr) => {
                    const parsed = parseDateStr(dateStr);
                    const inMonth = parsed.getMonth() === currentMonthIndex;
                    const isToday = dateStr === todayStr;
                    const items = bookingsByDate.get(dateStr) ?? [];
                    const dayUsed = items.filter((b) =>
                      countsTowardCapacity(b.status)
                    ).length;
                    const isBlocked = blockedByDate.has(dateStr);

                    return (
                      <div
                        key={dateStr}
                        onClick={() => openDayView(dateStr)}
                        className={cn(
                          "flex h-[118px] flex-col gap-1.5 overflow-hidden rounded-2xl p-2 transition-colors hover:bg-[#EAF7FC]/75 cursor-pointer",
                          inMonth ? "bg-[#F7FBFE]" : "bg-slate-50/60 opacity-60",
                          isToday && "bg-white ring-2 ring-[#023E8A]/85 hover:bg-white"
                        )}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDayView(dateStr);
                          }}
                          className="flex w-full shrink-0 items-center justify-between gap-1 text-left cursor-pointer"
                        >
                          {isToday ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#023E8A] text-[11px] font-extrabold text-white tabular-nums">
                              {parsed.getDate()}
                            </span>
                          ) : (
                            <span className="text-xs font-extrabold text-[#023E8A] tabular-nums">
                              {parsed.getDate()}
                            </span>
                          )}
                          {isBlocked ? (
                            <span className="rounded-full bg-rose-100 px-1.5 text-[9px] font-bold text-rose-800">
                              Bloq.
                            </span>
                          ) : dayUsed > 0 ? (
                            <span
                              className={cn(
                                "rounded-full px-1.5 text-[9px] font-bold tabular-nums",
                                dayUsed >= maxDailyBikes && maxDailyBikes > 0
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-[#CAF0F8] text-[#023E8A]"
                              )}
                            >
                              {dayUsed}/{maxDailyBikes}
                            </span>
                          ) : null}
                        </button>

                        <div className="min-h-0 flex-1 space-y-1 overflow-hidden">
                          {items.slice(0, 2).map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBookingId(b.id);
                              }}
                              className={cn(
                                "block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[10px] font-bold cursor-pointer",
                                getCalendarPillClasses(b.status)
                              )}
                            >
                              {formatBookingTime(b.scheduled_time)}{" "}
                              {b.customer_name.split(" ")[0]}
                            </button>
                          ))}
                          {items.length > 2 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openDayView(dateStr);
                              }}
                              className="w-full px-1 text-left text-[10px] font-bold text-[#0077B6] hover:underline cursor-pointer"
                            >
                              +{items.length - 2} más
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: HISTORIAL */}
      {mode === "historial" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: "all" as const, label: `Todas (${pastBookings.length})` },
                  {
                    key: "completed" as const,
                    label: `Completadas (${pastBookings.filter((b) => b.status === "completed").length})`,
                  },
                  {
                    key: "cancelled" as const,
                    label: `Canceladas / No asistió (${pastBookings.filter((b) => b.status !== "completed").length})`,
                  },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  aria-pressed={historyFilter === pill.key}
                  onClick={() => {
                    setHistoryFilter(pill.key);
                    setHistoryPage(1);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer tabular-nums",
                    historyFilter === pill.key
                      ? "bg-[#CAF0F8] text-[#023E8A]"
                      : "bg-white/80 text-[#4A5872] hover:bg-white hover:text-[#023E8A]"
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4A5872]">
              <span>Por página:</span>
              {([5, 10, 20] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={historyPageSize === size}
                  onClick={() => {
                    setHistoryPageSize(size);
                    setHistoryPage(1);
                  }}
                  className={cn(
                    "min-w-8 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer tabular-nums",
                    historyPageSize === size
                      ? "bg-[#023E8A] text-white"
                      : "bg-white text-[#4A5872] hover:bg-[#EAF7FC] hover:text-[#023E8A]"
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {filteredHistoryBookings.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.05)]">
              No hay reservas en el historial para este filtro.
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {paginatedHistoryBookings.map((b) => renderBookingRow(b, true))}
              </div>

              <div className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_6px_20px_rgba(2,62,138,0.05)] sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs font-semibold text-[#4A5872] tabular-nums">
                  Mostrando {historyStartIdx + 1}–
                  {Math.min(
                    historyStartIdx + historyPageSize,
                    filteredHistoryBookings.length
                  )}{" "}
                  de {filteredHistoryBookings.length}
                </p>

                {totalHistoryPages > 1 && (
                  <nav
                    aria-label="Paginación del historial"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <button
                      type="button"
                      disabled={safeHistoryPage <= 1}
                      onClick={() => goToHistoryPage(safeHistoryPage - 1)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#F7FBFE] px-3 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#EAF7FC] disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      Anterior
                    </button>

                    {visibleHistoryPages.map((entry, idx) =>
                      entry === "ellipsis" ? (
                        <span
                          key={`ellipsis-${idx}`}
                          aria-hidden="true"
                          className="px-1.5 text-xs font-bold text-[#4A5872]"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={entry}
                          type="button"
                          aria-current={
                            safeHistoryPage === entry ? "page" : undefined
                          }
                          onClick={() => goToHistoryPage(entry)}
                          className={cn(
                            "inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2.5 text-xs font-bold transition-colors cursor-pointer tabular-nums",
                            safeHistoryPage === entry
                              ? "bg-[#023E8A] text-white"
                              : "bg-[#F7FBFE] text-[#4A5872] hover:bg-[#EAF7FC] hover:text-[#023E8A]"
                          )}
                        >
                          {entry}
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      disabled={safeHistoryPage >= totalHistoryPages}
                      onClick={() => goToHistoryPage(safeHistoryPage + 1)}
                      className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#F7FBFE] px-3 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#EAF7FC] disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
                    >
                      Siguiente
                      <ChevronRight
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <WorkshopWorkOrderDrawer
        workshopName={workshopName}
        booking={selectedBooking}
        existingReports={
          selectedBooking
            ? reportsByBookingId.get(selectedBooking.id) ?? []
            : []
        }
        linkedBike={
          selectedBooking?.bike_id
            ? bikesById.get(selectedBooking.bike_id) ?? null
            : null
        }
        linkedBikeStatuses={
          selectedBooking?.bike_id
            ? statusesByBikeId.get(selectedBooking.bike_id) ?? []
            : []
        }
        open={selectedBooking !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedBookingId(null);
        }}
        onGoToPickupQr={onGoToPickupQr}
        onFeedback={onFeedback}
      />
    </div>
  );
}
