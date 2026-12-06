import { cn } from "@/helpers/classname-helper";

export default function Card({
  children,
  ...props
}: { children: React.ReactNode } & React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "card-shell flex flex-col p-1.5 text-grayscale-12",
        props.className,
      )}
    >
      {children}
    </div>
  );
}
