import { cn } from "@/helpers/classname-helper";

type StatCardProps = {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  className?: string;
  detail?: string;
  style?: React.CSSProperties;
  index?: number;
};

const SPARK_BARS = [
  { id: "b1", height: 38, active: false },
  { id: "b2", height: 56, active: false },
  { id: "b3", height: 44, active: false },
  { id: "b4", height: 72, active: true },
  { id: "b5", height: 60, active: true },
  { id: "b6", height: 88, active: true },
] as const;

const TICK_SLOTS = [
  { id: "t1", active: true },
  { id: "t2", active: true },
  { id: "t3", active: true },
  { id: "t4", active: true },
  { id: "t5", active: true },
  { id: "t6", active: true },
  { id: "t7", active: true },
  { id: "t8", active: false },
  { id: "t9", active: false },
  { id: "t10", active: false },
] as const;

export default function StatCard({
  label,
  value,
  icon,
  className,
  detail,
  style,
  index = 0,
}: StatCardProps) {
  const toneClass =
    index % 3 === 1
      ? "bg-accent-9 dark:bg-accent-8"
      : index % 3 === 2
        ? "bg-amber-9 dark:bg-amber-8"
        : "bg-grayscale-7 dark:bg-grayscale-8";

  const dotClass =
    index % 3 === 1
      ? "bg-accent-9"
      : index % 3 === 2
        ? "bg-amber-9"
        : "bg-grayscale-8";

  const valorLargo = String(value).length;
  const valorClass =
    valorLargo >= 9
      ? "text-[17px] min-[400px]:text-[19px] sm:text-[23px]"
      : valorLargo >= 7
        ? "text-[19px] min-[400px]:text-[20px] sm:text-[23px]"
        : "text-[21px] sm:text-[23px]";

  return (
    <div
      className={cn(
        "card-shell card-shell-hover flex min-w-0 flex-col",
        className,
      )}
      style={style}
    >
      <div className="card-panel flex min-w-0 flex-1 flex-col justify-between px-3 py-3 sm:px-4 sm:py-3.5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              aria-hidden
              className={cn("size-1.5 shrink-0 rounded-full", dotClass)}
            />
            <span className="truncate font-mono text-[10px] font-medium uppercase tracking-[0.03em] text-grayscale-9 sm:text-[11px] sm:tracking-[0.06em]">
              {label}
            </span>
          </div>
          {icon && (
            <span
              aria-hidden
              className="flex size-5.5 shrink-0 items-center justify-center rounded-full border border-grayscale-3/90 bg-grayscale-1 text-grayscale-10 shadow-2xs sm:size-6.5 dark:border-grayscale-4/70 dark:bg-grayscale-3"
            >
              {icon}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex min-w-0 flex-col gap-2.5">
          <div className="flex min-w-0 items-end justify-between gap-1.5 sm:gap-2">
            <p
              className={cn(
                "num min-w-0 truncate py-1 font-mono 2xl:text-[26px] font-bold leading-tight tracking-tight text-grayscale-12 tabular-nums",
                valorClass,
              )}
            >
              {value}
            </p>
            <div
              aria-hidden
              className={cn(
                "flex h-6 shrink-0 items-end gap-[2.5px]",
                valorLargo >= 9 && "max-sm:hidden",
              )}
            >
              {SPARK_BARS.map((bar) => (
                <span
                  key={bar.id}
                  className={cn(
                    "w-[2.5px] rounded-full transition-colors duration-300",
                    bar.active
                      ? toneClass
                      : "bg-grayscale-4 dark:bg-grayscale-5",
                  )}
                  style={{ height: `${bar.height}%` }}
                />
              ))}
            </div>
          </div>

          <div aria-hidden className="grid grid-cols-10 gap-1 pt-0.5">
            {TICK_SLOTS.map((tick) => (
              <span
                key={tick.id}
                className={cn(
                  "h-1 rounded-full",
                  tick.active
                    ? toneClass
                    : "bg-grayscale-3 dark:bg-grayscale-4",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-3 py-2 text-[10px] text-grayscale-9 sm:px-4 sm:text-[11px]">
        <span className="truncate font-medium">{detail || "Resumen"}</span>
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.04em] text-grayscale-8">
          Período
        </span>
      </div>
    </div>
  );
}
