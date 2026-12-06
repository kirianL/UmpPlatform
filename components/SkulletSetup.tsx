"use client";

import type { ReactNode } from "react";
import type { RevealSpec } from "skullet";
import { SkulletProvider } from "skullet/react";

/**
 * Configuracion global de Skullet optimizada para escritorio y moviles:
 * - Revelado `together` acelerado por GPU (opacidad en compositor, 150ms, hold: 0)
 *   evitando el repintado frame-a-frame de `mask-image` que penaliza GPUs moviles.
 * - `speed: "fast"` y `animation: "shimmer"` mantienen todos los huesos de la
 *   pagina sincronizados en una unica onda continua y fluida.
 */
const NATIVE_FAST_REVEAL: RevealSpec = {
  hold: 0,
  choose: () => ({
    kind: "together",
    delay: 0,
    duration: 150,
  }),
};

export function SkulletSetup({ children }: { children: ReactNode }) {
  return (
    <SkulletProvider
      reveal={NATIVE_FAST_REVEAL}
      theme={{
        animation: "shimmer",
        speed: "fast",
        radius: "0.375rem",
      }}
    >
      {children}
    </SkulletProvider>
  );
}
