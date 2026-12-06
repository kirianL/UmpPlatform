import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  employees: defineTable({
    name: v.string(),
    role: v.string(),
    phone: v.string(),
    email: v.string(),
    salary: v.number(),
    status: v.union(v.literal("active"), v.literal("inactive")),
    episodeCount: v.number(),
    avatarInitials: v.string(),
    birthDate: v.optional(v.string()),
  }),
  castingLeads: defineTable({
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    description: v.optional(v.string()),
    email: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("nuevo"),
        v.literal("contactado"),
        v.literal("evaluado"),
        v.literal("descartado"),
      ),
    ),
    createdAt: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
  }),
  transactions: defineTable({
    concept: v.string(),
    amount: v.number(),
    date: v.string(), // ISO format YYYY-MM-DD
    category: v.string(),
    type: v.union(v.literal("income"), v.literal("expense")),
    status: v.union(
      v.literal("paid"),
      v.literal("pending"),
      v.literal("cancelled"),
    ),
    local: v.optional(v.string()),
    clientId: v.optional(v.string()),
    source: v.optional(
      v.union(
        v.literal("client_receivable"),
        v.literal("client_payment"),
        v.literal("ally_payment"),
      ),
    ),
  }),
  budgetItems: defineTable({
    concept: v.string(),
    amount: v.number(),
    date: v.string(), // ISO format YYYY-MM-DD
    category: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
    notes: v.optional(v.string()),
    createdAt: v.optional(v.string()),
    transactionId: v.optional(v.id("transactions")),
  }).index("by_transactionId", ["transactionId"]),
  fixedExpenses: defineTable({
    concept: v.string(),
    amount: v.number(),
    category: v.string(),
    dueDay: v.number(), // 1-31
    active: v.boolean(),
    notes: v.optional(v.string()),
    createdAt: v.optional(v.string()),
  }),
  fixedExpensePayments: defineTable({
    fixedExpenseId: v.id("fixedExpenses"),
    month: v.string(), // YYYY-MM
    status: v.union(v.literal("paid"), v.literal("pending")),
    paidAt: v.optional(v.string()), // YYYY-MM-DD
    amount: v.number(),
    transactionId: v.optional(v.id("transactions")),
    notes: v.optional(v.string()),
  })
    .index("by_fixedExpenseId", ["fixedExpenseId"])
    .index("by_month", ["month"])
    .index("by_transactionId", ["transactionId"]),
  invoiceImages: defineTable({
    storageId: v.id("_storage"),
    fileName: v.string(),
    contentType: v.string(),
    vendor: v.optional(v.string()),
    date: v.optional(v.string()),
    amount: v.optional(v.number()),
    createdAt: v.string(),
  }).index("by_createdAt", ["createdAt"]),
  clients: defineTable({
    name: v.string(),
    company: v.optional(v.string()),
    address: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    type: v.optional(v.union(v.literal("activo"), v.literal("potencial"))),
    lastInteraction: v.optional(v.string()), // ISO format
    projectCount: v.optional(v.number()),
    notes: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
  }),
  clientServices: defineTable({
    clientId: v.id("clients"),
    serviceName: v.string(),
    amount: v.number(),
    paymentStatus: v.union(
      v.literal("pagado"),
      v.literal("pendiente"),
      v.literal("parcial"),
      v.literal("sin_pago"),
    ),
    contractDate: v.string(),
    transactionId: v.optional(v.id("transactions")),
  })
    .index("by_clientId", ["clientId"])
    .index("by_transactionId", ["transactionId"]),
  clientPayments: defineTable({
    clientId: v.id("clients"),
    serviceId: v.optional(v.id("clientServices")),
    transactionId: v.optional(v.id("transactions")),
    amount: v.number(),
    date: v.string(),
    concept: v.string(),
    status: v.union(v.literal("paid"), v.literal("pending")),
  })
    .index("by_clientId", ["clientId"])
    .index("by_serviceId", ["serviceId"])
    .index("by_transactionId", ["transactionId"]),
  equipment: defineTable({
    name: v.string(),
    serialNumber: v.optional(v.string()),
    category: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("available"),
        v.literal("in-use"),
        v.literal("maintenance"),
      ),
    ),
    location: v.optional(v.string()),
    acquisitionDate: v.optional(v.string()),
  }),
  deals: defineTable({
    title: v.string(),
    client: v.string(),
    value: v.number(),
    currency: v.optional(v.string()),
    stage: v.union(
      v.literal("lead"),
      v.literal("proposal"),
      v.literal("negotiation"),
      v.literal("won"),
      v.literal("lost"),
    ),
    priority: v.union(v.literal("low"), v.literal("medium"), v.literal("high")),
    createdAt: v.string(),
    expectedClose: v.string(),
    description: v.string(),
    contactEmail: v.string(),
  }),
  events: defineTable({
    title: v.string(),
    date: v.string(), // YYYY-MM-DD
    time: v.string(), // HH:mm
    type: v.union(
      v.literal("shooting"),
      v.literal("pre-production"),
      v.literal("post-production"),
      v.literal("meeting"),
      v.literal("delivery"),
    ),
    description: v.string(),
    status: v.union(
      v.literal("upcoming"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
  }),
  analyticsStats: defineTable({
    platform: v.union(
      v.literal("all"),
      v.literal("youtube"),
      v.literal("instagram"),
      v.literal("tiktok"),
      v.literal("facebook"),
    ),
    followers: v.number(),
    followersGrowth: v.string(),
    views: v.number(),
    viewsGrowth: v.string(),
    engagement: v.string(),
    engagementGrowth: v.string(),
    shares: v.number(),
    sharesGrowth: v.string(),
    watchTime: v.string(),
    avgRetention: v.string(),
    monthlyViews: v.optional(
      v.array(
        v.object({
          month: v.string(),
          views: v.number(),
        }),
      ),
    ),
    demographics: v.optional(
      v.object({
        age: v.array(v.object({ label: v.string(), value: v.number() })),
        location: v.array(v.object({ label: v.string(), value: v.number() })),
        gender: v.array(
          v.object({ label: v.string(), value: v.number(), color: v.string() }),
        ),
      }),
    ),
    retentionCurve: v.optional(
      v.array(
        v.object({
          ratio: v.number(),
          retention: v.number(),
        }),
      ),
    ),
    insights: v.optional(
      v.array(
        v.object({
          title: v.string(),
          description: v.string(),
          type: v.union(
            v.literal("warning"),
            v.literal("tip"),
            v.literal("info"),
          ),
        }),
      ),
    ),
  }),
  topContent: defineTable({
    id: v.optional(v.string()),
    title: v.string(),
    platform: v.union(
      v.literal("youtube"),
      v.literal("instagram"),
      v.literal("tiktok"),
      v.literal("facebook"),
    ),
    views: v.number(),
    likes: v.number(),
    watchTime: v.string(),
    retention: v.string(),
    duration: v.string(),
    date: v.string(),
    thumbnailUrl: v.optional(v.string()),
  }),
  users: defineTable({
    email: v.string(),
    passwordHash: v.string(),
    name: v.optional(v.string()),
    role: v.optional(v.string()),
    allowedRoutes: v.optional(v.array(v.string())),
    personalTabs: v.optional(v.array(v.string())),
    musicHoursScope: v.optional(v.union(v.literal("own"), v.literal("all"))),
    isArtist: v.optional(v.boolean()),
  }).index("by_email", ["email"]),
  scripts: defineTable({
    title: v.string(),
    episodeOrProject: v.string(),
    version: v.string(),
    status: v.union(
      v.literal("draft"),
      v.literal("review"),
      v.literal("approved"),
    ),
    fileUrl: v.optional(v.string()),
    fileName: v.string(),
    fileSize: v.string(),
    fileType: v.string(),
    uploadedAt: v.string(),
    uploadedBy: v.string(),
    shareId: v.string(),
    description: v.optional(v.string()),
    content: v.optional(v.string()),
  }).index("by_shareId", ["shareId"]),
  scriptComments: defineTable({
    scriptId: v.string(),
    shareId: v.string(),
    authorName: v.string(),
    comment: v.string(),
    createdAt: v.string(),
  })
    .index("by_shareId", ["shareId"])
    .index("by_scriptId", ["scriptId"]),
  actors: defineTable({
    name: v.string(),
    characterName: v.string(),
    characterBio: v.optional(v.string()),
    photoUrl: v.optional(v.string()),
    phone: v.string(),
    email: v.string(),
    status: v.union(v.literal("active"), v.literal("inactive")),
    episodeCount: v.number(),
    shareToken: v.optional(v.string()),
    birthDate: v.optional(v.string()),
  }).index("by_shareToken", ["shareToken"]),
  actorSchedules: defineTable({
    title: v.string(),
    date: v.string(), // YYYY-MM-DD
    startTime: v.string(), // HH:mm
    endTime: v.string(), // HH:mm
    callTime: v.string(), // HH:mm (hora de llamado)
    location: v.string(),
    actorId: v.optional(v.string()),
    actorName: v.string(),
    characterName: v.string(),
    sceneDetails: v.string(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("filmed"),
      v.literal("rescheduled"),
      v.literal("cancelled"),
    ),
    shareToken: v.optional(v.string()),
  })
    .index("by_actorName", ["actorName"])
    .index("by_shareToken", ["shareToken"]),
  clientCredentials: defineTable({
    clientId: v.id("clients"),
    platform: v.string(), // "instagram", "facebook", "tiktok", "youtube", "linkedin", "meta_business", "otro"
    username: v.string(),
    password: v.string(),
    url: v.optional(v.string()),
    notes: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("active"),
        v.literal("needs_relogin"),
        v.literal("inactive"),
      ),
    ),
    updatedAt: v.optional(v.string()),
  }).index("by_clientId", ["clientId"]),
  socialMediaPosts: defineTable({
    clientId: v.id("clients"),
    title: v.string(),
    platform: v.union(
      v.literal("todas"),
      v.literal("instagram"),
      v.literal("facebook"),
      v.literal("tiktok"),
      v.literal("youtube"),
      v.literal("linkedin"),
      v.literal("otro"),
    ),
    contentType: v.union(
      v.literal("reel"),
      v.literal("carousel"),
      v.literal("image"),
      v.literal("story"),
      v.literal("video"),
      v.literal("post"),
    ),
    scheduledDate: v.string(), // YYYY-MM-DD
    scheduledTime: v.optional(v.string()), // HH:mm
    status: v.union(
      v.literal("planificado"),
      v.literal("en_proceso"),
      v.literal("publicado"),
      v.literal("cancelado"),
    ),
    postUrl: v.optional(v.string()),
    caption: v.optional(v.string()),
    notes: v.optional(v.string()),
    views: v.optional(v.number()),
    likes: v.optional(v.number()),
    comments: v.optional(v.number()),
    shares: v.optional(v.number()),
  }).index("by_clientId", ["clientId"]),
  socialMediaGoals: defineTable({
    clientId: v.id("clients"),
    month: v.string(), // YYYY-MM
    targetPosts: v.number(),
    targetReels: v.optional(v.number()),
    targetStories: v.optional(v.number()),
    targetCarousels: v.optional(v.number()),
    notes: v.optional(v.string()),
  }).index("by_clientId", ["clientId"]),
  tasks: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    category: v.optional(v.string()),
    priority: v.optional(
      v.union(v.literal("baja"), v.literal("media"), v.literal("alta")),
    ),
    status: v.union(v.literal("pendiente"), v.literal("realizada")),
    createdAt: v.string(),
    completedAt: v.optional(v.string()),
    pinned: v.optional(v.boolean()),
    imageUrl: v.optional(v.string()),
    assignedTo: v.optional(v.string()),
    assignedToName: v.optional(v.string()),
    assignedToUsers: v.optional(
      v.array(
        v.object({
          email: v.string(),
          name: v.string(),
        }),
      ),
    ),
    createdBy: v.optional(v.string()),
    createdByName: v.optional(v.string()),
  })
    .index("by_assignedTo", ["assignedTo"])
    .index("by_createdBy", ["createdBy"]),
  notes: defineTable({
    title: v.string(),
    content: v.optional(v.string()),
    color: v.string(),
    pinned: v.boolean(),
    done: v.boolean(),
    checklist: v.optional(
      v.array(
        v.object({
          id: v.string(),
          text: v.string(),
          done: v.boolean(),
        }),
      ),
    ),
    description: v.optional(v.string()),
    visibility: v.optional(
      v.union(
        v.literal("private"),
        v.literal("all"),
        v.literal("selected"),
      ),
    ),
    sharedWith: v.optional(v.array(v.string())),
    coverStorageId: v.optional(v.id("_storage")),
    hoursTrackingEnabled: v.optional(v.boolean()),
    parentNoteId: v.optional(v.id("notes")),
    ownerEmail: v.string(),
    ownerName: v.optional(v.string()),
    createdAt: v.string(),
    updatedAt: v.optional(v.string()),
  })
    .index("by_ownerEmail", ["ownerEmail"])
    .index("by_parentNoteId", ["parentNoteId"]),
  noteBlocks: defineTable({
    noteId: v.id("notes"),
    type: v.union(
      v.literal("text"),
      v.literal("heading"),
      v.literal("checklist"),
      v.literal("image"),
      v.literal("file"),
      v.literal("link"),
      v.literal("table"),
    ),
    content: v.optional(v.string()),
    checklist: v.optional(
      v.array(
        v.object({
          id: v.string(),
          text: v.string(),
          done: v.boolean(),
        }),
      ),
    ),
    tableData: v.optional(
      v.object({
        columns: v.array(v.string()),
        rows: v.array(v.array(v.string())),
      }),
    ),
    storageId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    fileSize: v.optional(v.number()),
    fileType: v.optional(v.string()),
    url: v.optional(v.string()),
    wide: v.optional(v.boolean()),
    order: v.number(),
    createdAt: v.string(),
    updatedAt: v.optional(v.string()),
  }).index("by_noteId_order", ["noteId", "order"]),
  brainstormBoards: defineTable({
    title: v.string(),
    clientId: v.optional(v.id("clients")),
    coverUrl: v.optional(v.string()),
    color: v.optional(v.string()),
    description: v.optional(v.string()),
    createdAt: v.string(),
  }).index("by_clientId", ["clientId"]),
  brainstormItems: defineTable({
    boardId: v.id("brainstormBoards"),
    type: v.union(
      v.literal("note"),
      v.literal("image"),
      v.literal("color"),
      v.literal("checklist"),
      v.literal("link"),
    ),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    color: v.optional(v.string()),
    url: v.optional(v.string()),
    checklist: v.optional(
      v.array(
        v.object({
          text: v.string(),
          done: v.boolean(),
        }),
      ),
    ),
    createdAt: v.string(),
    positionX: v.optional(v.number()),
    positionY: v.optional(v.number()),
  }).index("by_boardId", ["boardId"]),
  allies: defineTable({
    fullName: v.string(),
    idCard: v.string(),
    phone: v.string(),
    email: v.string(),
    whatsappOptIn: v.boolean(),
    package: v.union(v.literal("elite"), v.literal("vip")),
    packageAmount: v.number(),
    status: v.optional(
      v.union(
        v.literal("pagado"),
        v.literal("no_pagado"),
        v.literal("pendiente"),
        v.literal("activo"),
        v.literal("inactivo"),
      ),
    ),
    paymentStatus: v.optional(
      v.union(
        v.literal("pagado"),
        v.literal("no_pagado"),
        v.literal("pendiente"),
        v.literal("cancelado"),
      ),
    ),
    notes: v.optional(v.string()),
    code: v.optional(v.string()),
    lastPaidAt: v.optional(v.string()),
    paidUntil: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_code", ["code"]),
  allyPayments: defineTable({
    allyId: v.id("allies"),
    amount: v.number(),
    date: v.string(),
    concept: v.string(),
    validUntil: v.string(),
    transactionId: v.optional(v.id("transactions")),
    createdAt: v.string(),
  })
    .index("by_allyId", ["allyId"])
    .index("by_transactionId", ["transactionId"])
    .index("by_date", ["date"]),
  allyTokens: defineTable({
    token: v.string(),
    used: v.boolean(),
    createdAt: v.string(),
    usedAt: v.optional(v.string()),
    usedByAllyId: v.optional(v.id("allies")),
    package: v.optional(v.union(v.literal("elite"), v.literal("vip"))),
  })
    .index("by_token", ["token"])
    .index("by_used", ["used"]),
  potentialCollaborators: defineTable({
    name: v.string(),
    area: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    socialLink: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("por_contactar"),
        v.literal("en_conversacion"),
        v.literal("confirmado"),
        v.literal("descartado"),
      ),
    ),
    photoUrl: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    createdAt: v.optional(v.string()),
  }),
  potentialContacts: defineTable({
    name: v.string(),
    category: v.optional(v.string()),
    organization: v.optional(v.string()),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    socialLink: v.optional(v.string()),
    description: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("nuevo"),
        v.literal("en_seguimiento"),
        v.literal("contactado"),
        v.literal("convertido"),
        v.literal("descartado"),
      ),
    ),
    photoUrl: v.optional(v.string()),
    birthDate: v.optional(v.string()),
    createdAt: v.optional(v.string()),
  }),
  partnerBusinesses: defineTable({
    name: v.string(),
    pin: v.string(),
    category: v.optional(v.string()),
    status: v.optional(v.union(v.literal("activo"), v.literal("inactivo"))),
    createdAt: v.string(),
  }).index("by_name", ["name"]),
  allyBenefits: defineTable({
    businessId: v.optional(v.id("partnerBusinesses")),
    businessName: v.string(),
    title: v.string(),
    description: v.optional(v.string()),
    applicablePackage: v.union(
      v.literal("all"),
      v.literal("vip"),
      v.literal("elite"),
    ),
    frequency: v.union(
      v.literal("monthly"),
      v.literal("once"),
      v.literal("unlimited"),
    ),
    active: v.boolean(),
    createdAt: v.string(),
  })
    .index("by_businessId", ["businessId"])
    .index("by_active", ["active"]),
  newsArticles: defineTable({
    slug: v.string(),
    title: v.string(),
    excerpt: v.string(),
    category: v.string(),
    publishedAt: v.string(),
    status: v.union(v.literal("borrador"), v.literal("publicado")),
    coverStorageId: v.optional(v.id("_storage")),
    intro: v.array(v.string()),
    sections: v.array(
      v.object({
        title: v.string(),
        paragraphs: v.array(v.string()),
        imageStorageId: v.optional(v.id("_storage")),
        linkUrl: v.optional(v.string()),
        linkLabel: v.optional(v.string()),
      }),
    ),
    authors: v.array(
      v.object({
        id: v.optional(v.string()),
        name: v.string(),
      }),
    ),
    teamLabel: v.optional(v.string()),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .index("by_publishedAt", ["publishedAt"]),
  portfolioProjects: defineTable({
    slug: v.string(),
    title: v.string(),
    subtitle: v.string(),
    excerpt: v.string(),
    category: v.string(),
    year: v.string(),
    client: v.string(),
    deliverables: v.string(),
    status: v.union(v.literal("borrador"), v.literal("publicado")),
    coverStorageId: v.optional(v.id("_storage")),
    videoYoutubeId: v.optional(v.string()),
    videoUrl: v.optional(v.string()),
    lead: v.string(),
    story: v.array(v.string()),
    credits: v.array(
      v.object({
        role: v.string(),
        name: v.string(),
      }),
    ),
    gallery: v.array(
      v.object({
        storageId: v.id("_storage"),
        alt: v.optional(v.string()),
      }),
    ),
    createdAt: v.string(),
    updatedAt: v.string(),
  })
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .index("by_year", ["year"]),
  allyBenefitRedemptions: defineTable({
    allyId: v.id("allies"),
    allyCode: v.string(),
    allyName: v.string(),
    benefitId: v.id("allyBenefits"),
    benefitTitle: v.string(),
    businessId: v.optional(v.id("partnerBusinesses")),
    businessName: v.string(),
    period: v.string(), // e.g. "2026-08"
    redeemedAt: v.string(),
  })
    .index("by_allyId", ["allyId"])
    .index("by_benefitId", ["benefitId"])
    .index("by_period", ["period"])
    .index("by_redeemedAt", ["redeemedAt"]),
  timeEntries: defineTable({
    noteId: v.id("notes"),
    category: v.union(
      v.literal("estudio"),
      v.literal("marketing"),
      v.literal("produccion"),
      v.literal("practica"),
    ),
    hours: v.number(),
    date: v.string(), // YYYY-MM-DD
    note: v.optional(v.string()),
    authorEmail: v.string(),
    authorName: v.string(),
    createdAt: v.string(),
  })
    .index("by_noteId", ["noteId"])
    .index("by_noteId_date", ["noteId", "date"])
    .index("by_authorEmail", ["authorEmail"]),
});
