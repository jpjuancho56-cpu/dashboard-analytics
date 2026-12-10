import { fmt } from "@/lib/format";
import { Card, Title, BarChart } from "@tremor/react";

type Props = {
  data: {
    name: string;
    calls: number;
    website: number;
    directions: number;
  }[];
};
export function GoogleChart({ data }: Props) {
  return (
    <Card>
      <Title>Acciones en Google por ficha</Title>
      <BarChart
        className="mt-4 h-72"
        index="name"
        categories={["calls", "website", "directions"]}
        data={data}
        colors={["blue", "emerald", "amber"]}
        valueFormatter={(d) => fmt(d)}
        yAxisWidth={48}
      />
    </Card>
  );
}
