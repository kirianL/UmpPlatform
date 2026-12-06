import { cn } from "@/helpers/classname-helper";

export default function TextLink({ ...props }: React.ComponentProps<"a">) {
  return (
    <a
      {...props}
      className={cn(
        "inline text-[13px] font-medium leading-none text-accent-11 underline-offset-4 transition-colors hover:text-accent-10 hover:underline",
        props.className,
      )}
    >
      {props.children}
    </a>
  );
}
