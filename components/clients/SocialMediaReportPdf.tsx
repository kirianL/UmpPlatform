"use client";

import { DownloadIcon, FilePdfIcon } from "@phosphor-icons/react/dist/ssr";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Button from "@/components/public/Button";
import { SlotNumber } from "@/components/ui/SlotNumber";
import SocialMediaReportPdfDocument, {
  type ReportData,
} from "./SocialMediaReportPdfDocument";

// Dynamically import PDFDownloadLink with SSR disabled
const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((mod) => mod.PDFDownloadLink),
  { ssr: false },
);

interface Props {
  data: ReportData;
}

export default function SocialMediaReportPdf({ data }: Props) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const documentNode = <SocialMediaReportPdfDocument data={data} />;
  const cleanCompany = (data.companyName || data.clientName)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 16);
  const cleanMonth = data.monthYear
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "_")
    .replace(/_+/g, "_");
  const fileName = `reporte_${cleanCompany}_${cleanMonth}.pdf`;

  return (
    <div className="space-y-4 font-sans">
      {/* HEADER DOWNLOAD CARD */}
      <div className="card-shell">
        <div className="card-panel flex flex-col items-center justify-between gap-3 p-4 sm:flex-row">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-grayscale-3 bg-grayscale-2 text-red-10">
              <FilePdfIcon size={22} weight="fill" />
            </span>
            <div className="min-w-0">
              <h4 className="max-w-xs truncate font-mono text-xs font-bold text-grayscale-12 sm:max-w-md">
                {fileName}
              </h4>
              <p className="font-mono text-[11px] text-grayscale-10">
                Reporte oficial en PDF ({data.monthYear})
              </p>
            </div>
          </div>

          {isMounted ? (
            <PDFDownloadLink document={documentNode} fileName={fileName}>
              {({ loading }) => (
                <Button className="shrink-0 font-medium">
                  <DownloadIcon size={16} />
                  {loading ? "Generando PDF..." : "Descargar reporte PDF"}
                </Button>
              )}
            </PDFDownloadLink>
          ) : (
            <Button disabled className="shrink-0 opacity-60">
              Cargando...
            </Button>
          )}
        </div>
      </div>

      {/* REPORT SUMMARY MATRIX CARD */}
      <div className="card-shell">
        <div className="card-panel space-y-4 p-4">
          <div className="flex items-center justify-between gap-3 border-b border-grayscale-3 pb-3">
            <div className="min-w-0">
              <span className="section-label block font-mono uppercase tracking-[0.06em]">
                Cliente
              </span>
              <span className="truncate text-xs font-bold text-grayscale-12">
                {data.companyName || data.clientName}
              </span>
            </div>
            <div className="shrink-0 text-right">
              <span className="section-label block font-mono uppercase tracking-[0.06em]">
                Periodo
              </span>
              <span className="font-mono text-xs font-bold text-grayscale-12">
                {data.monthYear}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="surface-soft p-3">
              <span className="section-label block font-mono uppercase tracking-[0.06em]">
                Total Publicaciones
              </span>
              <span className="font-mono text-base font-bold text-grayscale-12">
                <SlotNumber value={data.publishedPosts} />{" "}
                <span className="text-grayscale-9">/</span>{" "}
                <SlotNumber value={data.targetPosts} />
              </span>
            </div>
            <div className="surface-soft p-3">
              <span className="section-label block font-mono uppercase tracking-[0.06em]">
                Reels
              </span>
              <span className="font-mono text-base font-bold text-grayscale-12">
                <SlotNumber value={data.publishedReels ?? 0} />{" "}
                <span className="text-grayscale-9">/</span>{" "}
                <SlotNumber value={data.targetReels ?? 0} />
              </span>
            </div>
            <div className="surface-soft p-3">
              <span className="section-label block font-mono uppercase tracking-[0.06em]">
                Carruseles
              </span>
              <span className="font-mono text-base font-bold text-grayscale-12">
                <SlotNumber value={data.publishedCarousels ?? 0} />{" "}
                <span className="text-grayscale-9">/</span>{" "}
                <SlotNumber value={data.targetCarousels ?? 0} />
              </span>
            </div>
            <div className="surface-soft p-3">
              <span className="section-label block font-mono uppercase tracking-[0.06em]">
                Historias
              </span>
              <span className="font-mono text-base font-bold text-grayscale-12">
                <SlotNumber value={data.publishedStories ?? 0} />{" "}
                <span className="text-grayscale-9">/</span>{" "}
                <SlotNumber value={data.targetStories ?? 0} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export type { ReportData };
