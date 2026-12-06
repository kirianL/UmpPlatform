import { cn } from "@/helpers/classname-helper";

type InputProps = {
  label?: string;
  id?: string;
} & React.ComponentProps<"input">;

export default function Input({ label, id, className, ...props }: InputProps) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="section-label font-mono uppercase tracking-[0.06em]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={cn(
          "campo w-full min-w-0 px-3 py-2 text-sm text-grayscale-12 outline-none placeholder:truncate",
          className,
        )}
        {...props}
      />
    </div>
  );
}
