"use client";

import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  DownloadSimpleIcon,
  MinusIcon,
  MusicNotesIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  QueueIcon,
  RepeatIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SpeakerHighIcon,
  SpeakerLowIcon,
  SpeakerSlashIcon,
  SpinnerGapIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { formatFileSize } from "@/components/notes/notes-helpers";
import {
  type AudioTrack,
  formatAudioTime,
  getAudioFormatLabel,
  stripAudioExtension,
} from "@/components/public/audio-utils";
import Button from "@/components/public/Button";
import { cn } from "@/helpers/classname-helper";

type FullscreenAudioPlayerProps = {
  open: boolean;
  tracks: AudioTrack[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
  projectTitle?: string;
  backLabel?: string;
  onDownload?: (track: AudioTrack) => void;
};

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;
const RATE_STORAGE_KEY = "ump:audio-rate";
const VOLUME_STORAGE_KEY = "ump:audio-volume";

const VISUALIZER_BARS = [
  { id: 0, min: 0.2, max: 0.44, dur: "0.95s", delay: "0.00s" },
  { id: 1, min: 0.28, max: 0.62, dur: "1.12s", delay: "0.14s" },
  { id: 2, min: 0.34, max: 0.84, dur: "0.88s", delay: "0.28s" },
  { id: 3, min: 0.24, max: 0.7, dur: "1.25s", delay: "0.08s" },
  { id: 4, min: 0.4, max: 0.94, dur: "0.92s", delay: "0.32s" },
  { id: 5, min: 0.3, max: 0.78, dur: "1.08s", delay: "0.18s" },
  { id: 6, min: 0.42, max: 1.0, dur: "0.86s", delay: "0.42s" },
  { id: 7, min: 0.32, max: 0.86, dur: "1.18s", delay: "0.22s" },
  { id: 8, min: 0.26, max: 0.72, dur: "1.02s", delay: "0.36s" },
  { id: 9, min: 0.38, max: 0.96, dur: "0.9s", delay: "0.12s" },
  { id: 10, min: 0.44, max: 0.98, dur: "1.14s", delay: "0.46s" },
  { id: 11, min: 0.32, max: 0.82, dur: "0.96s", delay: "0.26s" },
  { id: 12, min: 0.4, max: 0.96, dur: "1.06s", delay: "0.04s" },
  { id: 13, min: 0.34, max: 0.88, dur: "0.84s", delay: "0.38s" },
  { id: 14, min: 0.28, max: 0.74, dur: "1.2s", delay: "0.16s" },
  { id: 15, min: 0.36, max: 0.92, dur: "0.94s", delay: "0.44s" },
  { id: 16, min: 0.42, max: 0.98, dur: "1.1s", delay: "0.2s" },
  { id: 17, min: 0.26, max: 0.76, dur: "0.88s", delay: "0.34s" },
  { id: 18, min: 0.32, max: 0.84, dur: "1.16s", delay: "0.1s" },
  { id: 19, min: 0.24, max: 0.68, dur: "1.04s", delay: "0.28s" },
  { id: 20, min: 0.3, max: 0.78, dur: "0.92s", delay: "0.48s" },
  { id: 21, min: 0.24, max: 0.6, dur: "1.22s", delay: "0.14s" },
  { id: 22, min: 0.2, max: 0.48, dur: "1.0s", delay: "0.3s" },
  { id: 23, min: 0.18, max: 0.36, dur: "1.15s", delay: "0.06s" },
] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function readStoredRate(): number {
  if (typeof window === "undefined") return 1;
  try {
    const raw = window.localStorage.getItem(RATE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 1;
    if (PLAYBACK_RATES.includes(parsed as (typeof PLAYBACK_RATES)[number])) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return 1;
}

function readStoredVolume(): number {
  if (typeof window === "undefined") return 0.9;
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw === null) return 0.9;
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return clamp(parsed, 0, 1);
    }
  } catch {
    // Ignore storage errors
  }
  return 0.9;
}

export default function FullscreenAudioPlayer({
  open,
  tracks,
  currentIndex,
  onSelectIndex,
  onClose,
  projectTitle,
  backLabel = "Volver",
  onDownload,
}: FullscreenAudioPlayerProps) {
  const safeIndex =
    tracks.length > 0 ? clamp(currentIndex, 0, tracks.length - 1) : -1;
  const track = safeIndex >= 0 ? tracks[safeIndex] : undefined;

  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [duration, setDuration] = useState(0);
  const [displayTime, setDisplayTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(readStoredRate);
  const [volume, setVolume] = useState<number>(readStoredVolume);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isDraggingVolume, setIsDraggingVolume] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    time: number;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const bufferedFillRef = useRef<HTMLDivElement>(null);
  const thumbWrapperRef = useRef<HTMLDivElement>(null);
  const volControlRef = useRef<HTMLDivElement>(null);
  const volTrackRef = useRef<HTMLDivElement>(null);
  const volDraggingRef = useRef(false);

  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const lastNonZeroVolumeRef = useRef(volume > 0 ? volume : 0.75);
  volumeRef.current = volume;
  mutedRef.current = muted;

  const trackWidthRef = useRef(0);
  const currentFractionRef = useRef(0);
  const bufferedFractionRef = useRef(0);
  const scrubbingRef = useRef(false);
  const scrubFractionRef = useRef(0);
  const durationRef = useRef(0);
  const lastWholeSecondRef = useRef(-1);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isClosingRef = useRef(false);

  durationRef.current = duration;

  const paintScrubber = useCallback((fraction: number) => {
    const safe = clamp(fraction, 0, 1);
    currentFractionRef.current = safe;
    if (progressFillRef.current) {
      progressFillRef.current.style.transform = `scaleX(${safe})`;
    }
    if (thumbWrapperRef.current) {
      const width =
        trackWidthRef.current || scrubberRef.current?.clientWidth || 0;
      thumbWrapperRef.current.style.transform = `translate3d(${safe * width}px, -50%, 0)`;
    }
  }, []);

  const paintBuffered = useCallback((fraction: number) => {
    const safe = clamp(fraction, 0, 1);
    bufferedFractionRef.current = safe;
    if (bufferedFillRef.current) {
      bufferedFillRef.current.style.transform = `scaleX(${safe})`;
    }
  }, []);

  const syncBufferedFromAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const total = audio.duration;
    if (!Number.isFinite(total) || total <= 0 || audio.buffered.length === 0) {
      paintBuffered(0);
      return;
    }
    try {
      const end = audio.buffered.end(audio.buffered.length - 1);
      paintBuffered(end / total);
    } catch {
      paintBuffered(0);
    }
  }, [paintBuffered]);

  const requestClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      onClose();
      return;
    }

    setClosing(true);
    closeTimeoutRef.current = setTimeout(() => {
      closeTimeoutRef.current = null;
      onClose();
    }, 120);
  }, [onClose]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    setHasError(false);

    if (audio.paused || audio.ended) {
      const playPromise = audio.play();
      if (playPromise) {
        playPromise.catch(() => {});
      }
    } else {
      audio.pause();
    }
  }, [track]);

  const seekToTime = useCallback(
    (nextTime: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const max =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : durationRef.current;
      const target = max > 0 ? clamp(nextTime, 0, max) : Math.max(0, nextTime);
      audio.currentTime = target;
      const whole = Math.floor(target);
      lastWholeSecondRef.current = whole;
      setDisplayTime(target);
      paintScrubber(max > 0 ? target / max : 0);
    },
    [paintScrubber],
  );

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      seekToTime(audio.currentTime + deltaSeconds);
    },
    [seekToTime],
  );

  const cyclePlaybackRate = useCallback(() => {
    setPlaybackRate((prev) => {
      const idx = PLAYBACK_RATES.indexOf(
        prev as (typeof PLAYBACK_RATES)[number],
      );
      const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
      try {
        window.localStorage.setItem(RATE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const applyVolume = useCallback((nextVolume: number, nextMuted?: boolean) => {
    const rounded = Math.round(clamp(nextVolume, 0, 1) * 100) / 100;
    if (rounded > 0) {
      lastNonZeroVolumeRef.current = rounded;
    }
    const resolvedMuted = nextMuted ?? rounded === 0;
    volumeRef.current = rounded;
    mutedRef.current = resolvedMuted;

    const audio = audioRef.current;
    if (audio) {
      audio.volume = rounded;
      audio.muted = resolvedMuted;
    }

    setVolume(rounded);
    setMuted(resolvedMuted);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(rounded));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const adjustVolume = useCallback(
    (delta: number) => {
      const base = mutedRef.current ? 0 : volumeRef.current;
      applyVolume(base + delta);
    },
    [applyVolume],
  );

  const toggleMute = useCallback(() => {
    if (mutedRef.current || volumeRef.current === 0) {
      const restored =
        lastNonZeroVolumeRef.current > 0 ? lastNonZeroVolumeRef.current : 0.75;
      applyVolume(restored, false);
    } else {
      lastNonZeroVolumeRef.current = volumeRef.current;
      applyVolume(volumeRef.current, true);
    }
  }, [applyVolume]);

  const handlePrevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      seekToTime(0);
      return;
    }
    if (tracks.length <= 1) {
      seekToTime(0);
      return;
    }
    const prevIdx = safeIndex > 0 ? safeIndex - 1 : tracks.length - 1;
    onSelectIndex(prevIdx);
  }, [onSelectIndex, safeIndex, seekToTime, tracks.length]);

  const handleNextTrack = useCallback(() => {
    if (tracks.length <= 1) {
      seekToTime(0);
      return;
    }
    const nextIdx = (safeIndex + 1) % tracks.length;
    onSelectIndex(nextIdx);
  }, [onSelectIndex, safeIndex, seekToTime, tracks.length]);

  // Portal mounting, focus management, and overflow lock with zero layout shift
  useEffect(() => {
    setMounted(true);
    if (!open || typeof document === "undefined") return;

    isClosingRef.current = false;
    setClosing(false);

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    const focusTimer = requestAnimationFrame(() => {
      containerRef.current?.focus({ preventScroll: true });
    });

    return () => {
      cancelAnimationFrame(focusTimer);
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
      root.style.overflow = prevOverflow;
      const prevFocus = previousFocusRef.current;
      if (prevFocus?.isConnected) {
        prevFocus.focus({ preventScroll: true });
      }
    };
  }, [open]);

  const trackId = track?.id;
  const trackUrl = track?.url;

  const settingsRef = useRef({ playbackRate, volume, muted, loop });
  settingsRef.current = { playbackRate, volume, muted, loop };

  // Observe scrubber track width for GPU transform thumb positioning
  useEffect(() => {
    if (!mounted || !open || !trackId) return;
    const el = scrubberRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    trackWidthRef.current = el.clientWidth;
    paintScrubber(currentFractionRef.current);

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        trackWidthRef.current = entry.contentRect.width;
      }
      paintScrubber(currentFractionRef.current);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [mounted, open, paintScrubber, trackId]);

  // Sync volume, mute, loop, and playbackRate to audio element
  useEffect(() => {
    if (!mounted) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    audio.volume = volume;
    audio.muted = muted;
    audio.loop = loop;
  }, [loop, mounted, muted, playbackRate, volume]);

  // Reset per-track UI state and autoplay only when opening or switching track
  useEffect(() => {
    if (!mounted || !open || !trackId || !trackUrl) return;
    const audio = audioRef.current;
    const settings = settingsRef.current;
    lastWholeSecondRef.current = -1;
    setDuration(0);
    setDisplayTime(0);
    setHasError(false);
    setIsBuffering(true);
    setIsPlaying(false);
    paintScrubber(0);
    paintBuffered(0);

    if (!audio) return;
    audio.playbackRate = settings.playbackRate;
    audio.volume = settings.volume;
    audio.muted = settings.muted;
    audio.loop = settings.loop;

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch(() => {
        setIsBuffering(false);
      });
    }
  }, [mounted, open, paintBuffered, paintScrubber, trackId, trackUrl]);

  // Non-passive wheel support over volume control for smooth scroll adjustments
  useEffect(() => {
    if (!mounted || !open || !trackId) return;
    const el = volControlRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      adjustVolume(e.deltaY < 0 ? 0.05 : -0.05);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [adjustVolume, mounted, open, trackId]);

  // 60fps progress loop when playing (direct DOM transforms, zero React thrashing)
  useEffect(() => {
    if (!open || !isPlaying) return;
    let rafId = 0;

    const tick = () => {
      const audio = audioRef.current;
      if (audio && !scrubbingRef.current) {
        const total =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : durationRef.current;
        const current = audio.currentTime;
        if (total > 0) {
          paintScrubber(current / total);
        }
        const whole = Math.floor(current);
        if (whole !== lastWholeSecondRef.current) {
          lastWholeSecondRef.current = whole;
          setDisplayTime(current);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, open, paintScrubber]);

  // Keyboard shortcuts while player is open
  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" &&
        (target as HTMLInputElement).type !== "range" &&
        e.key !== "Escape"
      ) {
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        requestClose();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const lower = e.key.toLowerCase();

      if (e.code === "Space" || lower === "k") {
        if (
          e.code === "Space" &&
          (tag === "BUTTON" || tag === "A" || target?.closest("button, a"))
        ) {
          return;
        }
        e.preventDefault();
        togglePlay();
        return;
      }

      if (e.key === "ArrowLeft") {
        if (tag === "INPUT") return;
        e.preventDefault();
        seekBy(e.shiftKey ? -15 : -5);
        return;
      }

      if (e.key === "ArrowRight") {
        if (tag === "INPUT") return;
        e.preventDefault();
        seekBy(e.shiftKey ? 15 : 5);
        return;
      }

      if (lower === "j") {
        e.preventDefault();
        seekBy(-10);
        return;
      }

      if (lower === "l") {
        e.preventDefault();
        seekBy(10);
        return;
      }

      if (lower === "m") {
        e.preventDefault();
        toggleMute();
        return;
      }

      if (lower === "r") {
        e.preventDefault();
        setLoop((prev) => !prev);
        return;
      }

      if (e.key === "ArrowUp") {
        if (tag === "INPUT") return;
        e.preventDefault();
        adjustVolume(0.1);
        return;
      }

      if (e.key === "ArrowDown") {
        if (tag === "INPUT") return;
        e.preventDefault();
        adjustVolume(-0.1);
        return;
      }

      if (e.key === "[") {
        e.preventDefault();
        handlePrevTrack();
        return;
      }

      if (e.key === "]") {
        e.preventDefault();
        handleNextTrack();
        return;
      }

      if (/^[0-9]$/.test(e.key) && durationRef.current > 0) {
        e.preventDefault();
        const pct = Number(e.key) / 10;
        seekToTime(pct * durationRef.current);
      }
    }

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [
    adjustVolume,
    handleNextTrack,
    handlePrevTrack,
    open,
    requestClose,
    seekBy,
    seekToTime,
    toggleMute,
    togglePlay,
  ]);

  if (!open || !mounted || !track || typeof document === "undefined") {
    return null;
  }

  const displayTitle = stripAudioExtension(track.title) || "Audio";
  const formatLabel = getAudioFormatLabel(
    track.fileName,
    track.fileType,
    track.url,
  );
  const fileSizeText = formatFileSize(track.fileSize);
  const hasKnownDuration = Number.isFinite(duration) && duration > 0;
  const remainingSeconds = hasKnownDuration
    ? Math.max(0, duration - displayTime)
    : 0;
  const progressFraction = hasKnownDuration
    ? clamp(displayTime / duration, 0, 1)
    : 0;
  const activeBarsCount = Math.round(progressFraction * VISUALIZER_BARS.length);
  const isActivelyAnimating = isPlaying && !isBuffering && !hasError;
  const effectiveVolume = muted ? 0 : volume;
  const volumePercent = Math.round(effectiveVolume * 100);

  function computeVolumeFromClientX(clientX: number): number {
    const el = volTrackRef.current;
    if (!el) return effectiveVolume;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return effectiveVolume;
    return clamp((clientX - rect.left) / rect.width, 0, 1);
  }

  function computeFractionFromClientX(clientX: number): {
    fraction: number;
    x: number;
    width: number;
  } {
    const el = scrubberRef.current;
    if (!el) return { fraction: 0, x: 0, width: 0 };
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return { fraction: 0, x: 0, width: 0 };
    const rawX = clamp(clientX - rect.left, 0, rect.width);
    return {
      fraction: rawX / rect.width,
      x: rawX,
      width: rect.width,
    };
  }

  return createPortal(
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Reproductor de audio: ${displayTitle}`}
      tabIndex={-1}
      className={cn(
        "fixed inset-0 z-100 flex flex-col overscroll-contain bg-[#F7F6F3]/95 dark:bg-[#111110]/95 backdrop-blur-md outline-none transition-opacity duration-[120ms] ease-[var(--ease-out-soft)]",
        closing
          ? "pointer-events-none opacity-0"
          : "animate-audio-backdrop opacity-100",
      )}
    >
      {/* Hidden native audio element without crossOrigin so signed Convex URLs play directly */}
      <audio
        ref={audioRef}
        src={track.url}
        preload="metadata"
        onLoadStart={() => {
          setIsBuffering(true);
          setHasError(false);
        }}
        onLoadedMetadata={(e) => {
          const audio = e.currentTarget;
          const settings = settingsRef.current;
          audio.playbackRate = settings.playbackRate;
          audio.volume = settings.volume;
          audio.muted = settings.muted;
          audio.loop = settings.loop;
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            setDuration(audio.duration);
          }
          setIsBuffering(false);
          syncBufferedFromAudio();
        }}
        onDurationChange={(e) => {
          const total = e.currentTarget.duration;
          if (Number.isFinite(total) && total > 0) {
            setDuration(total);
          }
        }}
        onCanPlay={() => {
          setIsBuffering(false);
        }}
        onWaiting={() => {
          setIsBuffering(true);
        }}
        onPlaying={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          setHasError(false);
        }}
        onPlay={(e) => {
          const audio = e.currentTarget;
          const settings = settingsRef.current;
          audio.volume = settings.volume;
          audio.muted = settings.muted;
          audio.playbackRate = settings.playbackRate;
          audio.loop = settings.loop;
          setIsPlaying(true);
        }}
        onPause={() => {
          setIsPlaying(false);
        }}
        onTimeUpdate={(e) => {
          if (scrubbingRef.current) return;
          const audio = e.currentTarget;
          const total =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : durationRef.current;
          const current = audio.currentTime;
          if (total > 0) {
            paintScrubber(current / total);
          }
          const whole = Math.floor(current);
          if (whole !== lastWholeSecondRef.current) {
            lastWholeSecondRef.current = whole;
            setDisplayTime(current);
          }
        }}
        onProgress={syncBufferedFromAudio}
        onEnded={() => {
          setIsPlaying(false);
          if (
            !loop &&
            tracks.length > 1 &&
            safeIndex >= 0 &&
            safeIndex < tracks.length - 1
          ) {
            onSelectIndex(safeIndex + 1);
          } else if (!loop && durationRef.current > 0) {
            setDisplayTime(durationRef.current);
            paintScrubber(1);
          }
        }}
        onError={() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setHasError(true);
        }}
      >
        <track kind="captions" />
      </audio>

      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 sm:px-6 sm:pt-5">
        <Button
          type="button"
          variant="secondary"
          onClick={requestClose}
          className="gap-2"
        >
          <ArrowLeftIcon size={14} weight="bold" aria-hidden />
          <span>{backLabel}</span>
          <kbd className="hidden sm:inline-flex items-center rounded border border-grayscale-4 bg-grayscale-2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-grayscale-10 dark:border-white/[0.12] dark:bg-grayscale-3">
            Esc
          </kbd>
        </Button>

        <div className="hidden min-w-0 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-grayscale-9 sm:flex">
          {projectTitle && (
            <span className="max-w-56 truncate text-grayscale-10">
              {projectTitle}
            </span>
          )}
          {projectTitle && tracks.length > 1 && (
            <span className="text-grayscale-7" aria-hidden>
              /
            </span>
          )}
          {tracks.length > 1 && (
            <span className="tabular-nums text-grayscale-11">
              {safeIndex + 1} / {tracks.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {tracks.length > 1 && (
            <button
              type="button"
              onClick={() => setShowQueue((prev) => !prev)}
              aria-pressed={showQueue}
              aria-label="Ver lista de audios"
              title="Pistas del proyecto"
              className={cn(
                "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] font-medium tabular-nums shadow-[0_1px_2px_rgba(28,22,16,0.04)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
                showQueue
                  ? "border-grayscale-6 bg-grayscale-3 text-grayscale-12 dark:border-white/[0.2] dark:bg-grayscale-4"
                  : "border-grayscale-4 bg-grayscale-1 text-grayscale-11 hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-grayscale-4 dark:bg-grayscale-2 dark:hover:bg-grayscale-3",
              )}
            >
              <QueueIcon size={15} weight="bold" aria-hidden />
              <span>{tracks.length}</span>
            </button>
          )}

          {onDownload && (
            <button
              type="button"
              onClick={() => onDownload(track)}
              title="Descargar archivo"
              aria-label={`Descargar ${displayTitle}`}
              className="flex size-9 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-11 shadow-[0_1px_2px_rgba(28,22,16,0.04)] transition-colors hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-grayscale-4 dark:bg-grayscale-2 dark:hover:bg-grayscale-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8"
            >
              <DownloadSimpleIcon size={15} weight="bold" aria-hidden />
            </button>
          )}

          <a
            href={track.url}
            target="_blank"
            rel="noreferrer"
            title="Abrir archivo en pestaña nueva"
            aria-label={`Abrir ${displayTitle} en pestaña nueva`}
            className="flex size-9 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-11 shadow-[0_1px_2px_rgba(28,22,16,0.04)] transition-colors hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-grayscale-4 dark:bg-grayscale-2 dark:hover:bg-grayscale-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8"
          >
            <ArrowSquareOutIcon size={15} aria-hidden />
          </a>
        </div>
      </header>

      {/* Main centered stage */}
      <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
        <div
          className={cn(
            "flex w-full max-w-lg flex-col gap-3 transition-[transform,opacity] duration-[120ms] ease-[var(--ease-out-soft)]",
            closing
              ? "scale-[0.985] opacity-0"
              : "animate-audio-stage opacity-100",
          )}
        >
          <section className="card-shell overflow-hidden">
            {/* Metadata top bar */}
            <div className="flex items-center justify-between gap-2 px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-grayscale-10">
                <MusicNotesIcon
                  size={13}
                  weight="bold"
                  className="shrink-0 text-grayscale-11"
                  aria-hidden
                />
                <span className="font-bold text-grayscale-12">
                  {formatLabel}
                </span>
                {fileSizeText && (
                  <>
                    <span className="text-grayscale-7" aria-hidden>
                      /
                    </span>
                    <span className="tabular-nums">{fileSizeText}</span>
                  </>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-grayscale-10">
                {hasError ? (
                  <span className="inline-flex items-center gap-1 text-red-11">
                    <WarningCircleIcon size={12} weight="bold" aria-hidden />
                    Error
                  </span>
                ) : isBuffering ? (
                  <span className="inline-flex items-center gap-1.5 text-grayscale-10">
                    <SpinnerGapIcon
                      size={12}
                      className="animate-spin"
                      aria-hidden
                    />
                    Cargando
                  </span>
                ) : isPlaying ? (
                  <span className="inline-flex items-center gap-1.5 text-grayscale-12">
                    <span
                      className="size-1.5 rounded-full bg-amber-9"
                      aria-hidden
                    />
                    Reproduciendo
                  </span>
                ) : (
                  <span className="text-grayscale-9">En pausa</span>
                )}
              </div>
            </div>

            {/* Inner studio panel */}
            <div className="flex flex-col items-center rounded-t-[1rem] border-t border-[var(--card-divider)] bg-[var(--card-panel-bg)] p-5 sm:p-8">
              {/* Minimalist GPU equalizer / waveform */}
              <div
                aria-hidden
                className="mb-6 flex h-16 w-full max-w-[300px] items-center justify-center gap-1.5"
              >
                {VISUALIZER_BARS.map((bar, index) => {
                  const isPlayed = index < activeBarsCount;
                  const isCurrent =
                    (isPlaying || displayTime > 0) &&
                    index ===
                      Math.min(VISUALIZER_BARS.length - 1, activeBarsCount);

                  return (
                    <span
                      key={bar.id}
                      data-playing={isActivelyAnimating ? "true" : "false"}
                      style={
                        {
                          "--bar-min": bar.min,
                          "--bar-max": bar.max,
                          "--bar-dur": bar.dur,
                          "--bar-delay": bar.delay,
                        } as React.CSSProperties
                      }
                      className={cn(
                        "audio-eq-bar h-full w-1.5 rounded-full transition-colors duration-150",
                        isCurrent
                          ? "bg-amber-9"
                          : isPlayed
                            ? "bg-grayscale-12"
                            : "bg-grayscale-5 dark:bg-grayscale-4",
                      )}
                    />
                  );
                })}
              </div>

              {/* Track title & optional note */}
              <div className="mb-6 flex w-full flex-col items-center gap-1 text-center">
                <h1 className="line-clamp-2 max-w-md break-words text-lg font-semibold tracking-[-0.02em] text-grayscale-12 sm:text-xl">
                  {displayTitle}
                </h1>
                {track.note && (
                  <p className="line-clamp-2 max-w-md text-xs leading-relaxed text-grayscale-10">
                    {track.note}
                  </p>
                )}
              </div>

              {hasError && (
                <div className="mb-5 flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-red-6 bg-red-2 px-3 py-2 text-xs text-red-11 dark:bg-red-3/20">
                  <span className="flex items-center gap-1.5 font-medium">
                    <WarningCircleIcon size={15} weight="bold" aria-hidden />
                    No se pudo reproducir este archivo aquí.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const audio = audioRef.current;
                        if (!audio) return;
                        setHasError(false);
                        setIsBuffering(true);
                        audio.load();
                        const p = audio.play();
                        if (p) p.catch(() => setIsBuffering(false));
                      }}
                      className="cursor-pointer font-mono text-[11px] font-bold uppercase tracking-wider text-red-11 underline underline-offset-2"
                    >
                      Reintentar
                    </button>
                  </div>
                </div>
              )}

              {/* Tactile GPU Scrubber + Time readouts */}
              <div className="w-full">
                <div
                  ref={scrubberRef}
                  role="slider"
                  tabIndex={0}
                  data-scrubbing={isScrubbing ? "true" : "false"}
                  aria-label="Progreso del audio"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration || 0)}
                  aria-valuenow={Math.round(displayTime)}
                  aria-valuetext={`${formatAudioTime(displayTime)} de ${hasKnownDuration ? formatAudioTime(duration) : "duración desconocida"}`}
                  onPointerDown={(e) => {
                    if (!hasKnownDuration) return;
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    scrubbingRef.current = true;
                    setIsScrubbing(true);
                    const { fraction, x } = computeFractionFromClientX(
                      e.clientX,
                    );
                    scrubFractionRef.current = fraction;
                    paintScrubber(fraction);
                    const previewTime = fraction * duration;
                    setDisplayTime(previewTime);
                    setHoverInfo({ x, time: previewTime });
                  }}
                  onPointerMove={(e) => {
                    if (!hasKnownDuration) return;
                    const { fraction, x } = computeFractionFromClientX(
                      e.clientX,
                    );
                    const previewTime = fraction * duration;
                    setHoverInfo({ x, time: previewTime });
                    if (scrubbingRef.current) {
                      scrubFractionRef.current = fraction;
                      paintScrubber(fraction);
                      setDisplayTime(previewTime);
                    }
                  }}
                  onPointerUp={(e) => {
                    if (!scrubbingRef.current) return;
                    try {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    } catch {
                      // Ignore release errors
                    }
                    scrubbingRef.current = false;
                    setIsScrubbing(false);
                    if (hasKnownDuration) {
                      seekToTime(scrubFractionRef.current * duration);
                    }
                  }}
                  onPointerCancel={() => {
                    if (!scrubbingRef.current) return;
                    scrubbingRef.current = false;
                    setIsScrubbing(false);
                  }}
                  onPointerLeave={() => {
                    if (!scrubbingRef.current) {
                      setHoverInfo(null);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!hasKnownDuration) return;
                    if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      e.stopPropagation();
                      seekBy(e.shiftKey ? -15 : -5);
                    } else if (e.key === "ArrowRight") {
                      e.preventDefault();
                      e.stopPropagation();
                      seekBy(e.shiftKey ? 15 : 5);
                    } else if (e.key === "Home") {
                      e.preventDefault();
                      e.stopPropagation();
                      seekToTime(0);
                    } else if (e.key === "End") {
                      e.preventDefault();
                      e.stopPropagation();
                      seekToTime(duration);
                    }
                  }}
                  className="group/scrub relative flex h-7 w-full cursor-pointer touch-none items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8"
                >
                  {hoverInfo && hasKnownDuration && (
                    <div
                      style={{
                        transform: `translate3d(${clamp(hoverInfo.x, 22, Math.max(22, trackWidthRef.current - 22))}px, 0, 0)`,
                      }}
                      className="pointer-events-none absolute -top-6 left-0 z-10"
                    >
                      <span className="block -translate-x-1/2 rounded-md border border-grayscale-4 bg-grayscale-12 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-grayscale-1 shadow-sm">
                        {formatAudioTime(hoverInfo.time)}
                      </span>
                    </div>
                  )}

                  <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-grayscale-4 dark:bg-grayscale-4/70">
                    <div
                      ref={bufferedFillRef}
                      style={{ transform: "scaleX(0)" }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left rounded-full bg-grayscale-6/70 dark:bg-white/[0.14]"
                    />
                    <div
                      ref={progressFillRef}
                      style={{ transform: "scaleX(0)" }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left rounded-full bg-grayscale-12 will-change-transform"
                    />
                  </div>

                  <div
                    ref={thumbWrapperRef}
                    style={{ transform: "translate3d(0px, -50%, 0)" }}
                    className="pointer-events-none absolute top-1/2 left-0 will-change-transform"
                  >
                    <span className="block size-3 -translate-x-1/2 rounded-full bg-grayscale-12 shadow-sm ring-2 ring-[var(--card-panel-bg)] transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover/scrub:scale-125 group-data-[scrubbing=true]/scrub:scale-125" />
                  </div>
                </div>

                {/* Elapsed / Total Duration / Remaining Time */}
                <div className="mt-1.5 grid grid-cols-3 items-baseline gap-2">
                  <div className="flex flex-col items-start">
                    <span className="font-mono text-xs font-semibold tabular-nums text-grayscale-12 sm:text-[13px]">
                      {formatAudioTime(displayTime)}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-grayscale-9">
                      Transcurrido
                    </span>
                  </div>

                  <div className="flex flex-col items-center">
                    <span className="font-mono text-xs font-medium tabular-nums text-grayscale-11 sm:text-[13px]">
                      {hasKnownDuration ? formatAudioTime(duration) : "--:--"}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-grayscale-9">
                      Duración
                    </span>
                  </div>

                  <div className="flex flex-col items-end">
                    <span className="font-mono text-xs font-semibold tabular-nums text-grayscale-12 sm:text-[13px]">
                      {hasKnownDuration
                        ? `-${formatAudioTime(remainingSeconds)}`
                        : "--:--"}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-grayscale-9">
                      Restante
                    </span>
                  </div>
                </div>
              </div>

              {/* Transport controls */}
              <div className="mt-6 flex items-center justify-center gap-3 sm:gap-5">
                {tracks.length > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevTrack}
                    title="Pista anterior ([)"
                    aria-label="Pista anterior"
                    className="flex size-10 cursor-pointer items-center justify-center rounded-full text-grayscale-11 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-3 hover:text-grayscale-12 active:scale-[0.94] dark:hover:bg-white/[0.08]"
                  >
                    <SkipBackIcon size={18} weight="fill" aria-hidden />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  title="Retroceder 10 segundos (J)"
                  aria-label="Retroceder 10 segundos"
                  className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-grayscale-11 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-3 hover:text-grayscale-12 active:scale-[0.94] dark:hover:bg-white/[0.08]"
                >
                  <ArrowCounterClockwiseIcon size={20} aria-hidden />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -bottom-0.5 font-mono text-[9px] font-bold text-grayscale-10"
                  >
                    10
                  </span>
                </button>

                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pausar audio" : "Reproducir audio"}
                  title={
                    isPlaying ? "Pausar (Espacio)" : "Reproducir (Espacio)"
                  }
                  className="flex size-14 cursor-pointer items-center justify-center rounded-full bg-grayscale-12 text-grayscale-1 shadow-[0_6px_18px_-6px_rgba(28,22,16,0.35)] transition-[background-color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-11 active:scale-[0.94]"
                >
                  {isBuffering && !hasError ? (
                    <SpinnerGapIcon
                      size={22}
                      weight="bold"
                      className="animate-spin"
                      aria-hidden
                    />
                  ) : isPlaying ? (
                    <PauseIcon size={22} weight="fill" aria-hidden />
                  ) : (
                    <PlayIcon
                      size={22}
                      weight="fill"
                      className="translate-x-[1px]"
                      aria-hidden
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  title="Adelantar 10 segundos (L)"
                  aria-label="Adelantar 10 segundos"
                  className="relative flex size-11 cursor-pointer items-center justify-center rounded-full text-grayscale-11 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-3 hover:text-grayscale-12 active:scale-[0.94] dark:hover:bg-white/[0.08]"
                >
                  <ArrowClockwiseIcon size={20} aria-hidden />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -bottom-0.5 font-mono text-[9px] font-bold text-grayscale-10"
                  >
                    10
                  </span>
                </button>

                {tracks.length > 1 && (
                  <button
                    type="button"
                    onClick={handleNextTrack}
                    title="Pista siguiente (])"
                    aria-label="Pista siguiente"
                    className="flex size-10 cursor-pointer items-center justify-center rounded-full text-grayscale-11 transition-[background-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:bg-grayscale-3 hover:text-grayscale-12 active:scale-[0.94] dark:hover:bg-white/[0.08]"
                  >
                    <SkipForwardIcon size={18} weight="fill" aria-hidden />
                  </button>
                )}
              </div>

              {/* Secondary studio controls: Speed, Loop, Volume */}
              <div className="mt-6 flex w-full flex-wrap items-center justify-between gap-3 border-t border-[var(--card-divider)] pt-4">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={cyclePlaybackRate}
                    title="Cambiar velocidad de reproducción"
                    aria-label={`Velocidad de reproducción ${playbackRate}x`}
                    className={cn(
                      "inline-flex h-8 min-w-12 cursor-pointer items-center justify-center rounded-md border px-2 font-mono text-[11px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
                      playbackRate !== 1
                        ? "border-grayscale-6 bg-grayscale-3 text-grayscale-12 dark:border-white/[0.18] dark:bg-grayscale-4"
                        : "border-grayscale-4 bg-grayscale-1 text-grayscale-11 hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522]",
                    )}
                  >
                    {playbackRate}x
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoop((prev) => !prev)}
                    aria-pressed={loop}
                    title="Repetir en bucle (R)"
                    aria-label="Repetir en bucle"
                    className={cn(
                      "flex size-8 cursor-pointer items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8",
                      loop
                        ? "border-grayscale-6 bg-grayscale-12 text-grayscale-1"
                        : "border-grayscale-4 bg-grayscale-1 text-grayscale-11 hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522]",
                    )}
                  >
                    <RepeatIcon size={15} weight="bold" aria-hidden />
                  </button>
                </div>

                <div ref={volControlRef} className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    title={
                      effectiveVolume === 0
                        ? "Activar sonido (M)"
                        : "Silenciar (M)"
                    }
                    aria-label={
                      effectiveVolume === 0 ? "Activar sonido" : "Silenciar"
                    }
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md text-grayscale-11 transition-colors hover:bg-grayscale-3 hover:text-grayscale-12 dark:hover:bg-white/[0.08]"
                  >
                    {effectiveVolume === 0 ? (
                      <SpeakerSlashIcon size={16} aria-hidden />
                    ) : effectiveVolume < 0.5 ? (
                      <SpeakerLowIcon size={16} aria-hidden />
                    ) : (
                      <SpeakerHighIcon size={16} aria-hidden />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => adjustVolume(-0.1)}
                    disabled={effectiveVolume <= 0}
                    title="Bajar volumen"
                    aria-label="Bajar volumen"
                    className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-11 transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40 dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8"
                  >
                    <MinusIcon size={12} weight="bold" aria-hidden />
                  </button>

                  <div
                    ref={volTrackRef}
                    role="slider"
                    tabIndex={0}
                    data-dragging={isDraggingVolume ? "true" : "false"}
                    aria-label="Volumen"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={volumePercent}
                    aria-valuetext={`${volumePercent}%`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      volDraggingRef.current = true;
                      setIsDraggingVolume(true);
                      applyVolume(computeVolumeFromClientX(e.clientX));
                    }}
                    onPointerMove={(e) => {
                      if (!volDraggingRef.current) return;
                      applyVolume(computeVolumeFromClientX(e.clientX));
                    }}
                    onPointerUp={(e) => {
                      if (!volDraggingRef.current) return;
                      try {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      } catch {
                        // Ignore release errors
                      }
                      volDraggingRef.current = false;
                      setIsDraggingVolume(false);
                    }}
                    onPointerCancel={() => {
                      if (!volDraggingRef.current) return;
                      volDraggingRef.current = false;
                      setIsDraggingVolume(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                        e.preventDefault();
                        e.stopPropagation();
                        adjustVolume(-0.05);
                      } else if (
                        e.key === "ArrowRight" ||
                        e.key === "ArrowUp"
                      ) {
                        e.preventDefault();
                        e.stopPropagation();
                        adjustVolume(0.05);
                      } else if (e.key === "Home") {
                        e.preventDefault();
                        e.stopPropagation();
                        applyVolume(0, true);
                      } else if (e.key === "End") {
                        e.preventDefault();
                        e.stopPropagation();
                        applyVolume(1, false);
                      }
                    }}
                    className="group/vol relative flex h-7 w-24 cursor-pointer touch-none select-none items-center rounded-full sm:w-28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8"
                  >
                    <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-grayscale-4 dark:bg-grayscale-4/70">
                      <div
                        style={{ transform: `scaleX(${effectiveVolume})` }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left rounded-full bg-grayscale-12"
                      />
                    </div>
                    <div
                      style={{ left: `${effectiveVolume * 100}%` }}
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2"
                    >
                      <span className="block size-3 -translate-x-1/2 rounded-full bg-grayscale-12 shadow-sm ring-2 ring-[var(--card-panel-bg)] transition-transform duration-150 ease-[var(--ease-out-soft)] group-hover/vol:scale-125 group-data-[dragging=true]/vol:scale-125" />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => adjustVolume(0.1)}
                    disabled={effectiveVolume >= 1}
                    title="Subir volumen"
                    aria-label="Subir volumen"
                    className="flex size-7 cursor-pointer items-center justify-center rounded-md border border-grayscale-4 bg-grayscale-1 text-grayscale-11 transition-[background-color,border-color,color,transform] duration-150 ease-[var(--ease-out-soft)] hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40 dark:border-white/[0.1] dark:bg-[#1b1b1a] dark:hover:bg-[#252522] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand-8"
                  >
                    <PlusIcon size={12} weight="bold" aria-hidden />
                  </button>

                  <span className="w-8 text-right font-mono text-[10.5px] font-medium tabular-nums text-grayscale-10">
                    {volumePercent}%
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Multi-track queue drawer when project has multiple audio files */}
          {tracks.length > 1 && showQueue && (
            <section
              aria-label="Lista de pistas de audio"
              className="card-shell max-h-48 overflow-y-auto p-1.5"
            >
              <ul className="flex flex-col gap-0.5">
                {tracks.map((item, idx) => {
                  const active = idx === safeIndex;
                  const itemTitle = stripAudioExtension(item.title) || "Audio";
                  const itemFormat = getAudioFormatLabel(
                    item.fileName,
                    item.fileType,
                    item.url,
                  );

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectIndex(idx)}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors",
                          active
                            ? "bg-grayscale-12 text-grayscale-1"
                            : "text-grayscale-11 hover:bg-grayscale-2 hover:text-grayscale-12 dark:hover:bg-white/[0.06]",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={cn(
                              "w-5 shrink-0 font-mono text-[10.5px] tabular-nums",
                              active ? "text-grayscale-2" : "text-grayscale-9",
                            )}
                          >
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate text-xs font-medium">
                            {itemTitle}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 font-mono text-[10px] uppercase tracking-wider",
                            active ? "text-grayscale-3" : "text-grayscale-9",
                          )}
                        >
                          {itemFormat}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </main>
    </div>,
    document.body,
  );
}
