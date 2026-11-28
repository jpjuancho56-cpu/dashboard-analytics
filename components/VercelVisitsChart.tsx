"use client";

import { AreaChart, Card, Title } from "@tremor/react";
import { fmtNumber } from "@/lib/format";

interface VercelVisitsChartProps {
  data: Record<string, string | number>[];
  categories: string[];
}

const CHART_COLORS = ["blue", "emerald", "amber", "violet", "rose"];

export function VercelVisitsChart({
  data,
  categories,
}: VercelVisitsChartProps) {
  return (
    <Card>
      <Title>Vistas por día</Title>
      <AreaChart
        className="mt-4 h-72"
        data={data}
        index="date"
        categories={categories}
        colors={CHART_COLORS}
        valueFormatter={fmtNumber}
        yAxisWidth={48}
      />
    </Card>
  );
}
