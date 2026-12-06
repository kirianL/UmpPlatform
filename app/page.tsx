"use client";

import {
  AddressBookIcon,
  ArrowRightIcon,
  CalendarDotsIcon,
  CheckSquareOffsetIcon,
  CurrencyDollarIcon,
  FilmSlateIcon,
  HandshakeIcon,
  NotePencilIcon,
  TrendUpIcon,
  UsersIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import Badge from "@/components/public/Badge";
import PageContainer from "@/components/public/PageContainer";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/convex/_generated/api";
import { EVENT_TYPE_LABELS } from "@/lib/mock-data";

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatDate(iso: string): string {
  return new Date(iso + "T00:00:00").toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
  });
}

export default function DashboardPage() {
  const employees = useQuery(api.employees.get) ?? [];
  const transactions = useQuery(api.transactions.get) ?? [];
  const equipment = useQuery(api.equipment.get) ?? [];
  const events = useQuery(api.events.get) ?? [];
  const seed = useMutation(api.seed.run);

  const activeEmployees = employees.filter((e) => e.status === "active").length;

  const totalIncome = transactions
    .filter(
      (t) =>
        t.type === "income" &&
        t.status !== "cancelled" &&
        t.source !== "client_receivable" &&
        !(t.source === "client_payment" && t.status === "pending"),
    )
    .reduce((s, t) => s + t.amount, 0);

  const totalExpenses = transactions
    .filter((t) => t.type === "expense" && t.status !== "cancelled")
    .reduce((s, t) => s + t.amount, 0);

  const availableEquipment = equipment.filter(
    (e) => e.status === "available",
  ).length;

  const recentTransactions = [...transactions]
    .filter(
      (t) =>
        t.source !== "client_receivable" &&
        !(t.source === "client_payment" && t.status === "pending"),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const upcomingEvents = events
    .filter((e) => e.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  return (
    <PageContainer>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Panel general"
          titulo="Dashboard"
          descripcion="Resumen general de UmpPlatform"
        />

        {/* Accesos rápidos */}
        <section className="stagger grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {[
            { href: "/aliados", label: "Aliados", Icon: HandshakeIcon },
            { href: "/tareas", label: "Tareas", Icon: CheckSquareOffsetIcon },
            { href: "/notas", label: "Notas", Icon: NotePencilIcon },
            { href: "/personal", label: "Personal", Icon: UsersIcon },
            { href: "/finanzas", label: "Finanzas", Icon: CurrencyDollarIcon },
            { href: "/clientes", label: "Clientes", Icon: AddressBookIcon },
            { href: "/inventario", label: "Inventario", Icon: FilmSlateIcon },
            {
              href: "/calendario",
              label: "Calendario",
              Icon: CalendarDotsIcon,
            },
          ].map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="card card-hover group flex items-center gap-2.5 px-3 py-2.5"
            >
              <span className="icon-tile size-8 shrink-0 transition-colors group-hover:bg-grayscale-3">
                <Icon size={16} weight="duotone" />
              </span>
              <span className="truncate font-mono text-[11.5px] font-medium uppercase tracking-[0.04em] text-grayscale-11 transition-colors group-hover:text-grayscale-12">
                {label}
              </span>
            </Link>
          ))}
        </section>

        {/* Métricas clave */}
        <section className="stagger grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          <MetricCard
            label="Personal Activo"
            valor={activeEmployees}
            detalle={`${employees.length} total`}
            dot="bg-grayscale-8"
            icon={UsersIcon}
            delay={0}
          />
          <MetricCard
            label="Ingresos"
            valor={totalIncome}
            unidad="CRC"
            detalle="Este periodo"
            dot="bg-blue-8"
            tono="blue"
            icon={TrendUpIcon}
            delay={1}
          />
          <MetricCard
            label="Egresos"
            valor={totalExpenses}
            unidad="CRC"
            detalle="Gastos totales"
            dot="bg-amber-8"
            tono="amber"
            icon={CurrencyDollarIcon}
            delay={2}
          />
          <MetricCard
            label="Equipo Disponible"
            valor={availableEquipment}
            unidad={`/ ${equipment.length}`}
            detalle="Unidades"
            dot="bg-grayscale-8"
            icon={FilmSlateIcon}
            delay={3}
          />
        </section>

        {/* Cuerpo asimétrico: actividad + agenda */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1.1fr)]">
          {/* Movimientos recientes */}
          <section className="flex min-w-0 flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="section-label font-mono uppercase tracking-[0.06em]">
                Movimientos Recientes
              </h2>
              <Link
                href="/finanzas"
                className="group inline-flex items-center gap-1 font-mono text-[11.5px] font-medium text-grayscale-10 transition-colors hover:text-grayscale-12"
              >
                <span>Ver todo</span>
                <ArrowRightIcon
                  size={11}
                  className="transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5"
                />
              </Link>
            </div>
            <div className="card-shell">
              <div className="card-panel flex min-h-[100px] flex-col divide-y divide-grayscale-3/70">
                {recentTransactions.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-grayscale-2/60"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="text-sm text-grayscale-11 whitespace-normal wrap-break-word">
                        {t.concept}
                      </p>
                      <p className="text-xs text-grayscale-9">
                        {formatDate(t.date)}
                      </p>
                    </div>
                    <span
                      className={`ml-3 whitespace-nowrap font-mono text-sm font-medium ${
                        t.type === "income" ? "text-green-11" : "text-red-11"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatCurrency(t.amount)}
                    </span>
                  </div>
                ))}
                {recentTransactions.length === 0 && (
                  <div className="p-8 text-center text-xs font-mono uppercase text-grayscale-8">
                    Sin movimientos
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Próximos eventos */}
          <aside className="flex min-w-0 flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="section-label font-mono uppercase tracking-[0.06em]">
                Próximos Eventos
              </h2>
              <Link
                href="/calendario"
                className="group inline-flex items-center gap-1 font-mono text-[11.5px] font-medium text-grayscale-10 transition-colors hover:text-grayscale-12"
              >
                <span>Ver todo</span>
                <ArrowRightIcon
                  size={11}
                  className="transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover:translate-x-0.5"
                />
              </Link>
            </div>
            <div className="card-shell">
              <div className="card-panel flex min-h-[100px] flex-col divide-y divide-grayscale-3/70">
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev._id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-grayscale-2/60"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <p className="truncate text-sm text-grayscale-11">
                        {ev.title}
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-grayscale-9">
                          {formatDate(ev.date)} / {ev.time}
                        </p>
                      </div>
                    </div>
                    <Badge variant="accent">
                      {EVENT_TYPE_LABELS[ev.type] || ev.type}
                    </Badge>
                  </div>
                ))}
                {upcomingEvents.length === 0 && (
                  <div className="p-8 text-center text-xs font-mono uppercase text-grayscale-8">
                    Sin eventos próximos
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </PageContainer>
  );
}
