"use client";

import { BarChart, Card, Text, Title } from "@tremor/react";
import { fmtNumber, type LocationStat } from "@/lib/format";

interface GoogleActionsChartProps {
  locations: LocationStat[];
}

export function GoogleActionsChart({ locations }: GoogleActionsChartProps) {
  const chartData = locations.map((loc) => ({
    name: loc.name,
    impresiones: loc.calls,
    clics: loc.website,
    direcciones: loc.directions,
  }));

  return (
    <Card>
      <Title>Rendimiento en Google (CSV local)</Title>
      <BarChart
        className=" h-80"
        index="name"
        categories={["impresiones", "clics"]}
        data={chartData}
        colors={["blue", "emerald"]}
        valueFormatter={fmtNumber}
        yAxisWidth={48}
      />
      <Text className="mt-2">
        impresiones = veces que apareció en búsquedas · clics = clics
        registrados en el CSV
      </Text>
    </Card>
  );
}
