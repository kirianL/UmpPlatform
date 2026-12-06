"use client";

import {
  CalendarCheckIcon,
  ClockIcon,
  FilmStripIcon,
  MapPinIcon,
  UserCheckIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import Logo from "@/components/Logo";
import Badge from "@/components/public/Badge";
import { Tabs } from "@/components/public/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { api } from "@/convex/_generated/api";

const STATUS_BADGE = {
  scheduled: { label: "Programado", variant: "accent" as const },
  filmed: { label: "Grabado", variant: "green" as const },
  rescheduled: { label: "Reprogramado", variant: "orange" as const },
  cancelled: { label: "Cancelado", variant: "red" as const },
};

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.slice(0, 10).split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;
  }
  return dateStr;
}

function format12Hour(timeStr?: string): string {
  if (!timeStr) return "";
  const trimmed = timeStr.trim();
  if (
    trimmed.toLowerCase().includes("am") ||
    trimmed.toLowerCase().includes("pm")
  ) {
    return trimmed.toUpperCase();
  }
  const parts = trimmed.split(":");
  if (parts.length < 2) return trimmed;
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1].slice(0, 2);
  if (isNaN(hours)) return trimmed;

  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;

  const formattedHours = hours < 10 ? `0${hours}` : `${hours}`;
  return `${formattedHours}:${minutes} ${period}`;
}

function timeToMinutes(timeStr?: string): number {
  if (!timeStr) return 9999;
  const trimmed = timeStr.trim().toLowerCase();
  const isPM = trimmed.includes("pm");
  const isAM = trimmed.includes("am");
  const clean = trimmed.replace(/[^\d:]/g, "");
  const parts = clean.split(":");
  if (parts.length === 0 || !parts[0]) return 9999;
  let hours = parseInt(parts[0], 10);
  const minutes = parts.length > 1 ? parseInt(parts[1], 10) : 0;
  if (isNaN(hours)) return 9999;
  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;
  return hours * 60 + (isNaN(minutes) ? 0 : minutes);
}

function compareEventsByTime(a: any, b: any): number {
  const timeA = timeToMinutes(a.callTime || a.startTime);
  const timeB = timeToMinutes(b.callTime || b.startTime);
  if (timeA !== timeB) return timeA - timeB;
  const startA = timeToMinutes(a.startTime);
  const startB = timeToMinutes(b.startTime);
  if (startA !== startB) return startA - startB;
  return (a.actorName || "").localeCompare(b.actorName || "");
}

export default function PublicActorScheduleClient({
  token,
}: {
  token: string;
}) {
  const schedules = useQuery(api.actorSchedules.getByShareToken, {
    shareToken: token,
  });
  const actor = useQuery(api.actors.getByShareToken, { shareToken: token });

  const [filterTab, setFilterTab] = useState<"upcoming" | "history" | "all">(
    "upcoming",
  );

  const todayStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const upcomingSchedules = useMemo(() => {
    if (!schedules) return [];
    return schedules.filter(
      (s) =>
        s.date >= todayStr && s.status !== "filmed" && s.status !== "cancelled",
    );
  }, [schedules, todayStr]);

  const historySchedules = useMemo(() => {
    if (!schedules) return [];
    return schedules.filter(
      (s) =>
        s.date < todayStr || s.status === "filmed" || s.status === "cancelled",
    );
  }, [schedules, todayStr]);

  const displayedSchedules = useMemo(() => {
    if (!schedules) return [];
    let list = schedules;
    if (filterTab === "upcoming") {
      list = upcomingSchedules.length > 0 ? upcomingSchedules : schedules;
    } else if (filterTab === "history") {
      list = historySchedules;
    }
    return [...list].sort((a, b) => {
      if (a.date !== b.date) {
        return filterTab === "history"
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date);
      }
      return compareEventsByTime(a, b);
    });
  }, [filterTab, upcomingSchedules, historySchedules, schedules]);

  if (schedules === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-grayscale-1 dark:bg-grayscale-1">
        <div className="size-8 animate-spin rounded-full border-2 border-accent-9 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grayscale-1 text-grayscale-12 dark:bg-grayscale-1 flex flex-col items-center px-3 sm:px-4 py-6 sm:py-8">
      <div className="w-full max-w-xl sm:max-w-2xl flex flex-col gap-5 sm:gap-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-grayscale-3 pb-4 dark:border-grayscale-4/60">
          <div className="flex items-center gap-1.5">
            <Logo className="h-5 w-auto" />
            <span className="text-grayscale-6 dark:text-grayscale-5 text-xs select-none">
              |
            </span>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-grayscale-12">
              Platform
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-widest text-grayscale-10">
            Agenda del actor
          </span>
        </div>

        {/* Actor Hero Split Cover Card */}
        {actor ? (
          <div className="card-shell flex flex-col items-stretch overflow-hidden sm:min-h-[280px] sm:flex-row">
            {/* Left Side: Photo Frame */}
            <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden border-b border-grayscale-4 bg-grayscale-2 sm:aspect-auto sm:h-auto sm:min-h-full sm:w-2/5 sm:border-b-0 sm:border-r">
              {(actor as any).photoUrl ? (
                <img
                  src={(actor as any).photoUrl}
                  alt={actor.name}
                  className="size-full object-cover object-[center_20%] sm:object-top"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-grayscale-2 font-mono text-4xl font-bold text-grayscale-10">
                  {actor.name.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            {/* Right Side: Dossier Panel */}
            <div className="flex flex-1 flex-col justify-center gap-3 p-5 sm:p-7">
              <div>
                <span className="section-label font-mono uppercase tracking-[0.06em]">
                  {actor.characterName || "Personaje principal"}
                </span>
                <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-grayscale-12 sm:text-3xl">
                  {actor.name}
                </h1>
              </div>

              {/* Stat & Status Indicators */}
              <div className="my-0.5 flex flex-wrap items-center gap-3 border-y border-grayscale-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-grayscale-11">
                <div className="flex items-center gap-1.5 text-grayscale-12">
                  <FilmStripIcon size={15} className="text-grayscale-9" />
                  <span>
                    {actor.episodeCount ?? schedules.length ?? 0} capítulos
                  </span>
                </div>
                <span aria-hidden className="h-3 w-px bg-grayscale-4" />
                <div className="flex items-center gap-1.5 text-grayscale-11">
                  <UserCheckIcon size={15} className="text-grayscale-9" />
                  <span>
                    Elenco {actor.status === "active" ? "activo" : "inactivo"}
                  </span>
                </div>
              </div>

              {(actor as any).characterBio && (
                <p className="text-xs leading-relaxed text-grayscale-11">
                  {(actor as any).characterBio}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="card-shell">
            <div className="card-panel flex flex-col gap-2 p-6 sm:p-7">
              <span className="section-label font-mono uppercase tracking-[0.06em]">
                Elenco de producción UMP
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-grayscale-12 sm:text-3xl">
                {token === "general" || token === "all"
                  ? "Agenda general de rodajes"
                  : `Agenda de citaciones (${token})`}
              </h1>
              <p className="text-xs leading-relaxed text-grayscale-11">
                Consulta oficial de citaciones, fechas de grabación y locaciones
                de rodaje.
              </p>
            </div>
          </div>
        )}

        {/* Tabs System usando componente Tabs institucional */}
        <Tabs.Root
          value={filterTab}
          onValueChange={(val) => setFilterTab(val as any)}
          className="w-full flex flex-col gap-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="section-label flex items-center gap-2 font-mono uppercase tracking-[0.06em]">
              <CalendarCheckIcon size={18} className="text-grayscale-9" />
              Llamados de rodaje
            </h2>

            <Tabs.List className="gap-1.5">
              <Tabs.Tab value="upcoming">
                Próximos ({upcomingSchedules.length})
              </Tabs.Tab>
              <Tabs.Tab value="history">
                Historial ({historySchedules.length})
              </Tabs.Tab>
              <Tabs.Tab value="all">Todos ({schedules.length})</Tabs.Tab>
              <Tabs.Indicator />
            </Tabs.List>
          </div>

          {/* List of Shooting Schedules */}
          <div className="flex flex-col gap-4">
            {displayedSchedules.map((ev) => (
              <div key={ev._id} className="card-shell flex flex-col">
                <div className="card-panel flex flex-col gap-3.5 p-4 sm:p-5">
                  {/* Card Header: Date & Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-grayscale-3/70 pb-3 dark:border-grayscale-4/60">
                    <span className="font-mono text-xs font-bold text-accent-10 dark:text-accent-9">
                      {formatDate(ev.date)}
                    </span>
                    <Badge
                      variant={
                        STATUS_BADGE[ev.status as "scheduled"]?.variant ||
                        "gray"
                      }
                    >
                      {STATUS_BADGE[ev.status as "scheduled"]?.label ||
                        ev.status}
                    </Badge>
                  </div>

                  {/* Title & Cast Info */}
                  <div className="flex flex-col gap-1">
                    <h3 className="text-base sm:text-lg font-extrabold text-grayscale-12 tracking-tight">
                      {ev.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-grayscale-11">
                      <span className="font-bold text-grayscale-12">
                        {ev.actorName}
                      </span>
                      <span className="text-accent-10 dark:text-accent-9 font-semibold">
                        ({ev.characterName})
                      </span>
                    </div>
                  </div>

                  {/* Call Time & Location Box */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="flex items-center gap-3 rounded-xl border border-grayscale-3 bg-grayscale-2/60 p-3 dark:border-grayscale-4/60 dark:bg-grayscale-3/40">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-2/60 text-accent-10 dark:bg-accent-9/20 dark:text-accent-9">
                        <ClockIcon size={18} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase text-grayscale-8">
                          Hora de citación
                        </span>
                        <span className="text-sm font-mono font-bold text-accent-11 dark:text-accent-9 leading-tight">
                          {format12Hour(ev.callTime)}
                        </span>
                        <span className="text-[10px] text-grayscale-9 font-mono truncate">
                          Rodaje: {format12Hour(ev.startTime)} -{" "}
                          {format12Hour(ev.endTime)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-grayscale-3 bg-grayscale-2/60 p-3 dark:border-grayscale-4/60 dark:bg-grayscale-3/40">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-red-2/60 text-red-9 dark:bg-red-9/20 dark:text-red-4">
                        <MapPinIcon size={18} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase text-grayscale-8">
                          Locación
                        </span>
                        <span className="text-xs font-bold text-grayscale-12 leading-snug">
                          {ev.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Scene & Costume Notes */}
                  {ev.sceneDetails && (
                    <div className="surface-soft flex flex-col gap-1 p-3 text-xs">
                      <span className="section-label font-mono uppercase tracking-[0.06em]">
                        Notas de la escena / vestuario
                      </span>
                      <p className="leading-relaxed text-grayscale-11">
                        {ev.sceneDetails}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {displayedSchedules.length === 0 && (
              <EmptyState
                icon={UserCheckIcon}
                titulo="Sin llamadas pendientes"
                descripcion="Actualmente no tienes fechas de rodaje agendadas en la plataforma."
              />
            )}
          </div>
        </Tabs.Root>
      </div>
    </div>
  );
}
