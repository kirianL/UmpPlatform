import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { headers } from "next/headers";
import { ViewTransition } from "react";
import "slot-text/style.css";
import "../styles/globals.css";
import { AppShell } from "@/components/AppShell";
import { AuthProvider } from "@/components/AuthProvider";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import PwaRegister from "@/components/PwaRegister";
import { SkulletSetup } from "@/components/SkulletSetup";
import { ThemeProvider } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#171717" },
  ],
};

export const metadata: Metadata = {
  title: "UmpPlatform",
  description:
    "Plataforma de gestión para productora audiovisual — personal, finanzas, clientes, inventario y calendario.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "UmpPlatform",
  },
  icons: {
    icon: [
      { url: "/ICO-UMP/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/ICO-UMP/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/ICO-UMP/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      {
        url: "/ICO-UMP/favicon-128x128.png",
        sizes: "128x128",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/ICO-UMP/favicon-180x180.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";
  const userRole = headersList.get("x-user-role") || "produccion";
  const userEmail = headersList.get("x-user-email") || "";
  const allowedRoutesHeader = headersList.get("x-allowed-routes");
  let initialAllowedRoutes: string[] | undefined;
  if (allowedRoutesHeader) {
    try {
      const parsed = JSON.parse(allowedRoutesHeader);
      if (Array.isArray(parsed)) {
        initialAllowedRoutes = parsed;
      }
    } catch {
      // ignore invalid header JSON
    }
  }
  const isPublicPage =
    pathname === "/login" ||
    pathname.includes("/public") ||
    pathname.startsWith("/aliados/verificar") ||
    pathname.startsWith("/v/");

  return (
    <html
      lang="es"
      className={cn(
        "h-full",
        "antialiased",
        inter.variable,
        jetbrainsMono.variable,
        "font-sans",
      )}
      suppressHydrationWarning
    >
      <body className="app-canvas min-h-full text-grayscale-12">
        <ThemeProvider>
          <LanguageProvider>
            <PwaRegister />
            <ConvexClientProvider>
              <AuthProvider
                userRole={userRole}
                userEmail={userEmail}
                initialAllowedRoutes={initialAllowedRoutes}
              >
                <SkulletSetup>
                  {isPublicPage ? (
                    children
                  ) : (
                    <AppShell userRole={userRole} userEmail={userEmail}>
                      <ViewTransition enter="page-enter" exit="page-exit">
                        {children}
                      </ViewTransition>
                    </AppShell>
                  )}
                </SkulletSetup>
              </AuthProvider>
            </ConvexClientProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
