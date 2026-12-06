export type HoursCategory = "estudio" | "marketing" | "produccion" | "practica";

export type HoursRange = "7d" | "30d" | "all";

export type HoursEntry = {
  _id: string;
  category: HoursCategory;
  hours: number;
  date: string;
  note?: string;
  authorEmail: string;
  authorName: string;
  createdAt: string;
};

export type HoursCategoryMeta = {
  id: HoursCategory;
  label: string;
  shortLabel: string;
  barClass: string;
  dotClass: string;
};

export const HOURS_CATEGORIES: readonly HoursCategoryMeta[] = [
  {
    id: "estudio",
    label: "Horas Estudio",
    shortLabel: "Estudio",
    barClass: "bg-blue-9",
    dotClass: "bg-blue-9",
  },
  {
    id: "marketing",
    label: "Horas Marketing",
    shortLabel: "Marketing",
    barClass: "bg-amber-9",
    dotClass: "bg-amber-9",
  },
  {
    id: "produccion",
    label: "Horas Producción",
    shortLabel: "Producción",
    barClass: "bg-violet-9",
    dotClass: "bg-violet-9",
  },
  {
    id: "practica",
    label: "Horas Práctica",
    shortLabel: "Práctica",
    barClass: "bg-green-9",
    dotClass: "bg-green-9",
  },
] as const;

export const HOURS_CATEGORY_MAP: Record<HoursCategory, HoursCategoryMeta> = {
  estudio: HOURS_CATEGORIES[0],
  marketing: HOURS_CATEGORIES[1],
  produccion: HOURS_CATEGORIES[2],
  practica: HOURS_CATEGORIES[3],
};

export type HoursBucket = {
  key: string;
  label: string;
  fullLabel: string;
  total: number;
  byCategory: Record<HoursCategory, number>;
};

export function isMusicProject(
  note?: { title?: string; hoursTrackingEnabled?: boolean } | null,
): boolean {
  if (!note) return false;
  if (note.hoursTrackingEnabled === true) return true;
  if (note.hoursTrackingEnabled === false) return false;
  const normalized = (note.title || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return /\bmusic(a|al)?\b/i.test(normalized);
}

export function getTodayYmd(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseYmdLocal(ymd: string): Date {
  const [year, month, day] = ymd.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function formatYmdLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftYmd(ymd: string, deltaDays: number): string {
  const date = parseYmdLocal(ymd);
  date.setDate(date.getDate() + deltaDays);
  return formatYmdLocal(date);
}

export function formatHours(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

const dayMonthFormatter = new Intl.DateTimeFormat("es-CR", {
  day: "numeric",
  month: "short",
});

const dayMonthYearFormatter = new Intl.DateTimeFormat("es-CR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat("es-CR", {
  weekday: "short",
});

const monthShortFormatter = new Intl.DateTimeFormat("es-CR", {
  month: "short",
});

const monthLongFormatter = new Intl.DateTimeFormat("es-CR", {
  month: "long",
  year: "numeric",
});

const entryTimeFormatter = new Intl.DateTimeFormat("es-CR", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function cleanShortText(value: string): string {
  return value.replace(/\./g, "").trim();
}

function formatTimeLabel(createdAt: string): string {
  const timestamp = new Date(createdAt);
  if (Number.isNaN(timestamp.getTime())) return "";
  return entryTimeFormatter
    .format(timestamp)
    .replace(/\ba\.\s*m\.?/gi, "am")
    .replace(/\bp\.\s*m\.?/gi, "pm")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatEntryDateHeading(ymd: string, todayYmd: string): string {
  const date = parseYmdLocal(ymd);
  const shortDay = cleanShortText(dayMonthFormatter.format(date));
  if (ymd === todayYmd) return `Hoy - ${shortDay}`;
  if (ymd === shiftYmd(todayYmd, -1)) return `Ayer - ${shortDay}`;
  if (ymd.slice(0, 4) === todayYmd.slice(0, 4)) return shortDay;
  return cleanShortText(dayMonthYearFormatter.format(date));
}

export function formatEntryDateTime(
  ymd: string,
  createdAt: string,
  todayYmd: string,
): string {
  const date = parseYmdLocal(ymd);
  const dateLabel =
    ymd.slice(0, 4) === todayYmd.slice(0, 4)
      ? cleanShortText(dayMonthFormatter.format(date))
      : cleanShortText(dayMonthYearFormatter.format(date));
  const timeLabel = formatTimeLabel(createdAt);
  return timeLabel ? `${dateLabel}, ${timeLabel}` : dateLabel;
}

export function emptyByCategory(): Record<HoursCategory, number> {
  return {
    estudio: 0,
    marketing: 0,
    produccion: 0,
    practica: 0,
  };
}

export function filterEntriesByRange(
  entries: HoursEntry[],
  range: HoursRange,
  todayYmd: string,
): HoursEntry[] {
  if (range === "all") return entries;
  const daysBack = range === "7d" ? 6 : 29;
  const startYmd = shiftYmd(todayYmd, -daysBack);
  return entries.filter((entry) => entry.date >= startYmd);
}

export function sumHoursByCategory(
  entries: HoursEntry[],
): Record<HoursCategory, number> {
  const totals = emptyByCategory();
  for (const entry of entries) {
    totals[entry.category] += entry.hours;
  }
  return totals;
}

export function buildChartBuckets(
  entries: HoursEntry[],
  range: HoursRange,
  todayYmd: string,
): HoursBucket[] {
  if (range === "7d") {
    const map = new Map<string, Record<HoursCategory, number>>();
    for (let offset = -6; offset <= 0; offset++) {
      map.set(shiftYmd(todayYmd, offset), emptyByCategory());
    }
    for (const entry of entries) {
      const bucket = map.get(entry.date);
      if (bucket) {
        bucket[entry.category] += entry.hours;
      }
    }
    return Array.from(map.entries()).map(([ymd, byCategory]) => {
      const date = parseYmdLocal(ymd);
      const isToday = ymd === todayYmd;
      const weekday = cleanShortText(weekdayFormatter.format(date));
      const shortDay = cleanShortText(dayMonthFormatter.format(date));
      const total =
        byCategory.estudio +
        byCategory.marketing +
        byCategory.produccion +
        byCategory.practica;
      return {
        key: ymd,
        label: isToday ? "Hoy" : weekday.slice(0, 3),
        fullLabel: isToday ? `Hoy - ${shortDay}` : `${weekday} ${shortDay}`,
        total,
        byCategory,
      };
    });
  }

  if (range === "30d") {
    // Cuatro bloques contiguos que cubren los ultimos 30 dias hasta hoy
    const spans: [number, number][] = [
      [-29, -23],
      [-22, -16],
      [-15, -8],
      [-7, 0],
    ];
    return spans.map(([startOffset, endOffset], index) => {
      const startYmd = shiftYmd(todayYmd, startOffset);
      const endYmd = shiftYmd(todayYmd, endOffset);
      const byCategory = emptyByCategory();
      for (const entry of entries) {
        if (entry.date >= startYmd && entry.date <= endYmd) {
          byCategory[entry.category] += entry.hours;
        }
      }
      const startText = cleanShortText(
        dayMonthFormatter.format(parseYmdLocal(startYmd)),
      );
      const endText =
        endOffset === 0
          ? "hoy"
          : cleanShortText(dayMonthFormatter.format(parseYmdLocal(endYmd)));
      const total =
        byCategory.estudio +
        byCategory.marketing +
        byCategory.produccion +
        byCategory.practica;
      return {
        key: `${startYmd}_${endYmd}`,
        label: `Sem ${index + 1}`,
        fullLabel: `${startText} - ${endText}`,
        total,
        byCategory,
      };
    });
  }

  // Ultimos 6 meses calendario hasta el mes actual
  const todayDate = parseYmdLocal(todayYmd);
  const buckets: { ym: string; byCategory: Record<HoursCategory, number> }[] =
    [];
  for (let offset = 5; offset >= 0; offset--) {
    const monthDate = new Date(
      todayDate.getFullYear(),
      todayDate.getMonth() - offset,
      1,
    );
    const ym = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
    buckets.push({ ym, byCategory: emptyByCategory() });
  }
  const byMonth = new Map(buckets.map((b) => [b.ym, b.byCategory]));
  for (const entry of entries) {
    const ym = entry.date.slice(0, 7);
    const target = byMonth.get(ym);
    if (target) {
      target[entry.category] += entry.hours;
    }
  }
  return buckets.map(({ ym, byCategory }) => {
    const [year, month] = ym.split("-").map(Number);
    const date = new Date(year, (month || 1) - 1, 1);
    const rawShort = cleanShortText(monthShortFormatter.format(date));
    const label = rawShort.charAt(0).toUpperCase() + rawShort.slice(1, 3);
    const rawLong = cleanShortText(monthLongFormatter.format(date));
    const fullLabel = rawLong.charAt(0).toUpperCase() + rawLong.slice(1);
    const total =
      byCategory.estudio +
      byCategory.marketing +
      byCategory.produccion +
      byCategory.practica;
    return {
      key: ym,
      label,
      fullLabel,
      total,
      byCategory,
    };
  });
}
