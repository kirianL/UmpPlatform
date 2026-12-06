import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import {
  type MutationCtx,
  mutation,
  type QueryCtx,
  query,
} from "./_generated/server";

const categoryValidator = v.union(
  v.literal("estudio"),
  v.literal("marketing"),
  v.literal("produccion"),
  v.literal("practica"),
);

const HARDCODED_ADMIN_EMAILS = new Set([
  "admin@ultimate.cr",
  "kirian@ultimate.cr",
]);

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isMusicArtistUser(
  user: Pick<Doc<"users">, "role" | "isArtist"> | null | undefined,
): boolean {
  if (!user) return false;
  if (user.isArtist === true) return true;
  if (user.isArtist === false) return false;
  return user.role === "artista";
}

async function resolveViewerScope(
  ctx: QueryCtx | MutationCtx,
  note: Doc<"notes"> | null,
  viewerEmail: string,
  clientIsAdmin: boolean,
) {
  const normalized = normalizeEmail(viewerEmail);
  const userDoc = normalized
    ? await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", normalized))
        .first()
    : null;

  const isHardcodedAdmin = HARDCODED_ADMIN_EMAILS.has(normalized);
  const isDbAdmin =
    userDoc?.role === "admin" || userDoc?.role === "programador";
  const effectiveIsAdmin =
    isHardcodedAdmin || (userDoc ? isDbAdmin : clientIsAdmin);
  const isProjectOwner = Boolean(
    note && normalized && normalizeEmail(note.ownerEmail) === normalized,
  );
  const canViewAll =
    effectiveIsAdmin ||
    userDoc?.musicHoursScope === "all" ||
    (isProjectOwner && userDoc?.musicHoursScope !== "own");

  return {
    normalized,
    userDoc,
    effectiveIsAdmin,
    isProjectOwner,
    canViewAll,
  };
}

function hasReadAccess(note: Doc<"notes">, email: string, isAdmin: boolean) {
  if (isAdmin) return true;
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  if (normalizeEmail(note.ownerEmail) === normalized) return true;
  if (note.visibility === "all") return true;
  if (note.sharedWith?.map(normalizeEmail).includes(normalized)) {
    return true;
  }
  return false;
}

function canMutate(note: Doc<"notes">, actorEmail: string, isAdmin: boolean) {
  if (isAdmin) return true;
  const normalized = normalizeEmail(actorEmail);
  if (!normalized) return false;
  if (normalizeEmail(note.ownerEmail) === normalized) return true;
  if (note.visibility === "all") return true;
  if (note.sharedWith?.map(normalizeEmail).includes(normalized)) {
    return true;
  }
  return false;
}

function isMusicProjectEnabled(note: Doc<"notes">): boolean {
  if (note.hoursTrackingEnabled === true) return true;
  if (note.hoursTrackingEnabled === false) return false;
  const normalizedTitle = note.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return /\bmusic(a|al)?\b/i.test(normalizedTitle);
}

function isValidYmd(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
}

export const listByNote = query({
  args: {
    noteId: v.id("notes"),
    viewerEmail: v.string(),
    isAdmin: v.boolean(),
  },
  handler: async (ctx, args) => {
    const note = await ctx.db.get(args.noteId);
    const scope = await resolveViewerScope(
      ctx,
      note,
      args.viewerEmail,
      args.isAdmin,
    );

    if (
      !note ||
      !hasReadAccess(note, args.viewerEmail, scope.effectiveIsAdmin) ||
      !isMusicProjectEnabled(note)
    ) {
      return {
        canViewAll: false,
        entries: [],
        artists: [],
        defaultArtistEmail: null,
      };
    }

    if (!scope.canViewAll) {
      if (!scope.normalized) {
        return {
          canViewAll: false,
          entries: [],
          artists: [],
          defaultArtistEmail: null,
        };
      }
      const ownEntries = await ctx.db
        .query("timeEntries")
        .withIndex("by_authorEmail", (q) =>
          q.eq("authorEmail", scope.normalized),
        )
        .collect();
      const sortedOwnEntries = ownEntries.sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          b.createdAt.localeCompare(a.createdAt),
      );
      return {
        canViewAll: false,
        entries: sortedOwnEntries,
        artists: [],
        defaultArtistEmail: null,
      };
    }

    const entries = await ctx.db.query("timeEntries").collect();
    const sortedEntries = entries.sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    );

    const allUsers = await ctx.db.query("users").collect();

    const statsByEmail = new Map<
      string,
      { totalHours: number; entryCount: number; fallbackName: string }
    >();
    for (const entry of sortedEntries) {
      const email = normalizeEmail(entry.authorEmail);
      if (!email) continue;
      const current = statsByEmail.get(email);
      statsByEmail.set(email, {
        totalHours: (current?.totalHours ?? 0) + entry.hours,
        entryCount: (current?.entryCount ?? 0) + 1,
        fallbackName: current?.fallbackName || entry.authorName,
      });
    }

    const artistMap = new Map<
      string,
      {
        email: string;
        name: string;
        role?: string;
        totalHours: number;
        entryCount: number;
      }
    >();

    for (const user of allUsers) {
      if (!isMusicArtistUser(user)) continue;
      const email = normalizeEmail(user.email);
      if (!email || artistMap.has(email)) continue;
      const stats = statsByEmail.get(email);
      const name =
        user.name?.trim() ||
        stats?.fallbackName ||
        email.split("@")[0] ||
        email;
      artistMap.set(email, {
        email,
        name,
        role: user.role,
        totalHours: Math.round((stats?.totalHours ?? 0) * 100) / 100,
        entryCount: stats?.entryCount ?? 0,
      });
    }

    const artists = Array.from(artistMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
    );

    let defaultArtistEmail: string | null = null;
    if (note.visibility === "selected") {
      const sharedArtists = Array.from(
        new Set(
          (note.sharedWith ?? [])
            .map(normalizeEmail)
            .filter((email) => email && artistMap.has(email)),
        ),
      );
      if (sharedArtists.length === 1) {
        defaultArtistEmail = sharedArtists[0];
      }
    }

    return {
      canViewAll: true,
      entries: sortedEntries,
      artists,
      defaultArtistEmail,
    };
  },
});

export const addEntry = mutation({
  args: {
    noteId: v.id("notes"),
    category: categoryValidator,
    hours: v.number(),
    date: v.string(),
    note: v.optional(v.string()),
    authorName: v.optional(v.string()),
    actorEmail: v.string(),
    isAdmin: v.boolean(),
    targetEmail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const note = await ctx.db.get(args.noteId);
    if (!note) throw new Error("Proyecto no encontrado");

    const scope = await resolveViewerScope(
      ctx,
      note,
      args.actorEmail,
      args.isAdmin,
    );

    if (!canMutate(note, args.actorEmail, scope.effectiveIsAdmin)) {
      throw new Error("No autorizado para registrar horas en este proyecto");
    }
    if (!isMusicProjectEnabled(note)) {
      throw new Error(
        "El registro de horas no está habilitado para este proyecto",
      );
    }

    if (!Number.isFinite(args.hours) || args.hours < 0.1 || args.hours > 24) {
      throw new Error("La cantidad de horas debe estar entre 0.1 y 24");
    }
    if (!isValidYmd(args.date)) {
      throw new Error("La fecha debe tener formato YYYY-MM-DD");
    }

    if (!scope.normalized) {
      throw new Error("Se requiere una cuenta válida para registrar horas");
    }

    const requestedTargetEmail =
      scope.canViewAll && args.targetEmail?.trim()
        ? normalizeEmail(args.targetEmail)
        : "";
    const entryAuthorEmail = requestedTargetEmail || scope.normalized;

    const authorUser =
      entryAuthorEmail === scope.normalized
        ? scope.userDoc
        : await ctx.db
            .query("users")
            .withIndex("by_email", (q) => q.eq("email", entryAuthorEmail))
            .first();

    const authorName =
      authorUser?.name?.trim() ||
      (entryAuthorEmail === scope.normalized ? args.authorName?.trim() : "") ||
      entryAuthorEmail.split("@")[0] ||
      "Usuario";

    const cleanNote = args.note?.trim().slice(0, 200);
    const roundedHours = Math.round(args.hours * 100) / 100;
    const now = new Date().toISOString();

    const entryId = await ctx.db.insert("timeEntries", {
      noteId: args.noteId,
      category: args.category,
      hours: roundedHours,
      date: args.date,
      note: cleanNote || undefined,
      authorEmail: entryAuthorEmail,
      authorName,
      createdAt: now,
    });

    await ctx.db.patch(args.noteId, { updatedAt: now });
    return entryId;
  },
});

export const removeEntry = mutation({
  args: {
    id: v.id("timeEntries"),
    actorEmail: v.string(),
    isAdmin: v.boolean(),
  },
  handler: async (ctx, args) => {
    const entry = await ctx.db.get(args.id);
    if (!entry) return;

    const note = await ctx.db.get(entry.noteId);
    if (!note) throw new Error("Proyecto no encontrado");

    const scope = await resolveViewerScope(
      ctx,
      note,
      args.actorEmail,
      args.isAdmin,
    );

    const canDelete =
      scope.effectiveIsAdmin ||
      normalizeEmail(note.ownerEmail) === scope.normalized ||
      normalizeEmail(entry.authorEmail) === scope.normalized;

    if (!canDelete) {
      throw new Error("No autorizado para eliminar este movimiento");
    }

    await ctx.db.delete(args.id);
    await ctx.db.patch(entry.noteId, { updatedAt: new Date().toISOString() });
  },
});
