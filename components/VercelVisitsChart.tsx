"use client";

import { AreaChart, Card, Metric, Title, Text } from "@tremor/react";
import { fmtNumber } from "@/lib/format";

interface VercelVisitsChartProps {
  series: Record<string, string | number>[];
  categories: string[];
  totalViews: number;
}

const CHART_COLORS = ["blue", "emerald", "amber", "violet", "rose"];

export function VercelVisitsChart({
  series,
  totalViews,
  categories,
}: VercelVisitsChartProps) {
  const fmt = (n: number) => n.toLocaleString("es-UY");

  return (
    <Card>
      <Text>Vistas de la página web</Text>
      <Metric>{fmt(totalViews)}</Metric>
      <div className="mt-4 h-64">
        <AreaChart
          data={series}
          index="date"
          categories={categories}
          colors={["blue", "emerald", "amber", "violet", "rose"]}
          valueFormatter={fmt}
          yAxisWidth={48}
        />
      </div>
    </Card>
  );
}
