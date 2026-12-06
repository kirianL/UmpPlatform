import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

const musicHoursScopeValidator = v.union(v.literal("own"), v.literal("all"));

export const list = query({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    return users.map((u) => ({
      _id: u._id,
      email: u.email,
      name: u.name || u.email,
      role: u.role || "produccion",
      allowedRoutes: u.allowedRoutes,
      personalTabs: u.personalTabs,
      musicHoursScope: u.musicHoursScope,
      isArtist: u.isArtist,
    }));
  },
});

export const getByEmail = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    return await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
  },
});

export const create = mutation({
  args: {
    email: v.string(),
    passwordHash: v.string(),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    allowedRoutes: v.optional(v.array(v.string())),
    personalTabs: v.optional(v.array(v.string())),
    musicHoursScope: v.optional(musicHoursScopeValidator),
    isArtist: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) {
      throw new Error("El usuario ya existe");
    }

    return await ctx.db.insert("users", {
      ...args,
      email,
    });
  },
});

export const upsert = mutation({
  args: {
    email: v.string(),
    passwordHash: v.string(),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    allowedRoutes: v.optional(v.array(v.string())),
    personalTabs: v.optional(v.array(v.string())),
    musicHoursScope: v.optional(musicHoursScopeValidator),
    isArtist: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        passwordHash: args.passwordHash,
        name: args.name ?? existing.name,
        role: args.role ?? existing.role,
        ...(args.allowedRoutes !== undefined
          ? { allowedRoutes: args.allowedRoutes }
          : {}),
        ...(args.personalTabs !== undefined
          ? { personalTabs: args.personalTabs }
          : {}),
        ...(args.musicHoursScope !== undefined
          ? { musicHoursScope: args.musicHoursScope }
          : {}),
        ...(args.isArtist !== undefined ? { isArtist: args.isArtist } : {}),
      });
      return existing._id;
    }

    return await ctx.db.insert("users", {
      ...args,
      email,
    });
  },
});

export const updatePermissions = mutation({
  args: {
    userId: v.id("users"),
    allowedRoutes: v.array(v.string()),
    role: v.optional(v.string()),
    personalTabs: v.optional(v.array(v.string())),
    musicHoursScope: v.optional(musicHoursScopeValidator),
    isArtist: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const updateData: {
      allowedRoutes: string[];
      role?: string;
      personalTabs?: string[];
      musicHoursScope?: "own" | "all";
      isArtist?: boolean;
    } = { allowedRoutes: args.allowedRoutes };
    if (args.role) updateData.role = args.role;
    if (args.personalTabs !== undefined) {
      updateData.personalTabs = args.personalTabs;
    }
    if (args.musicHoursScope !== undefined) {
      updateData.musicHoursScope = args.musicHoursScope;
    }
    if (args.isArtist !== undefined) {
      updateData.isArtist = args.isArtist;
    }
    await ctx.db.patch(args.userId, updateData);
    return true;
  },
});

export const updatePassword = mutation({
  args: {
    userId: v.id("users"),
    passwordHash: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, { passwordHash: args.passwordHash });
    return true;
  },
});

export const updateRole = mutation({
  args: {
    userId: v.id("users"),
    role: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, { role: args.role });
    return true;
  },
});

export const remove = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.userId);
    return true;
  },
});
