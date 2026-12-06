import { cn } from "@/helpers/classname-helper";

type BadgeVariant = "green" | "red" | "orange" | "accent" | "gray";

const variantClasses: Record<BadgeVariant, string> = {
  green: "bg-green-3 text-green-11",
  red: "bg-red-3 text-red-11",
  orange: "bg-orange-3 text-orange-11",
  accent: "bg-accent-3 text-accent-11",
  gray: "bg-grayscale-3 text-grayscale-11",
};

type BadgeProps = {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
};

export default function Badge({
  variant = "gray",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "badge w-fit shrink-0 justify-center px-2 py-0.5 text-[11px]",
        variantClasses[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
