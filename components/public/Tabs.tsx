import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { cn } from "@/helpers/classname-helper";

type TabItem = {
  value: string;
  label: React.ReactNode;
  content: React.ReactNode;
};

const Root = ({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Root>) => (
  <BaseTabs.Root className={cn("relative", className)} {...props} />
);

const List = ({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) => (
  <BaseTabs.List
    className={cn(
      "no-scrollbar relative flex w-fit max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto overscroll-x-contain touch-pan-x rounded-xl bg-grayscale-2 p-1 dark:border dark:border-white/[0.09] dark:bg-[#161614]",
      className,
    )}
    {...props}
  />
);

const Tab = ({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) => (
  <BaseTabs.Tab
    className={cn(
      "relative z-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-grayscale-10 transition-[color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-grayscale-12 active:scale-[0.98] data-active:text-grayscale-12 sm:px-3 sm:text-[13px]",
      className,
    )}
    {...props}
  />
);

const Indicator = ({
  className,
  style,
  ...props
}: React.ComponentProps<typeof BaseTabs.Indicator>) => (
  <BaseTabs.Indicator
    className={cn(
      "absolute rounded-lg border border-black/[0.04] bg-grayscale-1 shadow-[0_1px_2px_rgba(28,22,16,0.08)] transition-[left,top,width,height,opacity,transform] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)] dark:border-white/[0.12] dark:bg-[#252522] dark:shadow-[0_1px_2px_rgba(0,0,0,0.45)]",
      className,
    )}
    style={{
      left: "var(--active-tab-left)",
      top: "var(--active-tab-top)",
      width: "var(--active-tab-width)",
      height: "var(--active-tab-height)",
      ...style,
    }}
    {...props}
  />
);

const Panel = ({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Panel>) => (
  <BaseTabs.Panel className={cn("tab-panel-enter", className)} {...props} />
);

export const Tabs = {
  Component: ({ items }: { items: TabItem[] }) => (
    <Root>
      <List>
        {items.map((item) => (
          <Tab key={item.value} value={item.value}>
            {item.label}
          </Tab>
        ))}
        <Indicator />
      </List>
      {items.map((item) => (
        <Panel key={item.value} value={item.value} className="mt-4">
          {item.content}
        </Panel>
      ))}
    </Root>
  ),
  Root,
  List,
  Tab,
  Indicator,
  Panel,
};

export default Tabs;
