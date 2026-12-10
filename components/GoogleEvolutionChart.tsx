"use client";

import { AreaChart, Card, Text, Title } from "@tremor/react";
import { fmtNumber } from "@/lib/format";
import type { GooglePoint } from "@/lib/google";

interface GoogleEvolutionChartProps {
  data: GooglePoint[];
  locationName?: string;
}

export function GoogleEvolutionChart({
  data,
  locationName,
}: GoogleEvolutionChartProps) {
  return (
    <Card>
      <Title>
        Evolución en Google (CSV){locationName ? ` — ${locationName}` : ""}
      </Title>
      <AreaChart
        className="mt-4 h-80"
        data={data}
        index="label"
        categories={["impresiones", "clics"]}
        colors={["blue", "emerald"]}
        valueFormatter={fmtNumber}
        yAxisWidth={48}
      />
      <Text className="mt-2">
        impresiones = apariciones en búsquedas · clics = clics por tramo en el
        CSV
      </Text>
    </Card>
  );
}
