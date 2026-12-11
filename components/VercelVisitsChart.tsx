"use client";

import { AreaChart, Card, Metric, Title, Text } from "@tremor/react";
import { CustomTooltips } from "./CustomTooltips";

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
    <Card className="max-sm:p-3">
      <Text className=" max-sm:text-sm max-sm:p-2">
        Vistas de la página web
      </Text>
      <Metric className="max-sm:text-md max-sm:p-2"> {fmt(totalViews)}</Metric>
      <AreaChart
        data={series}
        index="date"
        categories={categories}
        colors={["blue", "emerald", "amber", "violet", "rose"]}
        valueFormatter={fmt}
        yAxisWidth={25}
        xAxisLabel="Días"
        customTooltip={CustomTooltips}
      />
    </Card>
  );
}
