"use client";

import { Dialog } from "@base-ui/react/dialog";
import {
  CheckIcon,
  ClockIcon,
  GlobeSimpleIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  ShieldCheckIcon,
  SpinnerGapIcon,
  UsersIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";

import { SYSTEM_ACCOUNTS } from "@/components/notes/notes-helpers";
import Button from "@/components/public/Button";
import { Switch } from "@/components/public/Switch";
import {
  SegmentedControl,
  type Segmento,
} from "@/components/ui/SegmentedControl";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/helpers/classname-helper";

type Visibility = "private" | "all" | "selected";

type ProjectAccessModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: Id<"notes">;
  projectTitle: string;
  currentVisibility?: Visibility;
  currentSharedWith?: string[];
  currentHoursTrackingEnabled?: boolean;
  actorEmail: string;
  isAdmin: boolean;
};

function getInitials(name: string, email: string) {
  const clean = (name || email).trim();
  if (!clean) return "U";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function ProjectAccessModal({
  open,
  onOpenChange,
  projectId,
  projectTitle,
  currentVisibility = "private",
  currentSharedWith = [],
  currentHoursTrackingEnabled = false,
  actorEmail,
  isAdmin,
}: ProjectAccessModalProps) {
  const usersList = useQuery(api.users.list) ?? [];
  const updateAccess = useMutation(api.notes.updateAccess);

  const [visibility, setVisibility] = useState<Visibility>(
    currentVisibility || (currentSharedWith?.length ? "selected" : "private"),
  );
  const [selectedEmails, setSelectedEmails] = useState<string[]>(
    currentSharedWith ?? [],
  );
  const [hoursEnabled, setHoursEnabled] = useState<boolean>(
    Boolean(currentHoursTrackingEnabled),
  );
  const [memberSearch, setMemberSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setVisibility(
        currentVisibility ||
          (currentSharedWith?.length ? "selected" : "private"),
      );
      setSelectedEmails(currentSharedWith ?? []);
      setHoursEnabled(Boolean(currentHoursTrackingEnabled));
      setMemberSearch("");
      setError(null);
    }
  }, [open, currentVisibility, currentSharedWith, currentHoursTrackingEnabled]);

  // Unificar usuarios del sistema con usuarios de base de datos
  const allMembers = useMemo(() => {
    const map = new Map<
      string,
      { email: string; name: string; role?: string }
    >();

    for (const u of SYSTEM_ACCOUNTS) {
      map.set(u.email.toLowerCase(), {
        email: u.email.toLowerCase(),
        name: u.name,
      });
    }

    for (const u of usersList) {
      const email = u.email.toLowerCase();
      const existing = map.get(email);
      map.set(email, {
        email,
        name: u.name || existing?.name || email,
        role: u.role,
      });
    }

    return Array.from(map.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [usersList]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.toLowerCase().trim();
    if (!q) return allMembers;
    return allMembers.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q),
    );
  }, [allMembers, memberSearch]);

  function toggleEmail(email: string) {
    const norm = email.toLowerCase();
    setSelectedEmails((prev) =>
      prev.includes(norm) ? prev.filter((e) => e !== norm) : [...prev, norm],
    );
  }

  function selectAll() {
    setSelectedEmails(allMembers.map((m) => m.email));
  }

  function deselectAll() {
    setSelectedEmails([]);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await updateAccess({
        id: projectId,
        visibility,
        sharedWith: visibility === "selected" ? selectedEmails : [],
        hoursTrackingEnabled:
          hoursEnabled !== Boolean(currentHoursTrackingEnabled)
            ? hoursEnabled
            : undefined,
        actorEmail,
        isAdmin,
      });
      onOpenChange(false);
    } catch {
      setError("No se pudieron guardar los permisos. Intenta nuevamente.");
    } finally {
      setSaving(false);
    }
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && typeof window !== "undefined") {
      window.getSelection()?.removeAllRanges();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    }
    onOpenChange(nextOpen);
  };

  const MODES: Segmento<Visibility>[] = [
    {
      id: "private",
      label: "Privado",
      icon: LockKeyIcon,
    },
    {
      id: "all",
      label: "Todo el equipo",
      icon: GlobeSimpleIcon,
    },
    {
      id: "selected",
      label: "Específicos",
      count: selectedEmails.length,
      icon: UsersIcon,
    },
  ];

  const MODE_DESCRIPTIONS: Record<Visibility, string> = {
    private: "Solo el creador y administradores pueden ver este proyecto.",
    all: "Cualquier persona con acceso a la plataforma puede verlo.",
    selected: "Selecciona individualmente quiénes tienen acceso.",
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-100 bg-black/50 backdrop-blur-md animate-backdrop" />

        <div className="fixed inset-0 z-100 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <Dialog.Popup
            onKeyDown={(e) => {
              if (e.key === "Escape" && typeof window !== "undefined") {
                window.getSelection()?.removeAllRanges();
                if (document.activeElement instanceof HTMLElement) {
                  document.activeElement.blur();
                }
              }
            }}
            className={cn(
              "relative my-auto flex w-full flex-col overflow-hidden rounded-2xl border border-[var(--card-border)] bg-[var(--card-shell-bg)] shadow-[0_24px_60px_-20px_rgba(28,22,16,0.35)] outline-none animate-modal dark:bg-[#131312] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)]",
              visibility === "selected" ? "max-w-[640px]" : "max-w-[500px]",
            )}
          >
            {/* Panel principal */}
            <div className="flex flex-col rounded-b-2xl border-b border-[var(--card-divider)] bg-[var(--card-panel-bg)]">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 border-b border-[var(--card-divider)] px-5 pt-5 pb-4">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--card-border)] bg-[var(--card-shell-bg)] text-grayscale-12">
                    <ShieldCheckIcon size={18} weight="bold" />
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Dialog.Title className="text-[15px] font-semibold tracking-tight text-grayscale-12">
                      Acceso al proyecto
                    </Dialog.Title>
                    <p className="truncate text-[12px] text-grayscale-9">
                      {projectTitle}
                    </p>
                  </div>
                </div>

                <Dialog.Close
                  aria-label="Cerrar modal"
                  className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--card-border)] bg-[var(--card-panel-bg)] text-grayscale-10 transition-colors hover:bg-grayscale-2 hover:text-grayscale-12 dark:hover:bg-grayscale-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grayscale-8"
                >
                  <XIcon size={14} weight="bold" />
                </Dialog.Close>
              </div>

              {/* Body */}
              <div className="flex flex-col gap-4 px-5 py-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-6 bg-red-2 p-3 text-xs text-red-11"
                  >
                    {error}
                  </div>
                )}

                {/* Visibility Segmented Control */}
                <div className="flex flex-col gap-2">
                  <span className="section-label">Nivel de visibilidad</span>

                  <SegmentedControl
                    items={MODES}
                    value={visibility}
                    onChange={setVisibility}
                    ariaLabel="Nivel de visibilidad"
                    className="w-fit max-w-full"
                  />

                  <p className="text-[12px] text-grayscale-9">
                    {MODE_DESCRIPTIONS[visibility]}
                  </p>
                </div>

                {/* Specific Users Selector */}
                {visibility === "selected" && (
                  <div className="flex flex-col gap-2.5 border-t border-[var(--card-divider)] pt-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="section-label">
                        Miembros con acceso ({selectedEmails.length})
                      </span>
                      <div className="flex items-center gap-2 text-[11.5px]">
                        <button
                          type="button"
                          onClick={selectAll}
                          className="cursor-pointer font-medium text-grayscale-10 transition-colors hover:text-grayscale-12"
                        >
                          Seleccionar todos
                        </button>
                        <span className="text-grayscale-6" aria-hidden>
                          |
                        </span>
                        <button
                          type="button"
                          onClick={deselectAll}
                          className="cursor-pointer font-medium text-grayscale-10 transition-colors hover:text-grayscale-12"
                        >
                          Limpiar
                        </button>
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative flex items-center">
                      <MagnifyingGlassIcon
                        size={14}
                        aria-hidden
                        className="pointer-events-none absolute left-3 text-grayscale-9"
                      />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder="Buscar por nombre o correo..."
                        className="campo h-[36px] w-full pl-9 pr-8 text-[12.5px] outline-none"
                      />
                      {memberSearch && (
                        <button
                          type="button"
                          onClick={() => setMemberSearch("")}
                          aria-label="Limpiar búsqueda"
                          className="absolute right-2.5 flex size-5 cursor-pointer items-center justify-center rounded-md text-grayscale-9 transition-colors hover:bg-grayscale-2 hover:text-grayscale-12 dark:hover:bg-grayscale-3"
                        >
                          <XIcon size={12} weight="bold" />
                        </button>
                      )}
                    </div>

                    {/* Member Grid */}
                    {filteredMembers.length === 0 ? (
                      <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card-shell-bg)] py-6 text-center text-[12.5px] text-grayscale-9">
                        No se encontraron miembros con ese término.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {filteredMembers.map((member) => {
                          const checked = selectedEmails.includes(member.email);
                          const initials = getInitials(
                            member.name,
                            member.email,
                          );

                          return (
                            <button
                              key={member.email}
                              type="button"
                              onClick={() => toggleEmail(member.email)}
                              className={cn(
                                "flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors outline-none",
                                checked
                                  ? "border-accent-7 bg-accent-2/35 dark:border-accent-7/80 dark:bg-accent-3/20"
                                  : "border-[var(--card-border)] bg-[var(--card-panel-bg)] hover:border-grayscale-5 hover:bg-grayscale-2/60 dark:hover:bg-grayscale-3/40",
                              )}
                            >
                              <div
                                className={cn(
                                  "flex size-7 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-semibold transition-colors",
                                  checked
                                    ? "border-accent-6 bg-accent-3 text-accent-11 dark:border-accent-7 dark:bg-accent-4"
                                    : "border-[var(--card-border)] bg-[var(--card-shell-bg)] text-grayscale-11",
                                )}
                              >
                                {initials}
                              </div>

                              <div className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-[12.5px] font-medium leading-snug text-grayscale-12">
                                  {member.name}
                                </span>
                                <span className="truncate text-[11px] leading-snug text-grayscale-9">
                                  {member.email}
                                </span>
                              </div>

                              <div
                                className={cn(
                                  "flex size-4 shrink-0 items-center justify-center rounded-md border transition-colors",
                                  checked
                                    ? "border-accent-9 bg-accent-9 text-white"
                                    : "border-grayscale-5 bg-[var(--card-panel-bg)] dark:border-grayscale-6",
                                )}
                              >
                                {checked && (
                                  <CheckIcon size={11} weight="bold" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Hours Tracking Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--card-shell-bg)] px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ClockIcon
                      size={15}
                      weight="bold"
                      className="shrink-0 text-grayscale-10"
                      aria-hidden
                    />
                    <div className="flex min-w-0 flex-col">
                      <label
                        htmlFor="project-hours-toggle"
                        className="cursor-pointer text-[12.5px] font-medium text-grayscale-12"
                      >
                        Registro de horas
                      </label>
                      <span className="truncate text-[11px] text-grayscale-9">
                        Estudio, Marketing, Producción y Práctica en este
                        proyecto
                      </span>
                    </div>
                  </div>
                  <Switch.Composed
                    id="project-hours-toggle"
                    size={18}
                    checked={hoursEnabled}
                    onCheckedChange={setHoursEnabled}
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-1.5 pr-2 text-[12px] text-grayscale-9">
                {visibility === "all" ? (
                  <>
                    <GlobeSimpleIcon
                      size={13}
                      className="shrink-0 text-grayscale-9"
                    />
                    <span className="truncate">Visible para el equipo</span>
                  </>
                ) : visibility === "selected" ? (
                  <>
                    <UsersIcon size={13} className="shrink-0 text-accent-11" />
                    <span className="truncate">
                      {selectedEmails.length}{" "}
                      {selectedEmails.length === 1 ? "usuario" : "usuarios"}
                    </span>
                  </>
                ) : (
                  <>
                    <LockKeyIcon
                      size={13}
                      className="shrink-0 text-grayscale-9"
                    />
                    <span className="truncate">Solo administradores</span>
                  </>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onOpenChange(false)}
                  disabled={saving}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving && (
                    <SpinnerGapIcon size={14} className="animate-spin" />
                  )}
                  <span>Guardar cambios</span>
                </Button>
              </div>
            </div>
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
