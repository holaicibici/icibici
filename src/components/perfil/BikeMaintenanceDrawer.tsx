"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Bike,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Clock,
  Cog,
  Compass,
  Disc,
  Gauge,
  Hand,
  History,
  Info,
  Loader2,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { EDITORIAL_EASE, TACTILE_SPRING } from "@/components/motion/presets";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress, SegmentedHealthBar } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BIKE_TYPES, COMMUNES, SERVICES } from "@/lib/catalog";
import { formatBookingDate } from "@/lib/bookings";
import {
  EQUIPMENT_FLAG_DEFINITIONS,
  MAINTENANCE_LEVEL_GUIDES,
  SELF_CARE_ITEMS,
  VISIT_CYCLES,
  type EquipmentFlagKey,
  type MaintenanceSystemKey,
  type UsageCondition,
} from "@/lib/maintenance/schedule-catalog";
import {
  evaluateBikeMaintenance,
  type BikeMaintenanceInput,
  type ComponentStatusInput,
  type EvaluatedComponent,
  type WearLevel,
} from "@/lib/maintenance/wear-engine";
import {
  logBikeComponentMaintenanceAction,
  resetCyclistComponentLogAction,
  updateBikeMaintenanceSettingsAction,
} from "@/app/mi-perfil/actions";
import { cn } from "@/lib/utils";

export interface DrawerBikeRecord extends BikeMaintenanceInput {
  nickname: string | null;
  brand: string;
  model: string | null;
  photo_path: string | null;
}

export interface DrawerServiceHistoryItem {
  booking_id: number;
  bike_id: number;
  service_label: string;
  scheduled_date: string;
  completed_at: string | null;
  workshop_name: string;
  workshop_commune_slug: string;
  mechanic_notes: string | null;
  is_previous_owner: boolean;
  component_reports: {
    component_label: string;
    status: string;
    note: string | null;
  }[];
}

interface BikeMaintenanceDrawerProps {
  bike: DrawerBikeRecord | null;
  componentStatuses: ComponentStatusInput[];
  bikeServiceHistory: DrawerServiceHistoryItem[];
  defaultCommuneSlug: string;
  isTransferPending: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigateSearch?: (params: URLSearchParams) => void;
}

type DrawerTabKey = "piezas" | "cuidados" | "historial";
type WearFilterKey = "all" | WearLevel;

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

function formatKmNumber(value: number): string {
  return Math.round(value).toLocaleString("es-CL");
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatServiceShortName(serviceSlug: string): string {
  const found = SERVICES.find((s) => s.slug === serviceSlug);
  if (!found) return "Agendar";
  switch (found.slug) {
    case "cambio-de-cadena":
      return "Agendar cambio";
    case "revision-de-frenos":
      return "Agendar frenos";
    case "purga-de-frenos-hidraulicos":
      return "Agendar purga";
    case "ajuste-de-cambios":
      return "Agendar ajuste";
    case "cambio-de-neumatico-o-camara":
      return "Agendar neumático";
    case "centrado-de-rueda":
      return "Agendar centrado";
    case "servicio-de-suspension":
      return "Agendar suspensión";
    case "revision-y-diagnostico":
      return "Agendar revisión";
    default:
      return "Agendar mantención";
  }
}

function getLevelBadgeVariant(level: WearLevel): "success" | "warning" | "danger" {
  if (level === "danger") return "danger";
  if (level === "warning") return "warning";
  return "success";
}

function LevelIcon({ level, className }: { level: WearLevel; className?: string }) {
  if (level === "danger") {
    return <AlertCircle className={cn("h-3.5 w-3.5 shrink-0", className)} aria-hidden="true" />;
  }
  if (level === "warning") {
    return <AlertTriangle className={cn("h-3.5 w-3.5 shrink-0", className)} aria-hidden="true" />;
  }
  return <CheckCircle2 className={cn("h-3.5 w-3.5 shrink-0", className)} aria-hidden="true" />;
}

function SystemIcon({
  systemKey,
  className,
}: {
  systemKey: MaintenanceSystemKey;
  className?: string;
}) {
  const cls = cn("h-3.5 w-3.5 shrink-0", className);
  switch (systemKey) {
    case "transmision":
      return <Cog className={cls} aria-hidden="true" />;
    case "frenos":
      return <Disc className={cls} aria-hidden="true" />;
    case "ruedas":
      return <CircleDot className={cls} aria-hidden="true" />;
    case "suspension":
      return <Sliders className={cls} aria-hidden="true" />;
    case "direccion_cuadro":
      return <Compass className={cls} aria-hidden="true" />;
    case "contacto":
      return <Hand className={cls} aria-hidden="true" />;
    case "sistema_electrico":
      return <Zap className={cls} aria-hidden="true" />;
    case "seguridad_urbana":
      return <Shield className={cls} aria-hidden="true" />;
    default:
      return <Wrench className={cls} aria-hidden="true" />;
  }
}

function getNotePlaceholder(systemKey: MaintenanceSystemKey): string {
  switch (systemKey) {
    case "transmision":
      return "Ej. Cadena KMC 11v instalada en casa";
    case "frenos":
      return "Ej. Pastillas Shimano nuevas o sangrado externo";
    case "ruedas":
      return "Ej. Rellené sellante tubeless o cambié neumático";
    case "suspension":
      return "Ej. Mantención de botellas en taller externo";
    case "direccion_cuadro":
      return "Ej. Engrasado y apriete a torque en casa";
    case "contacto":
      return "Ej. Puños o cinta nueva instalada por mi cuenta";
    case "sistema_electrico":
      return "Ej. Revisión de batería o conectores fuera de icibici";
    default:
      return "Ej. Hecho en casa o en un taller externo";
  }
}

function formatRuleCadence(
  km: number | null,
  months: number | null
): string {
  const parts: string[] = [];
  if (km !== null) parts.push(`${formatKmNumber(km)} km`);
  if (months !== null) parts.push(months === 1 ? "1 mes" : `${months} meses`);
  return parts.join(" o ");
}

function BikeMaintenanceDrawerInner({
  bike,
  componentStatuses,
  bikeServiceHistory,
  defaultCommuneSlug,
  isTransferPending,
  onNavigateSearch,
}: {
  bike: DrawerBikeRecord;
  componentStatuses: ComponentStatusInput[];
  bikeServiceHistory: DrawerServiceHistoryItem[];
  defaultCommuneSlug: string;
  isTransferPending: boolean;
  onNavigateSearch?: (params: URLSearchParams) => void;
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const initialUsage: UsageCondition =
    bike.usage_condition === "severo" ? "severo" : "normal";
  const initialKm = Math.max(0, Math.round(bike.odometer_km ?? 0));

  const [tab, setTab] = React.useState<DrawerTabKey>("piezas");
  const [filter, setFilter] = React.useState<WearFilterKey>("all");
  const [showEquipment, setShowEquipment] = React.useState(false);

  const [localOdometer, setLocalOdometer] = React.useState<number>(initialKm);
  const [kmInput, setKmInput] = React.useState<string>(String(initialKm));
  const [isEditingKm, setIsEditingKm] = React.useState(false);
  const [localUsage, setLocalUsage] = React.useState<UsageCondition>(initialUsage);
  const [localFlagsOverride, setLocalFlagsOverride] = React.useState<
    Record<string, boolean>
  >(() => {
    const raw = bike.equipment_flags;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === "boolean") out[k] = v;
    }
    return out;
  });

  const [savingSettings, setSavingSettings] = React.useState(false);
  const [busyComponentKey, setBusyComponentKey] = React.useState<string | null>(
    null
  );
  const [loggingKey, setLoggingKey] = React.useState<string | null>(null);
  const [logActionType, setLogActionType] = React.useState<"cambio" | "servicio">(
    "servicio"
  );
  const [logNote, setLogNote] = React.useState("");
  const [expandedInfoKey, setExpandedInfoKey] = React.useState<string | null>(
    null
  );
  const [feedback, setFeedback] = React.useState<{
    error?: string;
    success?: string;
  } | null>(null);

  const effectiveBike: BikeMaintenanceInput = React.useMemo(
    () => ({
      ...bike,
      odometer_km: localOdometer,
      usage_condition: localUsage,
      equipment_flags: localFlagsOverride,
    }),
    [bike, localOdometer, localUsage, localFlagsOverride]
  );

  const report = React.useMemo(
    () => evaluateBikeMaintenance(effectiveBike, componentStatuses),
    [effectiveBike, componentStatuses]
  );

  const [openSystems, setOpenSystems] = React.useState<Set<string>>(() => {
    const alertSystems = report.systems
      .filter((s) => s.dangerCount > 0 || s.warningCount > 0)
      .map((s) => s.key);
    if (alertSystems.length > 0) return new Set(alertSystems);
    return new Set(report.systems.slice(0, 2).map((s) => s.key));
  });

  const bikeTitle = bike.nickname
    ? `${bike.nickname} (${bike.brand})`
    : `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`;
  const bikeTypeLabel =
    BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
    bike.bike_type_slug;

  const applicableFlags = React.useMemo(
    () =>
      EQUIPMENT_FLAG_DEFINITIONS.filter((def) =>
        def.applicableBikeTypes.includes(report.scheduleType)
      ),
    [report.scheduleType]
  );

  const filteredSystems = React.useMemo(() => {
    if (filter === "all") return report.systems;
    return report.systems
      .map((sys) => ({
        ...sys,
        components: sys.components.filter((c) => c.level === filter),
      }))
      .filter((sys) => sys.components.length > 0);
  }, [report.systems, filter]);

  const visitCycle = VISIT_CYCLES[report.scheduleType];
  const isSevere = localUsage === "severo";
  const selfCareItems = SELF_CARE_ITEMS.filter(
    (item) => !item.onlyElectric || report.scheduleType === "electrica"
  );

  function toggleSystem(systemKey: string) {
    setOpenSystems((prev) => {
      const next = new Set(prev);
      if (next.has(systemKey)) next.delete(systemKey);
      else next.add(systemKey);
      return next;
    });
  }

  async function persistOdometer(nextKm: number) {
    if (isTransferPending || savingSettings) return;
    const clamped = Math.max(0, Math.min(500_000, Math.round(nextKm)));
    const prevKm = localOdometer;
    setFeedback(null);
    setLocalOdometer(clamped);
    setKmInput(String(clamped));
    setIsEditingKm(false);
    setSavingSettings(true);
    try {
      const res = await updateBikeMaintenanceSettingsAction({
        bikeId: bike.id,
        odometerKm: clamped,
      });
      if (res.error) {
        setLocalOdometer(prevKm);
        setKmInput(String(prevKm));
        setFeedback({ error: res.error });
        return;
      }
      setFeedback({ success: `Kilometraje actualizado a ${formatKmNumber(clamped)} km.` });
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function persistUsage(nextUsage: UsageCondition) {
    if (isTransferPending || savingSettings || nextUsage === localUsage) return;
    const prevUsage = localUsage;
    setFeedback(null);
    setLocalUsage(nextUsage);
    setSavingSettings(true);
    try {
      const res = await updateBikeMaintenanceSettingsAction({
        bikeId: bike.id,
        usageCondition: nextUsage,
      });
      if (res.error) {
        setLocalUsage(prevUsage);
        setFeedback({ error: res.error });
        return;
      }
      setFeedback({
        success:
          nextUsage === "severo"
            ? "Modo severo activado: los intervalos por km y uso se redujeron a la mitad."
            : "Modo normal activado.",
      });
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function persistFlagToggle(flagKey: EquipmentFlagKey, nextVal: boolean) {
    if (isTransferPending || savingSettings) return;
    const prev = localFlagsOverride;
    const nextFlags = { ...localFlagsOverride, [flagKey]: nextVal };
    setFeedback(null);
    setLocalFlagsOverride(nextFlags);
    setSavingSettings(true);
    try {
      const res = await updateBikeMaintenanceSettingsAction({
        bikeId: bike.id,
        equipmentFlags: nextFlags,
      });
      if (res.error) {
        setLocalFlagsOverride(prev);
        setFeedback({ error: res.error });
        return;
      }
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleConfirmLog(item: EvaluatedComponent) {
    if (isTransferPending || busyComponentKey !== null) return;
    setFeedback(null);
    setBusyComponentKey(item.key);
    try {
      const res = await logBikeComponentMaintenanceAction({
        bikeId: bike.id,
        componentKey: item.key,
        componentLabel: item.label,
        actionPerformed: logActionType,
        note: logNote || undefined,
      });
      if (res.error) {
        setFeedback({ error: res.error });
        return;
      }
      setLoggingKey(null);
      setLogNote("");
      setFeedback({
        success:
          res.success ||
          `${item.label} actualizado y reiniciado desde ${formatKmNumber(localOdometer)} km.`,
      });
      router.refresh();
    } finally {
      setBusyComponentKey(null);
    }
  }

  async function handleUndoLog(item: EvaluatedComponent) {
    if (isTransferPending || busyComponentKey !== null) return;
    setFeedback(null);
    setBusyComponentKey(item.key);
    try {
      const res = await resetCyclistComponentLogAction({
        bikeId: bike.id,
        componentKey: item.key,
      });
      if (res.error) {
        setFeedback({ error: res.error });
        return;
      }
      setFeedback({ success: `Se deshizo el registro manual de ${item.label}.` });
      router.refresh();
    } finally {
      setBusyComponentKey(null);
    }
  }

  function handleKmSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = kmInput.replace(/\D+/g, "");
    if (!cleaned) {
      setFeedback({ error: "Ingresa un número válido de kilómetros." });
      return;
    }
    void persistOdometer(Number(cleaned));
  }

  const bookingBaseQuery = `tipo=${encodeURIComponent(bike.bike_type_slug)}&comuna=${encodeURIComponent(defaultCommuneSlug)}&bici=${bike.id}`;
  const pendingAlertsCount =
    report.summary.dangerCount + report.summary.warningCount;

  return (
    <>
      <DrawerHeader className="shrink-0 space-y-2.5 bg-white py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border border-[#ADE8F4] bg-[#EAF7FC]">
              {bike.photo_path ? (
                <Image
                  src={bike.photo_path}
                  alt={bikeTitle}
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
            <div className="min-w-0">
              <DrawerTitle className="truncate text-lg sm:text-xl">
                {bikeTitle}
              </DrawerTitle>
              <DrawerDescription className="flex flex-wrap items-center gap-1.5 text-xs">
                <span>{bikeTypeLabel}</span>
                {report.usesRutaFallback && (
                  <span className="rounded-full bg-[#EAF7FC] px-2 py-0.5 text-[11px] font-semibold text-[#0077B6]">
                    Pauta basada en Ruta
                  </span>
                )}
                {isTransferPending && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    Solo lectura · Transferencia pendiente
                  </span>
                )}
              </DrawerDescription>
            </div>
          </div>

          <DrawerClose
            aria-label="Cerrar pauta de mantención"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/50 hover:text-[#023E8A] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DrawerClose>
        </div>

        {/* Odometer + Usage Condition + Strava-ready bar */}
        <div className="rounded-2xl bg-[#F7FBFE] p-2.5 sm:p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#023E8A] text-white">
                <Gauge className="h-4 w-4" aria-hidden="true" />
              </span>
              {isEditingKm ? (
                <form
                  onSubmit={handleKmSubmit}
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <label htmlFor="drawer-km-input" className="sr-only">
                    Kilometraje actual
                  </label>
                  <input
                    id="drawer-km-input"
                    type="number"
                    min={0}
                    max={500000}
                    step={1}
                    value={kmInput}
                    onChange={(e) => setKmInput(e.target.value)}
                    className="h-9 w-28 rounded-xl border border-[#0077B6] bg-white px-2.5 text-sm font-bold text-[#023E8A] tabular-nums"
                  />
                  <span className="text-xs font-semibold text-[#4A5872]">km</span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={savingSettings}
                    className="h-9 px-3 text-xs"
                  >
                    {savingSettings ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      "Guardar"
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsEditingKm(false);
                      setKmInput(String(localOdometer));
                    }}
                    className="h-9 px-2 text-xs text-[#4A5872]"
                  >
                    Cancelar
                  </Button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#4A5872]">
                      Kilometraje actual
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#023E8A] tabular-nums">
                        {formatKmNumber(localOdometer)} km
                      </span>
                      {!isTransferPending && (
                        <button
                          type="button"
                          onClick={() => {
                            setKmInput(String(localOdometer));
                            setIsEditingKm(true);
                          }}
                          className="text-xs font-bold text-[#0077B6] underline hover:text-[#023E8A] cursor-pointer"
                        >
                          Editar
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                title="Próximamente podrás conectar Strava para sincronizar tus kilómetros automáticamente y calcular el desgaste real en vivo."
                className="inline-flex items-center gap-1 rounded-full border border-[#FC4C02]/25 bg-[#FC4C02]/8 px-2.5 py-1 text-[11px] font-bold text-[#C2410C]"
              >
                <Activity className="h-3 w-3" aria-hidden="true" />
                Strava · Próximamente
              </span>

              <div
                role="group"
                aria-label="Condición de uso de la bicicleta"
                className="inline-flex rounded-xl border border-[#ADE8F4] bg-white p-0.5"
              >
                <button
                  type="button"
                  disabled={isTransferPending || savingSettings}
                  aria-pressed={localUsage === "normal"}
                  onClick={() => void persistUsage("normal")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-60 cursor-pointer",
                    localUsage === "normal"
                      ? "bg-[#023E8A] text-white"
                      : "text-[#4A5872] hover:text-[#023E8A]"
                  )}
                >
                  Normal
                </button>
                <button
                  type="button"
                  disabled={isTransferPending || savingSettings}
                  aria-pressed={localUsage === "severo"}
                  onClick={() => void persistUsage("severo")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors disabled:opacity-60 cursor-pointer",
                    localUsage === "severo"
                      ? "bg-amber-500 text-[#0B132B]"
                      : "text-[#4A5872] hover:text-[#023E8A]"
                  )}
                >
                  Severo
                </button>
              </div>
            </div>
          </div>

          {!isTransferPending && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EFF6] pt-2">
              <span className="text-[11px] text-[#4A5872]">
                Simular o sumar recorrido:
              </span>
              <div className="flex items-center gap-1.5">
                {[50, 150, 500].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    disabled={savingSettings}
                    onClick={() => void persistOdometer(localOdometer + delta)}
                    className="rounded-lg border border-[#ADE8F4] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0077B6] transition-colors hover:border-[#0077B6] hover:bg-[#EAF7FC] disabled:opacity-50 cursor-pointer tabular-nums"
                  >
                    +{delta} km
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Summary health bar + equipment trigger */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#023E8A]">
              Estado general ({report.summary.total} piezas)
            </p>
            <button
              type="button"
              aria-expanded={showEquipment}
              onClick={() => setShowEquipment((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer",
                showEquipment
                  ? "border-[#023E8A] bg-[#023E8A] text-white"
                  : "border-[#ADE8F4] bg-white text-[#023E8A] hover:border-[#0077B6] hover:bg-[#F7FBFE]"
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Equipamiento
            </button>
          </div>
          <SegmentedHealthBar
            okCount={report.summary.okCount}
            warningCount={report.summary.warningCount}
            dangerCount={report.summary.dangerCount}
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  key: "all" as const,
                  label: `Todos (${report.summary.total})`,
                },
                {
                  key: "danger" as const,
                  label: `Por cambiar (${report.summary.dangerCount})`,
                  dot: "bg-rose-600",
                },
                {
                  key: "warning" as const,
                  label: `Por revisar (${report.summary.warningCount})`,
                  dot: "bg-amber-500",
                },
                {
                  key: "ok" as const,
                  label: `Al día (${report.summary.okCount})`,
                  dot: "bg-emerald-500",
                },
              ] satisfies { key: WearFilterKey; label: string; dot?: string }[]
            ).map((pill) => {
              const active = filter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilter(pill.key);
                    if (tab !== "piezas") setTab("piezas");
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer tabular-nums",
                    active
                      ? "border-[#023E8A] bg-[#023E8A] text-white"
                      : "border-[#ADE8F4] bg-white text-[#4A5872] hover:border-[#0077B6] hover:text-[#023E8A]"
                  )}
                >
                  {pill.dot && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-2 w-2 rounded-full",
                        active ? "bg-white" : pill.dot
                      )}
                    />
                  )}
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </DrawerHeader>

      <div className="ici-modal-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
        {feedback?.error && (
          <div
            role="alert"
            className="flex items-start justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900"
          >
            <span>{feedback.error}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="shrink-0 font-bold underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {feedback?.success && (
          <div
            role="status"
            className="flex items-start justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          >
            <span>{feedback.success}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="shrink-0 font-bold underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        <AnimatePresence initial={false}>
          {showEquipment && (
            <motion.section
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{
                duration: prefersReduced ? 0 : 0.22,
                ease: EDITORIAL_EASE,
              }}
              aria-label="Configurar equipamiento opcional"
              className="rounded-2xl border border-[#0077B6]/35 bg-[#EAF7FC]/60 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-extrabold text-[#023E8A]">
                    Configurar equipamiento de tu bici
                  </h3>
                  <p className="text-xs text-[#4A5872]">
                    Activa solo las piezas opcionales que tiene tu bicicleta para ajustar esta pauta.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEquipment(false)}
                  className="text-xs font-bold text-[#0077B6] hover:text-[#023E8A] cursor-pointer"
                >
                  Listo
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {applicableFlags.map((flag) => {
                  const checked = Boolean(report.equipmentFlags[flag.key]);
                  return (
                    <div
                      key={flag.key}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#ADE8F4]/80 bg-white p-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-bold text-[#023E8A]">
                          {flag.label}
                        </p>
                        <p className="text-[11px] leading-snug text-[#4A5872]">
                          {flag.description}
                        </p>
                      </div>
                      <Switch
                        checked={checked}
                        disabled={isTransferPending || savingSettings}
                        aria-label={flag.label}
                        onCheckedChange={(val) =>
                          void persistFlagToggle(flag.key, val)
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <Tabs
          value={tab}
          onValueChange={(next) => setTab(next as DrawerTabKey)}
          className="space-y-4"
        >
          <TabsList className="w-full gap-2 rounded-full border-0 bg-transparent p-0">
            <TabsTrigger value="piezas" className="rounded-full">
              <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Piezas</span>
            </TabsTrigger>
            <TabsTrigger value="cuidados" className="rounded-full">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Cuidados</span>
            </TabsTrigger>
            <TabsTrigger value="historial" className="rounded-full">
              <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Historial ({bikeServiceHistory.length})</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: PIEZAS Y DESGASTE */}
          <TabsContent value="piezas" className="space-y-3">
            {localUsage === "severo" && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <p>
                  <strong>Uso severo activo</strong> (lluvia, barro, polvo, carga o competencia): los plazos de desgaste se acortan a la mitad. Los vencimientos fijos por tiempo (líquidos de freno, sellante, puños o cinta) se mantienen iguales.
                </p>
              </div>
            )}

            {filteredSystems.length === 0 ? (
              <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-6 text-center space-y-2">
                <p className="text-sm font-bold text-[#023E8A]">
                  No hay piezas en esta categoría
                </p>
                <p className="text-xs text-[#4A5872]">
                  Cambia el filtro para revisar el resto de los componentes de tu bicicleta.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFilter("all")}
                >
                  Ver todas las piezas
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSystems.map((sys) => {
                  const isOpen =
                    filter !== "all" || openSystems.has(sys.key);
                  return (
                    <section
                      key={sys.key}
                      className="overflow-hidden rounded-2xl border border-[#3350d3] bg-white shadow-[0_2px_10px_rgba(51,80,211,0.08)]"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggleSystem(sys.key)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 bg-[#3350d3] px-3.5 py-2.5 text-left text-white transition-colors hover:bg-[#2942b8] cursor-pointer",
                          isOpen && "border-b border-[#3350d3]"
                        )}
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-[#3350d3]">
                            <SystemIcon systemKey={sys.key} />
                          </span>
                          <span className="text-[13px] font-extrabold tracking-tight text-white sm:text-sm">
                            {sys.label}
                          </span>
                          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                            {sys.components.length}
                          </span>
                          {sys.dangerCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold text-rose-900 tabular-nums">
                              {sys.dangerCount} urgente
                              {sys.dangerCount > 1 ? "s" : ""}
                            </span>
                          )}
                          {sys.warningCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-950 tabular-nums">
                              {sys.warningCount} revisar
                            </span>
                          )}
                        </div>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={
                            prefersReduced ? { duration: 0 } : TACTILE_SPRING
                          }
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#3350d3]"
                        >
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={
                              prefersReduced
                                ? { opacity: 1 }
                                : { opacity: 0, height: 0 }
                            }
                            animate={{ opacity: 1, height: "auto" }}
                            exit={
                              prefersReduced
                                ? { opacity: 0 }
                                : { opacity: 0, height: 0 }
                            }
                            transition={{
                              duration: prefersReduced ? 0 : 0.22,
                              ease: EDITORIAL_EASE,
                            }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-2 bg-white p-2.5 sm:p-3">
                              {sys.components.map((item) => {
                                const isLogging = loggingKey === item.key;
                                const isBusy = busyComponentKey === item.key;
                                const isInfoOpen = expandedInfoKey === item.key;
                                const showBookBtn =
                                  !isTransferPending &&
                                  (item.level === "danger" ||
                                    item.level === "warning");

                                return (
                                  <article
                                    key={item.key}
                                    className={cn(
                                      "space-y-2 rounded-xl border border-l-[3.5px] bg-white px-3 py-2.5 shadow-[0_1px_3px_rgba(2,62,138,0.06)] transition-colors",
                                      item.level === "danger"
                                        ? "border-rose-200 border-l-rose-600 bg-rose-50/20"
                                        : item.level === "warning"
                                          ? "border-amber-200 border-l-amber-500 bg-amber-50/20"
                                          : "border-[#CBE6F2] border-l-emerald-500"
                                    )}
                                  >
                                    {/* Banda superior: Título + frecuencia + badge */}
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
                                        <h4 className="text-[13px] font-extrabold leading-tight text-[#023E8A] sm:text-sm">
                                          {item.label}
                                        </h4>
                                        <span className="rounded-md bg-[#F1F7FB] px-1.5 py-0.5 text-[10px] font-semibold text-[#4A5872] whitespace-nowrap">
                                          Cada {item.intervalSummary}
                                        </span>
                                        <button
                                          type="button"
                                          aria-label={`Ver detalle técnico de ${item.label}`}
                                          aria-expanded={isInfoOpen}
                                          onClick={() =>
                                            setExpandedInfoKey(
                                              isInfoOpen ? null : item.key
                                            )
                                          }
                                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#0077B6] transition-colors hover:bg-[#EAF7FC] cursor-pointer"
                                        >
                                          <Info
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </div>

                                      <Badge
                                        variant={getLevelBadgeVariant(item.level)}
                                        className="shrink-0 gap-1 px-2 py-0.5 text-[11px] whitespace-nowrap"
                                      >
                                        <LevelIcon level={item.level} />
                                        {item.statusLabel}
                                      </Badge>
                                    </div>

                                    {isInfoOpen && (
                                      <div className="space-y-1.5 rounded-lg border border-[#ADE8F4]/80 bg-[#F7FBFE] px-2.5 py-2 text-xs text-[#0B132B]">
                                        <p className="leading-relaxed">
                                          {item.checkDescription}
                                        </p>
                                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#4A5872]">
                                          {item.inspectRule && (
                                            <span>
                                              <strong>Inspección:</strong>{" "}
                                              {formatRuleCadence(
                                                item.inspectRule.effectiveKm,
                                                item.inspectRule.effectiveMonths
                                              )}
                                            </span>
                                          )}
                                          {item.serviceRule && (
                                            <span>
                                              <strong>Servicio:</strong>{" "}
                                              {formatRuleCadence(
                                                item.serviceRule.effectiveKm,
                                                item.serviceRule.effectiveMonths
                                              )}
                                            </span>
                                          )}
                                          {item.replaceRule && (
                                            <span>
                                              <strong>Cambio:</strong>{" "}
                                              {formatRuleCadence(
                                                item.replaceRule.effectiveKm,
                                                item.replaceRule.effectiveMonths
                                              )}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    )}

                                    {/* Banda de desgaste: barra + % en una sola línea */}
                                    <div className="flex items-center gap-2.5">
                                      <Progress
                                        value={item.displayPct}
                                        tone={item.level}
                                        size="sm"
                                        className="flex-1"
                                        aria-label={`Desgaste de ${item.label}: ${item.displayPct}%`}
                                      />
                                      <span className="w-9 shrink-0 text-right text-xs font-extrabold text-[#023E8A] tabular-nums">
                                        {item.displayPct}%
                                      </span>
                                    </div>

                                    {/* Banda inferior: restante + origen + acciones compactas */}
                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[11px]">
                                      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[#4A5872]">
                                        <span
                                          className={cn(
                                            "font-bold",
                                            item.level === "danger"
                                              ? "text-rose-800"
                                              : item.level === "warning"
                                                ? "text-amber-900"
                                                : "text-emerald-800"
                                          )}
                                        >
                                          {item.remainingText}
                                        </span>
                                        <span aria-hidden="true" className="text-[#ADE8F4]">
                                          ·
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                          {item.matchedStatus?.source ===
                                          "workshop" ? (
                                            <ShieldCheck
                                              className="h-3 w-3 shrink-0 text-[#0077B6]"
                                              aria-hidden="true"
                                            />
                                          ) : item.matchedStatus?.source ===
                                            "cyclist" ? (
                                            <UserCheck
                                              className="h-3 w-3 shrink-0 text-emerald-700"
                                              aria-hidden="true"
                                            />
                                          ) : (
                                            <Clock
                                              className="h-3 w-3 shrink-0 text-[#0077B6]/70"
                                              aria-hidden="true"
                                            />
                                          )}
                                          <span>
                                            {item.matchedStatus
                                              ? item.provenanceLabel
                                              : `${formatKmNumber(item.elapsedKm)} km`}
                                            {item.matchedStatus?.checked_at
                                              ? ` (${formatShortDate(item.matchedStatus.checked_at)})`
                                              : ""}
                                          </span>
                                        </span>
                                      </div>

                                      {!isTransferPending && (
                                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                                          {showBookBtn &&
                                            (onNavigateSearch ? (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const sp = new URLSearchParams(
                                                    bookingBaseQuery
                                                  );
                                                  sp.set(
                                                    "servicio",
                                                    item.bookingServiceSlug
                                                  );
                                                  sp.set("pauta", "1");
                                                  sp.set("pieza", item.key);
                                                  onNavigateSearch(sp);
                                                }}
                                                className={cn(
                                                  buttonVariants({
                                                    variant:
                                                      item.level === "danger"
                                                        ? "primary"
                                                        : "outline",
                                                    size: "sm",
                                                  }),
                                                  "min-h-8 px-2.5 text-[11px] sm:min-h-7 cursor-pointer"
                                                )}
                                              >
                                                <CalendarPlus
                                                  className="h-3 w-3"
                                                  aria-hidden="true"
                                                />
                                                {formatServiceShortName(
                                                  item.bookingServiceSlug
                                                )}
                                              </button>
                                            ) : (
                                              <Link
                                                href={`/buscar?servicio=${encodeURIComponent(item.bookingServiceSlug)}&${bookingBaseQuery}&pauta=1&pieza=${encodeURIComponent(item.key)}`}
                                                className={cn(
                                                  buttonVariants({
                                                    variant:
                                                      item.level === "danger"
                                                        ? "primary"
                                                        : "outline",
                                                    size: "sm",
                                                  }),
                                                  "min-h-8 px-2.5 text-[11px] sm:min-h-7"
                                                )}
                                              >
                                                <CalendarPlus
                                                  className="h-3 w-3"
                                                  aria-hidden="true"
                                                />
                                                {formatServiceShortName(
                                                  item.bookingServiceSlug
                                                )}
                                              </Link>
                                            ))}

                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            title="Úsalo si hiciste la mantención o el cambio en casa o en otro taller fuera de icibici"
                                            aria-label={
                                              isLogging
                                                ? `Cancelar registro de ${item.label}`
                                                : `Marcar ${item.label} como hecha por tu cuenta`
                                            }
                                            onClick={() => {
                                              if (isLogging) {
                                                setLoggingKey(null);
                                              } else {
                                                setLoggingKey(item.key);
                                                setLogActionType(
                                                  item.replaceRule
                                                    ? "cambio"
                                                    : "servicio"
                                                );
                                                setLogNote("");
                                              }
                                            }}
                                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#CBE6F2] bg-[#F7FBFE] px-2 text-[11px] font-bold text-[#023E8A] transition-colors hover:border-[#0077B6] hover:bg-[#EAF7FC] cursor-pointer sm:min-h-7"
                                          >
                                            <Check
                                              className="h-3 w-3 text-[#0077B6]"
                                              aria-hidden="true"
                                            />
                                            {isLogging ? "Cancelar" : "Marcar hecha"}
                                          </button>

                                          {item.canUndoCyclistLog && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() =>
                                                void handleUndoLog(item)
                                              }
                                              className="inline-flex min-h-8 items-center gap-1 rounded-lg px-1.5 text-[11px] font-semibold text-[#4A5872] underline hover:text-rose-700 cursor-pointer sm:min-h-7"
                                            >
                                              <RotateCcw
                                                className="h-3 w-3"
                                                aria-hidden="true"
                                              />
                                              Deshacer
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>

                                    {item.matchedStatus?.note && (
                                      <p className="rounded-lg bg-[#EAF7FC]/65 px-2.5 py-1.5 text-[11px] text-[#0B132B]">
                                        <strong>Nota:</strong>{" "}
                                        {item.matchedStatus.note}
                                      </p>
                                    )}

                                    {isLogging && (
                                      <div className="space-y-2.5 rounded-xl border border-[#0077B6]/30 bg-[#F7FBFE] p-3">
                                        <div className="space-y-0.5">
                                          <p className="text-xs font-extrabold text-[#023E8A]">
                                            ¿Ya la atendiste por tu cuenta?
                                          </p>
                                          <p className="text-[11px] leading-snug text-[#4A5872]">
                                            Si hiciste el trabajo en casa o en otro taller, anótalo aquí para poner esta pieza al día (<strong>0% verde</strong>) desde tus{" "}
                                            <strong className="tabular-nums">
                                              {formatKmNumber(localOdometer)} km
                                            </strong>{" "}
                                            actuales.
                                          </p>
                                        </div>

                                        <div className="space-y-1.5">
                                          <p className="text-[11px] font-bold text-[#023E8A]">
                                            ¿Qué le hiciste?
                                          </p>
                                          <div className="flex flex-wrap gap-2">
                                            <button
                                              type="button"
                                              aria-pressed={logActionType === "servicio"}
                                              onClick={() =>
                                                setLogActionType("servicio")
                                              }
                                              className={cn(
                                                "rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer",
                                                logActionType === "servicio"
                                                  ? "border-[#023E8A] bg-[#023E8A] text-white"
                                                  : "border-[#ADE8F4] bg-white text-[#4A5872] hover:border-[#0077B6] hover:text-[#023E8A]"
                                              )}
                                            >
                                              Mantención o ajuste
                                            </button>
                                            <button
                                              type="button"
                                              aria-pressed={logActionType === "cambio"}
                                              onClick={() =>
                                                setLogActionType("cambio")
                                              }
                                              className={cn(
                                                "rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer",
                                                logActionType === "cambio"
                                                  ? "border-[#023E8A] bg-[#023E8A] text-white"
                                                  : "border-[#ADE8F4] bg-white text-[#4A5872] hover:border-[#0077B6] hover:text-[#023E8A]"
                                              )}
                                            >
                                              Cambio por pieza nueva
                                            </button>
                                          </div>
                                        </div>

                                        <div className="space-y-1">
                                          <label
                                            htmlFor={`log-note-${item.key}`}
                                            className="text-[11px] font-bold text-[#023E8A]"
                                          >
                                            Detalle o repuesto (opcional)
                                          </label>
                                          <input
                                            id={`log-note-${item.key}`}
                                            type="text"
                                            maxLength={240}
                                            value={logNote}
                                            onChange={(e) =>
                                              setLogNote(e.target.value)
                                            }
                                            placeholder={getNotePlaceholder(item.systemKey)}
                                            className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-xs text-[#0B132B]"
                                          />
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                          <span className="text-[10px] font-medium text-[#4A5872]">
                                            Quedará como &ldquo;Registrado por ti&rdquo;
                                          </span>
                                          <div className="flex items-center gap-2">
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => setLoggingKey(null)}
                                              className="h-8 text-xs"
                                            >
                                              Cancelar
                                            </Button>
                                            <Button
                                              type="button"
                                              size="sm"
                                              disabled={isBusy}
                                              onClick={() =>
                                                void handleConfirmLog(item)
                                              }
                                              className="h-8 px-3 text-xs"
                                            >
                                              {isBusy ? (
                                                <Loader2
                                                  className="h-3.5 w-3.5 animate-spin"
                                                  aria-hidden="true"
                                                />
                                              ) : (
                                                "Marcar como al día"
                                              )}
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </article>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </section>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TAB 2: CUIDADOS ENTRE VISITAS */}
          <TabsContent value="cuidados" className="space-y-4">
            <section className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#023E8A]">
                  Frecuencia sugerida ({isSevere ? "Uso severo" : "Uso normal"})
                </h3>
                <span className="text-[11px] font-semibold text-[#4A5872]">
                  Manda lo que ocurra primero
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  {
                    label: "Revisión",
                    km: isSevere
                      ? Math.round(visitCycle.revisionKm / 2)
                      : visitCycle.revisionKm,
                    months: isSevere
                      ? Math.max(1, Math.round(visitCycle.revisionMonths / 2))
                      : visitCycle.revisionMonths,
                  },
                  {
                    label: "Mantención funcional",
                    km: isSevere
                      ? Math.round(visitCycle.funcionalKm / 2)
                      : visitCycle.funcionalKm,
                    months: isSevere
                      ? Math.max(1, Math.round(visitCycle.funcionalMonths / 2))
                      : visitCycle.funcionalMonths,
                  },
                  {
                    label: "Mantención full",
                    km: isSevere
                      ? Math.round(visitCycle.fullKm / 2)
                      : visitCycle.fullKm,
                    months: isSevere
                      ? Math.max(1, Math.round(visitCycle.fullMonths / 2))
                      : visitCycle.fullMonths,
                  },
                ].map((tier) => (
                  <div
                    key={tier.label}
                    className="rounded-xl border border-[#ADE8F4]/80 bg-white p-3"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#0077B6]">
                      {tier.label}
                    </p>
                    <p className="mt-1 font-[family-name:var(--font-display)] text-base font-extrabold text-[#023E8A] tabular-nums">
                      {formatKmNumber(tier.km)} km
                    </p>
                    <p className="text-xs text-[#4A5872]">
                      o cada {tier.months} {tier.months === 1 ? "mes" : "meses"}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#ADE8F4] bg-white p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-[#023E8A]">
                Entre visitas, lo haces tú
              </h3>
              <ul className="space-y-2.5">
                {selfCareItems.map((care) => (
                  <li
                    key={care.id}
                    className="flex items-start gap-2.5 rounded-xl bg-[#F7FBFE] p-3 text-xs"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-[#023E8A]">{care.when}</p>
                      <p className="text-[#4A5872]">{care.what}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-sm font-extrabold text-[#023E8A]">
                ¿Qué incluye cada nivel en taller?
              </h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {MAINTENANCE_LEVEL_GUIDES.map((guide) => (
                  <div
                    key={guide.id}
                    className="rounded-2xl border border-[#ADE8F4] bg-white p-3.5 space-y-1.5"
                  >
                    <p className="text-xs font-extrabold text-[#023E8A]">
                      {guide.title}
                    </p>
                    <p className="text-[11px] text-[#4A5872]">
                      {guide.summary}
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-[11px] text-[#0B132B]">
                      {guide.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          </TabsContent>

          {/* TAB 3: HISTORIAL */}
          <TabsContent value="historial" className="space-y-3">
            {bikeServiceHistory.length === 0 ? (
              <div className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-6 text-center space-y-2">
                <p className="text-sm font-bold text-[#023E8A]">
                  Aún sin visitas registradas en talleres icibici
                </p>
                <p className="text-xs text-[#4A5872]">
                  Cuando completes una mantención en un taller verificado, aquí quedará la hoja de vida técnica de tu bicicleta y se reiniciarán las piezas atendidas.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {bikeServiceHistory.map((visit) => {
                  const visitCommune =
                    COMMUNES.find((c) => c.slug === visit.workshop_commune_slug)
                      ?.label ?? visit.workshop_commune_slug;
                  return (
                    <div
                      key={visit.booking_id}
                      className="space-y-2 rounded-2xl border border-[#ADE8F4] bg-white p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#023E8A]">
                            {visit.service_label}
                          </span>
                          {visit.is_previous_owner && (
                            <Badge variant="ice">Dueño anterior</Badge>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-[#4A5872]">
                          {formatBookingDate(visit.scheduled_date)}
                        </span>
                      </div>

                      <p className="text-[11px] text-[#4A5872]">
                        {visit.workshop_name}
                        {visitCommune ? ` · ${visitCommune}` : ""}
                      </p>

                      {visit.mechanic_notes && (
                        <p className="rounded-lg bg-[#F7FBFE] px-2.5 py-2 text-[11px] text-[#0B132B]">
                          <strong>Nota del mecánico:</strong>{" "}
                          {visit.mechanic_notes}
                        </p>
                      )}

                      {visit.component_reports.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {visit.component_reports.map((rep, idx) => (
                            <Badge
                              key={`${visit.booking_id}-${idx}`}
                              variant={
                                rep.status === "cambiar_ahora"
                                  ? "danger"
                                  : rep.status === "revisar_pronto"
                                    ? "warning"
                                    : "success"
                              }
                            >
                              {rep.component_label}:{" "}
                              {rep.status === "cambiar_ahora"
                                ? "Cambiar"
                                : rep.status === "revisar_pronto"
                                  ? "Revisar"
                                  : "Bien"}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <DrawerFooter className="shrink-0 flex-col gap-2 bg-white sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {pendingAlertsCount > 0 ? (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0077B6]">
                {pendingAlertsCount}{" "}
                {pendingAlertsCount === 1
                  ? "pieza pendiente"
                  : "piezas pendientes"}
              </p>
              <p className="truncate text-xs font-semibold text-[#023E8A]">
                Se enviarán al taller en una sola reserva
              </p>
            </>
          ) : (
            <>
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#0077B6]">
                {report.nextVisit.isOverdue
                  ? "Visita sugerida"
                  : "Próxima visita"}
              </p>
              <p className="truncate text-xs font-semibold text-[#023E8A]">
                {report.nextVisit.summaryText}
              </p>
            </>
          )}
        </div>

        {isTransferPending ? (
          <Button type="button" variant="outline" size="md" disabled>
            Transferencia pendiente
          </Button>
        ) : pendingAlertsCount > 0 ? (
          onNavigateSearch ? (
            <button
              type="button"
              onClick={() => {
                const sp = new URLSearchParams(bookingBaseQuery);
                sp.set("servicio", "mantencion-general");
                sp.set("pauta", "1");
                onNavigateSearch(sp);
              }}
              className={cn(
                buttonVariants({ variant: "primary", size: "md" }),
                "shrink-0 cursor-pointer"
              )}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Agendar mantención ({pendingAlertsCount}{" "}
              {pendingAlertsCount === 1 ? "pieza" : "piezas"})
            </button>
          ) : (
            <Link
              href={`/buscar?servicio=mantencion-general&${bookingBaseQuery}&pauta=1`}
              className={cn(
                buttonVariants({ variant: "primary", size: "md" }),
                "shrink-0"
              )}
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Agendar mantención ({pendingAlertsCount}{" "}
              {pendingAlertsCount === 1 ? "pieza" : "piezas"})
            </Link>
          )
        ) : onNavigateSearch ? (
          <button
            type="button"
            onClick={() => {
              onNavigateSearch(new URLSearchParams(bookingBaseQuery));
            }}
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "shrink-0 cursor-pointer"
            )}
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Agendar mantención
          </button>
        ) : (
          <Link
            href={`/buscar?${bookingBaseQuery}`}
            className={cn(
              buttonVariants({ variant: "primary", size: "md" }),
              "shrink-0"
            )}
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Agendar mantención
          </Link>
        )}
      </DrawerFooter>
    </>
  );
}

/** Wide right-side drawer (desktop) / bottom sheet (mobile) with full maintenance schedule per bicycle. */
export function BikeMaintenanceDrawer({
  bike,
  componentStatuses,
  bikeServiceHistory,
  defaultCommuneSlug,
  isTransferPending,
  open,
  onOpenChange,
  onNavigateSearch,
}: BikeMaintenanceDrawerProps) {
  const isDesktop = useIsDesktop();

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      direction={isDesktop ? "right" : "bottom"}
    >
      <DrawerContent
        className={cn(
          isDesktop
            ? "w-full max-w-full sm:max-w-[680px] lg:max-w-[740px]"
            : "max-h-[92dvh] w-full max-w-2xl"
        )}
      >
        {bike && (
          <BikeMaintenanceDrawerInner
            key={bike.id}
            bike={bike}
            componentStatuses={componentStatuses}
            bikeServiceHistory={bikeServiceHistory}
            defaultCommuneSlug={defaultCommuneSlug}
            isTransferPending={isTransferPending}
            onNavigateSearch={
              onNavigateSearch
                ? (params) => {
                    onOpenChange(false);
                    onNavigateSearch(params);
                  }
                : undefined
            }
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}
