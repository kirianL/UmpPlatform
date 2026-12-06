"use client";

import {
  MinusIcon,
  PlusIcon,
  SpinnerGapIcon,
  TrashIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import { useAuth } from "@/components/AuthProvider";
import {
  buildChartBuckets,
  filterEntriesByRange,
  formatEntryDateHeading,
  formatEntryDateTime,
  formatHours,
  getTodayYmd,
  HOURS_CATEGORIES,
  HOURS_CATEGORY_MAP,
  type HoursCategory,
  type HoursEntry,
  type HoursRange,
  sumHoursByCategory,
} from "@/components/notes/hours-utils";
import Button from "@/components/public/Button";
import ConfirmModal from "@/components/public/ConfirmModal";
import {
  SegmentedControl,
  type Segmento,
} from "@/components/ui/SegmentedControl";
import { SlotNumber } from "@/components/ui/SlotNumber";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/helpers/classname-helper";

type ProjectHoursPanelProps = {
  noteId: Id<"notes">;
  noteOwnerEmail: string;
  viewerEmail: string;
  viewerName: string;
  isAdmin: boolean;
  data?: FunctionReturnType<typeof api.timeEntries.listByNote>;
};

const RANGE_OPTIONS: Segmento<HoursRange>[] = [
  { id: "7d", label: "7 días" },
  { id: "30d", label: "30 días" },
  { id: "all", label: "Todo" },
];

const RANGE_CONTEXT: Record<HoursRange, string> = {
  "7d": "en los últimos 7 días",
  "30d": "en los últimos 30 días",
  all: "acumuladas",
};

const QUICK_PRESETS = [0.5, 1, 2, 3, 4] as const;

export default function ProjectHoursPanel({
  noteId,
  noteOwnerEmail,
  viewerEmail,
  viewerName,
  isAdmin,
  data,
}: ProjectHoursPanelProps) {
  const { canViewAllMusicHours } = useAuth();
  const addEntry = useMutation(api.timeEntries.addEntry);
  const removeEntry = useMutation(api.timeEntries.removeEntry);

  const todayYmd = getTodayYmd();

  const [range, setRange] = useState<HoursRange>("7d");
  const [selectedArtistEmail, setSelectedArtistEmail] = useState<string | null>(
    null,
  );
  const [formTargetEmail, setFormTargetEmail] = useState<string>("");
  const [selectedBucketKey, setSelectedBucketKey] = useState<string | null>(
    null,
  );
  const [hoveredBucketKey, setHoveredBucketKey] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] =
    useState<HoursCategory>("practica");
  const [hoursInput, setHoursInput] = useState<string>("2");
  const [dateInput, setDateInput] = useState<string>(() => getTodayYmd());
  const [noteInput, setNoteInput] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState<string>("");
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HoursEntry | null>(null);

  const hoursInputRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const normalizedViewerEmail = viewerEmail.trim().toLowerCase();
  const normalizedOwnerEmail = noteOwnerEmail.trim().toLowerCase();
  const expectedCanViewAll =
    isAdmin ||
    canViewAllMusicHours ||
    (Boolean(normalizedViewerEmail) &&
      normalizedViewerEmail === normalizedOwnerEmail);

  const loading = data === undefined;
  const canViewAll = data !== undefined ? data.canViewAll : expectedCanViewAll;
  const entries = (data?.entries ?? []) as HoursEntry[];
  const artists = data?.artists ?? [];

  const defaultArtistEmail =
    canViewAll &&
    data?.defaultArtistEmail &&
    artists.some((artist) => artist.email === data.defaultArtistEmail)
      ? data.defaultArtistEmail
      : "all";

  const requestedArtistEmail = selectedArtistEmail ?? defaultArtistEmail;
  const effectiveArtistEmail =
    canViewAll &&
    requestedArtistEmail !== "all" &&
    artists.some((artist) => artist.email === requestedArtistEmail)
      ? requestedArtistEmail
      : "all";

  const selectedArtist =
    effectiveArtistEmail !== "all"
      ? (artists.find((artist) => artist.email === effectiveArtistEmail) ??
        null)
      : null;

  const selectableTargets = useMemo(() => {
    if (!canViewAll) return [];
    const map = new Map<string, { email: string; name: string }>();
    for (const artist of artists) {
      map.set(artist.email, {
        email: artist.email,
        name: artist.name,
      });
    }
    if (normalizedViewerEmail && !map.has(normalizedViewerEmail)) {
      map.set(normalizedViewerEmail, {
        email: normalizedViewerEmail,
        name: viewerName || normalizedViewerEmail.split("@")[0] || "Usuario",
      });
    }
    return Array.from(map.values());
  }, [artists, canViewAll, normalizedViewerEmail, viewerName]);

  const effectiveFormTargetEmail =
    selectedArtist !== null
      ? selectedArtist.email
      : canViewAll &&
          formTargetEmail &&
          selectableTargets.some((target) => target.email === formTargetEmail)
        ? formTargetEmail
        : normalizedViewerEmail;

  const effectiveFormTargetName =
    selectedArtist !== null
      ? selectedArtist.name
      : (selectableTargets.find(
          (target) => target.email === effectiveFormTargetEmail,
        )?.name ?? viewerName);

  const artistScopedEntries = useMemo(() => {
    if (effectiveArtistEmail === "all") return entries;
    return entries.filter(
      (entry) => entry.authorEmail.toLowerCase() === effectiveArtistEmail,
    );
  }, [effectiveArtistEmail, entries]);

  const rangedEntries = useMemo(
    () => filterEntriesByRange(artistScopedEntries, range, todayYmd),
    [artistScopedEntries, range, todayYmd],
  );

  const categoryTotals = useMemo(
    () => sumHoursByCategory(rangedEntries),
    [rangedEntries],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<HoursCategory, number> = {
      estudio: 0,
      marketing: 0,
      produccion: 0,
      practica: 0,
    };
    for (const entry of rangedEntries) {
      counts[entry.category] += 1;
    }
    return counts;
  }, [rangedEntries]);

  const grandTotal =
    categoryTotals.estudio +
    categoryTotals.marketing +
    categoryTotals.produccion +
    categoryTotals.practica;

  const maxCategoryTotal = Math.max(
    categoryTotals.estudio,
    categoryTotals.marketing,
    categoryTotals.produccion,
    categoryTotals.practica,
  );

  const buckets = useMemo(
    () => buildChartBuckets(artistScopedEntries, range, todayYmd),
    [artistScopedEntries, range, todayYmd],
  );

  const maxBucketHours = useMemo(() => {
    let max = 0;
    for (const bucket of buckets) {
      if (bucket.total > max) max = bucket.total;
    }
    return max > 0 ? max : 1;
  }, [buckets]);

  const inspectedBucketKey = hoveredBucketKey ?? selectedBucketKey;
  const inspectedBucket = inspectedBucketKey
    ? (buckets.find((bucket) => bucket.key === inspectedBucketKey) ?? null)
    : null;

  const visibleEntries = useMemo(() => {
    if (showAllHistory) return rangedEntries;
    return rangedEntries.slice(0, 10);
  }, [rangedEntries, showAllHistory]);

  const groupedHistory = useMemo(() => {
    const groups: {
      date: string;
      heading: string;
      dayTotal: number;
      items: HoursEntry[];
    }[] = [];
    const indexByDate = new Map<string, number>();

    for (const entry of visibleEntries) {
      let groupIndex = indexByDate.get(entry.date);
      if (groupIndex === undefined) {
        groupIndex = groups.length;
        indexByDate.set(entry.date, groupIndex);
        groups.push({
          date: entry.date,
          heading: formatEntryDateHeading(entry.date, todayYmd),
          dayTotal: 0,
          items: [],
        });
      }
      groups[groupIndex].items.push(entry);
      groups[groupIndex].dayTotal += entry.hours;
    }

    return groups;
  }, [todayYmd, visibleEntries]);

  function handleSelectArtist(nextEmail: string) {
    setSelectedArtistEmail(nextEmail);
    setSelectedBucketKey(null);
    setHoveredBucketKey(null);
    setShowAllHistory(false);
  }

  function stepHours(delta: number) {
    setFormError(null);
    const parsed = Number.parseFloat(hoursInput);
    const base = Number.isFinite(parsed) ? parsed : 0;
    const next = Math.min(
      24,
      Math.max(0.25, Math.round((base + delta) * 4) / 4),
    );
    setHoursInput(String(next));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    const parsedHours = Number.parseFloat(hoursInput.replace(",", "."));
    if (
      !Number.isFinite(parsedHours) ||
      parsedHours < 0.1 ||
      parsedHours > 24
    ) {
      setFormError("Ingresá una cantidad válida entre 0.1 y 24 horas.");
      hoursInputRef.current?.focus();
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      setFormError("Seleccioná una fecha válida.");
      dateInputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const targetEmailToSend =
        canViewAll &&
        effectiveFormTargetEmail &&
        effectiveFormTargetEmail !== normalizedViewerEmail
          ? effectiveFormTargetEmail
          : undefined;

      await addEntry({
        noteId,
        category: selectedCategory,
        hours: parsedHours,
        date: dateInput,
        note: noteInput.trim() || undefined,
        authorName: viewerName,
        actorEmail: viewerEmail,
        isAdmin,
        targetEmail: targetEmailToSend,
      });

      const categoryLabel = HOURS_CATEGORY_MAP[selectedCategory].shortLabel;
      setNoteInput("");
      setLiveMessage(
        targetEmailToSend
          ? `Registradas ${formatHours(parsedHours)} horas en ${categoryLabel} para ${effectiveFormTargetName}.`
          : `Registradas ${formatHours(parsedHours)} horas en ${categoryLabel}.`,
      );
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar las horas. Probá de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const parsedCurrentHours = Number.parseFloat(hoursInput.replace(",", "."));
  const grandTotalDecimals = Number.isInteger(Math.round(grandTotal * 10) / 10)
    ? 0
    : 1;

  const scopeSummaryLabel = !canViewAll
    ? `Tus horas - ${RANGE_CONTEXT[range]}`
    : selectedArtist
      ? `${selectedArtist.name} - ${RANGE_CONTEXT[range]}`
      : `Todos los artistas - ${RANGE_CONTEXT[range]}`;

  return (
    <section
      aria-label="Registro de horas del proyecto"
      className="list-fade-enter flex w-full min-w-0 flex-col gap-6"
    >
      {/* Resumen superior y periodo */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <div className="flex items-baseline gap-1">
            <SlotNumber
              value={Math.round(grandTotal * 10) / 10}
              decimals={grandTotalDecimals}
              animateOnMount={false}
              className="font-mono text-2xl font-bold tracking-tight tabular-nums text-grayscale-12"
            />
            <span className="font-mono text-xs font-medium text-grayscale-9">
              h
            </span>
          </div>
          <span className="text-xs text-grayscale-10">{scopeSummaryLabel}</span>
        </div>

        <SegmentedControl
          items={RANGE_OPTIONS}
          value={range}
          onChange={(nextRange) => {
            setRange(nextRange);
            setSelectedBucketKey(null);
            setHoveredBucketKey(null);
            setShowAllHistory(false);
          }}
          ariaLabel="Periodo del registro de horas"
        />
      </div>

      {/* Selector por artista solo para administradores y usuarios autorizados */}
      {canViewAll && (
        <div className="card-shell w-full min-w-0">
          <div className="card-panel flex min-h-[54px] flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4">
            <span className="section-label font-mono uppercase tracking-[0.06em]">
              Artista
            </span>

            {loading ? (
              <div
                aria-busy="true"
                className="h-8 w-44 animate-pulse rounded-lg bg-grayscale-3"
              />
            ) : artists.length === 0 ? (
              <p className="text-xs text-grayscale-9">
                Sin artistas asignados todavía.{" "}
                {isAdmin && (
                  <Link
                    href="/permisos"
                    className="font-medium text-accent-11 underline-offset-2 hover:underline"
                  >
                    Marcar artistas en Permisos
                  </Link>
                )}
              </p>
            ) : artists.length <= 6 ? (
              <fieldset className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0">
                <legend className="sr-only">Seleccionar artista</legend>
                <button
                  type="button"
                  aria-pressed={effectiveArtistEmail === "all"}
                  onClick={() => handleSelectArtist("all")}
                  className={cn(
                    "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
                    effectiveArtistEmail === "all"
                      ? "border-transparent bg-grayscale-12 text-grayscale-1"
                      : "border-[var(--card-border)] bg-[var(--card-panel-bg)] text-grayscale-11 hover:border-grayscale-5 hover:text-grayscale-12",
                  )}
                >
                  <span>Todos</span>
                </button>
                {artists.map((artist) => {
                  const active = effectiveArtistEmail === artist.email;
                  return (
                    <button
                      key={artist.email}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectArtist(artist.email)}
                      className={cn(
                        "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
                        active
                          ? "border-transparent bg-grayscale-12 text-grayscale-1"
                          : "border-[var(--card-border)] bg-[var(--card-panel-bg)] text-grayscale-11 hover:border-grayscale-5 hover:text-grayscale-12",
                      )}
                    >
                      <span className="max-w-36 truncate">{artist.name}</span>
                      {artist.totalHours > 0 && (
                        <span
                          className={cn(
                            "font-mono text-[10.5px] tabular-nums",
                            active ? "text-grayscale-1/75" : "text-grayscale-9",
                          )}
                        >
                          {formatHours(artist.totalHours)}h
                        </span>
                      )}
                    </button>
                  );
                })}
              </fieldset>
            ) : (
              <select
                aria-label="Seleccionar artista"
                value={effectiveArtistEmail}
                onChange={(e) => handleSelectArtist(e.target.value)}
                className="campo h-8 min-w-44 max-w-64 cursor-pointer px-2.5 text-xs text-grayscale-12 outline-none"
              >
                <option value="all">Todos los artistas</option>
                {artists.map((artist) => (
                  <option key={artist.email} value={artist.email}>
                    {artist.totalHours > 0
                      ? `${artist.name} (${formatHours(artist.totalHours)} h)`
                      : artist.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* 4 tarjetas editoriales base-main sin cajas de iconos ni efectos neon */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {HOURS_CATEGORIES.map((category) => {
          const value = Math.round(categoryTotals[category.id] * 10) / 10;
          const decimals = Number.isInteger(value) ? 0 : 1;
          const sharePct =
            grandTotal > 0 ? Math.round((value / grandTotal) * 100) : 0;
          const barRatio =
            maxCategoryTotal > 0 ? Math.min(1, value / maxCategoryTotal) : 0;
          const movCount = categoryCounts[category.id];

          return (
            <div key={category.id} className="card-shell flex min-w-0 flex-col">
              <div className="card-panel flex min-w-0 flex-1 flex-col justify-between gap-3 px-3.5 py-3.5 sm:px-4 sm:py-4">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      category.dotClass,
                    )}
                  />
                  <span className="truncate font-mono text-[10.5px] font-medium uppercase tracking-[0.05em] text-grayscale-9 sm:text-[11px]">
                    {category.label}
                  </span>
                </div>

                <div className="flex items-baseline gap-1 py-0.5">
                  <SlotNumber
                    value={value}
                    decimals={decimals}
                    animateOnMount={false}
                    className="font-mono text-2xl font-bold leading-tight tracking-tight tabular-nums text-grayscale-12 sm:text-[26px]"
                  />
                  <span className="font-mono text-xs font-medium text-grayscale-9">
                    h
                  </span>
                </div>

                <div
                  aria-hidden
                  className="h-1 w-full overflow-hidden rounded-full bg-grayscale-3 dark:bg-grayscale-4/50"
                >
                  <div
                    style={{ transform: `scaleX(${barRatio})` }}
                    className={cn(
                      "h-full w-full origin-left rounded-full transition-transform duration-[250ms] ease-[var(--ease-out-soft)]",
                      category.barClass,
                    )}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-2 font-mono text-[11px] tabular-nums text-grayscale-9 sm:px-4">
                <span>{sharePct}%</span>
                <span>
                  {movCount} {movCount === 1 ? "registro" : "registros"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Espacio de trabajo en 2 columnas: Grafico + Formulario */}
      <div className="grid w-full min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Grafico de actividad apilado */}
        <section className="card-shell min-w-0 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <span className="section-label font-mono uppercase tracking-[0.06em]">
              Actividad
            </span>

            <div className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-grayscale-10">
              {inspectedBucket ? (
                <>
                  <span className="font-semibold text-grayscale-12">
                    {inspectedBucket.fullLabel}:{" "}
                    {formatHours(inspectedBucket.total)} h
                  </span>
                  {HOURS_CATEGORIES.map((cat) => {
                    const val = inspectedBucket.byCategory[cat.id];
                    if (val <= 0) return null;
                    return (
                      <span
                        key={cat.id}
                        className="inline-flex items-center gap-1.5 text-grayscale-11"
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            cat.dotClass,
                          )}
                        />
                        {cat.shortLabel} {formatHours(val)}h
                      </span>
                    );
                  })}
                </>
              ) : (
                <span>
                  {grandTotal > 0
                    ? `${formatHours(grandTotal)} h en el periodo`
                    : "Sin movimientos en el periodo"}
                </span>
              )}
            </div>
          </div>

          <figure className="card-panel flex flex-col gap-5 p-4 sm:p-5">
            <figcaption className="sr-only">
              Distribución de horas en el periodo seleccionado:{" "}
              {HOURS_CATEGORIES.map(
                (cat) =>
                  `${cat.label}: ${formatHours(categoryTotals[cat.id])} horas`,
              ).join(", ")}
              . Total: {formatHours(grandTotal)} horas.
            </figcaption>

            {/* Columnas apiladas con guias punteadas */}
            <div className="relative pt-1">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-6 bottom-7 flex flex-col justify-between"
              >
                <span className="border-t border-dashed border-[var(--card-divider)]" />
                <span className="border-t border-dashed border-[var(--card-divider)]" />
              </div>

              <div
                className={cn(
                  "relative grid items-end gap-2",
                  buckets.length === 4
                    ? "grid-cols-4"
                    : buckets.length === 6
                      ? "grid-cols-6"
                      : "grid-cols-7",
                )}
              >
                {buckets.map((bucket) => {
                  const barPct =
                    bucket.total > 0
                      ? Math.max(8, (bucket.total / maxBucketHours) * 100)
                      : 0;
                  const isSelected = selectedBucketKey === bucket.key;
                  const isDimmed =
                    inspectedBucketKey !== null &&
                    inspectedBucketKey !== bucket.key;
                  const breakdownParts = HOURS_CATEGORIES.filter(
                    (cat) => bucket.byCategory[cat.id] > 0,
                  ).map(
                    (cat) =>
                      `${cat.shortLabel}: ${formatHours(bucket.byCategory[cat.id])} h`,
                  );
                  const ariaSummary =
                    bucket.total > 0
                      ? `${bucket.fullLabel}, ${formatHours(bucket.total)} horas (${breakdownParts.join(", ")})`
                      : `${bucket.fullLabel}, sin horas registradas`;

                  return (
                    <button
                      key={bucket.key}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={ariaSummary}
                      onClick={() =>
                        setSelectedBucketKey((prev) =>
                          prev === bucket.key ? null : bucket.key,
                        )
                      }
                      onMouseEnter={() => setHoveredBucketKey(bucket.key)}
                      onMouseLeave={() =>
                        setHoveredBucketKey((prev) =>
                          prev === bucket.key ? null : prev,
                        )
                      }
                      onFocus={() => setHoveredBucketKey(bucket.key)}
                      onBlur={() =>
                        setHoveredBucketKey((prev) =>
                          prev === bucket.key ? null : prev,
                        )
                      }
                      className={cn(
                        "group/bar flex cursor-pointer flex-col items-center gap-1.5 rounded-lg px-1 py-1.5 transition-[background-color,opacity,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
                        isSelected && "bg-grayscale-2 dark:bg-white/[0.06]",
                        isDimmed ? "opacity-45" : "opacity-100",
                      )}
                    >
                      <span className="h-4 font-mono text-[10px] font-medium tabular-nums text-grayscale-10">
                        {bucket.total > 0
                          ? `${formatHours(bucket.total)}h`
                          : ""}
                      </span>

                      <div className="flex h-32 w-full max-w-10 items-end justify-center sm:h-36">
                        {bucket.total > 0 ? (
                          <div
                            style={{ height: `${barPct}%` }}
                            className="flex w-full flex-col-reverse gap-0.5 overflow-hidden rounded-t-md rounded-b-xs"
                          >
                            {HOURS_CATEGORIES.map((cat) => {
                              const catHours = bucket.byCategory[cat.id];
                              if (catHours <= 0) return null;
                              return (
                                <span
                                  key={cat.id}
                                  style={{
                                    height: `${(catHours / bucket.total) * 100}%`,
                                  }}
                                  className={cn(
                                    "min-h-[3px] w-full",
                                    cat.barClass,
                                  )}
                                />
                              );
                            })}
                          </div>
                        ) : (
                          <span className="h-1 w-full rounded-full bg-grayscale-4/70 dark:bg-grayscale-4/50" />
                        )}
                      </div>

                      <span
                        className={cn(
                          "truncate font-mono text-[10px] uppercase tracking-wider",
                          isSelected || bucket.label === "Hoy"
                            ? "font-semibold text-grayscale-12"
                            : "text-grayscale-9 group-hover/bar:text-grayscale-12",
                        )}
                      >
                        {bucket.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Leyenda discreta con puntos */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--card-divider)] pt-3">
              {HOURS_CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-grayscale-10"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      cat.dotClass,
                    )}
                  />
                  <span>{cat.shortLabel}</span>
                </div>
              ))}
            </div>
          </figure>
        </section>

        {/* Formulario rapido: Sumar horas */}
        <section className="card-shell min-w-0 lg:col-span-5">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5">
            <span className="section-label font-mono uppercase tracking-[0.06em]">
              Sumar horas
            </span>
            <span className="truncate font-mono text-[11px] text-grayscale-9">
              {selectedArtist
                ? `Para: ${selectedArtist.name}`
                : canViewAll
                  ? effectiveFormTargetName
                  : viewerName}
            </span>
          </div>

          <div className="card-panel p-4 sm:p-5">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-4"
            >
              {canViewAll &&
                selectedArtist === null &&
                artists.length > 0 &&
                selectableTargets.length > 1 && (
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="project-hours-target-artist"
                      className="section-label font-mono uppercase tracking-[0.06em]"
                    >
                      Artista
                    </label>
                    <select
                      id="project-hours-target-artist"
                      value={effectiveFormTargetEmail}
                      onChange={(e) => setFormTargetEmail(e.target.value)}
                      className="campo h-9 w-full cursor-pointer px-2.5 text-xs text-grayscale-12 outline-none"
                    >
                      {selectableTargets.map((target) => (
                        <option key={target.email} value={target.email}>
                          {target.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              <fieldset className="flex flex-col gap-2">
                <legend className="section-label font-mono uppercase tracking-[0.06em]">
                  Categoría
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  {HOURS_CATEGORIES.map((cat) => {
                    const selected = selectedCategory === cat.id;
                    return (
                      <label
                        key={cat.id}
                        className={cn(
                          "relative flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.96] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sand-8",
                          selected
                            ? "border-transparent bg-grayscale-12 text-grayscale-1"
                            : "border-[var(--card-border)] bg-[var(--card-panel-bg)] text-grayscale-11 hover:border-grayscale-5 hover:text-grayscale-12",
                        )}
                      >
                        <input
                          type="radio"
                          name="hours-category"
                          value={cat.id}
                          checked={selected}
                          onChange={() => {
                            setSelectedCategory(cat.id);
                            setFormError(null);
                          }}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            cat.dotClass,
                          )}
                        />
                        <span className="truncate">{cat.shortLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="project-hours-input"
                  className="section-label font-mono uppercase tracking-[0.06em]"
                >
                  Cantidad
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepHours(-0.5)}
                    aria-label="Restar 0.5 horas"
                    title="Restar 0.5 horas"
                    className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-11 transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522]"
                  >
                    <MinusIcon size={13} weight="bold" aria-hidden />
                  </button>
                  <input
                    ref={hoursInputRef}
                    id="project-hours-input"
                    name="hours"
                    type="number"
                    inputMode="decimal"
                    min="0.1"
                    max="24"
                    step="0.25"
                    aria-invalid={Boolean(formError)}
                    aria-describedby={
                      formError ? "hours-form-error" : undefined
                    }
                    value={hoursInput}
                    onChange={(e) => {
                      setHoursInput(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="campo h-9 w-full min-w-0 px-3 text-center font-mono text-sm font-semibold tabular-nums text-grayscale-12 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => stepHours(0.5)}
                    aria-label="Sumar 0.5 horas"
                    title="Sumar 0.5 horas"
                    className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-11 transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522]"
                  >
                    <PlusIcon size={13} weight="bold" aria-hidden />
                  </button>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {QUICK_PRESETS.map((preset) => {
                    const active = parsedCurrentHours === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setHoursInput(String(preset));
                          setFormError(null);
                        }}
                        className={cn(
                          "inline-flex min-h-8 cursor-pointer items-center justify-center rounded-md border font-mono text-[11px] font-semibold tabular-nums transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.96]",
                          active
                            ? "border-transparent bg-grayscale-12 text-grayscale-1"
                            : "border-grayscale-4 bg-grayscale-1 text-grayscale-11 hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522]",
                        )}
                      >
                        {preset}h
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="project-hours-date"
                      className="section-label font-mono uppercase tracking-[0.06em]"
                    >
                      Fecha
                    </label>
                    {dateInput !== todayYmd && (
                      <button
                        type="button"
                        onClick={() => setDateInput(todayYmd)}
                        className="cursor-pointer font-mono text-[10px] font-semibold uppercase tracking-wider text-accent-11 hover:underline underline-offset-2"
                      >
                        Hoy
                      </button>
                    )}
                  </div>
                  <input
                    ref={dateInputRef}
                    id="project-hours-date"
                    name="date"
                    type="date"
                    value={dateInput}
                    onChange={(e) => {
                      setDateInput(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="campo h-9 w-full px-2.5 text-xs text-grayscale-12 outline-none"
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1.5">
                  <label
                    htmlFor="project-hours-note"
                    className="section-label font-mono uppercase tracking-[0.06em]"
                  >
                    Nota opcional
                  </label>
                  <input
                    id="project-hours-note"
                    name="note"
                    type="text"
                    maxLength={200}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Ensayo, mezcla..."
                    className="campo h-9 w-full px-3 text-xs text-grayscale-12 placeholder:text-grayscale-9 outline-none"
                  />
                </div>
              </div>

              {formError && (
                <p
                  id="hours-form-error"
                  role="alert"
                  className="text-xs font-medium text-red-11"
                >
                  {formError}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                disabled={submitting}
                className="w-full active:scale-[0.96]"
              >
                {submitting ? (
                  <SpinnerGapIcon
                    size={14}
                    className="animate-spin"
                    aria-hidden
                  />
                ) : (
                  <PlusIcon size={14} weight="bold" aria-hidden />
                )}
                <span>Sumar horas</span>
              </Button>
            </form>
          </div>
        </section>
      </div>

      {/* Historial de movimientos */}
      <section className="card-shell">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="section-label font-mono uppercase tracking-[0.06em]">
              Movimientos
            </span>
            <span className="font-mono text-[11px] tabular-nums text-grayscale-9">
              {rangedEntries.length}
            </span>
          </div>

          {rangedEntries.length > 10 && (
            <button
              type="button"
              onClick={() => setShowAllHistory((prev) => !prev)}
              className="cursor-pointer font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-11 hover:underline underline-offset-2"
            >
              {showAllHistory
                ? "Mostrar menos"
                : `Ver todos (${rangedEntries.length})`}
            </button>
          )}
        </div>

        <div className="card-panel overflow-hidden">
          {loading ? (
            <div className="flex flex-col gap-2 p-4" aria-busy="true">
              <div className="h-9 w-full animate-pulse rounded-md bg-grayscale-3" />
              <div className="h-9 w-full animate-pulse rounded-md bg-grayscale-3" />
            </div>
          ) : groupedHistory.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-grayscale-9">
              {selectedArtist
                ? `${selectedArtist.name} aún no tiene movimientos registrados en este periodo.`
                : !canViewAll
                  ? "Aún no tienes horas registradas en este periodo."
                  : "Aún no hay movimientos registrados en este periodo."}
            </div>
          ) : (
            <div>
              {groupedHistory.map((group) => (
                <div
                  key={group.date}
                  className="border-t border-[var(--card-divider)] first:border-t-0"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--card-divider)] bg-[var(--card-shell-bg)]/60 px-4 py-1.5">
                    <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.05em] text-grayscale-10">
                      {group.heading}
                    </span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-grayscale-11">
                      {formatHours(group.dayTotal)} h
                    </span>
                  </div>

                  <ul className="divide-y divide-[var(--card-divider)]">
                    {group.items.map((entry) => {
                      const meta = HOURS_CATEGORY_MAP[entry.category];
                      const canDelete =
                        isAdmin ||
                        normalizedViewerEmail === normalizedOwnerEmail ||
                        normalizedViewerEmail ===
                          entry.authorEmail.toLowerCase();
                      const showAuthorName =
                        canViewAll && selectedArtist === null;
                      const formattedDateTime = formatEntryDateTime(
                        entry.date,
                        entry.createdAt,
                        todayYmd,
                      );

                      return (
                        <li
                          key={entry._id}
                          className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-grayscale-2/40 dark:hover:bg-white/[0.02]"
                        >
                          <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                              <span className="inline-flex min-w-24 items-center gap-2 text-xs font-medium text-grayscale-12">
                                <span
                                  aria-hidden
                                  className={cn(
                                    "size-1.5 shrink-0 rounded-full",
                                    meta.dotClass,
                                  )}
                                />
                                <span>{meta.shortLabel}</span>
                              </span>

                              <span className="font-mono text-xs font-semibold tabular-nums text-grayscale-12">
                                +{formatHours(entry.hours)} h
                              </span>

                              {showAuthorName && (
                                <span className="truncate text-xs text-grayscale-10">
                                  {entry.authorName}
                                </span>
                              )}

                              {entry.note && (
                                <span className="truncate text-xs text-grayscale-9">
                                  - {entry.note}
                                </span>
                              )}
                            </div>

                            <time
                              dateTime={entry.createdAt}
                              className="shrink-0 font-mono text-[11px] tabular-nums text-grayscale-9"
                            >
                              {formattedDateTime}
                            </time>
                          </div>

                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(entry)}
                              aria-label={`Eliminar registro de ${formatHours(entry.hours)} horas en ${meta.shortLabel} de ${entry.authorName}`}
                              title="Eliminar movimiento"
                              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md text-grayscale-9 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-2 hover:text-red-11 active:scale-[0.96] dark:hover:bg-white/[0.06]"
                            >
                              <TrashIcon size={14} aria-hidden />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {liveMessage}
        </p>
      </section>

      <ConfirmModal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Eliminar registro de horas"
        description={
          deleteTarget
            ? `Se quitarán ${formatHours(deleteTarget.hours)} horas de ${HOURS_CATEGORY_MAP[deleteTarget.category].shortLabel} (${formatEntryDateTime(deleteTarget.date, deleteTarget.createdAt, todayYmd)}).`
            : ""
        }
        confirmText="Eliminar registro"
        onConfirm={async () => {
          if (!deleteTarget) return;
          const label = HOURS_CATEGORY_MAP[deleteTarget.category].shortLabel;
          const hrs = formatHours(deleteTarget.hours);
          await removeEntry({
            id: deleteTarget._id as Id<"timeEntries">,
            actorEmail: viewerEmail,
            isAdmin,
          });
          setDeleteTarget(null);
          setLiveMessage(`Eliminado registro de ${hrs} horas en ${label}.`);
        }}
      />
    </section>
  );
}
