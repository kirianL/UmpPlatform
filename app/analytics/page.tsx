"use client";

import {
  ClockIcon,
  EyeIcon,
  FacebookLogo,
  InstagramLogo,
  ShareNetworkIcon,
  TiktokLogo,
  TrendUpIcon,
  YoutubeLogo,
} from "@phosphor-icons/react/dist/ssr";
import { useMutation, useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { Area, AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import Badge from "@/components/public/Badge";
import Button from "@/components/public/Button";
import ConfirmModal from "@/components/public/ConfirmModal";
import PageContainer from "@/components/public/PageContainer";
import StatCard from "@/components/public/StatCard";
import { MetricCard } from "@/components/ui/MetricCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SlotNumber } from "@/components/ui/SlotNumber";
import { api } from "@/convex/_generated/api";

// ---------------------------------------------------------------------------
// Mock Data
// ---------------------------------------------------------------------------

const MOCK_PLATFORM_STATS = {
  all: {
    followers: 325300,
    followersGrowth: "+9.1%",
    views: 1485000,
    viewsGrowth: "+26.8%",
    engagement: "8.2%",
    engagementGrowth: "+1.5%",
    shares: 61400,
    sharesGrowth: "+17.2%",
    watchTime: "52,400 h",
    avgRetention: "58.4%",
    insights: [
      {
        title: "Crecimiento Multiplataforma Sólido",
        description:
          "El alcance consolidado ha subido un 26.8%. Prioriza contenido cruzado (Cross-posting) entre TikTok e Instagram.",
        type: "info" as const,
      },
      {
        title: "Optimización del Gancho Inicial",
        description:
          "La retención de video decae rápido en los primeros 10s. Comienza tus videos directamente con la acción principal.",
        type: "warning" as const,
      },
      {
        title: "Llamado a la Acción (CTA)",
        description:
          "El engagement creció un 1.5%. Agrega un recordatorio interactivo para suscribirse a la mitad de tus videos largos.",
        type: "tip" as const,
      },
    ],
  },
  youtube: {
    followers: 120000,
    followersGrowth: "+6.1%",
    views: 450000,
    viewsGrowth: "+18.5%",
    engagement: "9.2%",
    engagementGrowth: "+0.8%",
    shares: 12500,
    sharesGrowth: "+10.2%",
    watchTime: "31,200 h",
    avgRetention: "64.2%",
    insights: [
      {
        title: "Optimización de Retención Temprana",
        description:
          "Tus videos promedian una retención del 64.2%. Considera acortar la introducción a menos de 10 segundos.",
        type: "warning" as const,
      },
      {
        title: "Oportunidad de Audiencia",
        description:
          "Tus principales vistas provienen de Costa Rica. Incentiva la interacción preguntando sobre temas de interés regional.",
        type: "tip" as const,
      },
      {
        title: "Fidelización del Público",
        description:
          "El grupo de edad de 25-34 años representa el 45% de tu audiencia. Ajusta el ritmo y duración de tus videos.",
        type: "info" as const,
      },
    ],
  },
  instagram: {
    followers: 85000,
    followersGrowth: "+12.4%",
    views: 380000,
    viewsGrowth: "+35.1%",
    engagement: "6.8%",
    engagementGrowth: "+2.1%",
    shares: 18400,
    sharesGrowth: "+22.5%",
    watchTime: "8,500 h",
    avgRetention: "48.5%",
    insights: [
      {
        title: "Potencial de Compartidos en Reels",
        description:
          "Los compartidos subieron un 22.5%. Publica Reels cortos de tipo tutorial con plantillas para incentivar el guardado.",
        type: "tip" as const,
      },
      {
        title: "Retención de Stories Baja",
        description:
          "El abandono de historias ocurre tras la segunda diapositiva. Usa encuestas o stickers interactivos en la primera.",
        type: "warning" as const,
      },
    ],
  },
  tiktok: {
    followers: 40300,
    followersGrowth: "+22.8%",
    views: 375000,
    viewsGrowth: "+45.2%",
    engagement: "14.2%",
    engagementGrowth: "+4.5%",
    shares: 18000,
    sharesGrowth: "+38.4%",
    watchTime: "6,200 h",
    avgRetention: "42.1%",
    insights: [
      {
        title: "Crecimiento Viral Acelerado",
        description:
          "El volumen de visualizaciones creció un 45.2%. Mantén la frecuencia de subida de 3 a 5 publicaciones por semana.",
        type: "info" as const,
      },
      {
        title: "Abandono de Pantalla Crítico",
        description:
          "La retención de video decae un 50% al segundo 3. Elige portadas con títulos más llamativos o textos de impacto inicial.",
        type: "warning" as const,
      },
    ],
  },
  facebook: {
    followers: 80000,
    followersGrowth: "+5.3%",
    views: 280000,
    viewsGrowth: "+14.8%",
    engagement: "5.4%",
    engagementGrowth: "+0.5%",
    shares: 12500,
    sharesGrowth: "+12.1%",
    watchTime: "6,500 h",
    avgRetention: "51.8%",
    insights: [
      {
        title: "Frecuencia de Publicación Recomendada",
        description:
          "Publicar en horarios de la tarde (2 PM - 5 PM) aumenta el engagement en un 12%. Configura un planificador.",
        type: "tip" as const,
      },
      {
        title: "Alcance Orgánico Estable",
        description:
          "Las vistas mensuales subieron un 14.8%. Responde a los comentarios más populares para subir la interacción.",
        type: "info" as const,
      },
    ],
  },
};

const MOCK_TOP_CONTENT = [
  {
    id: "1",
    title: "Detrás de Cámaras: Serie 'Horizontes' — Ep. 5",
    platform: "youtube",
    views: 185000,
    likes: 15400,
    watchTime: "12,400 h",
    retention: "64.2%",
    duration: "14:20",
    date: "Hace 5 días",
  },
  {
    id: "2",
    title: "Teaser Oficial — Comercial Lumina Brands",
    platform: "instagram",
    views: 112000,
    likes: 22400,
    watchTime: "930 h",
    retention: "48.5%",
    duration: "0:30",
    date: "Hace 2 días",
  },
  {
    id: "3",
    title: "Bloopers y Risas en el Set Exterior",
    platform: "tiktok",
    views: 295000,
    likes: 45000,
    watchTime: "2,450 h",
    retention: "42.1%",
    duration: "0:45",
    date: "Hace 1 día",
  },
  {
    id: "4",
    title: "Trailer Oficial: Documental 'Raíces'",
    platform: "youtube",
    views: 75000,
    likes: 8200,
    watchTime: "3,120 h",
    retention: "59.8%",
    duration: "2:30",
    date: "Hace 1 semana",
  },
  {
    id: "5",
    title: "Cómo iluminamos con el Aputure 600d Pro",
    platform: "tiktok",
    views: 145000,
    likes: 18900,
    watchTime: "1,180 h",
    retention: "45.3%",
    duration: "0:58",
    date: "Hace 4 días",
  },
  {
    id: "6",
    title: "Retrato en Locación — Sony FX6 Cinematography",
    platform: "instagram",
    views: 92000,
    likes: 14100,
    watchTime: "760 h",
    retention: "50.1%",
    duration: "1:00",
    date: "Hace 3 días",
  },
  {
    id: "7",
    title: "Anuncio de Producción: Nueva Temporada de 'Horizontes'",
    platform: "facebook",
    views: 125000,
    likes: 18200,
    watchTime: "3,100 h",
    retention: "51.8%",
    duration: "1:30",
    date: "Hace 6 días",
  },
  {
    id: "8",
    title: "Galería de Fotos: Rodaje en Parque Central",
    platform: "facebook",
    views: 65000,
    likes: 9400,
    watchTime: "540 h",
    retention: "55.4%",
    duration: "Fotos",
    date: "Hace 3 días",
  },
];

const MOCK_MONTHLY_VIEWS = [
  {
    month: "Ene",
    youtube: 280000,
    instagram: 190000,
    tiktok: 120000,
    facebook: 90000,
  },
  {
    month: "Feb",
    youtube: 310000,
    instagram: 220000,
    tiktok: 150000,
    facebook: 105000,
  },
  {
    month: "Mar",
    youtube: 390000,
    instagram: 280000,
    tiktok: 210000,
    facebook: 140000,
  },
  {
    month: "Abr",
    youtube: 350000,
    instagram: 270000,
    tiktok: 260000,
    facebook: 120000,
  },
  {
    month: "May",
    youtube: 420000,
    instagram: 310000,
    tiktok: 310000,
    facebook: 155000,
  },
  {
    month: "Jun",
    youtube: 450000,
    instagram: 380000,
    tiktok: 375000,
    facebook: 280000,
  },
];

const DEMOGRAPHICS = {
  age: [
    { label: "18-24 años", value: 35 },
    { label: "25-34 años", value: 42 },
    { label: "35-44 años", value: 15 },
    { label: "45+ años", value: 8 },
  ],
  location: [
    { label: "San José", value: 45 },
    { label: "Alajuela", value: 22 },
    { label: "Heredia", value: 18 },
    { label: "Cartago", value: 10 },
    { label: "Otras provincias", value: 5 },
  ],
  gender: [
    { label: "Femenino", value: 52, color: "bg-accent-9" },
    { label: "Masculino", value: 45, color: "bg-grayscale-10" },
    { label: "Otro", value: 3, color: "bg-grayscale-6" },
  ],
};

const MOCK_YOUTUBE_DEMOGRAPHICS = {
  age: [
    { label: "18-24 años", value: 28 },
    { label: "25-34 años", value: 45 },
    { label: "35-44 años", value: 18 },
    { label: "45+ años", value: 9 },
  ],
  location: [
    { label: "Costa Rica", value: 65 },
    { label: "México", value: 15 },
    { label: "Estados Unidos", value: 8 },
    { label: "España", value: 7 },
    { label: "Otros países", value: 5 },
  ],
  gender: [
    { label: "Femenino", value: 48, color: "bg-accent-9" },
    { label: "Masculino", value: 50, color: "bg-grayscale-10" },
    { label: "Otro", value: 2, color: "bg-grayscale-6" },
  ],
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

function parseNumericMetric(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  if (!cleaned) return null;
  const parsed = Number(cleaned[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

const PLATFORM_SEGMENTS = [
  { id: "all" as const, label: "Todos los canales" },
  { id: "youtube" as const, label: "YouTube", icon: YoutubeLogo },
  { id: "instagram" as const, label: "Instagram", icon: InstagramLogo },
  { id: "tiktok" as const, label: "TikTok", icon: TiktokLogo },
  { id: "facebook" as const, label: "Facebook", icon: FacebookLogo },
];

export default function AnalyticsPage() {
  const [platform, setPlatform] = useState<
    "all" | "youtube" | "instagram" | "tiktok" | "facebook"
  >("all");
  const [timeframe, setTimeframe] = useState("30");

  const dbStats = useQuery(api.analytics.getStats) ?? [];
  const dbTopContent = useQuery(api.analytics.getTopContent) ?? [];

  const stats = useMemo(() => {
    const found = dbStats.find((s) => s.platform === platform);
    return found || MOCK_PLATFORM_STATS[platform];
  }, [dbStats, platform]);

  const filteredContent = useMemo(() => {
    const contentList =
      dbTopContent.length > 0 ? dbTopContent : MOCK_TOP_CONTENT;
    return contentList.filter(
      (item) => platform === "all" || item.platform === platform,
    );
  }, [dbTopContent, platform]);

  const monthlyViewsToShow = useMemo(() => {
    const ytStats = dbStats.find((s) => s.platform === "youtube");
    if (ytStats?.monthlyViews && ytStats.monthlyViews.length > 0) {
      return MOCK_MONTHLY_VIEWS.map((m) => {
        const realMonth = ytStats.monthlyViews?.find(
          (rm) => rm.month.toLowerCase() === m.month.toLowerCase(),
        );
        return {
          ...m,
          youtube: realMonth ? realMonth.views : m.youtube,
        };
      });
    }
    return MOCK_MONTHLY_VIEWS;
  }, [dbStats]);

  const demographicsToShow = useMemo(() => {
    if (platform === "youtube") {
      const ytStats = dbStats.find((s) => s.platform === "youtube");
      if (ytStats?.demographics) {
        return {
          age:
            ytStats.demographics.age && ytStats.demographics.age.length > 0
              ? ytStats.demographics.age
              : MOCK_YOUTUBE_DEMOGRAPHICS.age,
          location:
            ytStats.demographics.location &&
            ytStats.demographics.location.length > 0
              ? ytStats.demographics.location
              : MOCK_YOUTUBE_DEMOGRAPHICS.location,
          gender:
            ytStats.demographics.gender &&
            ytStats.demographics.gender.length > 0
              ? ytStats.demographics.gender
              : MOCK_YOUTUBE_DEMOGRAPHICS.gender,
        };
      }
      return MOCK_YOUTUBE_DEMOGRAPHICS;
    }
    return DEMOGRAPHICS;
  }, [dbStats, platform]);

  const retentionPath = useMemo(() => {
    const ytStats = dbStats.find((s) => s.platform === "youtube");
    const hasRealData =
      platform === "youtube" &&
      ytStats?.retentionCurve &&
      ytStats.retentionCurve.length > 0;

    const points = hasRealData
      ? [...(ytStats.retentionCurve || [])].sort((a, b) => a.ratio - b.ratio)
      : [
          { ratio: 0.0, retention: 100 },
          { ratio: 0.1, retention: 70 },
          { ratio: 0.2, retention: 60 },
          { ratio: 0.3, retention: 54 },
          { ratio: 0.4, retention: 50 },
          { ratio: 0.5, retention: 47 },
          { ratio: 0.6, retention: 44 },
          { ratio: 0.7, retention: 41 },
          { ratio: 0.8, retention: 38 },
          { ratio: 0.9, retention: 35 },
          { ratio: 1.0, retention: 32 },
        ];

    const svgPoints = points.map((p) => {
      const x = p.ratio * 100;
      const y = 35 - (p.retention / 100) * 35;
      return `${x},${y}`;
    });

    return {
      line: `M ${svgPoints.join(" L ")}`,
      area: `M 0,35 L ${svgPoints.join(" L ")} L 100,35 Z`,
      points,
    };
  }, [dbStats, platform]);

  const chartData = useMemo(() => {
    return retentionPath.points.map((p) => {
      const date = new Date(2025, 0, Math.floor(p.ratio * 28) + 1);
      return {
        date,
        retention: p.retention,
      };
    });
  }, [retentionPath.points]);

  const [syncing, setSyncing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const saveStatsMutation = useMutation(api.analytics.saveStats);
  const saveTopContentMutation = useMutation(api.analytics.saveTopContent);

  const handleSyncYoutube = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/sync-youtube");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setErrorMessage(body.error || "Error al sincronizar con YouTube");
        return;
      }
      const data = await res.json();

      const currentStats: any[] = [...dbStats];
      const ytIndex = currentStats.findIndex((s) => s.platform === "youtube");
      const newYtStat = {
        platform: "youtube" as const,
        ...data.stats,
      };

      if (ytIndex >= 0) {
        currentStats[ytIndex] = newYtStat;
      } else {
        currentStats.push(newYtStat);
      }

      const allIndex = currentStats.findIndex((s) => s.platform === "all");
      const otherPlatforms = currentStats.filter(
        (s) => s.platform !== "all" && s.platform !== "youtube",
      );
      const totalFollowers =
        newYtStat.followers +
        otherPlatforms.reduce((sum: number, s: any) => sum + s.followers, 0);
      const totalViews =
        newYtStat.views +
        otherPlatforms.reduce((sum: number, s: any) => sum + s.views, 0);

      const newAllStat = {
        platform: "all" as const,
        followers: totalFollowers || 325300,
        followersGrowth: "+9.1%",
        views: totalViews || 1485000,
        viewsGrowth: "+26.8%",
        engagement: "8.2%",
        engagementGrowth: "+1.5%",
        shares: 61400,
        sharesGrowth: "+17.2%",
        watchTime: "52,400 h",
        avgRetention: "58.4%",
      };

      if (allIndex >= 0) {
        currentStats[allIndex] = newAllStat;
      } else {
        currentStats.push(newAllStat);
      }

      await saveStatsMutation({
        stats: currentStats.map(({ _id, _creationTime, ...rest }: any) => rest),
      });

      const otherContent = dbTopContent.filter((c) => c.platform !== "youtube");
      const newContent = [...otherContent, ...data.topContent];
      await saveTopContentMutation({
        content: newContent.map(({ _id, _creationTime, ...rest }: any) => rest),
      });
    } catch (err: any) {
      setErrorMessage("Error de conexión: " + err.message);
    } finally {
      setSyncing(false);
    }
  };

  const watchTimeNumeric = parseNumericMetric(stats.watchTime);
  const retentionNumeric = parseNumericMetric(stats.avgRetention);

  return (
    <PageContainer size="wide">
      <div className="space-y-6">
        {/* Header */}
        <PageHeader
          eyebrow="Analítica"
          titulo="Social Media Analytics"
          descripcion="Rendimiento y alcance del contenido audiovisual en redes sociales"
          acciones={
            <>
              {platform === "youtube" && (
                <>
                  {stats.watchTime === "Requiere OAuth" && (
                    <Button
                      variant="secondary"
                      href="/api/auth/youtube"
                      className="text-xs border-red-6/60 text-red-11 hover:bg-red-2/50"
                    >
                      Vincular YouTube (OAuth)
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    onClick={handleSyncYoutube}
                    disabled={syncing}
                    className="text-xs"
                  >
                    {syncing ? "Sincronizando..." : "Sincronizar YouTube"}
                  </Button>
                </>
              )}
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                aria-label="Periodo de analítica"
                className="campo h-9 cursor-pointer px-3 font-mono text-xs font-medium uppercase text-grayscale-11"
              >
                <option value="7">Últimos 7 días</option>
                <option value="30">Últimos 30 días</option>
                <option value="90">Últimos 90 días</option>
              </select>
            </>
          }
        />

        {/* Platform Tabs Filter */}
        <div className="flex items-center">
          <SegmentedControl
            ariaLabel="Filtrar por plataforma"
            items={PLATFORM_SEGMENTS}
            value={platform}
            onChange={setPlatform}
          />
        </div>

        {/* AI Insights Section */}
        {stats.insights && stats.insights.length > 0 && (
          <div className="card-shell animate-fade-in">
            <div className="card-panel flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between border-b border-[var(--card-divider)] pb-2.5">
                <h2 className="section-label flex items-center gap-2 font-mono uppercase tracking-[0.06em] text-grayscale-12">
                  AI Insights
                  <span className="font-mono text-[10px] font-normal lowercase tracking-normal text-grayscale-9">
                    (gemini assistant)
                  </span>
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {stats.insights.map(
                  (insight: {
                    title: string;
                    description: string;
                    type: string;
                  }) => {
                    const label =
                      insight.type === "warning"
                        ? "WARN"
                        : insight.type === "tip"
                          ? "TIP"
                          : "INFO";

                    const badgeVariant =
                      insight.type === "warning"
                        ? "red"
                        : insight.type === "tip"
                          ? "green"
                          : "accent";

                    return (
                      <div
                        key={`${insight.type}-${insight.title}`}
                        className="surface-soft flex flex-col gap-2 p-4 transition-colors duration-150 hover:border-grayscale-5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-mono text-xs font-semibold leading-snug text-grayscale-12">
                            {insight.title}
                          </span>
                          <Badge
                            variant={badgeVariant}
                            className="shrink-0 font-mono text-[9px] uppercase tracking-[0.06em]"
                          >
                            {label}
                          </Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-grayscale-10">
                          {insight.description}
                        </p>
                      </div>
                    );
                  },
                )}
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Seguidores Totales"
            valor={stats.followers}
            detalle={`${stats.followersGrowth} este mes`}
            dot="bg-blue-500"
            tono="blue"
            delay={0}
            icon={ShareNetworkIcon}
          />
          <MetricCard
            label="Reproducciones"
            valor={stats.views}
            detalle={`${stats.viewsGrowth} vs anterior`}
            dot="bg-emerald-600"
            tono="emerald"
            delay={1}
            icon={EyeIcon}
          />
          {watchTimeNumeric !== null ? (
            <MetricCard
              label="Tiempo Reproducción"
              valor={watchTimeNumeric}
              unidad="h"
              detalle="Horas de consumo"
              dot="bg-grayscale-9"
              tono="neutral"
              delay={2}
              icon={ClockIcon}
            />
          ) : (
            <StatCard
              label="Tiempo Reproducción"
              value={stats.watchTime}
              detail="Horas de consumo"
              icon={<ClockIcon size={13} weight="bold" />}
              index={2}
            />
          )}
          {retentionNumeric !== null ? (
            <MetricCard
              label="Retención Promedio"
              valor={retentionNumeric}
              decimals={1}
              unidad="%"
              total={100}
              detalle="Permanencia en video"
              dot="bg-amber-500"
              tono="amber"
              delay={3}
              icon={TrendUpIcon}
            />
          ) : (
            <StatCard
              label="Retención Promedio"
              value={stats.avgRetention}
              detail="Permanencia en video"
              icon={<TrendUpIcon size={13} weight="bold" />}
              index={3}
            />
          )}
        </div>

        {/* Multi-Section Graphics */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Chart performance comparisons */}
          <div className="card-shell lg:col-span-3 flex flex-col">
            <div className="card-panel flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="section-label font-mono uppercase tracking-[0.06em] text-grayscale-12">
                  Historial de Reproducciones Mensuales
                </h2>
                <span className="section-label font-mono uppercase tracking-[0.06em]">
                  Millones de Vistas
                </span>
              </div>

              {/* Custom CSS Bar Chart */}
              <div className="flex h-56 items-end justify-between gap-2 border-b border-[var(--card-divider)] pt-6 pb-2">
                {monthlyViewsToShow.map((data, mIdx) => {
                  const max = 500000;
                  const ytHeight = (data.youtube / max) * 100;
                  const igHeight = (data.instagram / max) * 100;
                  const tkHeight = (data.tiktok / max) * 100;
                  const fbHeight = (data.facebook / max) * 100;

                  return (
                    <div
                      key={data.month}
                      className="flex h-full flex-1 flex-col items-center justify-end"
                    >
                      <div className="flex h-full w-full max-w-[65px] items-end gap-0.5 px-0.5">
                        {/* YouTube Bar */}
                        <div
                          className="animate-grow-up group relative flex-1 cursor-pointer rounded-t bg-red-9/80 transition-colors hover:bg-red-9 dark:bg-red-9/60"
                          style={{
                            height: `${ytHeight}%`,
                            animationDelay: `${mIdx * 80}ms`,
                          }}
                        >
                          <span className="absolute -top-7 left-1/2 z-10 origin-bottom -translate-x-1/2 scale-95 opacity-0 whitespace-nowrap rounded-md bg-grayscale-12 px-1.5 py-0.5 font-mono text-[9px] text-grayscale-1 shadow transition-[transform,opacity] duration-150 ease-[var(--ease-out-soft)] group-hover:scale-100 group-hover:opacity-100">
                            YT: {(data.youtube / 1000).toFixed(0)}k
                          </span>
                        </div>
                        {/* Instagram Bar */}
                        <div
                          className="animate-grow-up group relative flex-1 cursor-pointer rounded-t bg-violet-9/80 transition-colors hover:bg-violet-9 dark:bg-violet-9/60"
                          style={{
                            height: `${igHeight}%`,
                            animationDelay: `${mIdx * 80 + 20}ms`,
                          }}
                        >
                          <span className="absolute -top-7 left-1/2 z-10 origin-bottom -translate-x-1/2 scale-95 opacity-0 whitespace-nowrap rounded-md bg-grayscale-12 px-1.5 py-0.5 font-mono text-[9px] text-grayscale-1 shadow transition-[transform,opacity] duration-150 ease-[var(--ease-out-soft)] group-hover:scale-100 group-hover:opacity-100">
                            IG: {(data.instagram / 1000).toFixed(0)}k
                          </span>
                        </div>
                        {/* TikTok Bar */}
                        <div
                          className="animate-grow-up group relative flex-1 cursor-pointer rounded-t bg-cyan-9/80 transition-colors hover:bg-cyan-9 dark:bg-cyan-9/60"
                          style={{
                            height: `${tkHeight}%`,
                            animationDelay: `${mIdx * 80 + 40}ms`,
                          }}
                        >
                          <span className="absolute -top-7 left-1/2 z-10 origin-bottom -translate-x-1/2 scale-95 opacity-0 whitespace-nowrap rounded-md bg-grayscale-12 px-1.5 py-0.5 font-mono text-[9px] text-grayscale-1 shadow transition-[transform,opacity] duration-150 ease-[var(--ease-out-soft)] group-hover:scale-100 group-hover:opacity-100">
                            TK: {(data.tiktok / 1000).toFixed(0)}k
                          </span>
                        </div>
                        {/* Facebook Bar */}
                        <div
                          className="animate-grow-up group relative flex-1 cursor-pointer rounded-t bg-blue-9/80 transition-colors hover:bg-blue-9 dark:bg-blue-9/60"
                          style={{
                            height: `${fbHeight}%`,
                            animationDelay: `${mIdx * 80 + 60}ms`,
                          }}
                        >
                          <span className="absolute -top-7 left-1/2 z-10 origin-bottom -translate-x-1/2 scale-95 opacity-0 whitespace-nowrap rounded-md bg-grayscale-12 px-1.5 py-0.5 font-mono text-[9px] text-grayscale-1 shadow transition-[transform,opacity] duration-150 ease-[var(--ease-out-soft)] group-hover:scale-100 group-hover:opacity-100">
                            FB: {(data.facebook / 1000).toFixed(0)}k
                          </span>
                        </div>
                      </div>
                      <span className="mt-2 font-mono text-[10px] text-grayscale-9">
                        {data.month}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chart Legend */}
            <div className="flex flex-wrap items-center justify-center gap-4 px-5 py-2.5 sm:gap-6">
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-red-9" />
                <span className="font-mono text-[10px] text-grayscale-10">
                  YouTube
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-violet-9" />
                <span className="font-mono text-[10px] text-grayscale-10">
                  Instagram
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-cyan-9" />
                <span className="font-mono text-[10px] text-grayscale-10">
                  TikTok
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-blue-9" />
                <span className="font-mono text-[10px] text-grayscale-10">
                  Facebook
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Audience Retention & Demographics Section */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Audience Retention Chart (Bklit UI AreaChart) */}
          <div className="card-shell lg:col-span-2 flex flex-col">
            <div className="card-panel flex flex-1 flex-col gap-4 p-5">
              <div className="flex flex-col gap-1">
                <h2 className="section-label font-mono uppercase tracking-[0.06em] text-grayscale-12">
                  Curva de Retención de Video
                </h2>
                <p className="text-[11px] leading-tight text-grayscale-9">
                  Retención promedio a lo largo de la duración de reproducción
                  (video popular)
                </p>
              </div>

              {/* Bklit AreaChart */}
              <div className="relative flex min-h-[200px] w-full flex-1 flex-col items-center justify-center py-1">
                <AreaChart
                  data={chartData}
                  xDataKey="date"
                  aspectRatio="2.5 / 1"
                  className="w-full"
                >
                  <Grid
                    horizontal
                    stroke="var(--chart-grid)"
                    strokeDasharray="3,3"
                  />
                  <Area
                    dataKey="retention"
                    fill="#ef4444"
                    stroke="#ef4444"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                  <XAxis numTicks={5} />
                  <ChartTooltip
                    rows={(point) => [
                      {
                        label: "Retención",
                        value: `${Math.round(point.retention as number)}%`,
                        color: "#ef4444",
                      },
                    ]}
                  />
                </AreaChart>
              </div>
            </div>

            <div className="flex items-center justify-between px-5 py-2.5 text-xs">
              <span className="text-[11px] font-medium text-grayscale-10">
                Punto de Abandono Crítico
              </span>
              <span className="font-mono text-[11px] font-bold text-red-9">
                0:45 min (Intro)
              </span>
            </div>
          </div>

          {/* Demographics Panel */}
          <div className="card-shell lg:col-span-1 flex flex-col">
            <div className="card-panel flex flex-1 flex-col gap-5 p-5">
              <h2 className="section-label font-mono uppercase tracking-[0.06em] text-grayscale-12">
                Distribución Demográfica de la Audiencia
              </h2>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* Age groups */}
                <div className="flex flex-col gap-3">
                  <h3 className="section-label font-mono uppercase tracking-[0.06em]">
                    Grupos de Edad
                  </h3>
                  <div className="flex flex-col gap-2.5">
                    {demographicsToShow.age.map((item, idx) => (
                      <div key={item.label} className="flex flex-col gap-1">
                        <div className="flex justify-between text-xs text-grayscale-11">
                          <span>{item.label}</span>
                          <span className="num font-mono font-bold text-grayscale-12">
                            {item.value}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-grayscale-3 dark:bg-white/[0.08]">
                          <div
                            className="animate-slide-in-left h-full origin-left rounded-full bg-accent-9"
                            style={{
                              width: `${item.value}%`,
                              animationDelay: `${idx * 100}ms`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Location groups */}
                <div className="flex flex-col gap-3">
                  <h3 className="section-label font-mono uppercase tracking-[0.06em]">
                    Ubicaciones Principales{" "}
                    {platform === "youtube" ? "(Países)" : "(Costa Rica)"}
                  </h3>
                  <div className="flex flex-col gap-2.5">
                    {demographicsToShow.location.map((item, idx) => (
                      <div key={item.label} className="flex flex-col gap-1">
                        <div className="flex justify-between text-xs text-grayscale-11">
                          <span>{item.label}</span>
                          <span className="num font-mono font-bold text-grayscale-12">
                            {item.value}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-grayscale-3 dark:bg-white/[0.08]">
                          <div
                            className="animate-slide-in-left h-full origin-left rounded-full bg-green-9"
                            style={{
                              width: `${item.value}%`,
                              animationDelay: `${idx * 100}ms`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Gender distributions */}
              <div className="mt-1 border-t border-[var(--card-divider)] pt-4">
                <h3 className="section-label mb-3 font-mono uppercase tracking-[0.06em]">
                  Distribución por Género
                </h3>

                {/* Segmented bar chart */}
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-grayscale-3 dark:bg-white/[0.08]">
                  {demographicsToShow.gender.map((item, idx) => (
                    <div
                      key={item.label}
                      className={`animate-slide-in-left h-full origin-left ${item.color} first:rounded-l-full last:rounded-r-full`}
                      style={{
                        width: `${item.value}%`,
                        animationDelay: `${idx * 150}ms`,
                      }}
                      title={`${item.label}: ${item.value}%`}
                    />
                  ))}
                </div>

                {/* Legend with percentages */}
                <div className="mt-3 flex flex-wrap items-center gap-5">
                  {demographicsToShow.gender.map((item) => (
                    <div key={item.label} className="flex items-center gap-1.5">
                      <span className={`size-2 rounded-full ${item.color}`} />
                      <span className="text-xs text-grayscale-11">
                        {item.label}
                      </span>
                      <span className="num font-mono text-xs font-bold text-grayscale-12">
                        {item.value}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Performing Content Grid */}
        <div className="flex flex-col gap-3.5">
          <h2 className="section-label font-mono uppercase tracking-[0.06em]">
            Contenido con Mayor Rendimiento
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredContent.map((item: any) => {
              const Icon =
                item.platform === "youtube"
                  ? YoutubeLogo
                  : item.platform === "instagram"
                    ? InstagramLogo
                    : item.platform === "tiktok"
                      ? TiktokLogo
                      : FacebookLogo;

              const platformColor =
                item.platform === "youtube"
                  ? "text-red-9 bg-red-3 dark:bg-red-9/15"
                  : item.platform === "instagram"
                    ? "text-violet-9 bg-violet-3 dark:bg-violet-9/15"
                    : item.platform === "tiktok"
                      ? "text-cyan-9 bg-cyan-3 dark:bg-cyan-9/15"
                      : "text-blue-9 bg-blue-3 dark:bg-blue-9/15";

              return (
                <div
                  key={(item as any)._id || (item as any).id || item.title}
                  className="card-shell card-shell-hover group flex flex-col"
                >
                  <div className="card-panel flex flex-1 flex-col gap-3.5 px-5 py-4">
                    {/* Thumbnail / Portada Container */}
                    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-xl bg-grayscale-2 dark:bg-[#131312]">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-grayscale-2 to-grayscale-3 dark:from-[#1b1b1a] dark:to-[#242422]">
                          <Icon
                            size={32}
                            className={`opacity-40 ${item.platform === "youtube" ? "text-red-9" : item.platform === "instagram" ? "text-violet-9" : item.platform === "tiktok" ? "text-cyan-9" : "text-blue-9"}`}
                            weight={
                              item.platform === "youtube" ||
                              item.platform === "facebook"
                                ? "fill"
                                : "regular"
                            }
                          />
                        </div>
                      )}
                      {/* Duration Badge */}
                      {item.duration && (
                        <span className="absolute right-2 bottom-2 rounded-md bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-white">
                          {item.duration}
                        </span>
                      )}
                    </div>

                    {/* Header Row: Platform Icon and Date */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <div
                          className={`flex size-6 items-center justify-center rounded-md ${platformColor}`}
                        >
                          <Icon
                            size={14}
                            weight={
                              item.platform === "youtube" ||
                              item.platform === "facebook"
                                ? "fill"
                                : "regular"
                            }
                          />
                        </div>
                        <span className="section-label font-mono font-semibold uppercase tracking-[0.06em] text-grayscale-11">
                          {item.platform}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-grayscale-9">
                        {item.date}
                      </span>
                    </div>

                    {/* Title */}
                    <p className="min-h-[40px] line-clamp-2 text-sm font-semibold leading-snug text-grayscale-12">
                      {item.title}
                    </p>
                  </div>

                  {/* Metrics Footer Strip */}
                  <div className="grid grid-cols-3 gap-2 px-5 py-2.5">
                    <div className="flex flex-col gap-0.5">
                      <span className="section-label font-mono text-[9.5px] uppercase tracking-[0.06em]">
                        Vistas
                      </span>
                      <span className="num font-mono text-xs font-bold text-grayscale-12">
                        {item.views >= 1000000 ? (
                          `${(item.views / 1000000).toFixed(1)}M`
                        ) : item.views >= 1000 ? (
                          <SlotNumber
                            value={Math.round(item.views / 1000)}
                            suffix="k"
                            className="text-xs font-bold text-grayscale-12"
                          />
                        ) : (
                          <SlotNumber
                            value={item.views}
                            className="text-xs font-bold text-grayscale-12"
                          />
                        )}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="section-label font-mono text-[9.5px] uppercase tracking-[0.06em]">
                        Watch Time
                      </span>
                      <span className="num font-mono text-xs font-bold text-grayscale-12">
                        {item.watchTime}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="section-label font-mono text-[9.5px] uppercase tracking-[0.06em]">
                        Retención
                      </span>
                      <span className="num font-mono text-xs font-bold text-grayscale-12">
                        {item.retention}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={!!errorMessage}
        onOpenChange={(open) => !open && setErrorMessage(null)}
        title="Notificación"
        description={errorMessage || ""}
        confirmText="Entendido"
        variant="warning"
        onConfirm={() => setErrorMessage(null)}
      />
    </PageContainer>
  );
}
