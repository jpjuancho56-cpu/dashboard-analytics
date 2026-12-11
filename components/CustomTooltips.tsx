import { fmt } from "@/lib/format";
import { CustomTooltipProps } from "@tremor/react";

export function CustomTooltips({ payload, label }: CustomTooltipProps) {
  if (!payload?.length) return null;
  return (
    <div className="rounded-tremor-default border border-tremor-border bg-tremor-background p-2 shadow-tremor-dropdown">
      <p className="text-tremor-label text-tremor-content">Día {label}</p>
      {payload.map((cat) => (
        <div key={cat.dataKey} className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: cat.color }}
          />
          <p className="text-tremor-default text-tremor-content">
            {cat.name}: {fmt(cat.value as number)}
          </p>
        </div>
      ))}
    </div>
  );
}
