import { normalizeLocationText } from "@/lib/catalog";

export type LocationKind = "comuna" | "barrio" | "region";

export interface LocationOption {
  id: string;
  label: string;
  subtitle: string;
  kind: LocationKind;
  communeSlug: string | null;
  hasActiveWorkshops: boolean;
  popular?: boolean;
  keywords?: string[];
}

export const CHILE_LOCATIONS: readonly LocationOption[] = [
  // -------------------------------------------------------------------------
  // 1. Comunas activas en Santiago (con talleres publicados)
  // -------------------------------------------------------------------------
  {
    id: "comuna-providencia",
    label: "Providencia",
    subtitle: "Región Metropolitana",
    kind: "comuna",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["provi"],
  },
  {
    id: "comuna-nunoa",
    label: "Ñuñoa",
    subtitle: "Región Metropolitana",
    kind: "comuna",
    communeSlug: "nunoa",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["nunoa"],
  },
  {
    id: "comuna-las-condes",
    label: "Las Condes",
    subtitle: "Región Metropolitana",
    kind: "comuna",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["las condes"],
  },
  {
    id: "comuna-santiago-centro",
    label: "Santiago Centro",
    subtitle: "Región Metropolitana",
    kind: "comuna",
    communeSlug: "santiago-centro",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["centro", "stgo centro"],
  },
  {
    id: "comuna-vitacura",
    label: "Vitacura",
    subtitle: "Región Metropolitana",
    kind: "comuna",
    communeSlug: "vitacura",
    hasActiveWorkshops: true,
    popular: true,
  },
  {
    id: "comuna-la-reina",
    label: "La Reina",
    subtitle: "Región Metropolitana",
    kind: "comuna",
    communeSlug: "la-reina",
    hasActiveWorkshops: true,
    popular: true,
  },

  // -------------------------------------------------------------------------
  // 2. Barrios y sectores populares (mapeados a su comuna activa)
  // -------------------------------------------------------------------------
  // Providencia
  {
    id: "barrio-italia",
    label: "Barrio Italia",
    subtitle: "Providencia · Ñuñoa",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["italia", "santa isabel"],
  },
  {
    id: "barrio-los-leones",
    label: "Los Leones",
    subtitle: "Providencia",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["metro los leones", "av los leones"],
  },
  {
    id: "barrio-pedro-de-valdivia",
    label: "Pedro de Valdivia",
    subtitle: "Providencia",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    keywords: ["pedro valdivia"],
  },
  {
    id: "barrio-manuel-montt",
    label: "Manuel Montt",
    subtitle: "Providencia",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-bellavista",
    label: "Bellavista",
    subtitle: "Providencia · Recoleta",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    keywords: ["pio nono"],
  },
  {
    id: "barrio-pocuro",
    label: "Pocuro",
    subtitle: "Providencia",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    keywords: ["ciclovia pocuro"],
  },
  {
    id: "barrio-ines-de-suarez",
    label: "Inés de Suárez",
    subtitle: "Providencia",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    keywords: ["parque ines de suarez"],
  },
  {
    id: "barrio-tobalaba",
    label: "Tobalaba / Costanera",
    subtitle: "Providencia",
    kind: "barrio",
    communeSlug: "providencia",
    hasActiveWorkshops: true,
    keywords: ["tobalaba", "costanera center"],
  },

  // Las Condes
  {
    id: "barrio-el-golf",
    label: "El Golf",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["isidora goyenechea", "tomas moro"],
  },
  {
    id: "barrio-escuela-militar",
    label: "Escuela Militar",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-apoquindo",
    label: "Apoquindo",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-parque-arauco",
    label: "Parque Arauco",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
    keywords: ["kennedy", "parque araucano"],
  },
  {
    id: "barrio-manquehue",
    label: "Manquehue",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-los-dominicos",
    label: "Los Dominicos",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-san-carlos",
    label: "San Carlos de Apoquindo",
    subtitle: "Las Condes",
    kind: "barrio",
    communeSlug: "las-condes",
    hasActiveWorkshops: true,
  },

  // Ñuñoa
  {
    id: "barrio-plaza-nunoa",
    label: "Plaza Ñuñoa",
    subtitle: "Ñuñoa",
    kind: "barrio",
    communeSlug: "nunoa",
    hasActiveWorkshops: true,
    popular: true,
  },
  {
    id: "barrio-irarrazaval",
    label: "Irarrázaval",
    subtitle: "Ñuñoa",
    kind: "barrio",
    communeSlug: "nunoa",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-parque-bustamante",
    label: "Parque Bustamante",
    subtitle: "Ñuñoa · Providencia",
    kind: "barrio",
    communeSlug: "nunoa",
    hasActiveWorkshops: true,
    keywords: ["bustamante"],
  },
  {
    id: "barrio-sucre",
    label: "Sucre",
    subtitle: "Ñuñoa",
    kind: "barrio",
    communeSlug: "nunoa",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-simon-bolivar",
    label: "Simón Bolívar",
    subtitle: "Ñuñoa",
    kind: "barrio",
    communeSlug: "nunoa",
    hasActiveWorkshops: true,
  },

  // Santiago Centro
  {
    id: "barrio-lastarria",
    label: "Barrio Lastarria",
    subtitle: "Santiago Centro",
    kind: "barrio",
    communeSlug: "santiago-centro",
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["lastarria", "bellas artes"],
  },
  {
    id: "barrio-parque-forestal",
    label: "Parque Forestal",
    subtitle: "Santiago Centro",
    kind: "barrio",
    communeSlug: "santiago-centro",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-santa-lucia",
    label: "Santa Lucía",
    subtitle: "Santiago Centro",
    kind: "barrio",
    communeSlug: "santiago-centro",
    hasActiveWorkshops: true,
    keywords: ["portugal"],
  },
  {
    id: "barrio-brasil",
    label: "Barrio Brasil",
    subtitle: "Santiago Centro",
    kind: "barrio",
    communeSlug: "santiago-centro",
    hasActiveWorkshops: true,
    keywords: ["yungay", "republica"],
  },
  {
    id: "barrio-parque-ohiggins",
    label: "Parque O'Higgins",
    subtitle: "Santiago Centro",
    kind: "barrio",
    communeSlug: "santiago-centro",
    hasActiveWorkshops: true,
    keywords: ["ohiggins"],
  },

  // Vitacura
  {
    id: "barrio-alonso-de-cordova",
    label: "Alonso de Córdova",
    subtitle: "Vitacura",
    kind: "barrio",
    communeSlug: "vitacura",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-parque-bicentenario",
    label: "Parque Bicentenario",
    subtitle: "Vitacura",
    kind: "barrio",
    communeSlug: "vitacura",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-nueva-costanera",
    label: "Nueva Costanera",
    subtitle: "Vitacura",
    kind: "barrio",
    communeSlug: "vitacura",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-lo-curro",
    label: "Lo Curro",
    subtitle: "Vitacura",
    kind: "barrio",
    communeSlug: "vitacura",
    hasActiveWorkshops: true,
  },

  // La Reina
  {
    id: "barrio-parque-mahuida",
    label: "Parque Mahuida",
    subtitle: "La Reina",
    kind: "barrio",
    communeSlug: "la-reina",
    hasActiveWorkshops: true,
    keywords: ["mahuida"],
  },
  {
    id: "barrio-plaza-egana",
    label: "Plaza Egaña",
    subtitle: "La Reina · Ñuñoa",
    kind: "barrio",
    communeSlug: "la-reina",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-larrain",
    label: "Larraín",
    subtitle: "La Reina",
    kind: "barrio",
    communeSlug: "la-reina",
    hasActiveWorkshops: true,
  },
  {
    id: "barrio-la-reina-alta",
    label: "La Reina Alta",
    subtitle: "La Reina",
    kind: "barrio",
    communeSlug: "la-reina",
    hasActiveWorkshops: true,
  },

  // -------------------------------------------------------------------------
  // 3. Resto de comunas del Gran Santiago (próximamente con talleres propios)
  // -------------------------------------------------------------------------
  ...[
    "Lo Barnechea",
    "Peñalolén",
    "Macul",
    "San Miguel",
    "La Florida",
    "Maipú",
    "Puente Alto",
    "Estación Central",
    "Recoleta",
    "Independencia",
    "Quinta Normal",
    "Huechuraba",
    "Quilicura",
    "Conchalí",
    "Renca",
    "Cerro Navia",
    "Pudahuel",
    "Lo Prado",
    "Cerrillos",
    "Pedro Aguirre Cerda",
    "Lo Espejo",
    "La Cisterna",
    "San Joaquín",
    "La Granja",
    "El Bosque",
    "San Bernardo",
  ].map(
    (name): LocationOption => ({
      id: `comuna-${normalizeLocationText(name).replace(/\s+/g, "-")}`,
      label: name,
      subtitle: "Región Metropolitana",
      kind: "comuna",
      communeSlug: null,
      hasActiveWorkshops: false,
    })
  ),

  // -------------------------------------------------------------------------
  // 4. Regiones y ciudades principales de Chile
  // -------------------------------------------------------------------------
  {
    id: "region-metropolitana",
    label: "Región Metropolitana",
    subtitle: "Gran Santiago",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: true,
    popular: true,
    keywords: ["rm", "santiago", "stgo", "gran santiago"],
  },
  {
    id: "region-valparaiso",
    label: "Valparaíso y Viña del Mar",
    subtitle: "Región de Valparaíso",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["valparaiso", "vina", "vina del mar", "concon", "quilpue"],
  },
  {
    id: "region-biobio",
    label: "Concepción / Biobío",
    subtitle: "Región del Biobío",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["concepcion", "biobio", "talcahuano", "san pedro de la paz"],
  },
  {
    id: "region-coquimbo",
    label: "La Serena y Coquimbo",
    subtitle: "Región de Coquimbo",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["serena", "coquimbo"],
  },
  {
    id: "region-araucania",
    label: "Temuco / La Araucanía",
    subtitle: "Región de La Araucanía",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["temuco", "araucania", "pucon", "villarrica"],
  },
  {
    id: "region-antofagasta",
    label: "Antofagasta",
    subtitle: "Región de Antofagasta",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
  },
  {
    id: "region-los-lagos",
    label: "Puerto Montt y Puerto Varas",
    subtitle: "Región de Los Lagos",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["puerto montt", "puerto varas", "osorno", "los lagos"],
  },
  {
    id: "region-ohiggins",
    label: "Rancagua / O'Higgins",
    subtitle: "Región de O'Higgins",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["rancagua", "ohiggins", "machali"],
  },
  {
    id: "region-maule",
    label: "Talca / Maule",
    subtitle: "Región del Maule",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["talca", "curico", "maule"],
  },
  {
    id: "region-los-rios",
    label: "Valdivia / Los Ríos",
    subtitle: "Región de Los Ríos",
    kind: "region",
    communeSlug: null,
    hasActiveWorkshops: false,
    keywords: ["valdivia", "los rios"],
  },
];

function scoreOption(option: LocationOption, queryNorm: string): number {
  const normLabel = normalizeLocationText(option.label);
  const normSubtitle = normalizeLocationText(option.subtitle);
  const normKeywords = (option.keywords ?? []).map(normalizeLocationText);

  let score = 0;

  if (normLabel === queryNorm) {
    score = 120;
  } else if (normLabel.startsWith(queryNorm)) {
    score = 95;
  } else if (normLabel.split(/[\s/]+/).some((w) => w.startsWith(queryNorm))) {
    score = 80;
  } else if (normLabel.includes(queryNorm)) {
    score = 65;
  } else if (normKeywords.some((k) => k === queryNorm)) {
    score = 85;
  } else if (normKeywords.some((k) => k.startsWith(queryNorm))) {
    score = 70;
  } else if (normKeywords.some((k) => k.includes(queryNorm))) {
    score = 55;
  } else if (normSubtitle.includes(queryNorm)) {
    score = 40;
  } else {
    return 0;
  }

  if (option.hasActiveWorkshops) {
    score += 15;
  }
  if (option.popular) {
    score += 5;
  }

  return score;
}

export function searchLocationOptions(
  query: string,
  maxResults = 14
): LocationOption[] {
  const queryNorm = normalizeLocationText(query);
  if (!queryNorm) {
    return CHILE_LOCATIONS.filter((opt) => opt.popular).slice(0, maxResults);
  }

  return CHILE_LOCATIONS.map((option) => ({
    option,
    score: scoreOption(option, queryNorm),
  }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.option.label.localeCompare(b.option.label, "es");
    })
    .slice(0, maxResults)
    .map((entry) => entry.option);
}

export function findBestLocationMatch(query: string): LocationOption | null {
  const queryNorm = normalizeLocationText(query);
  if (!queryNorm) return null;

  for (const option of CHILE_LOCATIONS) {
    const normLabel = normalizeLocationText(option.label);
    const normSlug = option.communeSlug?.replace(/-/g, " ");
    const normKeywords = (option.keywords ?? []).map(normalizeLocationText);

    if (
      normLabel === queryNorm ||
      (normSlug && normSlug === queryNorm) ||
      normKeywords.includes(queryNorm)
    ) {
      return option;
    }
  }

  const matches = searchLocationOptions(query, 3);
  if (matches.length === 1) {
    return matches[0];
  }

  // Handle composite input like "Providencia, Región Metropolitana"
  for (const option of CHILE_LOCATIONS) {
    const normLabel = normalizeLocationText(option.label);
    if (normLabel.length >= 4 && queryNorm.includes(normLabel)) {
      return option;
    }
  }

  return null;
}

const GROUP_ORDER: { kind: LocationKind; heading: string }[] = [
  { kind: "comuna", heading: "Comunas" },
  { kind: "barrio", heading: "Barrios y sectores" },
  { kind: "region", heading: "Regiones y ciudades" },
];

export function groupLocationOptions(
  options: LocationOption[]
): { kind: LocationKind; heading: string; items: LocationOption[] }[] {
  return GROUP_ORDER.map((group) => ({
    kind: group.kind,
    heading: group.heading,
    items: options.filter((o) => o.kind === group.kind),
  })).filter((group) => group.items.length > 0);
}
