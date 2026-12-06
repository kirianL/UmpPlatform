"use client";

import {
  ArrowCounterClockwiseIcon,
  CalendarIcon,
  CameraIcon,
  CheckCircleIcon,
  FileIcon,
  ImageIcon,
  ScanIcon,
  SpinnerIcon,
  StorefrontIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useCallback, useRef, useState } from "react";
import Button from "@/components/public/Button";
import Modal from "@/components/public/Modal";
import { type InvoiceData, recogniseInvoice } from "@/lib/invoice-ocr";

type ScanStatus = "idle" | "processing" | "done" | "error";

export type ScannedInvoicePayload = {
  data: InvoiceData;
  image: Blob;
  fileName: string;
};

type InvoiceScannerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScanComplete: (payload: ScannedInvoicePayload) => Promise<void> | void;
};

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    maximumFractionDigits: 0,
  }).format(n);
}

function formatWithCurrency(n: number, currency: string): string {
  return new Intl.NumberFormat(currency === "CRC" ? "es-CR" : "en-US", {
    style: "currency",
    currency: currency,
    maximumFractionDigits: currency === "CRC" ? 0 : 2,
  }).format(n);
}

function loadImage(source: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(source);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("No se pudo leer la imagen"));
    };
    img.src = url;
  });
}

function canvasToJpeg(
  img: HTMLImageElement,
  maxSize: number,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let width = img.width;
    let height = img.height;

    if (width > height) {
      if (width > maxSize) {
        height = Math.round((height * maxSize) / width);
        width = maxSize;
      }
    } else if (height > maxSize) {
      width = Math.round((width * maxSize) / height);
      height = maxSize;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("No se pudo comprimir la imagen"));
      return;
    }
    ctx.drawImage(img, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("No se pudo comprimir la imagen"));
      },
      "image/jpeg",
      quality,
    );
  });
}

async function compressForOcr(file: File): Promise<File> {
  if (file.type === "application/pdf") return file;
  try {
    const img = await loadImage(file);
    const blob = await canvasToJpeg(img, 1600, 0.82);
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

async function compressForArchive(source: File | Blob): Promise<Blob> {
  if (source.type === "application/pdf") return source;
  try {
    const img = await loadImage(source);
    let blob = await canvasToJpeg(img, 1200, 0.68);
    if (blob.size > 380_000) {
      blob = await canvasToJpeg(img, 960, 0.52);
    }
    if (blob.size > 380_000) {
      blob = await canvasToJpeg(img, 800, 0.42);
    }
    return blob;
  } catch {
    return source;
  }
}

export default function InvoiceScanner({
  open,
  onOpenChange,
  onScanComplete,
}: InvoiceScannerProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isPdf, setIsPdf] = useState(false);
  const [status, setStatus] = useState<ScanStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<InvoiceData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [archiveBlob, setArchiveBlob] = useState<Blob | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const reset = useCallback(() => {
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setFileName(null);
    setIsPdf(false);
    setStatus("idle");
    setProgress(0);
    setResult(null);
    setError(null);
    setArchiveBlob(null);
    if (cameraRef.current) cameraRef.current.value = "";
    if (fileRef.current) fileRef.current.value = "";
  }, []);

  const handleClose = useCallback(
    (open: boolean) => {
      if (!open) reset();
      onOpenChange(open);
    },
    [onOpenChange, reset],
  );

  const processFile = useCallback(async (file: File) => {
    const isFilePdf = file.type === "application/pdf";
    setIsPdf(isFilePdf);
    setFileName(file.name);

    if (!isFilePdf) {
      const url = URL.createObjectURL(file);
      setPreview(url);
    } else {
      setPreview(null);
    }

    setStatus("processing");
    setProgress(0);
    setError(null);

    try {
      const ocrFile = await compressForOcr(file);
      const archive = await compressForArchive(ocrFile);
      setArchiveBlob(archive);
      const data = await recogniseInvoice(ocrFile, (p) => setProgress(p));
      setResult(data);
      setStatus("done");
    } catch (err) {
      console.error("Scan error:", err);
      const message = err instanceof Error ? err.message : "Error al procesar";
      setError(message);
      setStatus("error");
    }
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleConfirm = useCallback(async () => {
    if (result && archiveBlob) {
      try {
        setIsSaving(true);
        setError(null);
        await onScanComplete({
          data: result,
          image: archiveBlob,
          fileName: fileName
            ? fileName.replace(
                /\.[^.]+$/,
                archiveBlob.type === "application/pdf" ? ".pdf" : ".jpg",
              )
            : archiveBlob.type === "application/pdf"
              ? "factura.pdf"
              : "factura.jpg",
        });
        handleClose(false);
      } catch (err) {
        console.error("Save error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Error al registrar los movimientos",
        );
        setStatus("error");
      } finally {
        setIsSaving(false);
      }
    }
  }, [result, archiveBlob, fileName, onScanComplete, handleClose]);

  return (
    <Modal
      open={open}
      onOpenChange={handleClose}
      title="Escanear Factura"
      className="sm:max-w-xl md:max-w-2xl"
    >
      <div className="flex flex-col gap-4">
        {/* Hidden file inputs */}
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
          id="invoice-camera-input"
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.pdf,application/pdf"
          onChange={handleFileChange}
          className="hidden"
          id="invoice-file-input"
        />

        {/* Idle state — two options */}
        {status === "idle" && (
          <div className="flex flex-col gap-2.5">
            {/* Camera button — primary action on mobile */}
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="group flex cursor-pointer items-center gap-3.5 rounded-2xl border border-dashed border-grayscale-5 bg-grayscale-2/70 px-5 py-5 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-grayscale-7 hover:bg-grayscale-2 active:scale-[0.98] dark:border-white/[0.14] dark:bg-[#131312] dark:hover:border-white/[0.24] dark:hover:bg-[#1b1b1a]"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-grayscale-4 bg-grayscale-1 text-grayscale-12 shadow-2xs transition-transform duration-150 group-hover:scale-105 dark:border-white/[0.12] dark:bg-[#252522]">
                <CameraIcon size={20} weight="duotone" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-grayscale-12">
                  Tomar foto
                </p>
                <p className="text-xs text-grayscale-9">
                  Abre la cámara del teléfono
                </p>
              </div>
            </button>

            {/* Upload button — secondary */}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="group flex cursor-pointer items-center gap-3.5 rounded-2xl border border-[var(--card-border)] bg-[var(--card-panel-bg)] px-5 py-4 shadow-[0_1px_2px_rgba(28,22,16,0.03)] transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-grayscale-5 hover:bg-grayscale-2/50 active:scale-[0.98] dark:border-white/[0.09] dark:bg-[#1b1b1a] dark:hover:border-white/[0.16] dark:hover:bg-[#222220]"
            >
              <div className="icon-tile size-9 shrink-0 transition-transform duration-150 group-hover:scale-105">
                <FileIcon size={18} weight="duotone" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-grayscale-12">
                  Subir archivo
                </p>
                <p className="text-xs text-grayscale-9">
                  Imagen o PDF desde el dispositivo
                </p>
              </div>
            </button>
          </div>
        )}

        {/* Processing */}
        {status === "processing" && (
          <div className="flex flex-col gap-3">
            <div className="relative overflow-hidden rounded-2xl border border-[var(--card-border)] bg-grayscale-2 dark:border-white/[0.1] dark:bg-[#131312]">
              {preview && !isPdf ? (
                <img
                  src={preview}
                  alt="Factura capturada"
                  className="max-h-44 w-full bg-grayscale-2 object-contain dark:bg-[#131312]"
                />
              ) : (
                <div className="flex h-32 flex-col items-center justify-center gap-2 bg-grayscale-2 dark:bg-[#131312]">
                  {isPdf ? (
                    <FileIcon
                      size={32}
                      weight="duotone"
                      className="text-grayscale-8"
                    />
                  ) : (
                    <ImageIcon
                      size={32}
                      weight="duotone"
                      className="text-grayscale-8"
                    />
                  )}
                  {fileName && (
                    <p className="max-w-[200px] truncate text-xs text-grayscale-9">
                      {fileName}
                    </p>
                  )}
                </div>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-grayscale-1/75 backdrop-blur-sm dark:bg-[#181817]/80">
                <SpinnerIcon
                  size={28}
                  weight="bold"
                  className="animate-spin text-grayscale-12"
                />
                <p className="mt-2 text-sm font-medium text-grayscale-12">
                  Analizando factura...
                </p>
                <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-grayscale-4 dark:bg-white/[0.12]">
                  <div
                    className="h-full w-full origin-left rounded-full bg-grayscale-12 transition-transform duration-300 ease-out"
                    style={{
                      transform: `scaleX(${Math.max(0, Math.min(100, progress)) / 100})`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {status === "done" && result && (
          <div className="flex flex-col gap-3">
            {(preview && !isPdf) || isPdf ? (
              <div className="relative overflow-hidden rounded-2xl border border-[var(--card-border)] bg-grayscale-2 dark:border-white/[0.1] dark:bg-[#131312]">
                {preview && !isPdf ? (
                  <img
                    src={preview}
                    alt="Vista previa de factura"
                    className="max-h-44 w-full bg-grayscale-2 object-contain dark:bg-[#131312]"
                  />
                ) : (
                  <div className="flex h-32 flex-col items-center justify-center gap-2 bg-grayscale-2 dark:bg-[#131312]">
                    <FileIcon
                      size={32}
                      weight="duotone"
                      className="text-grayscale-8"
                    />
                    {fileName && (
                      <p className="max-w-[200px] truncate text-xs text-grayscale-9">
                        {fileName}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : null}

            {/* Results card */}
            <div className="card-shell flex flex-col">
              <div className="card-panel p-4">
                <div className="mb-3.5 flex items-center justify-between border-b border-[var(--card-divider)] pb-3">
                  <span className="badge bg-green-3 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-green-11">
                    <CheckCircleIcon size={13} weight="fill" />
                    Lectura Exitosa
                  </span>
                  <p className="section-label font-mono uppercase tracking-[0.06em] tabular-nums">
                    {result.items.length === 1
                      ? "1 ítem detectado"
                      : `${result.items.length} ítems detectados`}
                  </p>
                </div>

                {/* Vendor, Date & Exchange Rate */}
                {(result.vendor ||
                  result.date ||
                  result.currency !== "CRC") && (
                  <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {result.vendor && (
                      <span className="flex items-center gap-1.5 text-xs font-medium text-grayscale-11">
                        <StorefrontIcon
                          size={13}
                          weight="bold"
                          className="text-grayscale-8"
                        />
                        {result.vendor}
                      </span>
                    )}
                    {result.date && (
                      <span className="flex items-center gap-1.5 font-mono text-xs font-medium text-grayscale-11">
                        <CalendarIcon
                          size={13}
                          weight="bold"
                          className="text-grayscale-8"
                        />
                        {result.date}
                      </span>
                    )}
                    {result.currency && result.currency !== "CRC" && (
                      <span className="badge bg-amber-3 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-11">
                        {result.currency} @ ₡{result.exchangeRate.toFixed(2)}
                      </span>
                    )}
                  </div>
                )}

                {/* Items list */}
                <div className="no-scrollbar max-h-64 space-y-2 overflow-y-auto">
                  {result.items.map((item, i) => (
                    <div
                      key={`${item.description}-${i}`}
                      className="surface-soft flex items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <span className="min-w-0 truncate text-xs text-grayscale-11">
                        {item.description}
                      </span>
                      <div className="flex shrink-0 flex-col text-right">
                        <span className="num font-mono text-xs font-semibold text-grayscale-12">
                          {result.currency !== "CRC"
                            ? formatWithCurrency(item.amount, result.currency)
                            : formatCurrency(item.amount)}
                        </span>
                        {result.currency !== "CRC" && (
                          <span className="num font-mono text-[10px] font-medium text-grayscale-9">
                            ({formatCurrency(item.convertedAmount)})
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total */}
              {result.total != null && result.items.length > 1 && (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="section-label font-mono uppercase tracking-[0.06em]">
                    Total
                  </span>
                  <div className="flex flex-col text-right">
                    <span className="num font-mono text-sm font-bold text-grayscale-12">
                      {result.currency !== "CRC"
                        ? formatWithCurrency(result.total, result.currency)
                        : formatCurrency(result.total)}
                    </span>
                    {result.currency !== "CRC" &&
                      result.convertedTotal != null && (
                        <span className="num font-mono text-xs font-semibold text-grayscale-9">
                          ({formatCurrency(result.convertedTotal)})
                        </span>
                      )}
                  </div>
                </div>
              )}
            </div>

            {/* Raw text toggle */}
            <details className="group">
              <summary className="cursor-pointer text-xs font-medium text-grayscale-9 transition-colors hover:text-grayscale-12">
                <ScanIcon
                  size={12}
                  weight="bold"
                  className="mr-1.5 inline-block"
                />
                Ver respuesta de IA
              </summary>
              <pre className="surface-soft mt-2 max-h-28 overflow-auto p-3 font-mono text-xs text-grayscale-10">
                {result.rawText || "Sin datos"}
              </pre>
            </details>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Button
                variant="secondary"
                className="w-full sm:flex-1 justify-center text-xs"
                type="button"
                onClick={reset}
                disabled={isSaving}
              >
                <ArrowCounterClockwiseIcon size={14} weight="bold" />
                Reintentar
              </Button>
              <Button
                variant="primary"
                className="w-full sm:flex-1 justify-center text-xs"
                type="button"
                onClick={handleConfirm}
                disabled={isSaving || !archiveBlob}
              >
                {isSaving ? (
                  <SpinnerIcon size={14} className="animate-spin" />
                ) : (
                  <CheckCircleIcon size={14} weight="bold" />
                )}
                {isSaving
                  ? "Registrando..."
                  : result.items.length > 1
                    ? `Crear ${result.items.length} movimientos`
                    : "Usar datos"}
              </Button>
            </div>
          </div>
        )}

        {/* Error state */}
        {status === "error" && (
          <div className="flex flex-col gap-3">
            <div className="rounded-lg border border-red-6 bg-red-2 p-4 dark:border-red-7 dark:bg-red-3">
              <div className="flex items-start gap-2">
                <WarningCircleIcon
                  size={18}
                  weight="fill"
                  className="mt-0.5 shrink-0 text-red-9"
                />
                <p className="text-sm text-red-11">{error}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                className="flex-1 justify-center text-xs"
                type="button"
                onClick={reset}
              >
                <ArrowCounterClockwiseIcon size={14} weight="bold" />
                Reintentar
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
