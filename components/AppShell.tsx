"use client";

import {
  CaretRightIcon,
  SidebarSimpleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import MobileHeader from "@/components/MobileHeader";
import { NotificationsProvider } from "@/components/NotificationBell";
import Sidebar, { NAV_ITEMS } from "@/components/Sidebar";
import { cn } from "@/helpers/classname-helper";

interface AppShellProps {
  children: ReactNode;
  userRole?: string;
  userEmail?: string;
}

const EXTRA_ROUTE_LABELS: Record<string, string> = {
  "/brainstorm": "Brainstorm",
  "/analytics": "Analytics",
  "/crm": "CRM",
};

function getRouteLabel(pathname: string, t: (path: string) => string): string {
  if (pathname === "/") {
    const translated = t("navigation.dashboard");
    return translated !== "navigation.dashboard" ? translated : "Dashboard";
  }

  for (const item of NAV_ITEMS) {
    if (item.href === "/") continue;
    if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
      const translated = t(`navigation.${item.key}`);
      return translated !== `navigation.${item.key}` ? translated : item.label;
    }
  }

  for (const [prefix, label] of Object.entries(EXTRA_ROUTE_LABELS)) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return label;
    }
  }

  return "Platform";
}

export function AppShell({ children, userRole, userEmail }: AppShellProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const skipScrollResetRef = useRef(false);

  // El scroll real vive en el contenedor interno (xl), no en la ventana:
  // Next no lo reinicia solo. Al navegar a otra pagina se vuelve arriba;
  // con atras/adelante se conserva la posicion previa.
  useEffect(() => {
    const onPopState = () => {
      skipScrollResetRef.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (skipScrollResetRef.current) {
      skipScrollResetRef.current = false;
      return;
    }
    scrollerRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        const target = event.target as HTMLElement | null;
        if (target?.isContentEditable) {
          return;
        }
        event.preventDefault();
        setSidebarOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const currentRouteLabel = getRouteLabel(pathname, t);

  return (
    <NotificationsProvider>
      <div className="root flex min-h-dvh w-full bg-white text-grayscale-12 xl:h-dvh xl:overflow-hidden xl:bg-[#ECEBE7] dark:bg-[#181817] dark:xl:bg-[#111110]">
        <Sidebar
          userRole={userRole}
          userEmail={userEmail}
          abierto={sidebarOpen}
          onToggle={() => setSidebarOpen((prev) => !prev)}
        />
        <MobileHeader userRole={userRole} userEmail={userEmail} />

        <main
          className={cn(
            "flex min-h-dvh w-full flex-1 flex-col pt-[calc(3.5rem+env(safe-area-inset-top))] transition-[padding-left] duration-250 ease-[var(--ease-out-soft)] xl:h-dvh xl:min-h-0 xl:overflow-hidden xl:pt-0",
            sidebarOpen ? "xl:pl-64 2xl:pl-72" : "xl:pl-[68px]",
          )}
        >
          <div className="hidden h-12 shrink-0 items-center gap-2 px-5 text-[12px] text-grayscale-9 xl:flex">
            {!sidebarOpen ? (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expandir barra lateral"
                title="Expandir barra lateral (Ctrl+B)"
                className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-grayscale-10 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-black/[0.06] hover:text-grayscale-12 active:scale-[0.94] dark:hover:bg-white/[0.08]"
              >
                <SidebarSimpleIcon size={16} />
              </button>
            ) : null}

            <div className="flex items-center gap-1.5">
              <span className="font-medium text-grayscale-10">Platform</span>
              <CaretRightIcon size={11} className="text-grayscale-7" />
              <span className="font-medium text-grayscale-12">
                {currentRouteLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col bg-white xl:min-h-0 xl:overflow-hidden xl:rounded-tl-[20px] xl:border-l xl:border-t xl:border-[#DAD8D2] dark:bg-[#181817] dark:xl:border-white/[0.1]">
            <div
              ref={scrollerRef}
              className="no-scrollbar flex flex-1 flex-col overscroll-y-contain xl:overflow-y-auto"
            >
              <div className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col px-4 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-4 md:px-8 md:pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:pt-8 xl:px-10 xl:py-8 2xl:px-12 2xl:py-10">
                {children}
              </div>
            </div>
          </div>
        </main>
      </div>
    </NotificationsProvider>
  );
}
