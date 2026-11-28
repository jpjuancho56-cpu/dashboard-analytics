import { Card, Grid, Metric, Text } from "@tremor/react";
import { fmtNumber } from "@/lib/format";

interface KpiGridProps {
  totalViews: number;
  interactions: number;
  avgRating: number | null;
}

export function KpiGrid({ totalViews, interactions, avgRating }: KpiGridProps) {
  return (
    <Grid numItemsSm={3} className="gap-4">
      <Card>
        <Text>Vistas de página (Vercel)</Text>
        <Metric>{fmtNumber(totalViews)}</Metric>
      </Card>
      <Card>
        <Text>Interacciones en Google</Text>
        <Metric>{fmtNumber(interactions)}</Metric>
      </Card>
      <Card>
        <Text>Calificación promedio</Text>
        <Metric>{avgRating !== null ? avgRating.toFixed(1) : "—"}</Metric>
      </Card>
    </Grid>
  );
}
