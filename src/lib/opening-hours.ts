export type DayKey = "1" | "2" | "3" | "4" | "5" | "6" | "7";

export interface DayHours {
  open: string;
  close: string;
}

export type WeeklyOpeningHours = Record<DayKey, DayHours | null>;

export interface OrderedDayInfo {
  key: DayKey;
  label: string;
  short: string;
}

export const ORDERED_DAYS: readonly OrderedDayInfo[] = [
  { key: "1", label: "Lunes", short: "Lun" },
  { key: "2", label: "Martes", short: "Mar" },
  { key: "3", label: "Miércoles", short: "Mié" },
  { key: "4", label: "Jueves", short: "Jue" },
  { key: "5", label: "Viernes", short: "Vie" },
  { key: "6", label: "Sábado", short: "Sáb" },
  { key: "7", label: "Domingo", short: "Dom" },
] as const;

export const DEFAULT_OPENING_HOURS: WeeklyOpeningHours = {
  "1": { open: "09:30", close: "19:00" },
  "2": { open: "09:30", close: "19:00" },
  "3": { open: "09:30", close: "19:00" },
  "4": { open: "09:30", close: "19:00" },
  "5": { open: "09:30", close: "19:00" },
  "6": { open: "09:30", close: "14:00" },
  "7": null,
};

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTimeHHMM(value: string): boolean {
  return TIME_HHMM_REGEX.test(value);
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function normalizeOpeningHours(raw: unknown): WeeklyOpeningHours {
  const fallback: WeeklyOpeningHours = {
    "1": DEFAULT_OPENING_HOURS["1"] ? { ...DEFAULT_OPENING_HOURS["1"] } : null,
    "2": DEFAULT_OPENING_HOURS["2"] ? { ...DEFAULT_OPENING_HOURS["2"] } : null,
    "3": DEFAULT_OPENING_HOURS["3"] ? { ...DEFAULT_OPENING_HOURS["3"] } : null,
    "4": DEFAULT_OPENING_HOURS["4"] ? { ...DEFAULT_OPENING_HOURS["4"] } : null,
    "5": DEFAULT_OPENING_HOURS["5"] ? { ...DEFAULT_OPENING_HOURS["5"] } : null,
    "6": DEFAULT_OPENING_HOURS["6"] ? { ...DEFAULT_OPENING_HOURS["6"] } : null,
    "7": DEFAULT_OPENING_HOURS["7"],
  };

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return fallback;
  }

  const record = raw as Record<string, unknown>;
  const result = { ...fallback };

  for (const { key } of ORDERED_DAYS) {
    if (!(key in record)) continue;
    const entry = record[key];
    if (entry === null) {
      result[key] = null;
      continue;
    }
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const openVal = (entry as Record<string, unknown>).open;
      const closeVal = (entry as Record<string, unknown>).close;
      if (
        typeof openVal === "string" &&
        typeof closeVal === "string" &&
        isValidTimeHHMM(openVal) &&
        isValidTimeHHMM(closeVal) &&
        toMinutes(openVal) < toMinutes(closeVal)
      ) {
        result[key] = { open: openVal, close: closeVal };
      }
    }
  }

  return result;
}

const WEEKDAY_TO_KEY: Record<string, DayKey> = {
  Mon: "1",
  Tue: "2",
  Wed: "3",
  Thu: "4",
  Fri: "5",
  Sat: "6",
  Sun: "7",
};

export interface WorkshopOpenStatus {
  isOpen: boolean;
  todayKey: DayKey;
  badgeLabel: string;
  detailLabel: string;
  shortLabel: string;
}

export function getWorkshopOpenStatus(
  hours: WeeklyOpeningHours,
  now: Date = new Date()
): WorkshopOpenStatus {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Santiago",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(now);
  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "12";
  const minuteStr = parts.find((p) => p.type === "minute")?.value ?? "00";

  const todayKey: DayKey = WEEKDAY_TO_KEY[weekdayStr] ?? "1";
  const parsedHour = Number(hourStr);
  const currentHour = parsedHour === 24 ? 0 : parsedHour;
  const currentMinutes = currentHour * 60 + Number(minuteStr);

  const todaySlot = hours[todayKey];
  if (todaySlot) {
    const openMins = toMinutes(todaySlot.open);
    const closeMins = toMinutes(todaySlot.close);

    if (currentMinutes >= openMins && currentMinutes < closeMins) {
      return {
        isOpen: true,
        todayKey,
        badgeLabel: "Abierto ahora",
        detailLabel: `Cierra a las ${todaySlot.close}`,
        shortLabel: `Abierto · cierra ${todaySlot.close}`,
      };
    }

    if (currentMinutes < openMins) {
      return {
        isOpen: false,
        todayKey,
        badgeLabel: "Cerrado",
        detailLabel: `Abre hoy a las ${todaySlot.open}`,
        shortLabel: `Cerrado · abre hoy ${todaySlot.open}`,
      };
    }
  }

  const todayIndex = Number(todayKey) - 1;
  for (let offset = 1; offset <= 7; offset++) {
    const nextDay = ORDERED_DAYS[(todayIndex + offset) % 7];
    const nextSlot = hours[nextDay.key];
    if (nextSlot) {
      if (offset === 1) {
        return {
          isOpen: false,
          todayKey,
          badgeLabel: "Cerrado",
          detailLabel: `Abre mañana a las ${nextSlot.open}`,
          shortLabel: `Cerrado · abre mañana ${nextSlot.open}`,
        };
      }
      return {
        isOpen: false,
        todayKey,
        badgeLabel: "Cerrado",
        detailLabel: `Abre el ${nextDay.label.toLowerCase()} a las ${nextSlot.open}`,
        shortLabel: `Cerrado · abre ${nextDay.short.toLowerCase()} ${nextSlot.open}`,
      };
    }
  }

  return {
    isOpen: false,
    todayKey,
    badgeLabel: "Cerrado",
    detailLabel: "Horario no informado",
    shortLabel: "Horario no informado",
  };
}

export function buildGoogleMapsSearchUrl(
  name: string,
  address: string,
  communeLabel: string
): string {
  const query = [name, address, communeLabel, "Chile"]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
