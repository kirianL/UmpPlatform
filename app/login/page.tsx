"use client";

import { SpinnerIcon } from "@phosphor-icons/react/dist/ssr";
import { useState } from "react";
import Logo from "@/components/Logo";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Error al iniciar sesión");
      }

      window.location.href = data.redirect || "/";
    } catch (err: any) {
      setError(err.message || "Credenciales incorrectas");
      setLoading(false);
    }
  };

  return (
    <div className="app-canvas relative flex min-h-dvh w-full flex-col justify-between overflow-hidden px-5 py-4 text-grayscale-12 sm:px-8 sm:py-8">
      {/* Auroras ambientales arriba y abajo */}
      <div
        aria-hidden
        className="aurora-wrapper pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="aurora-top" />
        <div className="aurora-bottom" />
      </div>

      {/* Barra superior minimalista */}
      <header className="relative z-10 mx-auto flex w-full max-w-[400px] items-center justify-center">
        <div className="flex items-center gap-1.5">
          <Logo className="h-5 w-auto" />
          <span className="text-grayscale-6 text-xs select-none">|</span>
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-grayscale-12">
            Platform
          </span>
        </div>
      </header>

      {/* Bloque central abierto */}
      <main className="login-enter relative z-10 mx-auto my-auto w-full max-w-[400px] py-4 sm:py-8">
        <div className="space-y-6">
          <div className="space-y-1.5 text-center">
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-grayscale-12 sm:text-[28px]">
              Inicia sesión en tu cuenta
            </h1>
            <p className="text-[13px] leading-relaxed text-grayscale-9">
              Introduce tus credenciales para acceder al sistema
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="shake rounded-xl border border-red-500/20 bg-red-500/10 px-3.5 py-2.5 text-[12.5px] text-red-600 dark:text-red-400"
            >
              {error}
            </div>
          )}

          {/* Formulario abierto directamente sobre el lienzo */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-[12px] font-medium text-grayscale-11"
              >
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                required
                disabled={loading}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Correo electrónico"
                autoComplete="email"
                autoCapitalize="none"
                className="campo w-full px-3.5 py-2.5 text-[16px] shadow-[0_1px_2px_rgba(28,22,16,0.03)] sm:text-[13.5px]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-[12px] font-medium text-grayscale-11"
              >
                Contraseña
              </label>
              <input
                id="login-password"
                type="password"
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                autoComplete="current-password"
                className="campo w-full px-3.5 py-2.5 text-[16px] shadow-[0_1px_2px_rgba(28,22,16,0.03)] sm:text-[13.5px]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !username || !password}
              className="group mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-grayscale-4 bg-grayscale-1 px-4 py-2.5 text-[13.5px] font-medium text-grayscale-12 shadow-[0_1px_2px_rgba(28,22,16,0.05)] transition-[background-color,border-color,transform] duration-150 ease-out hover:border-grayscale-5 hover:bg-grayscale-2 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-55 dark:border-grayscale-4 dark:bg-grayscale-2 dark:hover:bg-grayscale-3"
            >
              {loading ? (
                <>
                  <SpinnerIcon size={14} className="animate-spin" />
                  Verificando...
                </>
              ) : (
                "Continuar"
              )}
            </button>
          </form>
        </div>
      </main>

      {/* Espaciador simétrico inferior */}
      <div aria-hidden className="h-4" />
    </div>
  );
}
