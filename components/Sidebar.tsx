"use client";

import {
  AddressBookIcon,
  CalendarDotsIcon,
  CheckSquareOffsetIcon,
  CurrencyDollarIcon,
  FilmSlateIcon,
  FoldersIcon,
  GlobeSimpleIcon,
  HandshakeIcon,
  KeyIcon,
  ScrollIcon,
  SidebarSimpleIcon,
  SignOutIcon,
  SquaresFourIcon,
  UserCheckIcon,
  UsersIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import Logo from "@/components/Logo";
import NotificationBell from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/helpers/classname-helper";

export const NAV_ITEMS: {
  href: string;
  key: string;
  label: string;
  Icon: typeof SquaresFourIcon;
}[] = [
  { href: "/", key: "dashboard", label: "Dashboard", Icon: SquaresFourIcon },
  {
    href: "/tareas",
    key: "tareas",
    label: "Tareas",
    Icon: CheckSquareOffsetIcon,
  },
  { href: "/notas", key: "proyectos", label: "Proyectos", Icon: FoldersIcon },
  { href: "/personal", key: "personal", label: "Personal", Icon: UsersIcon },
  { href: "/guiones", key: "guiones", label: "Guiones", Icon: ScrollIcon },
  {
    href: "/calendario-actores",
    key: "agendaActores",
    label: "Agenda Actores",
    Icon: UserCheckIcon,
  },
  {
    href: "/calendario",
    key: "calendario",
    label: "Calendario",
    Icon: CalendarDotsIcon,
  },
  {
    href: "/finanzas",
    key: "finanzas",
    label: "Finanzas",
    Icon: CurrencyDollarIcon,
  },
  {
    href: "/clientes",
    key: "clientes",
    label: "Clientes",
    Icon: AddressBookIcon,
  },
  { href: "/aliados", key: "aliados", label: "Aliados", Icon: HandshakeIcon },
  {
    href: "/noticias",
    key: "noticias",
    label: "Página web",
    Icon: GlobeSimpleIcon,
  },
  {
    href: "/inventario",
    key: "inventario",
    label: "Inventario",
    Icon: FilmSlateIcon,
  },
  {
    href: "/permisos",
    key: "permisos",
    label: "Permisos",
    Icon: KeyIcon,
  },
];

export function getDefaultHomeHref(
  userRole: string,
  userEmail: string,
): string {
  const lowerEmail = (userEmail || "").toLowerCase();
  const isMichelle = lowerEmail.includes("michelle");
  const isBryan = lowerEmail.includes("bryan") || userRole === "bryan";
  const isGinger =
    lowerEmail.includes("ginger") ||
    userRole === "ventas" ||
    userRole === "comercial";

  if (isGinger) return "/clientes";
  if (isBryan) return "/calendario";
  if (isMichelle) return "/notas";
  if (userRole === "produccion") return "/inventario";
  if (userRole === "directorio") return "/notas";
  if (userRole === "actores") return "/calendario-actores";
  if (userRole === "artista") return "/notas";
  return "/";
}

export function getVisibleNavItems(
  userRole: string,
  userEmail: string,
  canAccess?: (route: string) => boolean,
) {
  const lowerEmail = (userEmail || "").toLowerCase();
  const isMichelle = lowerEmail.includes("michelle");
  const isBryan = lowerEmail.includes("bryan") || userRole === "bryan";
  const isGinger =
    lowerEmail.includes("ginger") ||
    userRole === "ventas" ||
    userRole === "comercial";
  const isEymar = lowerEmail.includes("eymar");

  return NAV_ITEMS.filter((item) => {
    if (canAccess) {
      return canAccess(item.href);
    }
    if (isBryan) {
      return (
        item.href === "/calendario" ||
        item.href === "/notas" ||
        item.href === "/inventario" ||
        item.href === "/tareas"
      );
    }
    if (isGinger) {
      return (
        item.href === "/clientes" ||
        item.href === "/calendario" ||
        item.href === "/calendario-actores" ||
        item.href === "/noticias"
      );
    }
    if (userRole === "actores") {
      return (
        item.href === "/calendario-actores" ||
        item.href === "/personal" ||
        item.href === "/tareas" ||
        item.href === "/notas"
      );
    }
    if (userRole === "artista") {
      return item.href === "/notas";
    }
    if (userRole === "produccion") {
      return (
        item.href === "/inventario" ||
        item.href === "/calendario" ||
        item.href === "/guiones" ||
        item.href === "/calendario-actores" ||
        item.href === "/tareas" ||
        item.href === "/notas" ||
        item.href === "/brainstorm" ||
        (isEymar && item.href === "/noticias")
      );
    }
    if (userRole === "directorio" || isMichelle) {
      return (
        item.href === "/clientes" ||
        item.href === "/personal" ||
        item.href === "/calendario-actores" ||
        item.href === "/inventario" ||
        item.href === "/tareas" ||
        item.href === "/notas"
      );
    }
    return true;
  });
}

function getInitials(name: string, email: string): string {
  const source = (name || email.split("@")[0] || "U").trim();
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

async function handleLogout() {
  try {
    const res = await fetch("/api/auth/logout", {
      method: "POST",
    });
    if (res.ok) {
      window.location.href = "/login";
    }
  } catch (err) {
    console.error("Error al cerrar sesion:", err);
  }
}

interface SidebarNavContentProps {
  onNavigate?: () => void;
  onToggle?: () => void;
  colapsado?: boolean;
  hideLogo?: boolean;
  prefetchLinks?: boolean;
  userRole?: string;
  userEmail?: string;
}

function SidebarNavContent({
  onNavigate,
  onToggle,
  colapsado = false,
  hideLogo = false,
  prefetchLinks = true,
  userRole: propUserRole = "produccion",
  userEmail: propUserEmail = "",
}: SidebarNavContentProps) {
  const pathname = usePathname();
  const auth = useAuth();
  const { locale, setLocale, t } = useLanguage();

  const userRole = auth?.userRole || propUserRole;
  const userEmail = auth?.userEmail || propUserEmail;
  const userName = auth?.userName || "";

  const visibleItems = getVisibleNavItems(userRole, userEmail, auth?.canAccess);
  const homeHref = getDefaultHomeHref(userRole, userEmail);

  const displayName =
    userName || (userEmail ? userEmail.split("@")[0] : "Usuario");
  const initials = getInitials(userName, userEmail);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {!hideLogo ? (
        <div
          className={cn(
            "flex shrink-0 pt-0.5",
            colapsado
              ? "flex-col items-center gap-2.5 px-0"
              : "items-center justify-between gap-2 px-1",
          )}
        >
          <Link
            href={homeHref}
            prefetch
            onClick={onNavigate}
            title={colapsado ? "UMP Platform" : undefined}
            className="group flex min-w-0 items-center gap-2"
          >
            <Logo
              className={cn(
                "shrink-0 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:-rotate-2",
                colapsado ? "h-4 w-auto" : "h-4.5 w-auto",
              )}
            />
            {!colapsado ? (
              <>
                <span className="select-none text-xs text-grayscale-6 dark:text-grayscale-5">
                  |
                </span>
                <span className="truncate text-[13.5px] font-semibold tracking-[-0.02em] text-grayscale-12">
                  Platform
                </span>
              </>
            ) : null}
          </Link>

          <div
            className={cn(
              "flex shrink-0 items-center",
              colapsado ? "flex-col gap-2" : "gap-1",
            )}
          >
            <NotificationBell align="left" />
            {onToggle ? (
              <button
                type="button"
                onClick={onToggle}
                aria-label={
                  colapsado
                    ? "Expandir barra lateral"
                    : "Colapsar barra lateral"
                }
                title={
                  colapsado
                    ? "Expandir barra lateral (Ctrl+B)"
                    : "Colapsar barra lateral (Ctrl+B)"
                }
                className={cn(
                  "flex shrink-0 cursor-pointer items-center justify-center rounded-lg text-grayscale-9 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-black/[0.06] hover:text-grayscale-12 active:scale-[0.94] dark:hover:bg-white/[0.08]",
                  colapsado
                    ? "size-8 border border-grayscale-4/70 bg-white/70 dark:border-white/[0.10] dark:bg-white/[0.04]"
                    : "size-7",
                )}
              >
                <SidebarSimpleIcon size={16} />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <nav
        className={cn(
          "no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden",
          hideLogo ? "mt-1" : "mt-1",
          colapsado ? "gap-1.5" : "gap-1",
        )}
      >
        {visibleItems.map(({ href, key, label, Icon }) => {
          const isActive =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);

          const translated = t(`navigation.${key}`);
          const displayLabel =
            translated && translated !== `navigation.${key}`
              ? translated
              : label;

          return (
            <Link
              key={href}
              href={href}
              prefetch={prefetchLinks}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              title={colapsado ? displayLabel : undefined}
              className={cn(
                "group flex shrink-0 items-center rounded-[10px] text-[13px] outline-none transition-[background-color,color,box-shadow,border-color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-grayscale-7/40",
                colapsado
                  ? "mx-auto size-9 justify-center px-0"
                  : "gap-2.5 px-3 py-[7px]",
                isActive
                  ? "border border-black/[0.08] bg-white font-medium text-grayscale-12 shadow-[0_1px_2px_rgba(28,22,16,0.06)] dark:border-white/[0.11] dark:bg-[#191917] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                  : "border border-transparent text-grayscale-10 hover:bg-black/[0.05] hover:text-grayscale-12 dark:hover:bg-white/[0.06]",
              )}
            >
              <Icon
                size={16}
                weight={isActive ? "fill" : "regular"}
                className={cn(
                  "shrink-0 transition-[color,transform] duration-150 ease-[var(--ease-out-soft)] group-hover:scale-[1.06]",
                  isActive
                    ? "text-grayscale-12"
                    : "text-grayscale-9 group-hover:text-grayscale-12",
                )}
              />
              {!colapsado ? (
                <span className="truncate">{displayLabel}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex shrink-0 flex-col gap-2.5 border-t border-black/[0.06] pt-3 dark:border-white/[0.08]">
        {!colapsado ? (
          <>
            <div className="flex items-center justify-between gap-2 px-1.5">
              <span className="text-[11px] font-medium text-grayscale-9">
                {t("sidebar.language")}
              </span>
              <LanguageToggle />
            </div>

            <div className="flex items-center justify-between gap-2 px-1.5">
              <span className="text-[11px] font-medium text-grayscale-9">
                {t("sidebar.darkMode")}
              </span>
              <ThemeToggle />
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(locale === "es" ? "en" : "es")}
              aria-label={t("sidebar.language")}
              title={`${t("sidebar.language")}: ${locale.toUpperCase()}`}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-grayscale-3/80 bg-grayscale-1 font-mono text-[10px] font-bold uppercase text-grayscale-11 transition-colors hover:bg-grayscale-2 dark:border-white/[0.11] dark:bg-[#161614] dark:hover:bg-white/[0.08]"
            >
              {locale.toUpperCase()}
            </button>
            <ThemeToggle />
          </div>
        )}

        {!colapsado ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-grayscale-3/80 bg-grayscale-1 p-2 dark:border-white/[0.11] dark:bg-[#161614]">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-grayscale-3 text-[11px] font-semibold text-grayscale-12 ring-1 ring-black/10 dark:bg-white/[0.10] dark:ring-white/15">
                {initials}
              </span>
              <div className="flex min-w-0 flex-col leading-none">
                <span className="truncate text-[12.5px] font-semibold text-grayscale-12">
                  {displayName}
                </span>
                <span className="mt-1 truncate text-[10.5px] text-grayscale-9">
                  {userEmail || userRole}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="group flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border border-transparent px-3 py-1.5 text-[13px] text-red-9 outline-none transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-red-2/40 hover:text-red-11 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-grayscale-7/40 dark:hover:bg-red-9/15"
            >
              <SignOutIcon
                size={15}
                weight="bold"
                className="shrink-0 transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:scale-[1.06]"
              />
              <span className="truncate">{t("sidebar.logout")}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span
              title={userEmail ? `${displayName} (${userEmail})` : displayName}
              className="flex size-9 items-center justify-center rounded-xl border border-grayscale-3/80 bg-grayscale-1 text-[11px] font-semibold text-grayscale-12 dark:border-white/[0.11] dark:bg-[#161614]"
            >
              {initials}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t("sidebar.logout")}
              title={t("sidebar.logout")}
              className="flex size-9 cursor-pointer items-center justify-center rounded-[10px] text-red-9 transition-colors hover:bg-red-2/40 hover:text-red-11 dark:hover:bg-red-9/15"
            >
              <SignOutIcon size={16} weight="bold" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface SidebarProps {
  userRole?: string;
  userEmail?: string;
  abierto?: boolean;
  onToggle?: () => void;
}

export default function Sidebar({
  userRole,
  userEmail,
  abierto = true,
  onToggle,
}: SidebarProps) {
  return (
    <aside
      className={cn(
        "desktop-sidebar fixed left-0 top-0 z-40 hidden h-full shrink-0 flex-col bg-[#ECEBE7] transition-[width,padding] duration-250 ease-[var(--ease-out-soft)] xl:flex dark:bg-[#090908]",
        abierto ? "w-64 p-4 2xl:w-72" : "w-[68px] px-2.5 py-4",
      )}
    >
      <SidebarNavContent
        userRole={userRole}
        userEmail={userEmail}
        onToggle={onToggle}
        colapsado={!abierto}
      />
    </aside>
  );
}

export { SidebarNavContent };
