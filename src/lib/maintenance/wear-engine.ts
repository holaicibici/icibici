/**
 * Pure, deterministic Strava-ready wear engine for cyclist bicycles.
 * Combines mileage (`odometer_km`), elapsed time (months since baseline/last service),
 * usage condition (`normal` vs `severo`), and real workshop/cyclist logs.
 */

import {
  MAINTENANCE_COMPONENTS,
  MAINTENANCE_SYSTEMS,
  VISIT_CYCLES,
  resolveScheduleBikeType,
  type ComponentTypeSchedule,
  type EquipmentFlagKey,
  type MaintenanceComponentDef,
  type MaintenanceRule,
  type MaintenanceSystemKey,
  type ScheduleBikeTypeSlug,
  type UsageCondition,
} from "@/lib/maintenance/schedule-catalog";

export type WearLevel = "ok" | "warning" | "danger";
export type DrivingFactor = "km" | "time" | "workshop" | "none";
export type ComponentStatusSource = "workshop" | "cyclist";
export type MaintenanceActionPerformed = "inspeccion" | "servicio" | "cambio";
export type RecommendedTimeframe =
  | "proxima_mantencion"
  | "500_km"
  | "1000_km"
  | "1_3_meses";

export const RECOMMENDED_TIMEFRAME_OPTIONS: ReadonlyArray<{
  key: RecommendedTimeframe;
  shortLabel: string;
  cyclistText: string;
}> = [
  {
    key: "proxima_mantencion",
    shortLabel: "Próxima visita",
    cyclistText: "Taller sugiere revisar en tu próxima mantención",
  },
  {
    key: "500_km",
    shortLabel: "~500 km",
    cyclistText: "Taller sugiere revisar en ~500 km",
  },
  {
    key: "1000_km",
    shortLabel: "~1.000 km",
    cyclistText: "Taller sugiere revisar en ~1.000 km",
  },
  {
    key: "1_3_meses",
    shortLabel: "1–3 meses",
    cyclistText: "Taller sugiere revisar en 1–3 meses",
  },
];

export function formatRecommendedTimeframeShort(
  raw?: string | null
): string | null {
  const match = RECOMMENDED_TIMEFRAME_OPTIONS.find((o) => o.key === raw);
  return match?.shortLabel ?? null;
}

export interface BikeMaintenanceInput {
  id: number;
  bike_type_slug: string;
  brake_type: string;
  drivetrain_type: string;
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

export interface ComponentStatusInput {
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

export interface ResolvedRuleMetrics {
  kind: "replace" | "service" | "inspect";
  effectiveKm: number | null;
  effectiveMonths: number | null;
  fixedTimeOnly: boolean;
  kmRatio: number | null;
  monthsRatio: number | null;
  ratio: number;
  drivingFactor: "km" | "time" | "none";
  excelServiceLabel: string;
  bookingServiceSlug: string;
}

export interface EvaluatedComponent {
  key: string;
  label: string;
  systemKey: MaintenanceSystemKey;
  checkDescription: string;
  isBase: boolean;
  level: WearLevel;
  statusLabel: string;
  displayPct: number;
  rawPct: number;
  elapsedKm: number;
  elapsedMonths: number;
  startKm: number;
  startDateIso: string;
  primaryRule: ResolvedRuleMetrics;
  inspectRule: ResolvedRuleMetrics | null;
  serviceRule: ResolvedRuleMetrics | null;
  replaceRule: ResolvedRuleMetrics | null;
  drivingFactor: DrivingFactor;
  remainingText: string;
  intervalSummary: string;
  bookingServiceSlug: string;
  excelServiceLabel: string;
  recommendedActionLabel: string;
  matchedStatus: {
    id: number;
    component_key: string;
    status: string;
    source: ComponentStatusSource;
    workshop_name: string | null;
    note: string | null;
    checked_at: string;
    last_serviced_km: number | null;
    last_serviced_at: string | null;
    action_performed: MaintenanceActionPerformed | null;
    recommended_timeframe: RecommendedTimeframe | null;
    isLegacyMatch: boolean;
  } | null;
  provenanceLabel: string;
  overriddenByWorkshop: boolean;
  canUndoCyclistLog: boolean;
}

export interface EvaluatedSystemGroup {
  key: MaintenanceSystemKey;
  label: string;
  sortOrder: number;
  components: EvaluatedComponent[];
  dangerCount: number;
  warningCount: number;
  okCount: number;
}

export interface NextVisitSuggestion {
  levelLabel: string;
  intervalKm: number;
  intervalMonths: number;
  remainingKm: number;
  remainingMonths: number;
  summaryText: string;
  isOverdue: boolean;
}

export interface BikeMaintenanceReport {
  bikeId: number;
  scheduleType: ScheduleBikeTypeSlug;
  usesRutaFallback: boolean;
  usageCondition: UsageCondition;
  odometerKm: number;
  odometerSource: "manual" | "strava";
  stravaLinked: boolean;
  equipmentFlags: Record<EquipmentFlagKey, boolean>;
  components: EvaluatedComponent[];
  systems: EvaluatedSystemGroup[];
  summary: {
    total: number;
    dangerCount: number;
    warningCount: number;
    okCount: number;
    overallLevel: WearLevel;
  };
  nextVisit: NextVisitSuggestion;
}

const MS_PER_MONTH = 30.4375 * 24 * 60 * 60 * 1000;

function formatKm(value: number): string {
  return `${Math.round(value).toLocaleString("es-CL")} km`;
}

function formatMonths(value: number): string {
  const rounded = Math.max(0, Math.round(value));
  if (rounded === 0) return "menos de 1 mes";
  return rounded === 1 ? "1 mes" : `${rounded} meses`;
}

function normalizeUsageCondition(raw: string | null | undefined): UsageCondition {
  return raw === "severo" ? "severo" : "normal";
}

function extractBooleanOverrides(
  raw: Record<string, unknown> | null | undefined
): Partial<Record<EquipmentFlagKey, boolean>> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Partial<Record<EquipmentFlagKey, boolean>> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === "boolean") {
      result[k as EquipmentFlagKey] = v;
    }
  }
  return result;
}

/**
 * Resolves effective optional equipment flags by combining bike type defaults,
 * intelligent inference from `brake_type` and `drivetrain_type`, and explicit user overrides.
 */
export function resolveBikeEquipmentFlags(
  bike: Pick<
    BikeMaintenanceInput,
    "bike_type_slug" | "brake_type" | "drivetrain_type" | "equipment_flags"
  >
): Record<EquipmentFlagKey, boolean> {
  const { scheduleType } = resolveScheduleBikeType(bike.bike_type_slug);

  const flags: Record<EquipmentFlagKey, boolean> = {
    electronic_drivetrain: bike.drivetrain_type === "electronica",
    internal_hub: false,
    belt_drive: false,
    disc_brakes: scheduleType !== "urbana" || bike.brake_type === "hidraulico",
    rim_brakes: scheduleType === "urbana" && bike.brake_type !== "hidraulico",
    dot_brake_fluid: false,
    cable_brakes:
      bike.brake_type === "mecanico" ||
      (scheduleType === "urbana" && bike.brake_type !== "hidraulico"),
    hub_brake: false,
    tubeless: scheduleType === "mtb" || scheduleType === "gravel",
    front_suspension: scheduleType === "mtb",
    rear_shock: false,
    fox_suspension: false,
    dropper_post: false,
    urban_suspension_fork: false,
    cleats: scheduleType === "ruta",
  };

  const overrides = extractBooleanOverrides(bike.equipment_flags);
  for (const [key, value] of Object.entries(overrides)) {
    if (typeof value === "boolean") {
      flags[key as EquipmentFlagKey] = value;
    }
  }

  return flags;
}

function shouldIncludeComponent(
  def: MaintenanceComponentDef,
  schedule: ComponentTypeSchedule,
  bike: BikeMaintenanceInput,
  flags: Record<EquipmentFlagKey, boolean>,
  scheduleType: ScheduleBikeTypeSlug
): boolean {
  // Belt drive replaces chain and cassette/cog
  if (flags.belt_drive && (def.key === "cadena" || def.key === "cassette_pinon")) {
    return false;
  }

  // Electronic shifting replaces shift cables/housing
  if (flags.electronic_drivetrain && def.key === "piolas_cambio") {
    return false;
  }

  // Fox 125h cycle replaces RockShox 50h / 200h fork & shock rows
  if (
    flags.fox_suspension &&
    (def.key === "horquilla_botellas" ||
      def.key === "horquilla_completa" ||
      def.key === "amortiguador_camara" ||
      def.key === "amortiguador_completo")
  ) {
    return false;
  }

  // Hydraulic brake fluid selection (DOT vs Mineral)
  const hasHydraulicBrakes =
    bike.brake_type === "hidraulico" ||
    (scheduleType !== "urbana" &&
      bike.brake_type !== "mecanico" &&
      flags.disc_brakes);

  if (def.key === "liquido_mineral") {
    return hasHydraulicBrakes && !flags.dot_brake_fluid;
  }

  if (def.key === "liquido_dot") {
    return hasHydraulicBrakes && flags.dot_brake_fluid;
  }

  if (def.key === "piolas_freno") {
    return flags.cable_brakes || (bike.brake_type === "mecanico" && !hasHydraulicBrakes);
  }

  if (def.controlledByFlag) {
    return Boolean(flags[def.controlledByFlag]);
  }

  return schedule.isBase;
}

function resolveRuleMetrics(
  kind: "replace" | "service" | "inspect",
  rule: MaintenanceRule,
  usageCondition: UsageCondition,
  elapsedKm: number,
  elapsedMonths: number
): ResolvedRuleMetrics {
  const isSevere = usageCondition === "severo";
  const effectiveKm =
    rule.normalKm === null
      ? null
      : isSevere
        ? Math.max(1, Math.round(rule.severeKm ?? rule.normalKm / 2))
        : rule.normalKm;

  const effectiveMonths =
    rule.normalMonths === null
      ? null
      : isSevere && !rule.fixedTimeOnly
        ? Math.max(1, Math.round(rule.normalMonths / 2))
        : rule.normalMonths;

  const kmRatio = effectiveKm !== null ? elapsedKm / effectiveKm : null;
  const monthsRatio =
    effectiveMonths !== null ? elapsedMonths / effectiveMonths : null;

  let ratio = 0;
  let drivingFactor: "km" | "time" | "none" = "none";

  if (kmRatio !== null && monthsRatio !== null) {
    if (kmRatio >= monthsRatio) {
      ratio = kmRatio;
      drivingFactor = "km";
    } else {
      ratio = monthsRatio;
      drivingFactor = "time";
    }
  } else if (kmRatio !== null) {
    ratio = kmRatio;
    drivingFactor = "km";
  } else if (monthsRatio !== null) {
    ratio = monthsRatio;
    drivingFactor = "time";
  }

  return {
    kind,
    effectiveKm,
    effectiveMonths,
    fixedTimeOnly: Boolean(rule.fixedTimeOnly),
    kmRatio,
    monthsRatio,
    ratio,
    drivingFactor,
    excelServiceLabel: rule.excelServiceLabel,
    bookingServiceSlug: rule.bookingServiceSlug,
  };
}

function buildIntervalSummary(rule: ResolvedRuleMetrics): string {
  const parts: string[] = [];
  if (rule.effectiveKm !== null) {
    parts.push(formatKm(rule.effectiveKm));
  }
  if (rule.effectiveMonths !== null) {
    parts.push(formatMonths(rule.effectiveMonths));
  }
  if (parts.length === 0) return "Según inspección";
  return parts.join(" o ");
}

function buildRemainingText(
  rule: ResolvedRuleMetrics,
  elapsedKm: number,
  elapsedMonths: number
): string {
  if (rule.drivingFactor === "km" && rule.effectiveKm !== null) {
    const diff = rule.effectiveKm - elapsedKm;
    if (diff < 0) return `Vencido por ${formatKm(Math.abs(diff))}`;
    if (diff === 0) return "Al límite de kilometraje";
    return `Faltan ${formatKm(diff)}`;
  }

  if (rule.drivingFactor === "time" && rule.effectiveMonths !== null) {
    const diff = rule.effectiveMonths - elapsedMonths;
    if (diff < -0.25) return `Vencido por ${formatMonths(Math.abs(diff))}`;
    if (diff <= 0.25) return "Al límite de plazo";
    return `Faltan ${formatMonths(diff)}`;
  }

  return "Sin vencimiento próximo";
}

function findLatestMatchedStatus(
  def: MaintenanceComponentDef,
  statuses: ComponentStatusInput[]
): { record: ComponentStatusInput; isLegacyMatch: boolean } | null {
  let bestExact: ComponentStatusInput | null = null;
  let bestLegacy: ComponentStatusInput | null = null;
  const legacySet = new Set(def.legacyWorkshopKeys ?? []);

  for (const s of statuses) {
    const ts = Date.parse(s.checked_at) || 0;
    if (s.component_key === def.key) {
      if (!bestExact || ts >= (Date.parse(bestExact.checked_at) || 0)) {
        bestExact = s;
      }
    } else if (legacySet.has(s.component_key)) {
      if (!bestLegacy || ts >= (Date.parse(bestLegacy.checked_at) || 0)) {
        bestLegacy = s;
      }
    }
  }

  if (bestExact && bestLegacy) {
    const exactTs = Date.parse(bestExact.checked_at) || 0;
    const legacyTs = Date.parse(bestLegacy.checked_at) || 0;
    return exactTs >= legacyTs
      ? { record: bestExact, isLegacyMatch: false }
      : { record: bestLegacy, isLegacyMatch: true };
  }
  if (bestExact) return { record: bestExact, isLegacyMatch: false };
  if (bestLegacy) return { record: bestLegacy, isLegacyMatch: true };
  return null;
}

function computeNextVisit(
  scheduleType: ScheduleBikeTypeSlug,
  usageCondition: UsageCondition,
  odometerKm: number,
  baselineKm: number,
  startedAtMs: number,
  nowMs: number
): NextVisitSuggestion {
  const cycle = VISIT_CYCLES[scheduleType];
  const isSevere = usageCondition === "severo";
  const intervalKm = isSevere ? Math.round(cycle.revisionKm / 2) : cycle.revisionKm;
  const intervalMonths = isSevere
    ? Math.max(1, Math.round(cycle.revisionMonths / 2))
    : cycle.revisionMonths;

  const elapsedKm = Math.max(0, odometerKm - baselineKm);
  const elapsedMonths = Math.max(0, (nowMs - startedAtMs) / MS_PER_MONTH);

  const kmIntoCycle = elapsedKm % intervalKm;
  const remainingKm = elapsedKm >= intervalKm ? 0 : Math.max(0, intervalKm - kmIntoCycle);
  const remainingMonths =
    elapsedMonths >= intervalMonths ? 0 : Math.max(0, intervalMonths - elapsedMonths);

  const isOverdue = elapsedKm >= intervalKm || elapsedMonths >= intervalMonths;

  let summaryText = "";
  if (isOverdue) {
    summaryText = `Revisión sugerida pendiente (${formatKm(intervalKm)} o ${formatMonths(intervalMonths)})`;
  } else {
    summaryText = `Próxima revisión en ${formatKm(remainingKm)} o ${formatMonths(remainingMonths)}`;
  }

  return {
    levelLabel: "Revisión periódica",
    intervalKm,
    intervalMonths,
    remainingKm,
    remainingMonths,
    summaryText,
    isOverdue,
  };
}

/**
 * Evaluates all applicable components of a bike and returns per-component
 * health metrics, grouped systems, global summary, and next visit suggestion.
 */
export function evaluateBikeMaintenance(
  bike: BikeMaintenanceInput,
  componentStatuses: ComponentStatusInput[],
  now: Date = new Date()
): BikeMaintenanceReport {
  const { scheduleType, usesRutaFallback } = resolveScheduleBikeType(
    bike.bike_type_slug
  );
  const usageCondition = normalizeUsageCondition(bike.usage_condition);
  const odometerKm = Math.max(0, Math.round(bike.odometer_km ?? 0));
  const baselineKm = Math.max(0, Math.round(bike.maintenance_baseline_km ?? 0));
  const odometerSource: "manual" | "strava" =
    bike.odometer_source === "strava" ? "strava" : "manual";
  const equipmentFlags = resolveBikeEquipmentFlags(bike);
  const bikeStatuses = componentStatuses.filter((s) => s.bike_id === bike.id);

  const fallbackStartIso =
    bike.maintenance_started_at ?? bike.created_at ?? now.toISOString();
  const bikeStartMs = Date.parse(fallbackStartIso) || now.getTime();
  const nowMs = now.getTime();

  const evaluated: EvaluatedComponent[] = [];

  for (const def of MAINTENANCE_COMPONENTS) {
    const schedule = def.byBikeType[scheduleType];
    if (!schedule) continue;
    if (!shouldIncludeComponent(def, schedule, bike, equipmentFlags, scheduleType)) {
      continue;
    }

    const match = findLatestMatchedStatus(def, bikeStatuses);
    const matched = match?.record ?? null;

    const startKm =
      matched?.last_serviced_km !== null && matched?.last_serviced_km !== undefined
        ? Math.max(0, Math.round(matched.last_serviced_km))
        : baselineKm;
    const startDateIso = matched?.last_serviced_at ?? fallbackStartIso;
    const startMs = Date.parse(startDateIso) || bikeStartMs;

    const elapsedKm = Math.max(0, odometerKm - startKm);
    const elapsedMonths = Math.max(0, (nowMs - startMs) / MS_PER_MONTH);

    const inspectRule = schedule.inspect
      ? resolveRuleMetrics("inspect", schedule.inspect, usageCondition, elapsedKm, elapsedMonths)
      : null;
    const serviceRule = schedule.service
      ? resolveRuleMetrics("service", schedule.service, usageCondition, elapsedKm, elapsedMonths)
      : null;
    const replaceRule = schedule.replace
      ? resolveRuleMetrics("replace", schedule.replace, usageCondition, elapsedKm, elapsedMonths)
      : null;

    const primaryRule = replaceRule ?? serviceRule ?? inspectRule;
    if (!primaryRule) continue;

    const rawPct = Math.round(primaryRule.ratio * 100);
    const secondaryDue =
      (serviceRule !== null && serviceRule !== primaryRule && serviceRule.ratio >= 0.9) ||
      (inspectRule !== null && inspectRule !== primaryRule && inspectRule.ratio >= 0.9);

    let level: WearLevel = "ok";
    let overriddenByWorkshop = false;
    let drivingFactor: DrivingFactor = primaryRule.drivingFactor;

    if (matched?.status === "cambiar_ahora") {
      level = "danger";
      overriddenByWorkshop = true;
      drivingFactor = "workshop";
    } else if (rawPct >= 95) {
      level = "danger";
    } else if (matched?.status === "revisar_pronto") {
      level = "warning";
      overriddenByWorkshop = true;
      drivingFactor = "workshop";
    } else if (rawPct >= 70 || secondaryDue) {
      level = "warning";
    }

    let displayPct = Math.min(100, Math.max(0, rawPct));
    if (overriddenByWorkshop && level === "danger") {
      displayPct = Math.max(displayPct, 100);
    } else if (overriddenByWorkshop && level === "warning") {
      displayPct = Math.max(displayPct, 78);
    } else if (secondaryDue && level === "warning") {
      displayPct = Math.max(displayPct, 72);
    }

    const statusLabel =
      level === "danger"
        ? replaceRule
          ? "Requiere cambio"
          : "Mantención vencida"
        : level === "warning"
          ? "Revisar pronto"
          : "En buen estado";

    const recommendedActionLabel =
      primaryRule.kind === "replace"
        ? schedule.replaceMode === "medir_y_cambiar"
          ? "Medir / Cambiar"
          : "Cambiar por plazo"
        : primaryRule.kind === "service"
          ? "Realizar servicio"
          : "Inspeccionar";

    const activeSource: ComponentStatusSource =
      matched?.source === "cyclist" ? "cyclist" : "workshop";

    let provenanceLabel = `Desde ${formatKm(startKm)}`;
    if (matched) {
      if (activeSource === "cyclist") {
        const kmTxt =
          matched.last_serviced_km !== null && matched.last_serviced_km !== undefined
            ? ` · ${formatKm(matched.last_serviced_km)}`
            : "";
        provenanceLabel = `Registrado por ti${kmTxt}`;
      } else {
        provenanceLabel = matched.workshop_name
          ? `Verificado por taller · ${matched.workshop_name}`
          : "Verificado por taller";
      }
    }

    let remainingText = buildRemainingText(primaryRule, elapsedKm, elapsedMonths);
    if (overriddenByWorkshop) {
      if (level === "danger") {
        remainingText = "Taller indicó cambio urgente";
      } else {
        const tf = RECOMMENDED_TIMEFRAME_OPTIONS.find(
          (o) => o.key === matched?.recommended_timeframe
        );
        remainingText =
          tf?.cyclistText ?? "Taller sugiere revisar en tu próxima mantención";
      }
    } else if (secondaryDue && rawPct < 70) {
      const dueSub =
        serviceRule && serviceRule !== primaryRule && serviceRule.ratio >= 0.9
          ? serviceRule
          : inspectRule;
      if (dueSub) {
        remainingText = `${dueSub.kind === "service" ? "Servicio" : "Inspección"} próximo (${buildRemainingText(dueSub, elapsedKm, elapsedMonths).toLowerCase()})`;
      }
    }

    // Prefer the most relevant booking service for warning/danger CTAs
    const actionRule =
      secondaryDue && rawPct < 70
        ? serviceRule && serviceRule.ratio >= 0.9
          ? serviceRule
          : inspectRule ?? primaryRule
        : primaryRule;

    evaluated.push({
      key: def.key,
      label: def.label,
      systemKey: def.systemKey,
      checkDescription: def.checkDescription,
      isBase: schedule.isBase,
      level,
      statusLabel,
      displayPct,
      rawPct,
      elapsedKm,
      elapsedMonths,
      startKm,
      startDateIso,
      primaryRule,
      inspectRule,
      serviceRule,
      replaceRule,
      drivingFactor,
      remainingText,
      intervalSummary: buildIntervalSummary(primaryRule),
      bookingServiceSlug: actionRule.bookingServiceSlug,
      excelServiceLabel: actionRule.excelServiceLabel,
      recommendedActionLabel,
      matchedStatus: matched
        ? {
            id: matched.id,
            component_key: matched.component_key,
            status: matched.status,
            source: activeSource,
            workshop_name: matched.workshop_name,
            note: matched.note,
            checked_at: matched.checked_at,
            last_serviced_km: matched.last_serviced_km ?? null,
            last_serviced_at: matched.last_serviced_at ?? null,
            action_performed:
              matched.action_performed === "cambio" ||
              matched.action_performed === "servicio" ||
              matched.action_performed === "inspeccion"
                ? matched.action_performed
                : null,
            recommended_timeframe:
              matched.recommended_timeframe === "proxima_mantencion" ||
              matched.recommended_timeframe === "500_km" ||
              matched.recommended_timeframe === "1000_km" ||
              matched.recommended_timeframe === "1_3_meses"
                ? matched.recommended_timeframe
                : null,
            isLegacyMatch: Boolean(match?.isLegacyMatch),
          }
        : null,
      provenanceLabel,
      overriddenByWorkshop,
      canUndoCyclistLog: Boolean(
        matched && activeSource === "cyclist" && !match?.isLegacyMatch
      ),
    });
  }

  const systems: EvaluatedSystemGroup[] = [];
  for (const sys of MAINTENANCE_SYSTEMS) {
    const items = evaluated.filter((c) => c.systemKey === sys.key);
    if (items.length === 0) continue;
    systems.push({
      key: sys.key,
      label: sys.label,
      sortOrder: sys.sortOrder,
      components: items,
      dangerCount: items.filter((c) => c.level === "danger").length,
      warningCount: items.filter((c) => c.level === "warning").length,
      okCount: items.filter((c) => c.level === "ok").length,
    });
  }

  const dangerCount = evaluated.filter((c) => c.level === "danger").length;
  const warningCount = evaluated.filter((c) => c.level === "warning").length;
  const okCount = evaluated.filter((c) => c.level === "ok").length;

  const overallLevel: WearLevel =
    dangerCount > 0 ? "danger" : warningCount > 0 ? "warning" : "ok";

  const nextVisit = computeNextVisit(
    scheduleType,
    usageCondition,
    odometerKm,
    baselineKm,
    bikeStartMs,
    nowMs
  );

  return {
    bikeId: bike.id,
    scheduleType,
    usesRutaFallback,
    usageCondition,
    odometerKm,
    odometerSource,
    stravaLinked: Boolean(bike.strava_gear_id),
    equipmentFlags,
    components: evaluated,
    systems,
    summary: {
      total: evaluated.length,
      dangerCount,
      warningCount,
      okCount,
      overallLevel,
    },
    nextVisit,
  };
}

export interface MaintenanceBookingPrefill {
  text: string;
  pendingCount: number;
  urgentCount: number;
  soonCount: number;
  singleLabel?: string;
}

/**
 * Generates a readable, editable booking note listing pending components from a bike's
 * maintenance report (either a single requested part or all yellow/red alerts).
 */
export function buildMaintenanceBookingNotes(
  report: BikeMaintenanceReport,
  singleComponentKey?: string
): MaintenanceBookingPrefill {
  const trimmedKey = singleComponentKey?.trim();
  if (trimmedKey) {
    const comp = report.components.find((c) => c.key === trimmedKey);
    if (comp) {
      return {
        text: `Revisión solicitada desde pauta icibici (${formatKm(report.odometerKm)}): ${comp.label} — ${comp.statusLabel} (${comp.remainingText}, ${comp.displayPct}%).`,
        pendingCount: 1,
        urgentCount: comp.level === "danger" ? 1 : 0,
        soonCount: comp.level === "warning" ? 1 : 0,
        singleLabel: comp.label,
      };
    }
  }

  const urgent = report.components.filter((c) => c.level === "danger");
  const soon = report.components.filter((c) => c.level === "warning");
  const pendingCount = urgent.length + soon.length;

  if (pendingCount === 0) {
    return { text: "", pendingCount: 0, urgentCount: 0, soonCount: 0 };
  }

  const usageLabel = report.usageCondition === "severo" ? "severo" : "normal";
  const lines = [
    `Piezas pendientes según pauta icibici (${formatKm(report.odometerKm)} · Uso ${usageLabel}):`,
  ];

  if (urgent.length > 0) {
    const list = urgent.map((c) => `${c.label} (${c.displayPct}%)`).join(", ");
    lines.push(`- Por cambiar (${urgent.length}): ${list}.`);
  }

  if (soon.length > 0) {
    const list = soon.map((c) => `${c.label} (${c.displayPct}%)`).join(", ");
    lines.push(`- Revisar pronto (${soon.length}): ${list}.`);
  }

  return {
    text: lines.join("\n"),
    pendingCount,
    urgentCount: urgent.length,
    soonCount: soon.length,
  };
}
