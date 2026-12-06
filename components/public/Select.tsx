import { cn } from "@/helpers/classname-helper";

type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = {
  label?: string;
  id?: string;
  options: SelectOption[];
  placeholder?: string;
} & Omit<React.ComponentProps<"select">, "children">;

export default function Select({
  label,
  id,
  options,
  placeholder,
  className,
  ...props
}: SelectProps) {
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
      <select
        id={id}
        className={cn(
          "campo w-full min-w-0 cursor-pointer appearance-none px-3 py-2 pr-8 text-sm text-grayscale-12 outline-none",
          className,
        )}
        {...props}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
