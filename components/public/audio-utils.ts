export type AudioTrack = {
  id: string;
  url: string;
  title: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  note?: string;
};

export const AUDIO_EXTENSIONS = new Set([
  "mp3",
  "wav",
  "ogg",
  "m4a",
  "flac",
  "aac",
  "opus",
  "weba",
]);

function extractExtensionFromName(name?: string): string {
  if (!name) return "";
  const clean = name.trim();
  const dotIndex = clean.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === clean.length - 1) return "";
  return clean.slice(dotIndex + 1).toLowerCase();
}

function extractExtensionFromUrl(url?: string): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) {
    return "";
  }
  try {
    const pathname = new URL(trimmed, "https://example.invalid").pathname;
    const segment = pathname.split("/").pop() || "";
    return extractExtensionFromName(segment);
  } catch {
    const withoutQuery = trimmed.split(/[?#]/)[0] || "";
    const segment = withoutQuery.split("/").pop() || "";
    return extractExtensionFromName(segment);
  }
}

export function isAudioFile(
  fileName?: string,
  fileType?: string,
  url?: string,
): boolean {
  const mime = (fileType || "").trim().toLowerCase();
  if (mime.startsWith("audio/")) return true;

  const nameExt = extractExtensionFromName(fileName);
  if (nameExt && AUDIO_EXTENSIONS.has(nameExt)) return true;

  const urlExt = extractExtensionFromUrl(url);
  if (urlExt && AUDIO_EXTENSIONS.has(urlExt)) return true;

  return false;
}

export function getAudioFormatLabel(
  fileName?: string,
  fileType?: string,
  url?: string,
): string {
  const nameExt = extractExtensionFromName(fileName);
  if (nameExt && AUDIO_EXTENSIONS.has(nameExt)) {
    return nameExt.toUpperCase();
  }

  const urlExt = extractExtensionFromUrl(url);
  if (urlExt && AUDIO_EXTENSIONS.has(urlExt)) {
    return urlExt.toUpperCase();
  }

  const mime = (fileType || "").trim().toLowerCase();
  if (mime.startsWith("audio/")) {
    const sub = mime.slice("audio/".length).split(";")[0]?.trim() || "";
    if (sub === "mpeg" || sub === "mp3") return "MP3";
    if (sub === "mp4" || sub === "x-m4a") return "M4A";
    if (sub === "wave" || sub === "x-wav") return "WAV";
    if (sub === "x-flac") return "FLAC";
    if (sub) return sub.replace(/^x-/, "").toUpperCase();
  }

  return "AUDIO";
}

export function stripAudioExtension(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "";
  const dotIndex = trimmed.lastIndexOf(".");
  if (dotIndex <= 0) return trimmed;
  const ext = trimmed.slice(dotIndex + 1).toLowerCase();
  if (!AUDIO_EXTENSIONS.has(ext)) return trimmed;
  const base = trimmed.slice(0, dotIndex).trim();
  return base || trimmed;
}

export function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}
