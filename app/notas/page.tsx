"use client";

import {
  CameraIcon,
  FileArrowDownIcon,
  FoldersIcon,
  GlobeSimpleIcon,
  ImageIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  PushPinIcon,
  SpinnerGapIcon,
  SquaresFourIcon,
  TrashIcon,
  UsersIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useMutation, useQuery } from "convex/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

import { isMusicProject } from "@/components/notes/hours-utils";
import {
  formatShortDate,
  pluralize,
  useNotesAuth,
} from "@/components/notes/notes-helpers";
import { stripRichText } from "@/components/notes/rich-text-utils";
import Button from "@/components/public/Button";
import ConfirmModal from "@/components/public/ConfirmModal";
import PageContainer from "@/components/public/PageContainer";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/helpers/classname-helper";

const ProjectAccessModal = dynamic(
  () => import("@/components/notes/ProjectAccessModal"),
  { ssr: false },
);

export default function NotasPage() {
  const router = useRouter();
  const { userEmail, userName, isAdmin, authArgs } = useNotesAuth();

  const projects = useQuery(
    api.notes.get,
    userEmail ? { viewerEmail: userEmail, isAdmin } : "skip",
  );
  const createProject = useMutation(api.notes.create);
  const togglePinned = useMutation(api.notes.togglePinned);
  const removeProject = useMutation(api.notes.remove);
  const updateCover = useMutation(api.notes.updateCover);
  const generateUploadUrl = useMutation(api.notes.generateUploadUrl);

  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [deleteId, setDeleteId] = useState<Id<"notes"> | null>(null);
  const [accessProject, setAccessProject] = useState<{
    _id: Id<"notes">;
    title: string;
    visibility?: "private" | "all" | "selected";
    sharedWith?: string[];
  } | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const [targetCoverProjectId, setTargetCoverProjectId] =
    useState<Id<"notes"> | null>(null);
  const [uploadingCoverId, setUploadingCoverId] = useState<Id<"notes"> | null>(
    null,
  );

  function triggerCoverUpload(id: Id<"notes">) {
    setTargetCoverProjectId(id);
    coverFileInputRef.current?.click();
  }

  async function handleCoverFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !targetCoverProjectId) return;
    e.target.value = "";
    setUploadingCoverId(targetCoverProjectId);
    try {
      const uploadUrl = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!res.ok) throw new Error();
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      await updateCover({
        id: targetCoverProjectId,
        storageId,
        ...authArgs,
      });
    } catch {
      // upload error
    } finally {
      setUploadingCoverId(null);
      setTargetCoverProjectId(null);
    }
  }

  async function handleRemoveCover(id: Id<"notes">) {
    await updateCover({
      id,
      storageId: undefined,
      ...authArgs,
    });
  }

  const owners = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects ?? []) {
      map.set(p.ownerEmail, p.ownerName || p.ownerEmail);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [projects]);

  const visible = useMemo(() => {
    const q = search.toLowerCase().trim();
    return (projects ?? []).filter((p) => {
      if (isAdmin && ownerFilter !== "all" && p.ownerEmail !== ownerFilter) {
        return false;
      }
      if (!q) return true;
      return [
        p.title,
        p.description,
        p.preview ? stripRichText(p.preview) : undefined,
        p.ownerName,
      ]
        .filter(Boolean)
        .some((field) => field?.toLowerCase().includes(q));
    });
  }, [projects, search, ownerFilter, isAdmin]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const title = name.trim();
    if (!title || !userEmail || creating) return;
    setCreating(true);
    try {
      const id = await createProject({
        title,
        ownerEmail: userEmail,
        ownerName: userName,
        ...authArgs,
      });
      setName("");
      router.push(`/notas/${id}`);
    } finally {
      setCreating(false);
    }
  }

  const loading = projects === undefined;

  return (
    <PageContainer size="wide">
      <div className="space-y-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <PageHeader
          eyebrow="Operación"
          titulo="Proyectos"
          descripcion="Tableros por proyecto para reunir ideas, notas, referencias, imágenes, archivos y tablas."
        />

        <form
          onSubmit={handleCreate}
          className="flex items-center gap-2"
          aria-label="Crear proyecto"
        >
          <label htmlFor="new-project-name" className="sr-only">
            Nombre del proyecto
          </label>
          <input
            id="new-project-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del proyecto nuevo..."
            autoComplete="off"
            enterKeyHint="go"
            className="campo h-10 min-w-0 flex-1 px-3.5 text-[13.5px] text-grayscale-12 outline-none"
          />
          <Button
            id="create-project"
            type="submit"
            variant="primary"
            disabled={!name.trim() || creating}
            className="h-10 shrink-0"
          >
            <PlusIcon size={16} weight="bold" aria-hidden />
            <span className="hidden sm:inline">Crear proyecto</span>
            <span className="sm:hidden">Crear</span>
          </Button>
        </form>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative min-w-0 flex-1 sm:max-w-72">
            <MagnifyingGlassIcon
              size={15}
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grayscale-10"
            />
            <label htmlFor="project-search" className="sr-only">
              Buscar proyecto
            </label>
            <input
              id="project-search"
              type="search"
              placeholder="Buscar proyecto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="campo h-[38px] w-full pl-9 pr-3 text-[13px] text-grayscale-12 outline-none"
            />
          </div>
          {isAdmin && owners.length > 1 && (
            <>
              <label htmlFor="owner-filter" className="sr-only">
                Filtrar por persona
              </label>
              <select
                id="owner-filter"
                value={ownerFilter}
                onChange={(e) => setOwnerFilter(e.target.value)}
                className="campo h-[38px] cursor-pointer px-3 text-[13px] text-grayscale-11 outline-none"
              >
                <option value="all">Todo el equipo</option>
                {owners.map(([email, ownerName]) => (
                  <option key={email} value={email}>
                    {ownerName}
                  </option>
                ))}
              </select>
            </>
          )}
          {!loading && (
            <span className="section-label sm:ml-auto font-mono uppercase tracking-[0.06em] tabular-nums">
              {pluralize(visible.length, "proyecto", "proyectos")}
            </span>
          )}
        </div>

        {loading ? (
          <div
            role="status"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
            aria-busy="true"
            aria-label="Cargando proyectos"
          >
            {["s1", "s2", "s3", "s4", "s5", "s6"].map((key) => (
              <div key={key} className="card-shell h-56 animate-pulse" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={search ? MagnifyingGlassIcon : SquaresFourIcon}
            titulo={search ? "Sin resultados" : "Todavía no hay proyectos"}
            descripcion={
              search
                ? `Ningún proyecto coincide con "${search}".`
                : "Escribí un nombre arriba para crear el primer tablero."
            }
          />
        ) : (
          <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {visible.map((project) => {
              const previewText = project.preview
                ? stripRichText(project.preview).trim()
                : "";
              return (
                <li key={project._id} className="group relative">
                  <Link
                    href={`/notas/${project._id}`}
                    className={cn(
                      "card-shell card-shell-hover flex h-full flex-col p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-grayscale-8",
                      project.pinned &&
                        "border-accent-6 dark:border-accent-6/60",
                    )}
                  >
                    <div className="group/cover relative aspect-[16/9] overflow-hidden rounded-lg bg-grayscale-2 dark:bg-grayscale-3">
                      {project.coverUrl ? (
                        // biome-ignore lint/performance/noImgElement: imagen de Convex storage con URL firmada
                        <img
                          src={project.coverUrl}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
                        />
                      ) : previewText ? (
                        <p className="line-clamp-5 p-3.5 text-xs leading-relaxed text-grayscale-11 whitespace-pre-line font-normal">
                          {previewText}
                        </p>
                      ) : (
                        <div className="flex size-full items-center justify-center text-grayscale-8">
                          <SquaresFourIcon size={28} aria-hidden />
                        </div>
                      )}

                      {(isAdmin || project.ownerEmail === userEmail) && (
                        <div className="absolute bottom-2 right-2 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover/cover:opacity-100 sm:group-focus-within/cover:opacity-100 transition-opacity z-10">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              triggerCoverUpload(project._id);
                            }}
                            title={
                              project.coverUrl
                                ? "Cambiar foto de portada"
                                : "Subir foto de portada"
                            }
                            aria-label="Cambiar foto de portada"
                            className="flex h-7 cursor-pointer items-center gap-1 rounded-md border border-grayscale-4 bg-grayscale-1/90 px-2 font-mono text-[11px] font-medium text-grayscale-12 backdrop-blur shadow-xs transition-colors hover:border-grayscale-6 hover:bg-grayscale-2 dark:bg-grayscale-2/90 dark:hover:bg-grayscale-3"
                          >
                            <CameraIcon size={13} weight="bold" />
                            <span>Portada</span>
                          </button>
                          {project.coverUrl && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                void handleRemoveCover(project._id);
                              }}
                              title="Quitar foto de portada"
                              aria-label="Quitar portada"
                              className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1/90 text-grayscale-10 backdrop-blur shadow-xs transition-colors hover:border-red-6 hover:text-red-11 hover:bg-grayscale-2 dark:bg-grayscale-2/90"
                            >
                              <TrashIcon size={13} />
                            </button>
                          )}
                        </div>
                      )}

                      {uploadingCoverId === project._id && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-xs">
                          <SpinnerGapIcon
                            size={24}
                            className="animate-spin text-white"
                          />
                        </div>
                      )}
                    </div>

                    <div className="card-panel mt-1.5 flex flex-1 flex-col gap-1.5 rounded-t-lg px-5 py-4">
                      <h2 className="line-clamp-2 pr-16 text-balance text-sm font-semibold leading-snug text-grayscale-12">
                        {project.title}
                      </h2>
                      {project.description && (
                        <p className="line-clamp-2 text-xs text-grayscale-11 text-pretty">
                          {project.description}
                        </p>
                      )}
                      <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-2 font-mono text-[10.5px] uppercase text-grayscale-10 tabular-nums sm:text-[11px]">
                        <span>
                          {pluralize(
                            project.blockCount,
                            "elemento",
                            "elementos",
                          )}
                        </span>
                        {project.imageCount > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <ImageIcon size={12} aria-hidden />
                            {project.imageCount}
                            <span className="sr-only">imágenes</span>
                          </span>
                        )}
                        {Boolean(
                          project.fileCount && project.fileCount > 0,
                        ) && (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <FileArrowDownIcon size={12} aria-hidden />
                            {project.fileCount}
                            <span className="sr-only">archivos</span>
                          </span>
                        )}
                        {project.visibility === "all" ? (
                          <span
                            className="inline-flex items-center gap-1 font-semibold text-grayscale-11 normal-case"
                            title="Visible para todo el equipo"
                          >
                            <GlobeSimpleIcon size={12} aria-hidden />
                            Equipo
                          </span>
                        ) : project.visibility === "selected" ? (
                          <span
                            className="inline-flex items-center gap-1 font-semibold text-accent-11 normal-case"
                            title={`Compartido con ${project.sharedWith?.length ?? 0} usuario(s)`}
                          >
                            <UsersIcon size={12} aria-hidden />
                            {project.sharedWith?.length ?? 0}
                          </span>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 font-semibold text-grayscale-10 normal-case"
                            title="Solo creador y administradores (Privado)"
                          >
                            <LockKeyIcon size={12} aria-hidden />
                            Privado
                          </span>
                        )}
                        {project.childCount > 0 && (
                          <span
                            className="inline-flex items-center gap-1 font-semibold text-grayscale-11 normal-case"
                            title="Carpetas de artistas vinculadas"
                          >
                            <FoldersIcon size={12} aria-hidden />
                            {project.childCount}{" "}
                            {project.childCount === 1 ? "artista" : "artistas"}
                          </span>
                        )}
                        {isAdmin && (
                          <span className="max-w-[42%] truncate normal-case">
                            {project.ownerName || project.ownerEmail}
                          </span>
                        )}
                        <time
                          dateTime={project.updatedAt || project.createdAt}
                          className="ml-auto shrink-0"
                        >
                          {formatShortDate(
                            project.updatedAt || project.createdAt,
                          )}
                        </time>
                      </div>
                    </div>
                  </Link>

                  <div className="absolute top-3 right-3 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                    {(isAdmin || project.ownerEmail === userEmail) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setAccessProject({
                            _id: project._id,
                            title: project.title,
                            visibility: project.visibility,
                            sharedWith: project.sharedWith,
                          });
                        }}
                        aria-label="Permisos de acceso"
                        title="Definir quién puede ver este proyecto"
                        className="flex size-9 sm:size-8 cursor-pointer items-center justify-center rounded-lg border border-grayscale-4 bg-grayscale-1/90 text-grayscale-10 backdrop-blur transition-colors hover:border-grayscale-6 hover:text-grayscale-12 dark:bg-grayscale-2/90"
                      >
                        <UsersIcon size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        togglePinned({ id: project._id, ...authArgs })
                      }
                      aria-label={
                        project.pinned ? "Desfijar proyecto" : "Fijar proyecto"
                      }
                      aria-pressed={project.pinned}
                      className={cn(
                        "flex size-9 sm:size-8 cursor-pointer items-center justify-center rounded-lg border backdrop-blur transition-colors",
                        project.pinned
                          ? "border-accent-6 bg-accent-3/90 text-accent-11"
                          : "border-grayscale-4 bg-grayscale-1/90 text-grayscale-10 hover:text-grayscale-12 dark:bg-grayscale-2/90",
                      )}
                    >
                      <PushPinIcon
                        size={15}
                        weight={project.pinned ? "fill" : "regular"}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(project._id)}
                      aria-label="Eliminar proyecto"
                      className="flex size-9 sm:size-8 cursor-pointer items-center justify-center rounded-lg border border-grayscale-4 bg-grayscale-1/90 text-grayscale-10 backdrop-blur transition-colors hover:border-red-6 hover:text-red-11 dark:bg-grayscale-2/90"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                  {project.pinned && (
                    <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1 rounded-md border border-accent-6 bg-accent-3/90 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-accent-11 backdrop-blur sm:group-hover:opacity-0 transition-opacity">
                      <PushPinIcon size={10} weight="fill" aria-hidden />
                      Fijado
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <ConfirmModal
          open={deleteId !== null}
          onOpenChange={(open) => {
            if (!open) setDeleteId(null);
          }}
          title="Eliminar proyecto"
          description="Se eliminará el tablero con todas sus celdas e imágenes. No se puede deshacer."
          confirmText="Eliminar proyecto"
          onConfirm={async () => {
            if (!deleteId) return;
            await removeProject({ id: deleteId, ...authArgs });
            setDeleteId(null);
          }}
        />

        {accessProject && (
          <ProjectAccessModal
            open={accessProject !== null}
            onOpenChange={(open) => {
              if (!open) setAccessProject(null);
            }}
            projectId={accessProject._id}
            projectTitle={accessProject.title}
            currentVisibility={accessProject.visibility}
            currentSharedWith={accessProject.sharedWith}
            currentHoursTrackingEnabled={isMusicProject(accessProject)}
            actorEmail={userEmail || ""}
            isAdmin={isAdmin}
          />
        )}

        <input
          ref={coverFileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleCoverFileChange}
        />
      </div>
    </PageContainer>
  );
}
