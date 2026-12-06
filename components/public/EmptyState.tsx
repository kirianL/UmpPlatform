import { cn } from "@/helpers/classname-helper";

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "card flex flex-col items-center justify-center gap-3 px-6 py-14 text-center",
        className,
      )}
    >
      {icon && (
        <div className="flex size-11 items-center justify-center rounded-xl border border-grayscale-3 bg-grayscale-2 text-grayscale-9">
          {icon}
        </div>
      )}
      <div className="space-y-1">
        <p className="text-sm font-semibold tracking-tight text-grayscale-12">
          {title}
        </p>
        {description && (
          <p className="mx-auto max-w-sm text-[13px] leading-relaxed text-grayscale-10">
            {description}
          </p>
        )}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
