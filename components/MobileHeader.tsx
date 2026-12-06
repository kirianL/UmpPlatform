"use client";

import { Dialog } from "@base-ui/react/dialog";
import { ListIcon, XIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import Logo from "@/components/Logo";
import NotificationBell from "@/components/NotificationBell";
import { getDefaultHomeHref, SidebarNavContent } from "@/components/Sidebar";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function MobileHeader({
  userRole: propUserRole,
  userEmail: propUserEmail,
}: {
  userRole?: string;
  userEmail?: string;
}) {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const auth = useAuth();
  const userRole = auth?.userRole || propUserRole || "produccion";
  const userEmail = auth?.userEmail || propUserEmail || "";
  const homeHref = getDefaultHomeHref(userRole, userEmail);

  return (
    <Dialog.Root open={open} onOpenChange={(nextOpen) => setOpen(nextOpen)}>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 border-b border-grayscale-3/70 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md xl:hidden dark:border-white/[0.09] dark:bg-[#131312]/95">
        <div className="pointer-events-auto relative mx-auto flex h-14 w-full items-center justify-between px-4">
          <Dialog.Trigger
            aria-label="Abrir navegacion"
            title="Abrir navegacion"
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-grayscale-3/80 bg-grayscale-1 text-grayscale-11 transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-2 active:scale-[0.95] dark:border-white/[0.12] dark:bg-[#191917] dark:hover:bg-[#222220]"
          >
            <ListIcon size={18} weight="bold" />
          </Dialog.Trigger>

          <Link
            href={homeHref}
            className="flex items-center gap-1.5 text-grayscale-12"
          >
            <Logo className="h-4.5 w-auto" />
            <span className="select-none text-xs text-grayscale-6 dark:text-grayscale-5">
              |
            </span>
            <span className="text-[13px] font-semibold tracking-[-0.01em] text-grayscale-12">
              Platform
            </span>
          </Link>

          <div className="flex items-center gap-2 text-grayscale-10">
            <NotificationBell align="right" />
            <ThemeToggle size={16} />
          </div>
        </div>
      </header>

      <Dialog.Portal keepMounted>
        <Dialog.Backdrop className="drawer-backdrop fixed inset-0 z-50 bg-black/45 xl:hidden" />
        <Dialog.Popup
          initialFocus={closeButtonRef}
          className="drawer-panel fixed inset-y-0 left-0 z-50 flex h-dvh w-72 max-w-[calc(100vw-2rem)] flex-col overflow-y-auto overscroll-contain border-r border-grayscale-3 bg-grayscale-1 p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl outline-none xl:hidden dark:border-white/[0.1] dark:bg-[#0e0e0d]"
        >
          <div className="mb-4 flex shrink-0 items-center justify-between border-b border-grayscale-3/80 pb-3 dark:border-white/[0.08]">
            <Dialog.Title className="sr-only">Navegacion</Dialog.Title>
            <div className="flex items-center gap-1.5 text-grayscale-12">
              <Logo className="h-4.5 w-auto" />
              <span className="select-none text-xs text-grayscale-6 dark:text-grayscale-5">
                |
              </span>
              <span className="text-[13px] font-semibold tracking-[-0.01em] text-grayscale-12">
                Platform
              </span>
            </div>
            <Dialog.Close
              ref={closeButtonRef}
              aria-label="Cerrar navegacion"
              title="Cerrar navegacion"
              className="flex size-9 cursor-pointer items-center justify-center rounded-lg border border-grayscale-3 bg-grayscale-1 text-grayscale-11 transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-2 active:scale-[0.95] dark:bg-grayscale-3"
            >
              <XIcon size={15} weight="bold" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1">
            <SidebarNavContent
              onNavigate={() => setOpen(false)}
              hideLogo
              prefetchLinks={false}
              userRole={userRole}
              userEmail={userEmail}
            />
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
