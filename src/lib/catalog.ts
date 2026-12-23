export interface BikeType {
  slug: string;
  label: string;
  description: string;
}

export interface ServiceItem {
  slug: string;
  label: string;
  category: string;
  estimatedDeliveryDefault: string;
  shortDescription: string;
}

export interface ServiceGroup {
  category: string;
  slug: string;
  services: ServiceItem[];
}

export interface CommuneItem {
  slug: string;
  label: string;
}

export interface EvaluationDimension {
  key: string;
  label: string;
  description: string;
}

export interface SampleWorkshop {
  id: string;
  name: string;
  commune: string;
  communeSlug: string;
  address: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  authorizedBrands: string[];
  bikeTypes: string[];
  brakes: ("mecanico" | "hidraulico")[];
  drivetrains: ("mecanica" | "electronica")[];
  nextSlotLabel: string;
  isSample: true;
  services: Record<
    string,
    {
      priceClp: number;
      estimatedDelivery: string;
      includes: string;
    }
  >;
}

export const BIKE_TYPES: BikeType[] = [
  { slug: "urbana", label: "Urbana", description: "Traslados diarios y paseo en ciudad" },
  { slug: "ruta", label: "Ruta", description: "Asfalto, velocidad y fondo" },
  { slug: "mtb", label: "MTB", description: "Cerro, senderos y suspensión" },
  { slug: "gravel", label: "Gravel", description: "Mixto entre asfalto y tierra" },
  { slug: "electrica", label: "Eléctrica", description: "Asistencia al pedaleo y e-bike" },
  { slug: "triatlon", label: "Triatlón", description: "Contrarreloj y aerodinámica" },
];

export const COMMUNES: CommuneItem[] = [
  { slug: "providencia", label: "Providencia" },
  { slug: "nunoa", label: "Ñuñoa" },
  { slug: "las-condes", label: "Las Condes" },
  { slug: "santiago-centro", label: "Santiago Centro" },
  { slug: "vitacura", label: "Vitacura" },
  { slug: "la-reina", label: "La Reina" },
];

export const SERVICES: ServiceItem[] = [
  {
    slug: "mantencion-general",
    label: "Mantención general",
    category: "Mantención",
    estimatedDeliveryDefault: "24 horas",
    shortDescription:
      "Limpieza y lubricación de transmisión, ajuste de cambios y frenos, y revisión de aprietes.",
  },
  {
    slug: "revision-y-diagnostico",
    label: "Revisión y diagnóstico",
    category: "Mantención",
    estimatedDeliveryDefault: "En el día",
    shortDescription:
      "Inspección técnica completa para identificar desgaste o fallas antes de reparar.",
  },
  {
    slug: "revision-de-frenos",
    label: "Revisión de frenos",
    category: "Frenos",
    estimatedDeliveryDefault: "En el día",
    shortDescription:
      "Regulación de calipers, centrado de disco o zapatas y verificación de pastillas.",
  },
  {
    slug: "purga-de-frenos-hidraulicos",
    label: "Purga de frenos hidráulicos",
    category: "Frenos",
    estimatedDeliveryDefault: "24 horas",
    shortDescription:
      "Renovación de fluido hidráulico y eliminación de aire en el circuito.",
  },
  {
    slug: "ajuste-de-cambios",
    label: "Ajuste de cambios",
    category: "Transmisión",
    estimatedDeliveryDefault: "En el día",
    shortDescription:
      "Calibración de desviadores, tensión de piola o ajuste electrónico y fusible.",
  },
  {
    slug: "cambio-de-cadena",
    label: "Cambio de cadena",
    category: "Transmisión",
    estimatedDeliveryDefault: "En el día",
    shortDescription:
      "Reemplazo de cadena según velocidades y medición de desgaste en cassette.",
  },
  {
    slug: "cambio-de-neumatico-o-camara",
    label: "Cambio de neumático o cámara",
    category: "Ruedas y neumáticos",
    estimatedDeliveryDefault: "En el día",
    shortDescription:
      "Montaje de cámara o neumático nuevo, revisión de fondo de llanta y presión.",
  },
  {
    slug: "centrado-de-rueda",
    label: "Centrado de rueda",
    category: "Ruedas y neumáticos",
    estimatedDeliveryDefault: "24 horas",
    shortDescription:
      "Tensión de rayos y corrección de desviación lateral y radial.",
  },
  {
    slug: "cambio-de-rueda",
    label: "Cambio de rueda",
    category: "Ruedas y neumáticos",
    estimatedDeliveryDefault: "En el día",
    shortDescription:
      "Instalación de rueda completa con ajuste de freno y transmisión.",
  },
  {
    slug: "servicio-de-suspension",
    label: "Servicio de suspensión",
    category: "Suspensión",
    estimatedDeliveryDefault: "48 horas",
    shortDescription:
      "Mantención de botellas, cambio de aceite y revisión de retenes en horquilla.",
  },
];

export const SERVICE_GROUPS: ServiceGroup[] = [
  {
    category: "Mantención",
    slug: "mantencion",
    services: SERVICES.filter((s) => s.category === "Mantención"),
  },
  {
    category: "Frenos",
    slug: "frenos",
    services: SERVICES.filter((s) => s.category === "Frenos"),
  },
  {
    category: "Transmisión",
    slug: "transmision",
    services: SERVICES.filter((s) => s.category === "Transmisión"),
  },
  {
    category: "Ruedas y neumáticos",
    slug: "ruedas-y-neumaticos",
    services: SERVICES.filter((s) => s.category === "Ruedas y neumáticos"),
  },
  {
    category: "Suspensión",
    slug: "suspension",
    services: SERVICES.filter((s) => s.category === "Suspensión"),
  },
];

export const CUSTOM_SERVICE_CATEGORIES = [
  "Mantención",
  "Frenos",
  "Transmisión",
  "Ruedas y neumáticos",
  "Suspensión",
  "Otros",
] as const;

export type CustomServiceCategory = (typeof CUSTOM_SERVICE_CATEGORIES)[number];

export const SERVICE_DELIVERY_OPTIONS = [
  "En el día",
  "24 horas",
  "48 horas",
  "3 a 5 días",
  "Según diagnóstico",
] as const;

export const EVALUATION_DIMENSIONS: EvaluationDimension[] = [
  {
    key: "punctuality",
    label: "Puntualidad en la entrega",
    description: "Cumplimiento del plazo comprometido para retirar la bicicleta.",
  },
  {
    key: "response_time",
    label: "Tiempo de respuesta",
    description: "Rapidez y claridad ante dudas o aprobación de adicionales.",
  },
  {
    key: "work_quality",
    label: "Trabajo bien hecho",
    description: "Calidad técnica de la reparación y ajuste final al rodar.",
  },
  {
    key: "kindness",
    label: "Amabilidad",
    description: "Trato cercano y disposición al recibir y entregar la bicicleta.",
  },
  {
    key: "trust",
    label: "Confianza en el mecánico",
    description: "Transparencia en el diagnóstico y recomendaciones reales.",
  },
];

export const SAMPLE_WORKSHOPS: SampleWorkshop[] = [
  {
    id: "taller-los-leones",
    name: "Taller Los Leones",
    commune: "Providencia",
    communeSlug: "providencia",
    address: "Av. Los Leones 1420, Providencia",
    distanceKm: 1.2,
    rating: 4.8,
    reviewCount: 128,
    authorizedBrands: ["Specialized"],
    bikeTypes: ["urbana", "ruta", "gravel", "electrica", "triatlon"],
    brakes: ["mecanico", "hidraulico"],
    drivetrains: ["mecanica", "electronica"],
    nextSlotLabel: "Mañana · 10:30",
    isSample: true,
    services: {
      "mantencion-general": {
        priceClp: 29990,
        estimatedDelivery: "24 horas",
        includes: "Limpieza de transmisión, ajuste de frenos/cambios y aprietes.",
      },
      "revision-y-diagnostico": {
        priceClp: 12990,
        estimatedDelivery: "En el día",
        includes: "Diagnóstico completo y pauta de componentes.",
      },
      "revision-de-frenos": {
        priceClp: 18990,
        estimatedDelivery: "En el día",
        includes: "Ajuste de calipers, discos y revisión de pastillas.",
      },
      "purga-de-frenos-hidraulicos": {
        priceClp: 24990,
        estimatedDelivery: "24 horas",
        includes: "Purga delantera y trasera con fluido incluido.",
      },
      "ajuste-de-cambios": {
        priceClp: 14990,
        estimatedDelivery: "En el día",
        includes: "Regulación delantera y trasera más revisión de fusible.",
      },
      "cambio-de-cadena": {
        priceClp: 11990,
        estimatedDelivery: "En el día",
        includes: "Mano de obra de instalación y medición de cassette.",
      },
      "cambio-de-neumatico-o-camara": {
        priceClp: 6990,
        estimatedDelivery: "En el día",
        includes: "Instalación por rueda y calibración de presión.",
      },
      "centrado-de-rueda": {
        priceClp: 15990,
        estimatedDelivery: "24 horas",
        includes: "Centrado en banco de precisión.",
      },
    },
  },
  {
    id: "rayo-bike-service",
    name: "Rayo Bike Service",
    commune: "Providencia",
    communeSlug: "providencia",
    address: "Av. Pocuro 2180, Providencia",
    distanceKm: 0.8,
    rating: 4.6,
    reviewCount: 64,
    authorizedBrands: ["Trek"],
    bikeTypes: ["ruta", "mtb", "gravel", "triatlon"],
    brakes: ["mecanico", "hidraulico"],
    drivetrains: ["mecanica", "electronica"],
    nextSlotLabel: "Hoy · 16:30",
    isSample: true,
    services: {
      "mantencion-general": {
        priceClp: 32990,
        estimatedDelivery: "24 horas",
        includes: "Desarme básico, limpieza, lubricación y ajuste integral.",
      },
      "revision-de-frenos": {
        priceClp: 17990,
        estimatedDelivery: "En el día",
        includes: "Limpieza de discos y regulación de frenado.",
      },
      "purga-de-frenos-hidraulicos": {
        priceClp: 26990,
        estimatedDelivery: "24 horas",
        includes: "Purga completa y limpieza de pistones.",
      },
      "ajuste-de-cambios": {
        priceClp: 15990,
        estimatedDelivery: "En el día",
        includes: "Calibración mecánica o electrónica.",
      },
      "servicio-de-suspension": {
        priceClp: 54990,
        estimatedDelivery: "48 horas",
        includes: "Servicio básico de horquilla con cambio de aceite.",
      },
    },
  },
  {
    id: "cadena-urbana",
    name: "Cadena Urbana",
    commune: "Ñuñoa",
    communeSlug: "nunoa",
    address: "Av. Irarrázaval 3210, Ñuñoa",
    distanceKm: 2.4,
    rating: 4.9,
    reviewCount: 210,
    authorizedBrands: ["Cannondale", "Oxford"],
    bikeTypes: ["urbana", "ruta", "electrica", "gravel"],
    brakes: ["mecanico", "hidraulico"],
    drivetrains: ["mecanica"],
    nextSlotLabel: "Mañana · 09:30",
    isSample: true,
    services: {
      "mantencion-general": {
        priceClp: 26990,
        estimatedDelivery: "En el día",
        includes: "Revisión de transmisión, frenos, luces y presión.",
      },
      "revision-y-diagnostico": {
        priceClp: 9990,
        estimatedDelivery: "En el día",
        includes: "Evaluación técnica general con pauta digital.",
      },
      "cambio-de-neumatico-o-camara": {
        priceClp: 5990,
        estimatedDelivery: "En el día",
        includes: "Cambio rápido en el día.",
      },
      "centrado-de-rueda": {
        priceClp: 13990,
        estimatedDelivery: "24 horas",
        includes: "Ajuste de tensión de rayos.",
      },
      "cambio-de-rueda": {
        priceClp: 10990,
        estimatedDelivery: "En el día",
        includes: "Montaje y ajuste de frenos y cambios.",
      },
    },
  },
  {
    id: "pedal-taller",
    name: "Pedal Taller",
    commune: "Las Condes",
    communeSlug: "las-condes",
    address: "Av. Apoquindo 4850, Las Condes",
    distanceKm: 3.1,
    rating: 4.7,
    reviewCount: 92,
    authorizedBrands: ["Scott", "Giant"],
    bikeTypes: ["mtb", "gravel", "electrica", "urbana"],
    brakes: ["hidraulico", "mecanico"],
    drivetrains: ["mecanica", "electronica"],
    nextSlotLabel: "Jueves · 11:00",
    isSample: true,
    services: {
      "mantencion-general": {
        priceClp: 34990,
        estimatedDelivery: "24 horas",
        includes: "Mantención completa orientada a MTB, gravel y eléctricas.",
      },
      "servicio-de-suspension": {
        priceClp: 49990,
        estimatedDelivery: "48 horas",
        includes: "Servicio de horquilla delantera y revisión de presiones.",
      },
      "purga-de-frenos-hidraulicos": {
        priceClp: 25990,
        estimatedDelivery: "24 horas",
        includes: "Purga completa con aceite mineral o DOT.",
      },
      "cambio-de-cadena": {
        priceClp: 12990,
        estimatedDelivery: "En el día",
        includes: "Instalación y lubricación.",
      },
    },
  },
];

export const BIKE_BRANDS = [
  "Specialized",
  "Trek",
  "Giant",
  "Scott",
  "Cannondale",
  "Oxford",
  "Otra",
] as const;

export const BRAKE_LABELS: Record<string, string> = {
  mecanico: "Mecánicos",
  hidraulico: "Hidráulicos",
  no_se: "No sé · lo completa el taller",
};

export const DRIVETRAIN_LABELS: Record<string, string> = {
  mecanica: "Mecánica",
  electronica: "Electrónica",
  no_se: "No sé · lo completa el taller",
};

export function formatClp(amount: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeLocationText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function resolveCommuneSlug(input: string): string | null {
  const normalized = normalizeLocationText(input);
  if (
    !normalized ||
    normalized === "santiago" ||
    normalized === "rm" ||
    normalized === "region metropolitana"
  ) {
    return null;
  }

  for (const commune of COMMUNES) {
    const normLabel = normalizeLocationText(commune.label);
    const slugSpaced = commune.slug.replace(/-/g, " ");
    if (
      normalized === normLabel ||
      normalized === commune.slug ||
      normalized === slugSpaced
    ) {
      return commune.slug;
    }
  }

  for (const commune of COMMUNES) {
    const normLabel = normalizeLocationText(commune.label);
    const slugSpaced = commune.slug.replace(/-/g, " ");
    if (
      normalized.includes(normLabel) ||
      normalized.includes(slugSpaced) ||
      (normalized.length >= 4 &&
        (normLabel.includes(normalized) || slugSpaced.includes(normalized)))
    ) {
      return commune.slug;
    }
  }

  return null;
}
