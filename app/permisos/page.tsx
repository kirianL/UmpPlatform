"use client";

import {
  AddressBookIcon,
  CalendarDotsIcon,
  CheckCircleIcon,
  CheckSquareOffsetIcon,
  CurrencyDollarIcon,
  FilmSlateIcon,
  FoldersIcon,
  GlobeSimpleIcon,
  HandshakeIcon,
  KeyIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ScrollIcon,
  SquaresFourIcon,
  TrashIcon,
  UserCheckIcon,
  UserPlusIcon,
  UsersIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useMutation, useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Badge from "@/components/public/Badge";
import Button from "@/components/public/Button";
import ConfirmModal from "@/components/public/ConfirmModal";
import Input from "@/components/public/Input";
import Modal from "@/components/public/Modal";
import PageContainer from "@/components/public/PageContainer";
import Select from "@/components/public/Select";
import { Switch } from "@/components/public/Switch";
import { PageHeader } from "@/components/ui/PageHeader";
import {
  SegmentedControl,
  type Segmento,
} from "@/components/ui/SegmentedControl";
import { SlotNumber } from "@/components/ui/SlotNumber";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { cn } from "@/helpers/classname-helper";

interface RouteOption {
  href: string;
  name: string;
  category: "Operación" | "Comercial" | "General";
  description: string;
  Icon: React.ComponentType<{
    size?: number;
    className?: string;
    weight?: any;
  }>;
}

const AVAILABLE_ROUTES: RouteOption[] = [
  {
    href: "/",
    name: "Dashboard",
    category: "General",
    description:
      "Métricas principales, estadísticas consolidadas y actividad reciente.",
    Icon: SquaresFourIcon,
  },
  {
    href: "/tareas",
    name: "Tareas",
    category: "Operación",
    description:
      "Tablero de asignaciones, checklists, subtareas y entregables.",
    Icon: CheckSquareOffsetIcon,
  },
  {
    href: "/notas",
    name: "Proyectos",
    category: "Operación",
    description:
      "Kanban por proyecto, notas de producción y archivos compartidos.",
    Icon: FoldersIcon,
  },
  {
    href: "/personal",
    name: "Personal",
    category: "Operación",
    description:
      "Directorio de colaboradores, equipo técnico, elenco y tarifas.",
    Icon: UsersIcon,
  },
  {
    href: "/guiones",
    name: "Guiones",
    category: "Operación",
    description:
      "Librería de guiones, control de versiones y estado de lectura.",
    Icon: ScrollIcon,
  },
  {
    href: "/calendario-actores",
    name: "Agenda Actores",
    category: "Operación",
    description: "Disponibilidad de elenco, turnos de grabación y contactos.",
    Icon: UserCheckIcon,
  },
  {
    href: "/calendario",
    name: "Calendario",
    category: "Operación",
    description: "Cronograma maestro de rodajes, fechas de entrega y eventos.",
    Icon: CalendarDotsIcon,
  },
  {
    href: "/inventario",
    name: "Inventario",
    category: "Operación",
    description: "Catálogo de cámaras, ópticas, luces y equipo en préstamo.",
    Icon: FilmSlateIcon,
  },
  {
    href: "/finanzas",
    name: "Finanzas",
    category: "Comercial",
    description: "Control de ingresos, gastos operativos, balance y reportes.",
    Icon: CurrencyDollarIcon,
  },
  {
    href: "/clientes",
    name: "Clientes",
    category: "Comercial",
    description:
      "Fichas de clientes, historial de cobros y servicios contratados.",
    Icon: AddressBookIcon,
  },
  {
    href: "/aliados",
    name: "Aliados",
    category: "Comercial",
    description:
      "Alianzas estratégicas, descuentos y beneficios del ecosistema.",
    Icon: HandshakeIcon,
  },
  {
    href: "/noticias",
    name: "Página Web",
    category: "Comercial",
    description: "Publicaciones del portal, noticias de prensa y blog público.",
    Icon: GlobeSimpleIcon,
  },
  {
    href: "/permisos",
    name: "Permisos",
    category: "General",
    description: "Gestión de accesos, roles y módulos autorizados por usuario.",
    Icon: KeyIcon,
  },
];

const PRESET_ROLES = [
  { value: "admin", label: "Administrador (Total)" },
  { value: "programador", label: "Programador / Dev" },
  { value: "produccion", label: "Producción" },
  { value: "directorio", label: "Directorio" },
  { value: "actores", label: "Actores / Elenco" },
  { value: "artista", label: "Artista" },
  { value: "ventas", label: "Comercial / Ventas" },
  { value: "bryan", label: "Bryan (Personalizado)" },
  { value: "personalizado", label: "Personalizado" },
];

type MusicHoursScope = "own" | "all";

const MUSIC_HOURS_SCOPE_ITEMS: Segmento<MusicHoursScope>[] = [
  { id: "own", label: "Solo sus horas" },
  { id: "all", label: "Todos los artistas" },
];

function isUserMarkedAsArtist(
  u?: { role?: string; isArtist?: boolean } | null,
): boolean {
  if (!u) return false;
  if (u.isArtist === true) return true;
  if (u.isArtist === false) return false;
  return u.role === "artista";
}

export default function PermisosPage() {
  const { userEmail: currentEmail } = useAuth();
  const rawUsers = useQuery(api.users.list) ?? [];

  const employees = useQuery(api.employees.get) ?? [];
  const actors = useQuery(api.actors.get) ?? [];
  const castingLeads = useQuery(api.castingLeads.get) ?? [];
  const potentialCollaborators = useQuery(api.potentialCollaborators.get) ?? [];
  const potentialContacts = useQuery(api.potentialContacts.get) ?? [];

  const updatePermissionsMutation = useMutation(api.users.updatePermissions);
  const removeUserMutation = useMutation(api.users.remove);

  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Modales
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<Id<"users"> | null>(
    null,
  );

  // Forms
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserRole, setNewUserRole] = useState("produccion");
  const [newUserIsArtist, setNewUserIsArtist] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const users = useMemo(() => {
    return rawUsers.filter((u) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.role && u.role.toLowerCase().includes(q))
      );
    });
  }, [rawUsers, search]);

  const activeUser = useMemo(() => {
    if (selectedUserId) {
      const found = rawUsers.find((u) => u._id === selectedUserId);
      if (found) return found;
    }
    return rawUsers[0] || null;
  }, [rawUsers, selectedUserId]);

  const personalTabOptions = useMemo(
    () => [
      {
        id: "staff",
        name: "Equipo de producción",
        description:
          "Miembros del equipo técnico, roles, contactos y salarios.",
        count: employees.length,
        Icon: UsersIcon,
      },
      {
        id: "actors",
        name: "Elenco y personajes",
        description:
          "Actores del elenco, personajes asignados, tallas y redes.",
        count: actors.length,
        Icon: UserCheckIcon,
      },
      {
        id: "leads",
        name: "Interesados en grabar",
        description: "Candidatos registrados en prospección y casting.",
        count: castingLeads.length,
        Icon: UserPlusIcon,
      },
      {
        id: "collaborators",
        name: "Colaboradores potenciales",
        description: "Aliados externos, editores, freelancers e influencers.",
        count: potentialCollaborators.length,
        Icon: HandshakeIcon,
      },
      {
        id: "contacts",
        name: "Contactos potenciales",
        description:
          "Contactos de la industria, marcas y agencias en seguimiento.",
        count: potentialContacts.length,
        Icon: AddressBookIcon,
      },
    ],
    [
      employees.length,
      actors.length,
      castingLeads.length,
      potentialCollaborators.length,
      potentialContacts.length,
    ],
  );

  const activePersonalTabs = useMemo<string[]>(() => {
    if (!activeUser) return [];
    if (activeUser.personalTabs && Array.isArray(activeUser.personalTabs)) {
      return activeUser.personalTabs;
    }
    if (activeUser.role === "admin" || activeUser.role === "programador") {
      return ["staff", "actors", "leads", "collaborators", "contacts"];
    }
    if (
      activeUser.role === "actores" ||
      activeUser.role === "directorio" ||
      activeUser.email.toLowerCase().includes("michelle")
    ) {
      return ["actors", "leads", "collaborators", "contacts"];
    }
    return ["staff", "actors", "leads", "collaborators", "contacts"];
  }, [activeUser]);

  const activeRoutes = useMemo(() => {
    if (!activeUser) return [];
    if (activeUser.allowedRoutes && Array.isArray(activeUser.allowedRoutes)) {
      return activeUser.allowedRoutes;
    }
    if (activeUser.role === "admin" || activeUser.role === "programador") {
      return AVAILABLE_ROUTES.map((r) => r.href);
    }
    if (activeUser.role === "actores") {
      return ["/calendario-actores", "/personal", "/tareas", "/notas"];
    }
    if (activeUser.role === "artista") {
      return ["/notas"];
    }
    if (activeUser.role === "ventas") {
      return ["/clientes", "/calendario", "/calendario-actores", "/noticias"];
    }
    if (activeUser.role === "directorio") {
      return [
        "/clientes",
        "/personal",
        "/calendario-actores",
        "/inventario",
        "/tareas",
        "/notas",
      ];
    }
    if (activeUser.email.toLowerCase().includes("bryan")) {
      return ["/calendario", "/notas", "/inventario", "/tareas"];
    }
    return [
      "/inventario",
      "/calendario",
      "/guiones",
      "/calendario-actores",
      "/tareas",
      "/notas",
      "/brainstorm",
    ];
  }, [activeUser]);

  const activeUserIsAdmin = useMemo(() => {
    if (!activeUser) return false;
    const email = activeUser.email.toLowerCase();
    return (
      activeUser.role === "admin" ||
      activeUser.role === "programador" ||
      email === "admin@ultimate.cr" ||
      email === "kirian@ultimate.cr"
    );
  }, [activeUser]);

  const activeMusicHoursScope = useMemo<MusicHoursScope>(() => {
    if (!activeUser) return "own";
    if (activeUserIsAdmin) return "all";
    return activeUser.musicHoursScope === "all" ? "all" : "own";
  }, [activeUser, activeUserIsAdmin]);

  const activeIsArtist = isUserMarkedAsArtist(activeUser);

  const displayedRoutes = useMemo(() => {
    if (selectedCategory === "all") return AVAILABLE_ROUTES;
    return AVAILABLE_ROUTES.filter((r) => r.category === selectedCategory);
  }, [selectedCategory]);

  const categoryItems = useMemo(
    () => [
      { id: "all", label: "Todos", count: AVAILABLE_ROUTES.length },
      {
        id: "Operación",
        label: "Operación",
        count: AVAILABLE_ROUTES.filter((r) => r.category === "Operación")
          .length,
      },
      {
        id: "Comercial",
        label: "Comercial",
        count: AVAILABLE_ROUTES.filter((r) => r.category === "Comercial")
          .length,
      },
      {
        id: "General",
        label: "General",
        count: AVAILABLE_ROUTES.filter((r) => r.category === "General").length,
      },
    ],
    [],
  );

  const accessPercent = Math.round(
    (activeRoutes.length / AVAILABLE_ROUTES.length) * 100,
  );

  async function handleToggleRoute(href: string) {
    if (!activeUser) return;
    const isCurrentlyAllowed = activeRoutes.includes(href);
    const updatedRoutes = isCurrentlyAllowed
      ? activeRoutes.filter((r) => r !== href)
      : [...activeRoutes, href];

    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: updatedRoutes,
        personalTabs: activePersonalTabs,
      });
      setSaveStatus("Guardado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleGrantAll() {
    if (!activeUser) return;
    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: AVAILABLE_ROUTES.map((r) => r.href),
        personalTabs: activePersonalTabs,
      });
      setSaveStatus("Acceso total");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleRevokeAll() {
    if (!activeUser) return;
    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: [],
        personalTabs: activePersonalTabs,
      });
      setSaveStatus("Accesos removidos");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleRoleChange(newRole: string) {
    if (!activeUser) return;
    const nextRoutes =
      newRole === "artista"
        ? activeRoutes.includes("/notas")
          ? activeRoutes
          : [...activeRoutes, "/notas"]
        : activeRoutes;
    const nextMusicHoursScope: MusicHoursScope =
      newRole === "admin" || newRole === "programador"
        ? "all"
        : newRole === "artista"
          ? "own"
          : activeMusicHoursScope;
    const nextIsArtist =
      newRole === "artista"
        ? true
        : activeUser.role === "artista"
          ? false
          : activeIsArtist;

    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        role: newRole,
        allowedRoutes: nextRoutes,
        personalTabs: activePersonalTabs,
        musicHoursScope: nextMusicHoursScope,
        isArtist: nextIsArtist,
      });
      setSaveStatus("Rol actualizado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleToggleIsArtist(nextValue: boolean) {
    if (!activeUser) return;
    const nextRoutes =
      nextValue && activeRoutes.length === 0 ? ["/notas"] : activeRoutes;
    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: nextRoutes,
        personalTabs: activePersonalTabs,
        isArtist: nextValue,
        musicHoursScope:
          nextValue && !activeUserIsAdmin ? "own" : activeMusicHoursScope,
      });
      setSaveStatus("Guardado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleMusicHoursScopeChange(scope: MusicHoursScope) {
    if (!activeUser || activeUserIsAdmin) return;
    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: activeRoutes,
        personalTabs: activePersonalTabs,
        musicHoursScope: scope,
      });
      setSaveStatus("Guardado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleTogglePersonalTab(tabId: string) {
    if (!activeUser) return;
    const isCurrentlyAllowed = activePersonalTabs.includes(tabId);
    const updatedTabs = isCurrentlyAllowed
      ? activePersonalTabs.filter((t) => t !== tabId)
      : [...activePersonalTabs, tabId];

    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: activeRoutes,
        personalTabs: updatedTabs,
      });
      setSaveStatus("Guardado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleGrantAllPersonalTabs() {
    if (!activeUser) return;
    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: activeRoutes,
        personalTabs: ["staff", "actors", "leads", "collaborators", "contacts"],
      });
      setSaveStatus("Secciones habilitadas");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleRevokeAllPersonalTabs() {
    if (!activeUser) return;
    try {
      await updatePermissionsMutation({
        userId: activeUser._id as Id<"users">,
        allowedRoutes: activeRoutes,
        personalTabs: [],
      });
      setSaveStatus("Secciones removidas");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);

    try {
      const res = await fetch("/api/users/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          email: newUserEmail,
          password: newUserPassword,
          name: newUserName,
          role: newUserRole,
          allowedRoutes:
            newUserRole === "admin" || newUserRole === "programador"
              ? AVAILABLE_ROUTES.map((r) => r.href)
              : newUserRole === "artista" || newUserIsArtist
                ? ["/notas"]
                : [],
          musicHoursScope:
            newUserRole === "admin" || newUserRole === "programador"
              ? "all"
              : "own",
          isArtist: newUserIsArtist,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo crear el usuario");
      }

      setCreateModalOpen(false);
      setNewUserEmail("");
      setNewUserName("");
      setNewUserPassword("");
      setNewUserRole("produccion");
      setNewUserIsArtist(false);
      setSaveStatus("Usuario creado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      setCreateError(err.message || "Error al crear");
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!activeUser) return;
    setPasswordLoading(true);
    setPasswordError(null);

    try {
      const res = await fetch("/api/users/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updatePassword",
          userId: activeUser._id,
          password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo actualizar");
      }

      setPasswordModalOpen(false);
      setNewPassword("");
      setSaveStatus("Contraseña actualizada");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      setPasswordError(err.message || "Error");
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteConfirmId) return;
    try {
      await removeUserMutation({ userId: deleteConfirmId });
      if (activeUser?._id === deleteConfirmId) {
        setSelectedUserId(null);
      }
      setDeleteConfirmId(null);
      setSaveStatus("Usuario eliminado");
      setTimeout(() => setSaveStatus(null), 2000);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  function getUserInitials(nameOrEmail: string): string {
    const clean = nameOrEmail.split("@")[0].trim();
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  return (
    <PageContainer size="wide">
      <div className="space-y-6">
        <PageHeader
          eyebrow="Administración"
          titulo="Permisos"
          descripcion="Gestiona cuentas, roles y acceso a los módulos del equipo."
          acciones={
            <div className="flex items-center gap-2.5">
              {saveStatus && (
                <Badge variant="green">
                  <CheckCircleIcon size={12} weight="fill" />
                  <span>{saveStatus}</span>
                </Badge>
              )}
              <Button
                variant="primary"
                onClick={() => {
                  setCreateError(null);
                  setNewUserRole("produccion");
                  setNewUserIsArtist(false);
                  setCreateModalOpen(true);
                }}
              >
                <PlusIcon size={14} weight="bold" />
                <span>Nuevo usuario</span>
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* Columna Izquierda: Directorio de Usuarios */}
          <div className="card-shell">
            <div className="card-panel overflow-hidden">
              <div className="space-y-3 border-b border-[var(--card-divider)] px-4 py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="section-label">Usuarios</span>
                  <SlotNumber
                    value={users.length}
                    className="text-[11.5px] font-medium text-grayscale-9"
                  />
                </div>

                <div className="relative">
                  <MagnifyingGlassIcon
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grayscale-8"
                  />
                  <input
                    type="text"
                    placeholder="Buscar usuario..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="campo h-[38px] w-full pl-9 pr-3 text-[13px] text-grayscale-12 placeholder:text-grayscale-8"
                  />
                </div>
              </div>

              <div className="max-h-[580px] divide-y divide-[var(--card-divider)] overflow-y-auto">
                {users.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[12.5px] text-grayscale-9">
                    Sin resultados para esta búsqueda.
                  </div>
                ) : (
                  users.map((u) => {
                    const isSelected = activeUser?._id === u._id;
                    const userAllowedCount =
                      u.allowedRoutes && Array.isArray(u.allowedRoutes)
                        ? u.allowedRoutes.length
                        : u.role === "admin" || u.role === "programador"
                          ? AVAILABLE_ROUTES.length
                          : u.role === "artista"
                            ? 1
                            : 4;

                    const initials = getUserInitials(u.name || u.email);

                    return (
                      <button
                        key={u._id}
                        type="button"
                        onClick={() => setSelectedUserId(u._id)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors",
                          isSelected
                            ? "bg-grayscale-2 dark:bg-grayscale-3/70"
                            : "hover:bg-grayscale-2/50 dark:hover:bg-grayscale-2/30",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold transition-colors",
                              isSelected
                                ? "border-grayscale-12 bg-grayscale-12 text-grayscale-1"
                                : "border-grayscale-4 bg-grayscale-2 text-grayscale-11 dark:border-grayscale-4 dark:bg-grayscale-3",
                            )}
                          >
                            {initials}
                          </div>

                          <div className="flex min-w-0 flex-col">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-[13px] font-medium leading-tight text-grayscale-12">
                                {u.name || u.email.split("@")[0]}
                              </span>
                              {isUserMarkedAsArtist(u) && (
                                <span className="shrink-0 rounded border border-grayscale-4 bg-grayscale-2 px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider text-grayscale-10 dark:border-white/[0.1] dark:bg-grayscale-3">
                                  Artista
                                </span>
                              )}
                            </div>
                            <span className="truncate text-[11.5px] text-grayscale-9">
                              {u.email}
                            </span>
                          </div>
                        </div>

                        <span className="num shrink-0 font-mono text-[11px] text-grayscale-9">
                          {userAllowedCount}/{AVAILABLE_ROUTES.length}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Columna Derecha: Panel de Configuración de Accesos */}
          <div className="min-w-0 space-y-5">
            {activeUser ? (
              <>
                {/* Card 1: Cuenta y rol */}
                <div className="card-shell">
                  <div className="card-panel space-y-4 px-5 py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-grayscale-12 font-mono text-xs font-semibold text-grayscale-1">
                          {getUserInitials(activeUser.name || activeUser.email)}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-[16px] font-semibold tracking-tight text-grayscale-12">
                            {activeUser.name || activeUser.email}
                          </h2>
                          <p className="truncate text-[12.5px] text-grayscale-9">
                            {activeUser.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setPasswordError(null);
                            setNewPassword("");
                            setPasswordModalOpen(true);
                          }}
                        >
                          <LockKeyIcon size={14} />
                          <span>Cambiar clave</span>
                        </Button>

                        {activeUser.email !== "admin@ultimate.cr" &&
                          activeUser.email !== currentEmail && (
                            <button
                              type="button"
                              aria-label="Eliminar usuario"
                              title="Eliminar usuario"
                              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-9 transition-colors hover:border-red-6 hover:bg-red-3 hover:text-red-11 dark:border-grayscale-4 dark:bg-grayscale-2"
                              onClick={() =>
                                setDeleteConfirmId(
                                  activeUser._id as Id<"users">,
                                )
                              }
                            >
                              <TrashIcon size={15} />
                            </button>
                          )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-[1fr_220px]">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="section-label">
                            Cobertura de accesos
                          </span>
                          <SlotNumber
                            value={accessPercent}
                            suffix="%"
                            className="text-[12px] font-medium text-grayscale-11"
                          />
                        </div>
                        <div className="flex gap-1">
                          {AVAILABLE_ROUTES.map((route, i) => {
                            const isFilled = i < activeRoutes.length;
                            return (
                              <div
                                key={route.href}
                                className={cn(
                                  "h-1.5 flex-1 rounded-full transition-colors",
                                  isFilled
                                    ? "bg-grayscale-12 dark:bg-grayscale-11"
                                    : "bg-grayscale-4 dark:bg-grayscale-3",
                                )}
                              />
                            );
                          })}
                        </div>
                      </div>

                      <Select
                        label="Rol"
                        id="userRoleSelect"
                        options={PRESET_ROLES}
                        value={activeUser.role || "produccion"}
                        onChange={(e) => handleRoleChange(e.target.value)}
                        className="h-[38px] py-0 text-[13px]"
                      />
                    </div>
                  </div>

                  <div className="px-5 py-2.5 text-[11.5px] text-grayscale-9">
                    {activeRoutes.length} de {AVAILABLE_ROUTES.length} módulos
                    activos | {activePersonalTabs.length} de{" "}
                    {personalTabOptions.length} vistas de Personal | Horas
                    música:{" "}
                    {activeMusicHoursScope === "all"
                      ? "Todos los artistas"
                      : "Solo sus horas"}
                    {activeIsArtist ? " | Artista" : ""}
                  </div>
                </div>

                {/* Card 2: Módulos de acceso */}
                <div className="card-shell">
                  <div className="card-panel space-y-4 px-5 py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <h2 className="text-[15px] font-semibold tracking-tight text-grayscale-12">
                          Módulos de acceso
                        </h2>
                        <p className="text-[12.5px] text-grayscale-9">
                          Define a qué secciones de la plataforma puede entrar
                          este usuario.
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-[12px]"
                          onClick={handleGrantAll}
                        >
                          Activar todos
                        </Button>
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-[12px]"
                          onClick={handleRevokeAll}
                        >
                          Quitar todos
                        </Button>
                      </div>
                    </div>

                    <SegmentedControl
                      items={categoryItems}
                      value={selectedCategory}
                      onChange={setSelectedCategory}
                      ariaLabel="Filtrar módulos por categoría"
                    />

                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {displayedRoutes.map((route) => {
                        const isAllowed = activeRoutes.includes(route.href);
                        const RouteIcon = route.Icon;

                        return (
                          <div
                            key={route.href}
                            className={cn(
                              "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-colors",
                              isAllowed
                                ? "border-grayscale-5 bg-grayscale-2/55 dark:border-grayscale-4 dark:bg-grayscale-2/40"
                                : "border-grayscale-3 bg-grayscale-1 hover:border-grayscale-4 dark:border-grayscale-3 dark:bg-grayscale-1/40",
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleRoute(route.href)}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                            >
                              <div
                                className={cn(
                                  "icon-tile size-9 shrink-0 transition-colors",
                                  isAllowed
                                    ? "border-grayscale-12 bg-grayscale-12 text-grayscale-1 dark:border-grayscale-5 dark:bg-grayscale-5 dark:text-grayscale-12"
                                    : "text-grayscale-9",
                                )}
                              >
                                <RouteIcon
                                  size={16}
                                  weight={isAllowed ? "bold" : "regular"}
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[13px] font-medium text-grayscale-12">
                                  {route.name}
                                </div>
                                <div className="truncate text-[12px] text-grayscale-9">
                                  {route.description}
                                </div>
                              </div>
                            </button>

                            <Switch.Composed
                              checked={isAllowed}
                              onCheckedChange={() =>
                                handleToggleRoute(route.href)
                              }
                              aria-label={`Alternar acceso a ${route.name}`}
                              className="shrink-0"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card 3: Pestañas de Personal */}
                <div className="card-shell">
                  <div className="card-panel space-y-4 px-5 py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-[15px] font-semibold tracking-tight text-grayscale-12">
                          Pestañas de Personal
                        </h2>
                        <Badge
                          variant={
                            activePersonalTabs.length > 0 ? "accent" : "gray"
                          }
                        >
                          {activePersonalTabs.length} de{" "}
                          {personalTabOptions.length}
                        </Badge>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-[12px]"
                          onClick={handleGrantAllPersonalTabs}
                        >
                          Activar todas
                        </Button>
                        <Button
                          variant="secondary"
                          className="h-8 px-2.5 text-[12px]"
                          onClick={handleRevokeAllPersonalTabs}
                        >
                          Quitar todas
                        </Button>
                      </div>
                    </div>

                    {!activeRoutes.includes("/personal") && (
                      <div className="surface-soft rounded-xl px-3.5 py-2.5 text-[12px] text-grayscale-10">
                        El módulo Personal no está habilitado arriba. Actívalo
                        para que este usuario pueda ver estas vistas.
                      </div>
                    )}

                    <div className="divide-y divide-[var(--card-divider)] overflow-hidden rounded-xl border border-[var(--card-divider)]">
                      {personalTabOptions.map((tab) => {
                        const isAllowed = activePersonalTabs.includes(tab.id);
                        const TabIcon = tab.Icon;

                        return (
                          <div
                            key={tab.id}
                            className={cn(
                              "flex items-center justify-between gap-3 px-3.5 py-3 transition-colors",
                              isAllowed
                                ? "bg-grayscale-2/40 dark:bg-grayscale-2/30"
                                : "bg-transparent hover:bg-grayscale-2/30 dark:hover:bg-grayscale-2/20",
                            )}
                          >
                            <button
                              type="button"
                              onClick={() => handleTogglePersonalTab(tab.id)}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                            >
                              <div
                                className={cn(
                                  "icon-tile size-9 shrink-0 transition-colors",
                                  isAllowed
                                    ? "border-grayscale-12 bg-grayscale-12 text-grayscale-1 dark:border-grayscale-5 dark:bg-grayscale-5 dark:text-grayscale-12"
                                    : "text-grayscale-9",
                                )}
                              >
                                <TabIcon
                                  size={16}
                                  weight={isAllowed ? "bold" : "regular"}
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[13px] font-medium text-grayscale-12">
                                  {tab.name}
                                </div>
                                <div className="truncate text-[12px] text-grayscale-9">
                                  {tab.description}
                                </div>
                              </div>

                              <span className="inline-flex shrink-0 items-center rounded-full bg-grayscale-2 px-2 py-0.5 font-mono text-[11px] text-grayscale-10 dark:bg-grayscale-3">
                                <SlotNumber value={tab.count} />
                              </span>
                            </button>

                            <Switch.Composed
                              checked={isAllowed}
                              onCheckedChange={() =>
                                handleTogglePersonalTab(tab.id)
                              }
                              aria-label={`Alternar acceso a ${tab.name}`}
                              className="shrink-0"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card 4: Registro de horas (Proyecto Música) */}
                <div className="card-shell">
                  <div className="card-panel space-y-4 px-5 py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-[15px] font-semibold tracking-tight text-grayscale-12">
                            Registro de horas (Proyecto Música)
                          </h2>
                          <Badge
                            variant={
                              activeMusicHoursScope === "all"
                                ? "accent"
                                : "gray"
                            }
                          >
                            {activeMusicHoursScope === "all"
                              ? "Todos los artistas"
                              : "Solo sus horas"}
                          </Badge>
                        </div>
                        <p className="text-[12.5px] text-grayscale-9">
                          Define si este usuario ve solo sus propias
                          estadísticas o puede filtrar y consultar las de
                          cualquier artista.
                        </p>
                      </div>
                    </div>

                    {!activeRoutes.includes("/notas") && !activeUserIsAdmin && (
                      <div className="surface-soft rounded-xl px-3.5 py-2.5 text-[12px] text-grayscale-10">
                        El módulo Proyectos no está habilitado arriba. Actívalo
                        para que este usuario pueda entrar al Proyecto Música.
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--card-divider)] bg-grayscale-2/40 px-3.5 py-3 dark:bg-grayscale-2/25">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-grayscale-12">
                          Es artista (Proyecto Música)
                        </p>
                        <p className="text-[12px] text-grayscale-9">
                          Muestra a este usuario en el selector de artistas para
                          consultar sus estadísticas.
                        </p>
                      </div>
                      <Switch.Composed
                        checked={activeIsArtist}
                        onCheckedChange={(checked) =>
                          void handleToggleIsArtist(checked)
                        }
                        aria-label="Identificar usuario como artista"
                        className="shrink-0"
                      />
                    </div>

                    {activeUserIsAdmin ? (
                      <div className="surface-soft rounded-xl px-3.5 py-2.5 text-[12.5px] text-grayscale-10">
                        Los administradores siempre tienen acceso para filtrar y
                        revisar las estadísticas individuales de cada artista.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <SegmentedControl
                          items={MUSIC_HOURS_SCOPE_ITEMS}
                          value={activeMusicHoursScope}
                          onChange={(nextScope) =>
                            void handleMusicHoursScopeChange(nextScope)
                          }
                          ariaLabel="Visibilidad del registro de horas en Proyecto Música"
                        />
                        <p className="text-[12px] text-grayscale-9">
                          {activeMusicHoursScope === "all"
                            ? "Puede usar el selector por artista y ver totales consolidados."
                            : "Solo ve y registra sus propias horas y movimientos."}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Modal: Crear Usuario */}
      <Modal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="Crear nuevo usuario"
      >
        <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
          <Input
            label="Nombre completo"
            id="newUserName"
            placeholder="Ej: Bryan Rodriguez"
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            required
          />

          <Input
            label="Correo electrónico / Usuario"
            id="newUserEmail"
            type="email"
            placeholder="usuario@ultimate.cr"
            value={newUserEmail}
            onChange={(e) => setNewUserEmail(e.target.value)}
            required
          />

          <Input
            label="Contraseña inicial"
            id="newUserPassword"
            type="password"
            placeholder="••••••••"
            value={newUserPassword}
            onChange={(e) => setNewUserPassword(e.target.value)}
            required
          />

          <Select
            label="Rol de usuario"
            options={PRESET_ROLES}
            value={newUserRole}
            onChange={(e) => {
              const nextRole = e.target.value;
              setNewUserRole(nextRole);
              setNewUserIsArtist(nextRole === "artista");
            }}
          />

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--card-divider)] bg-grayscale-2/40 px-3.5 py-2.5 dark:bg-grayscale-2/25">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-grayscale-12">
                Identificar como artista
              </p>
              <p className="text-[11.5px] text-grayscale-9">
                Aparece en el selector de artistas del Proyecto Música y ve solo
                sus propias horas.
              </p>
            </div>
            <Switch.Composed
              checked={newUserIsArtist}
              onCheckedChange={setNewUserIsArtist}
              aria-label="Identificar como artista"
              className="shrink-0"
            />
          </div>

          {createError && (
            <div className="flex items-center gap-2 rounded-md border border-red-5 bg-red-3/40 p-2 text-xs text-red-11">
              <WarningCircleIcon size={14} />
              <span>{createError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-grayscale-3 pt-2 dark:border-grayscale-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={createLoading}>
              {createLoading ? "Creando..." : "Crear usuario"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Cambiar Contraseña */}
      <Modal
        open={passwordModalOpen}
        onOpenChange={setPasswordModalOpen}
        title={`Cambiar contraseña de ${activeUser?.name || activeUser?.email || "usuario"}`}
      >
        <form onSubmit={handleChangePassword} className="flex flex-col gap-4">
          <Input
            label="Nueva contraseña"
            id="newPassword"
            type="password"
            placeholder="Introduce la nueva clave"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />

          {passwordError && (
            <div className="flex items-center gap-2 rounded-md border border-red-5 bg-red-3/40 p-2 text-xs text-red-11">
              <WarningCircleIcon size={14} />
              <span>{passwordError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-grayscale-3 pt-2 dark:border-grayscale-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setPasswordModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={passwordLoading}>
              {passwordLoading ? "Actualizando..." : "Actualizar contraseña"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Confirmar Borrado */}
      <ConfirmModal
        open={deleteConfirmId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirmId(null);
        }}
        title="Eliminar usuario"
        description="¿Seguro que deseas eliminar esta cuenta? Esta acción removerá el acceso al sistema de forma permanente."
        confirmText="Eliminar usuario"
        onConfirm={handleConfirmDelete}
      />
    </PageContainer>
  );
}
