import { cn } from "@/helpers/classname-helper";

type PageContainerProps = {
  children: React.ReactNode;
  className?: string;
  size?: "default" | "wide" | "full";
};

export default function PageContainer({
  children,
  className,
  size = "wide",
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "w-full flex-1",
        size === "default" && "mx-auto max-w-4xl",
        className,
      )}
    >
      {children}
    </div>
  );
}
