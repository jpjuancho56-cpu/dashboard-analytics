"use client";

import { BarChart, Card, Text, Title } from "@tremor/react";
import { fmtNumber, type LocationStat } from "@/lib/format";

interface GoogleActionsChartProps {
  locations: LocationStat[];
}

export function GoogleActionsChart({ locations }: GoogleActionsChartProps) {
  const chartData = locations.map((loc) => ({
    name: loc.name,
    calls: loc.calls,
    website: loc.website,
    directions: loc.directions,
  }));

  return (
    <Card>
      <Title>Acciones en Google por ficha</Title>
      <BarChart
        className="mt-4 h-72"
        index="name"
        categories={["calls", "website", "directions"]}
        data={chartData}
        colors={["blue", "emerald", "amber"]}
        valueFormatter={fmtNumber}
        yAxisWidth={48}
      />
      <Text className="mt-2">
        calls = llamadas · website = clics al sitio · directions = pedidos de
        cómo llegar
      </Text>
    </Card>
  );
}
