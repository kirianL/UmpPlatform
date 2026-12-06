import { cn } from "@/helpers/classname-helper";

type ButtonSharedProps = {
  variant?: "primary" | "secondary";
  className?: string;
  children: React.ReactNode;
};

type ButtonProps =
  | (ButtonSharedProps & React.ComponentPropsWithoutRef<"button">)
  | (ButtonSharedProps &
      React.ComponentPropsWithoutRef<"a"> & {
        href: string;
      });

export default function Button(props: ButtonProps) {
  const { variant = "primary", className } = props;
  const baseClasses =
    "inline-flex h-9 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-md px-3.5 text-[12.5px] font-medium outline-grayscale-9 transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

  const variantClasses = {
    primary:
      "border border-transparent bg-grayscale-12 text-grayscale-1 shadow-[0_1px_2px_rgba(28,22,16,0.14)] hover:bg-grayscale-11 dark:hover:bg-grayscale-11",
    secondary:
      "border border-grayscale-4 bg-grayscale-1 text-grayscale-11 shadow-[0_1px_2px_rgba(28,22,16,0.04)] hover:border-grayscale-5 hover:bg-grayscale-2 hover:text-grayscale-12 dark:border-grayscale-4 dark:bg-grayscale-2 dark:hover:bg-grayscale-3",
  };

  const classes = cn(baseClasses, variantClasses[variant], className);

  if ("href" in props) {
    const {
      variant: _variant,
      className: _className,
      children,
      ...anchorProps
    } = props;

    return (
      <a className={classes} {...anchorProps}>
        {children}
      </a>
    );
  }

  const {
    variant: _variant,
    className: _className,
    children,
    ...buttonProps
  } = props;

  return (
    <button className={classes} {...buttonProps}>
      {children}
    </button>
  );
}
