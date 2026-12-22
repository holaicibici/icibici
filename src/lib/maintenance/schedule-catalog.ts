/**
 * Canonical maintenance schedule catalog imported faithfully from
 * `EasyBici_Pautas_Mantencion.xlsx` (sheets: Léeme, Pauta *, Qué incluye cada nivel,
 * Datos para la app).
 */

export type ScheduleBikeTypeSlug =
  | "electrica"
  | "mtb"
  | "gravel"
  | "ruta"
  | "urbana";

export type UsageCondition = "normal" | "severo";

export type MaintenanceSystemKey =
  | "transmision"
  | "frenos"
  | "ruedas"
  | "suspension"
  | "direccion_cuadro"
  | "contacto"
  | "sistema_electrico"
  | "seguridad_urbana"
  | "general";

export type EquipmentFlagKey =
  | "electronic_drivetrain"
  | "internal_hub"
  | "belt_drive"
  | "disc_brakes"
  | "rim_brakes"
  | "dot_brake_fluid"
  | "cable_brakes"
  | "hub_brake"
  | "tubeless"
  | "front_suspension"
  | "rear_shock"
  | "fox_suspension"
  | "dropper_post"
  | "urban_suspension_fork"
  | "cleats";

export interface MaintenanceRule {
  normalKm: number | null;
  normalMonths: number | null;
  severeKm: number | null;
  /** Time-only limits that stay fixed even under severe usage (e.g. DOT/mineral fluid, grips, bar tape, tubeless sealant). */
  fixedTimeOnly?: boolean;
  excelServiceLabel: string;
  /** Valid slug from `SERVICES` in `src/lib/catalog.ts`. */
  bookingServiceSlug: string;
}

export interface ComponentTypeSchedule {
  isBase: boolean;
  inspect?: MaintenanceRule;
  service?: MaintenanceRule;
  replace?: MaintenanceRule;
  replaceMode?: "cambiar" | "medir_y_cambiar";
}

export interface MaintenanceComponentDef {
  key: string;
  label: string;
  systemKey: MaintenanceSystemKey;
  checkDescription: string;
  /** Keys previously written by the workshop portal (`public.component_templates`). */
  legacyWorkshopKeys?: string[];
  /** Optional equipment flag controlling visibility when present. */
  controlledByFlag?: EquipmentFlagKey;
  /** Exact schedules indexed by canonical bike type (`triatlon` maps to `ruta`). */
  byBikeType: Partial<Record<ScheduleBikeTypeSlug, ComponentTypeSchedule>>;
}

export interface MaintenanceSystemDef {
  key: MaintenanceSystemKey;
  label: string;
  sortOrder: number;
}

export interface VisitCycleDef {
  revisionKm: number;
  revisionMonths: number;
  funcionalKm: number;
  funcionalMonths: number;
  fullKm: number;
  fullMonths: number;
  assumedAnnualKm: number;
}

export interface EquipmentFlagDef {
  key: EquipmentFlagKey;
  label: string;
  description: string;
  applicableBikeTypes: ScheduleBikeTypeSlug[];
}

export interface SelfCareItem {
  id: string;
  when: string;
  what: string;
  onlyElectric?: boolean;
}

export interface MaintenanceLevelGuide {
  id: string;
  title: string;
  summary: string;
  highlights: string[];
}

export function resolveScheduleBikeType(bikeTypeSlug: string): {
  scheduleType: ScheduleBikeTypeSlug;
  usesRutaFallback: boolean;
} {
  if (
    bikeTypeSlug === "electrica" ||
    bikeTypeSlug === "mtb" ||
    bikeTypeSlug === "gravel" ||
    bikeTypeSlug === "ruta" ||
    bikeTypeSlug === "urbana"
  ) {
    return { scheduleType: bikeTypeSlug, usesRutaFallback: false };
  }
  if (bikeTypeSlug === "triatlon") {
    return { scheduleType: "ruta", usesRutaFallback: true };
  }
  return { scheduleType: "urbana", usesRutaFallback: false };
}

export const MAINTENANCE_SYSTEMS: MaintenanceSystemDef[] = [
  { key: "transmision", label: "Transmisión", sortOrder: 1 },
  { key: "frenos", label: "Frenos", sortOrder: 2 },
  { key: "ruedas", label: "Ruedas", sortOrder: 3 },
  { key: "suspension", label: "Suspensión", sortOrder: 4 },
  { key: "direccion_cuadro", label: "Dirección y cuadro", sortOrder: 5 },
  { key: "contacto", label: "Contacto", sortOrder: 6 },
  { key: "sistema_electrico", label: "Sistema eléctrico", sortOrder: 7 },
  { key: "seguridad_urbana", label: "Seguridad urbana", sortOrder: 8 },
  { key: "general", label: "General", sortOrder: 9 },
];

export const VISIT_CYCLES: Record<ScheduleBikeTypeSlug, VisitCycleDef> = {
  electrica: {
    revisionKm: 750,
    revisionMonths: 3,
    funcionalKm: 1500,
    funcionalMonths: 6,
    fullKm: 3000,
    fullMonths: 12,
    assumedAnnualKm: 3000,
  },
  mtb: {
    revisionKm: 600,
    revisionMonths: 3,
    funcionalKm: 1200,
    funcionalMonths: 6,
    fullKm: 2400,
    fullMonths: 12,
    assumedAnnualKm: 2400,
  },
  gravel: {
    revisionKm: 1000,
    revisionMonths: 3,
    funcionalKm: 2000,
    funcionalMonths: 6,
    fullKm: 4000,
    fullMonths: 12,
    assumedAnnualKm: 4000,
  },
  ruta: {
    revisionKm: 1500,
    revisionMonths: 3,
    funcionalKm: 3000,
    funcionalMonths: 6,
    fullKm: 6000,
    fullMonths: 12,
    assumedAnnualKm: 6000,
  },
  urbana: {
    revisionKm: 750,
    revisionMonths: 3,
    funcionalKm: 1500,
    funcionalMonths: 6,
    fullKm: 3000,
    fullMonths: 12,
    assumedAnnualKm: 3000,
  },
};

export const EQUIPMENT_FLAG_DEFINITIONS: EquipmentFlagDef[] = [
  {
    key: "tubeless",
    label: "Neumáticos tubeless",
    description: "Agrega control periódico de sellante cada 3 meses.",
    applicableBikeTypes: ["electrica", "mtb", "gravel", "ruta", "urbana"],
  },
  {
    key: "electronic_drivetrain",
    label: "Cambio electrónico",
    description: "Revisa carga, contactos y firmware; oculta piolas de cambio.",
    applicableBikeTypes: ["electrica", "mtb", "gravel", "ruta"],
  },
  {
    key: "dot_brake_fluid",
    label: "Líquido de freno DOT (ej. SRAM)",
    description: "Cambia el sangrado anual (12 m) en lugar de aceite mineral (24 m).",
    applicableBikeTypes: ["electrica", "mtb", "gravel", "ruta"],
  },
  {
    key: "disc_brakes",
    label: "Frenos de disco",
    description: "Activa el seguimiento de pastillas y rotores de disco.",
    applicableBikeTypes: ["electrica", "mtb", "gravel", "ruta", "urbana"],
  },
  {
    key: "rim_brakes",
    label: "Frenos de llanta (patines)",
    description: "Controla patines de freno sobre llanta y su desgaste.",
    applicableBikeTypes: ["electrica", "mtb", "ruta", "urbana"],
  },
  {
    key: "cable_brakes",
    label: "Frenos por piola / mecánicos",
    description: "Activa control y cambio de piolas y fundas de freno.",
    applicableBikeTypes: ["electrica", "mtb", "gravel", "ruta", "urbana"],
  },
  {
    key: "hub_brake",
    label: "Freno de maza (roller/tambor/contrapedal)",
    description: "Inspección periódica de frenos integrados en la maza.",
    applicableBikeTypes: ["urbana"],
  },
  {
    key: "front_suspension",
    label: "Horquilla con suspensión",
    description: "Seguimiento de botellas (50 h) y servicio completo (200 h).",
    applicableBikeTypes: ["electrica", "mtb", "gravel"],
  },
  {
    key: "rear_shock",
    label: "Doble suspensión (amortiguador y pivotes)",
    description: "Agrega cámara de aire, servicio completo de shock y pivotes.",
    applicableBikeTypes: ["electrica", "mtb"],
  },
  {
    key: "fox_suspension",
    label: "Suspensión Fox (ciclo 125 h)",
    description: "Reemplaza los plazos RockShox por el servicio Fox cada 125 h.",
    applicableBikeTypes: ["electrica", "mtb", "gravel"],
  },
  {
    key: "dropper_post",
    label: "Tija telescópica (dropper)",
    description: "Incluye mantención de cartucho y engrase del tubo telescópico.",
    applicableBikeTypes: ["electrica", "mtb", "gravel"],
  },
  {
    key: "urban_suspension_fork",
    label: "Horquilla urbana con suspensión",
    description: "Revisión trimestral de fugas y servicio anual si aplica.",
    applicableBikeTypes: ["urbana"],
  },
  {
    key: "cleats",
    label: "Pedales automáticos / calas",
    description: "Controla testigo de desgaste y pernos de las calas.",
    applicableBikeTypes: ["mtb", "gravel", "ruta"],
  },
  {
    key: "belt_drive",
    label: "Transmisión por correa",
    description: "Activa tensión de correa y oculta cadena y cassette.",
    applicableBikeTypes: ["electrica", "urbana"],
  },
  {
    key: "internal_hub",
    label: "Maza con cambios internos",
    description: "Agrega revisión de fugas y cambio de aceite anual.",
    applicableBikeTypes: ["electrica", "urbana"],
  },
];

export const VALID_EQUIPMENT_FLAG_KEYS = new Set<string>(
  EQUIPMENT_FLAG_DEFINITIONS.map((def) => def.key)
);

const REV = (km: number, months: number): MaintenanceRule => ({
  normalKm: km,
  normalMonths: months,
  severeKm: km / 2,
  excelServiceLabel: "Revisión periódica",
  bookingServiceSlug: "revision-y-diagnostico",
});

const FUNC = (
  km: number | null,
  months: number | null,
  bookingServiceSlug = "mantencion-general",
  excelServiceLabel = "Mantención general: funcional"
): MaintenanceRule => ({
  normalKm: km,
  normalMonths: months,
  severeKm: km === null ? null : km / 2,
  excelServiceLabel,
  bookingServiceSlug,
});

const FULL_YEARLY = (
  bookingServiceSlug = "mantencion-general",
  excelServiceLabel = "Mantención general: full",
  fixedTimeOnly = false
): MaintenanceRule => ({
  normalKm: null,
  normalMonths: 12,
  severeKm: null,
  fixedTimeOnly,
  excelServiceLabel,
  bookingServiceSlug,
});

const REPLACE_KM = (
  km: number,
  bookingServiceSlug: string,
  excelServiceLabel: string
): MaintenanceRule => ({
  normalKm: km,
  normalMonths: null,
  severeKm: km / 2,
  excelServiceLabel,
  bookingServiceSlug,
});

const REPLACE_KM_MONTHS = (
  km: number,
  months: number,
  bookingServiceSlug: string,
  excelServiceLabel: string,
  fixedTimeOnly = false
): MaintenanceRule => ({
  normalKm: km,
  normalMonths: months,
  severeKm: km / 2,
  fixedTimeOnly,
  excelServiceLabel,
  bookingServiceSlug,
});

const REPLACE_MONTHS = (
  months: number,
  bookingServiceSlug: string,
  excelServiceLabel: string,
  fixedTimeOnly = true
): MaintenanceRule => ({
  normalKm: null,
  normalMonths: months,
  severeKm: null,
  fixedTimeOnly,
  excelServiceLabel,
  bookingServiceSlug,
});

export const MAINTENANCE_COMPONENTS: MaintenanceComponentDef[] = [
  // TRANSMISIÓN
  {
    key: "cadena",
    label: "Cadena",
    systemKey: "transmision",
    checkDescription: "Medir desgaste, limpiar y lubricar.",
    legacyWorkshopKeys: ["cadena"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6),
        replace: REPLACE_KM(1500, "cambio-de-cadena", "Cambio de cadena"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(1200, 6),
        replace: REPLACE_KM(1800, "cambio-de-cadena", "Cambio de cadena"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FUNC(2000, 6),
        replace: REPLACE_KM(2000, "cambio-de-cadena", "Cambio de cadena"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6),
        replace: REPLACE_KM(3000, "cambio-de-cadena", "Cambio de cadena"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6),
        replace: REPLACE_KM(3000, "cambio-de-cadena", "Cambio de cadena"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "cassette_pinon",
    label: "Cassette o piñón",
    systemKey: "transmision",
    checkDescription: "Limpiar y revisar desgaste de dientes.",
    legacyWorkshopKeys: ["cassette"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FUNC(1500, 6),
        replace: REPLACE_KM(4500, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        service: FUNC(1200, 6),
        replace: REPLACE_KM(5400, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        service: FUNC(2000, 6),
        replace: REPLACE_KM(6000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        service: FUNC(3000, 6),
        replace: REPLACE_KM(9000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FUNC(1500, 6),
        replace: REPLACE_KM(9000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "platos_volante",
    label: "Platos y volante",
    systemKey: "transmision",
    checkDescription: "Revisar dientes y torque de pernos.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(7500, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(9000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(10000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(15000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(15000, "cambio-de-cadena", "Cambio de transmisión"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "desviadores_roldanas",
    label: "Desviadores, pata y roldanas",
    systemKey: "transmision",
    checkDescription: "Alinear pata, regular cambios y limpiar roldanas.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replace: REPLACE_KM(6000, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(1200, 6, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replace: REPLACE_KM(4800, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FUNC(2000, 6, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replace: REPLACE_KM(8000, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replace: REPLACE_KM(12000, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replace: REPLACE_KM(9000, "ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "piolas_cambio",
    label: "Piolas y fundas de cambio",
    systemKey: "transmision",
    checkDescription: "Revisar corrosión y roce; cambiar al cumplir el plazo.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        replace: REPLACE_KM_MONTHS(20000, 24, "ajuste-de-cambios", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        replace: REPLACE_KM_MONTHS(20000, 24, "ajuste-de-cambios", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        replace: REPLACE_KM_MONTHS(20000, 24, "ajuste-de-cambios", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        replace: REPLACE_KM_MONTHS(20000, 24, "ajuste-de-cambios", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        replace: REPLACE_KM_MONTHS(20000, 24, "ajuste-de-cambios", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
    },
  },
  {
    key: "cambio_electronico",
    label: "Cambio electrónico",
    systemKey: "transmision",
    checkDescription: "Revisar carga, contactos y firmware.",
    controlledByFlag: "electronic_drivetrain",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(1500, 6),
        service: FULL_YEARLY("ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
      },
      mtb: {
        isBase: false,
        inspect: REV(1200, 6),
        service: FULL_YEARLY("ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
      },
      gravel: {
        isBase: false,
        inspect: REV(2000, 6),
        service: FULL_YEARLY("ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
      },
      ruta: {
        isBase: false,
        inspect: REV(3000, 6),
        service: FULL_YEARLY("ajuste-de-cambios", "Ajuste de cambios (mecánico o electrónico)"),
      },
    },
  },
  {
    key: "motor_central",
    label: "Motor central (pedalier)",
    systemKey: "transmision",
    checkDescription: "Revisar juego y ruido; engrasar.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(7500, "mantencion-general", "Cambio de motor central"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(6000, "mantencion-general", "Cambio de motor central"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(8000, "mantencion-general", "Cambio de motor central"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(12000, "mantencion-general", "Cambio de motor central"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY(),
        replace: REPLACE_KM(9000, "mantencion-general", "Cambio de motor central"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "maza_interna",
    label: "Maza con cambios internos",
    systemKey: "transmision",
    checkDescription: "Revisar fugas y ajuste; cambiar aceite al plazo.",
    controlledByFlag: "internal_hub",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(12, "mantencion-general", "Servicio de maza interna"),
        replaceMode: "cambiar",
      },
      urbana: {
        isBase: false,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(12, "mantencion-general", "Servicio de maza interna"),
        replaceMode: "cambiar",
      },
    },
  },
  {
    key: "correa",
    label: "Correa de transmisión",
    systemKey: "transmision",
    checkDescription: "Revisar tensión, alineación y dientes.",
    controlledByFlag: "belt_drive",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: FULL_YEARLY("mantencion-general", "Servicio de correa"),
      },
      urbana: {
        isBase: false,
        inspect: REV(750, 3),
        service: FULL_YEARLY("mantencion-general", "Servicio de correa"),
      },
    },
  },

  // FRENOS
  {
    key: "pastillas_disco",
    label: "Pastillas de disco",
    systemKey: "frenos",
    checkDescription: "Medir espesor: Shimano 0,5 mm de compuesto; SRAM 3 mm con respaldo.",
    legacyWorkshopKeys: ["pastillas_delanteras", "pastillas_traseras", "frenos"],
    controlledByFlag: "disc_brakes",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        replace: REPLACE_KM(1500, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        replace: REPLACE_KM(1200, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        replace: REPLACE_KM(2000, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        replace: REPLACE_KM(3000, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: false,
        inspect: REV(750, 3),
        replace: REPLACE_KM(2250, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "discos_freno",
    label: "Discos de freno",
    systemKey: "frenos",
    checkDescription: "Medir espesor mínimo: Shimano 1,5 mm; SRAM 1,55 mm. Alinear.",
    controlledByFlag: "disc_brakes",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(7500, "revision-de-frenos", "Cambio de discos"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(1200, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(7200, "revision-de-frenos", "Cambio de discos"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FUNC(2000, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(10000, "revision-de-frenos", "Cambio de discos"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(15000, "revision-de-frenos", "Cambio de discos"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: false,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(12000, "revision-de-frenos", "Cambio de discos"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "patines_llanta",
    label: "Patines (freno de llanta)",
    systemKey: "frenos",
    checkDescription: "Revisar marca de desgaste, centrar y limpiar.",
    legacyWorkshopKeys: ["pastillas_delanteras", "pastillas_traseras", "frenos"],
    controlledByFlag: "rim_brakes",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(2250, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        service: FUNC(1200, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(1800, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: false,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(3000, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "revision-de-frenos", "Ajuste de frenos"),
        replace: REPLACE_KM(2250, "revision-de-frenos", "Cambio de pastillas (disco y llanta)"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "liquido_dot",
    label: "Líquido de freno DOT",
    systemKey: "frenos",
    checkDescription: "Revisar tacto y color; cambio total anual (plazo fijo por tiempo).",
    controlledByFlag: "dot_brake_fluid",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(12, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      mtb: {
        isBase: false,
        inspect: REV(1200, 6),
        replace: REPLACE_MONTHS(12, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      gravel: {
        isBase: false,
        inspect: REV(2000, 6),
        replace: REPLACE_MONTHS(12, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      ruta: {
        isBase: false,
        inspect: REV(3000, 6),
        replace: REPLACE_MONTHS(12, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
    },
  },
  {
    key: "liquido_mineral",
    label: "Líquido de freno mineral",
    systemKey: "frenos",
    checkDescription: "Revisar tacto y color; cambio total cada 24 meses (plazo fijo por tiempo).",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(24, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        replace: REPLACE_MONTHS(24, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        replace: REPLACE_MONTHS(24, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        replace: REPLACE_MONTHS(24, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
      urbana: {
        isBase: false,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(24, "purga-de-frenos-hidraulicos", "Sangrado de frenos (relleno o cambio total)", true),
        replaceMode: "cambiar",
      },
    },
  },
  {
    key: "calipers_manillas",
    label: "Cálipers y manillas",
    systemKey: "frenos",
    checkDescription: "Limpiar pistones y pivotes, regular tacto.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "revision-de-frenos", "Ajuste de frenos"),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(1200, 6, "revision-de-frenos", "Ajuste de frenos"),
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FUNC(2000, 6, "revision-de-frenos", "Ajuste de frenos"),
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6, "revision-de-frenos", "Ajuste de frenos"),
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "revision-de-frenos", "Ajuste de frenos"),
      },
    },
  },
  {
    key: "piolas_freno",
    label: "Piolas y fundas de freno",
    systemKey: "frenos",
    checkDescription: "Revisar corrosión y roce; cambiar al cumplir el plazo.",
    controlledByFlag: "cable_brakes",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        replace: REPLACE_KM_MONTHS(20000, 24, "revision-de-frenos", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        replace: REPLACE_KM_MONTHS(20000, 24, "revision-de-frenos", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      gravel: {
        isBase: false,
        inspect: REV(1000, 3),
        replace: REPLACE_KM_MONTHS(20000, 24, "revision-de-frenos", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      ruta: {
        isBase: false,
        inspect: REV(1500, 3),
        replace: REPLACE_KM_MONTHS(20000, 24, "revision-de-frenos", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        replace: REPLACE_KM_MONTHS(20000, 24, "revision-de-frenos", "Cambio de piolas y fundas"),
        replaceMode: "cambiar",
      },
    },
  },
  {
    key: "freno_maza",
    label: "Freno de maza (roller, tambor o contrapedal)",
    systemKey: "frenos",
    checkDescription: "Engrasar solo si hay ruido, fuerza anormal o giro duro.",
    controlledByFlag: "hub_brake",
    byBikeType: {
      urbana: {
        isBase: false,
        inspect: REV(1500, 6),
      },
    },
  },

  // RUEDAS
  {
    key: "neumatico_trasero",
    label: "Neumático trasero",
    systemKey: "ruedas",
    checkDescription: "Revisar testigo de desgaste, cortes y presión.",
    legacyWorkshopKeys: ["neumaticos"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        replace: REPLACE_KM(3000, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        replace: REPLACE_KM(1800, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        replace: REPLACE_KM(3000, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        replace: REPLACE_KM(4500, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        replace: REPLACE_KM(4500, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "neumatico_delantero",
    label: "Neumático delantero",
    systemKey: "ruedas",
    checkDescription: "Revisar testigo de desgaste, cortes y presión.",
    legacyWorkshopKeys: ["neumaticos"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        replace: REPLACE_KM(4500, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        replace: REPLACE_KM(3000, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        replace: REPLACE_KM(5000, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        replace: REPLACE_KM(9000, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        replace: REPLACE_KM(6750, "cambio-de-neumatico-o-camara", "Cambio de neumático (tubeless o cámara)"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "sellante_tubeless",
    label: "Sellante tubeless",
    systemKey: "ruedas",
    checkDescription: "Revisar nivel de líquido y rellenar cada 3 meses.",
    controlledByFlag: "tubeless",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: REPLACE_MONTHS(3, "cambio-de-neumatico-o-camara", "Recarga tubeless", true),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: REPLACE_MONTHS(3, "cambio-de-neumatico-o-camara", "Recarga tubeless", true),
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: REPLACE_MONTHS(3, "cambio-de-neumatico-o-camara", "Recarga tubeless", true),
      },
      ruta: {
        isBase: false,
        inspect: REV(1500, 3),
        service: REPLACE_MONTHS(3, "cambio-de-neumatico-o-camara", "Recarga tubeless", true),
      },
      urbana: {
        isBase: false,
        inspect: REV(750, 3),
        service: REPLACE_MONTHS(3, "cambio-de-neumatico-o-camara", "Recarga tubeless", true),
      },
    },
  },
  {
    key: "rayos_centrado",
    label: "Rayos y centrado",
    systemKey: "ruedas",
    checkDescription: "Revisar tensión de rayos y centrar la rueda.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "centrado-de-rueda", "Centrado de rueda"),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(1200, 6, "centrado-de-rueda", "Centrado de rueda"),
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FUNC(2000, 6, "centrado-de-rueda", "Centrado de rueda"),
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6, "centrado-de-rueda", "Centrado de rueda"),
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6, "centrado-de-rueda", "Centrado de rueda"),
      },
    },
  },
  {
    key: "mazas_rodamientos",
    label: "Mazas y rodamientos",
    systemKey: "ruedas",
    checkDescription: "Revisar juego; desarmar, limpiar y engrasar.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(9000, 12, "mantencion-general", "Mantención de mazas"),
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
    },
  },
  {
    key: "nucleo_rueda_libre",
    label: "Núcleo o rueda libre",
    systemKey: "ruedas",
    checkDescription: "Limpiar y lubricar trinquetes.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY("mantencion-general", "Mantención de mazas"),
      },
    },
  },

  // SUSPENSIÓN
  {
    key: "horquilla_botellas",
    label: "Horquilla: botellas (50 h)",
    systemKey: "suspension",
    checkDescription: "Cambiar aceite de baño y limpiar retenes.",
    legacyWorkshopKeys: ["horquilla"],
    controlledByFlag: "front_suspension",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: {
          normalKm: 750,
          normalMonths: null,
          severeKm: 375,
          excelServiceLabel: "Servicio de suspensión: botellas o cámara de aire",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: {
          normalKm: 600,
          normalMonths: null,
          severeKm: 300,
          excelServiceLabel: "Servicio de suspensión: botellas o cámara de aire",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      gravel: {
        isBase: false,
        inspect: REV(1000, 3),
        service: {
          normalKm: 1000,
          normalMonths: null,
          severeKm: 500,
          excelServiceLabel: "Servicio de suspensión: botellas o cámara de aire",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
    },
  },
  {
    key: "horquilla_completa",
    label: "Horquilla: servicio completo (200 h)",
    systemKey: "suspension",
    checkDescription: "Aire, amortiguación y cambio de retenes.",
    legacyWorkshopKeys: ["horquilla"],
    controlledByFlag: "front_suspension",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: FUNC(3000, 12, "servicio-de-suspension", "Servicio de suspensión: completo"),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(2400, 12, "servicio-de-suspension", "Servicio de suspensión: completo"),
      },
      gravel: {
        isBase: false,
        inspect: REV(1000, 3),
        service: FUNC(4000, 12, "servicio-de-suspension", "Servicio de suspensión: completo"),
      },
    },
  },
  {
    key: "amortiguador_camara",
    label: "Amortiguador: cámara de aire (50 h)",
    systemKey: "suspension",
    checkDescription: "Cambiar sellos y lubricar cámara de aire.",
    controlledByFlag: "rear_shock",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: {
          normalKm: 750,
          normalMonths: null,
          severeKm: 375,
          excelServiceLabel: "Servicio de suspensión: botellas o cámara de aire",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        service: {
          normalKm: 600,
          normalMonths: null,
          severeKm: 300,
          excelServiceLabel: "Servicio de suspensión: botellas o cámara de aire",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
    },
  },
  {
    key: "amortiguador_completo",
    label: "Amortiguador: servicio completo (200 h)",
    systemKey: "suspension",
    checkDescription: "Sellos y aceite internos.",
    controlledByFlag: "rear_shock",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: FUNC(3000, 12, "servicio-de-suspension", "Servicio de suspensión: completo"),
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        service: FUNC(2400, 12, "servicio-de-suspension", "Servicio de suspensión: completo"),
      },
    },
  },
  {
    key: "fox_suspension_125h",
    label: "Fox: horquilla y amortiguador (125 h)",
    systemKey: "suspension",
    checkDescription: "Servicio completo Fox. Reemplaza los ciclos RockShox de 50 h / 200 h.",
    legacyWorkshopKeys: ["horquilla"],
    controlledByFlag: "fox_suspension",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: {
          normalKm: 1875,
          normalMonths: 12,
          severeKm: 937.5,
          excelServiceLabel: "Servicio de suspensión: completo",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        service: {
          normalKm: 1500,
          normalMonths: 12,
          severeKm: 750,
          excelServiceLabel: "Servicio de suspensión: completo",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      gravel: {
        isBase: false,
        inspect: REV(1000, 3),
        service: {
          normalKm: 2500,
          normalMonths: 12,
          severeKm: 1250,
          excelServiceLabel: "Servicio de suspensión: completo",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
    },
  },
  {
    key: "pivotes_doble_suspension",
    label: "Pivotes del cuadro (doble suspensión)",
    systemKey: "suspension",
    checkDescription: "Desarmar, engrasar y aplicar torque.",
    controlledByFlag: "rear_shock",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: FULL_YEARLY("servicio-de-suspension", "Servicio de pivotes"),
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        service: FULL_YEARLY("servicio-de-suspension", "Servicio de pivotes"),
      },
    },
  },
  {
    key: "tija_telescopica",
    label: "Tija telescópica (dropper)",
    systemKey: "suspension",
    checkDescription: "Engrasar y realizar servicio al cartucho.",
    controlledByFlag: "dropper_post",
    byBikeType: {
      electrica: {
        isBase: false,
        inspect: REV(750, 3),
        service: {
          normalKm: 1875,
          normalMonths: 12,
          severeKm: 937.5,
          excelServiceLabel: "Servicio de tija telescópica",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      mtb: {
        isBase: false,
        inspect: REV(600, 3),
        service: {
          normalKm: 1500,
          normalMonths: 12,
          severeKm: 750,
          excelServiceLabel: "Servicio de tija telescópica",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
      gravel: {
        isBase: false,
        inspect: REV(1000, 3),
        service: {
          normalKm: 2500,
          normalMonths: 12,
          severeKm: 1250,
          excelServiceLabel: "Servicio de tija telescópica",
          bookingServiceSlug: "servicio-de-suspension",
        },
      },
    },
  },
  {
    key: "horquilla_urbana",
    label: "Horquilla con suspensión",
    systemKey: "suspension",
    checkDescription: "Revisar fugas y juego; servicio si el modelo lo permite.",
    legacyWorkshopKeys: ["horquilla"],
    controlledByFlag: "urban_suspension_fork",
    byBikeType: {
      urbana: {
        isBase: false,
        inspect: REV(750, 3),
        service: FULL_YEARLY("servicio-de-suspension", "Servicio de suspensión: completo"),
      },
    },
  },

  // DIRECCIÓN Y CUADRO
  {
    key: "juego_direccion",
    label: "Juego de dirección",
    systemKey: "direccion_cuadro",
    checkDescription: "Ajustar juego; desarmar y engrasar.",
    legacyWorkshopKeys: ["direccion"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de dirección"),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de dirección"),
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de dirección"),
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de dirección"),
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY("mantencion-general", "Mantención de dirección"),
      },
    },
  },
  {
    key: "pernos_torque",
    label: "Pernos y torque general",
    systemKey: "direccion_cuadro",
    checkDescription: "Apretar a torque: potencia, manubrio, tija, bielas y frenos.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6),
      },
      mtb: {
        isBase: true,
        inspect: REV(600, 3),
        service: FUNC(1200, 6),
      },
      gravel: {
        isBase: true,
        inspect: REV(1000, 3),
        service: FUNC(2000, 6),
      },
      ruta: {
        isBase: true,
        inspect: REV(1500, 3),
        service: FUNC(3000, 6),
      },
      urbana: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(1500, 6),
      },
    },
  },
  {
    key: "cuadro_horquilla_manubrio",
    label: "Cuadro, horquilla, manubrio y potencia",
    systemKey: "direccion_cuadro",
    checkDescription: "Buscar fisuras, golpes y corrosión.",
    byBikeType: {
      electrica: { isBase: true, inspect: REV(750, 3) },
      mtb: { isBase: true, inspect: REV(600, 3) },
      gravel: { isBase: true, inspect: REV(1000, 3) },
      ruta: { isBase: true, inspect: REV(1500, 3) },
      urbana: { isBase: true, inspect: REV(750, 3) },
    },
  },
  {
    key: "tubo_asiento_sillin",
    label: "Tubo de asiento y sillín",
    systemKey: "direccion_cuadro",
    checkDescription: "Limpiar, engrasar o aplicar pasta de carbono.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY(),
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        service: FULL_YEARLY(),
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        service: FULL_YEARLY(),
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        service: FULL_YEARLY(),
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY(),
      },
    },
  },

  // CONTACTO
  {
    key: "pedales",
    label: "Pedales",
    systemKey: "contacto",
    checkDescription: "Revisar juego y engrasar.",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY(),
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        service: FULL_YEARLY(),
      },
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        service: FULL_YEARLY(),
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        service: FULL_YEARLY(),
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        service: FULL_YEARLY(),
      },
    },
  },
  {
    key: "calas",
    label: "Calas",
    systemKey: "contacto",
    checkDescription: "Revisar testigo y pernos.",
    controlledByFlag: "cleats",
    byBikeType: {
      mtb: {
        isBase: false,
        inspect: REV(1200, 6),
        replace: REPLACE_KM(4800, "mantencion-general", "Cambio de componentes periféricos"),
        replaceMode: "medir_y_cambiar",
      },
      gravel: {
        isBase: false,
        inspect: REV(2000, 6),
        replace: REPLACE_KM(5000, "mantencion-general", "Cambio de componentes periféricos"),
        replaceMode: "medir_y_cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        replace: REPLACE_KM(6000, "mantencion-general", "Cambio de componentes periféricos"),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "punos",
    label: "Puños",
    systemKey: "contacto",
    checkDescription: "Cambiar si giran o están rotos (plazo sugerido 24 meses).",
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(24, "mantencion-general", "Cambio de componentes periféricos", true),
        replaceMode: "medir_y_cambiar",
      },
      mtb: {
        isBase: true,
        inspect: REV(1200, 6),
        replace: REPLACE_MONTHS(24, "mantencion-general", "Cambio de componentes periféricos", true),
        replaceMode: "medir_y_cambiar",
      },
      urbana: {
        isBase: true,
        inspect: REV(1500, 6),
        replace: REPLACE_MONTHS(24, "mantencion-general", "Cambio de componentes periféricos", true),
        replaceMode: "medir_y_cambiar",
      },
    },
  },
  {
    key: "cinta_manubrio",
    label: "Cinta de manubrio",
    systemKey: "contacto",
    checkDescription: "Revisar estado; cambiar cada 12 meses.",
    legacyWorkshopKeys: ["cinta_manubrio"],
    byBikeType: {
      gravel: {
        isBase: true,
        inspect: REV(2000, 6),
        replace: REPLACE_MONTHS(12, "mantencion-general", "Instalar cinta de manubrio", true),
        replaceMode: "cambiar",
      },
      ruta: {
        isBase: true,
        inspect: REV(3000, 6),
        replace: REPLACE_MONTHS(12, "mantencion-general", "Instalar cinta de manubrio", true),
        replaceMode: "cambiar",
      },
    },
  },

  // SISTEMA ELÉCTRICO
  {
    key: "bateria_electrica",
    label: "Batería",
    systemKey: "sistema_electrico",
    checkDescription: "Leer ciclos y capacidad; revisar carcasa y contactos.",
    legacyWorkshopKeys: ["sistema_electrico"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FULL_YEARLY("revision-y-diagnostico", "Diagnóstico eléctrico"),
      },
    },
  },
  {
    key: "motor_electrico",
    label: "Motor eléctrico",
    systemKey: "sistema_electrico",
    checkDescription: "Diagnóstico, ruidos, fijaciones y firmware.",
    legacyWorkshopKeys: ["sistema_electrico"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
        service: FUNC(null, 6, "revision-y-diagnostico", "Diagnóstico eléctrico"),
      },
    },
  },
  {
    key: "pantalla_sensores",
    label: "Pantalla, sensores y cableado",
    systemKey: "sistema_electrico",
    checkDescription: "Revisar conectores, imán y códigos de error.",
    legacyWorkshopKeys: ["sistema_electrico"],
    byBikeType: {
      electrica: {
        isBase: true,
        inspect: REV(750, 3),
      },
    },
  },

  // SEGURIDAD URBANA
  {
    key: "seguridad_urbana_luces",
    label: "Luces, reflectantes, timbre, parrilla y tapabarros",
    systemKey: "seguridad_urbana",
    checkDescription: "Probar funcionamiento y fijación.",
    legacyWorkshopKeys: ["luces_reflectantes"],
    byBikeType: {
      electrica: { isBase: true, inspect: REV(750, 3) },
      urbana: { isBase: true, inspect: REV(750, 3) },
    },
  },

  // GENERAL
  {
    key: "lavado_desengrase",
    label: "Lavado y desengrase",
    systemKey: "general",
    checkDescription: "Lavar sin presión directa en rodamientos.",
    byBikeType: {
      electrica: { isBase: true, service: FUNC(1500, 6) },
      mtb: { isBase: true, service: FUNC(1200, 6) },
      gravel: { isBase: true, service: FUNC(2000, 6) },
      ruta: { isBase: true, service: FUNC(3000, 6) },
      urbana: { isBase: true, service: FUNC(1500, 6) },
    },
  },
  {
    key: "prueba_manejo",
    label: "Prueba de manejo",
    systemKey: "general",
    checkDescription: "Probar cambios, frenos y ruidos.",
    byBikeType: {
      electrica: { isBase: true, service: FUNC(1500, 6) },
      mtb: { isBase: true, service: FUNC(1200, 6) },
      gravel: { isBase: true, service: FUNC(2000, 6) },
      ruta: { isBase: true, service: FUNC(3000, 6) },
      urbana: { isBase: true, service: FUNC(1500, 6) },
    },
  },
  {
    key: "registro_km_proxima_visita",
    label: "Registro de km y próxima visita",
    systemKey: "general",
    checkDescription: "Anotar estado de cada pieza y agendar próxima revisión.",
    byBikeType: {
      electrica: { isBase: true, service: FUNC(750, 3, "revision-y-diagnostico", "Revisión periódica") },
      mtb: { isBase: true, service: FUNC(600, 3, "revision-y-diagnostico", "Revisión periódica") },
      gravel: { isBase: true, service: FUNC(1000, 3, "revision-y-diagnostico", "Revisión periódica") },
      ruta: { isBase: true, service: FUNC(1500, 3, "revision-y-diagnostico", "Revisión periódica") },
      urbana: { isBase: true, service: FUNC(750, 3, "revision-y-diagnostico", "Revisión periódica") },
    },
  },
];

export const SELF_CARE_ITEMS: SelfCareItem[] = [
  {
    id: "antes-salida",
    when: "Antes de cada salida",
    what: "Probar frenos, presión a mano, ejes y apriete de ruedas.",
  },
  {
    id: "semanal",
    when: "Cada semana",
    what: "Revisar presión con manómetro y buscar cortes en los neumáticos.",
  },
  {
    id: "cadena",
    when: "Cada 150 a 300 km (o tras lluvia/barro)",
    what: "Limpiar y lubricar la cadena.",
  },
  {
    id: "caida",
    when: "Tras una caída o golpe",
    what: "Inspección en taller antes de volver a usarla.",
  },
  {
    id: "bateria",
    when: "Al guardarla por semanas",
    what: "Dejar la batería entre 30 y 60 % de carga, en un lugar seco.",
    onlyElectric: true,
  },
];

export const MAINTENANCE_LEVEL_GUIDES: MaintenanceLevelGuide[] = [
  {
    id: "revision",
    title: "Inspección / Revisión",
    summary: "Chequeo preventivo rápido para detectar desgaste a tiempo.",
    highlights: [
      "Recepción con fotos/km e informe del estado de cada pieza",
      "Revisión de cuadro, horquilla, manubrio y potencia",
      "Medición de cadena, pastillas/patines, discos y neumáticos",
      "Control de juego en dirección, mazas, pedalier y rayos",
    ],
  },
  {
    id: "funcional",
    title: "Mantención funcional",
    summary: "Todo lo de revisión más limpieza, ajuste fino y torque.",
    highlights: [
      "Lavado exterior y limpieza/lubricación de transmisión",
      "Alineación de pata y ajuste de cambios",
      "Ajuste y centrado de frenos, pistones y pivotes",
      "Centrado básico de ruedas, torque general y prueba de manejo",
    ],
  },
  {
    id: "full",
    title: "Mantención full",
    summary: "Desarme profundo y engrase integral para extender la vida útil.",
    highlights: [
      "Desarme y limpieza profunda de toda la transmisión",
      "Desarme y engrase de mazas, núcleo, dirección y motor central",
      "Centrado con control de tensión de rayos",
      "Engrase de tubo de asiento, pedales y cambio de piolas/fundas",
    ],
  },
  {
    id: "aparte",
    title: "Servicios y repuestos aparte",
    summary: "Se cotizan según necesidad detectada en el diagnóstico.",
    highlights: [
      "Repuestos, líquidos y sellante tubeless",
      "Sangrado de frenos hidráulicos",
      "Servicio de suspensión y pivotes de cuadro",
      "Diagnóstico eléctrico especializado",
    ],
  },
];
