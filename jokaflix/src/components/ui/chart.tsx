"use client";

import * as React from "react";
import {
  Legend,
  ResponsiveContainer,
  Tooltip,
  type TooltipProps,
} from "recharts";
import { cn } from "../../lib/utils";

type ChartTheme = { light?: string; dark?: string };
type ChartConfigItem = {
  label?: React.ReactNode;
  icon?: React.ComponentType;
  color?: string;
  theme?: ChartTheme;
};
type ChartConfig = Record<string, ChartConfigItem>;

const ChartContext = React.createContext<ChartConfig>({});

function ChartContainer({
  id,
  config,
  className,
  children,
  style,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ReactNode;
}) {
  const generatedId = React.useId().replace(/:/g, "");
  const chartId = `chart-${id || generatedId}`;
  const colorVariables = Object.fromEntries(
    Object.entries(config).flatMap(([key, item]) => {
      const color = item.color || item.theme?.light || item.theme?.dark;
      return color ? [[`--color-${key}`, color]] : [];
    }),
  ) as React.CSSProperties;

  return (
    <ChartContext.Provider value={config}>
      <div
        data-slot="chart"
        data-chart={chartId}
        className={cn("relative h-full w-full", className)}
        style={{ ...colorVariables, ...style }}
        {...props}
      >
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

type ChartTooltipContentProps = {
  active?: boolean;
  payload?: Array<{
    color?: string;
    dataKey?: string | number;
    name?: string | number;
    value?: unknown;
  }>;
  label?: unknown;
  formatter?: (value: unknown, name: unknown) => unknown;
  hideLabel?: boolean;
  className?: string;
};

function ChartTooltipContent({
  active,
  payload,
  label,
  formatter,
  hideLabel = false,
  className,
}: ChartTooltipContentProps) {
  const config = React.useContext(ChartContext);
  if (!active || !payload?.length) return null;

  return (
    <div className={cn("shadcn-chart-tooltip", className)}>
      {!hideLabel && label != null && <p className="shadcn-chart-tooltip-label">{String(label)}</p>}
      <div className="shadcn-chart-tooltip-items">
        {payload.map((item, index) => {
          const key = String(item.dataKey ?? item.name ?? index);
          const itemConfig = config[key];
          const itemName = itemConfig?.label ?? item.name ?? key;
          const formatted = formatter?.(item.value, item.name ?? item.dataKey);
          const [value, name] = Array.isArray(formatted)
            ? formatted
            : [formatted ?? item.value, itemName];

          return (
            <div className="shadcn-chart-tooltip-item" key={`${key}-${index}`}>
              <span
                className="shadcn-chart-tooltip-indicator"
                style={{ backgroundColor: item.color || itemConfig?.color || "var(--primary)" }}
              />
              <span>{String(name)}</span>
              <strong>{String(value)}</strong>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ChartTooltip = Tooltip as typeof Tooltip;
const ChartLegend = Legend;

export { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend };
export type { ChartConfig, ChartTooltipContentProps, TooltipProps };
