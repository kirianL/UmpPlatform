"use client";

import { useEffect, useState } from "react";

const RELATIVO = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/** "10 nov, 19:28" */
function fechaCorta(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "10 de noviembre de 2026, 19:28" */
function fechaCompleta(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** "hace 3 h", "ayer", o fecha corta cuando supera la semana. */
function tiempoRelativo(iso: string): string {
  const diferencia = Date.parse(iso) - Date.now();
  const absoluta = Math.abs(diferencia);

  if (absoluta < MINUTO) return "ahora";
  if (absoluta < HORA) {
    return RELATIVO.format(Math.round(diferencia / MINUTO), "minute");
  }
  if (absoluta < DIA) {
    return RELATIVO.format(Math.round(diferencia / HORA), "hour");
  }
  if (absoluta < 7 * DIA) {
    return RELATIVO.format(Math.round(diferencia / DIA), "day");
  }

  return fechaCorta(iso);
}

/**
 * En el servidor muestra la fecha corta; tras hidratar cambia al tiempo
 * relativo. Evita desajustes de hidratación porque el primer render
 * del cliente es idéntico al del servidor.
 */
export function TiempoRelativo({
  fecha,
  className,
  completo = false,
}: {
  fecha: string;
  className?: string;
  completo?: boolean;
}) {
  const [texto, setTexto] = useState(() => fechaCorta(fecha));

  useEffect(() => {
    setTexto(tiempoRelativo(fecha));
  }, [fecha]);

  return (
    <time
      dateTime={fecha}
      title={completo ? fechaCompleta(fecha) : fechaCorta(fecha)}
      className={className}
      suppressHydrationWarning
    >
      {texto}
    </time>
  );
}
