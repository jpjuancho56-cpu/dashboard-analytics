"use client";

import { sum, day, fmt } from "@/lib/format";
import { readCsvReport } from "@/lib/gbp-csv";
import {
  Text,
  Title,
  Grid,
  Card,
  Metric,
  DonutChart,
  BarList,
  AreaChart,
  Table,
  TableHead,
  TableRow,
  TableHeaderCell,
  TableBody,
  TableCell,
} from "@tremor/react";

export function ProfileSection({
  report,
}: {
  report: Awaited<ReturnType<typeof readCsvReport>>;
}) {
  const { business: b, daily, queries, countries } = report;
  const views = sum(
    b,
    (x) => x.searchMobile + x.searchDesktop + x.mapsMobile + x.mapsDesktop,
  );

  const calls = sum(b, (x) => x.calls);
  const directions = sum(b, (x) => x.directions);
  const website = sum(b, (x) => x.website);
  const interactions =
    calls + directions + website + sum(b, (x) => x.messages + x.bookings);

  const cards = [
    {
      label: "Interacciones con el Perfil",
      value: interactions,
      color: "blue",
    },
    { label: "Personas que vieron el Perfil", value: views, color: "violet" },
    { label: "Llamadas", value: calls, color: "emerald" },
    { label: "Cómo llegar", value: directions, color: "amber" },
    { label: "Clics al sitio web", value: website, color: "rose" },
  ] as const;

  const surfaces = [
    { name: "Búsqueda · móvil", value: sum(b, (x) => x.searchMobile) },
    { name: "Búsqueda · escritorio", value: sum(b, (x) => x.searchDesktop) },
    { name: "Maps · móvil", value: sum(b, (x) => x.mapsMobile) },
    { name: "Maps · escritorio", value: sum(b, (x) => x.mapsDesktop) },
  ];

  const chart = daily.map((d) => ({
    fecha: day(d.date),
    Vistas: d.impressions,
    Clics: d.clicks,
  }));
  const totClicks = sum(daily, (d) => d.clicks);
  const totImpr = sum(daily, (d) => d.impressions);
  const range = daily.length
    ? `${day(daily[0].date)} al ${day(daily[daily.length - 1].date)}`
    : "";

  return (
    <section className="space-y-4">
      <Title>Perfil de Negocio de Google{b[0] ? ` · ${b[0].name}` : ""}</Title>

      <Grid numItemsSm={2} numItemsLg={5} className="gap-4">
        {cards.map((c) => (
          <Card key={c.label} decoration="top" decorationColor={c.color}>
            <Text>{c.label}</Text>
            <Metric>{fmt(c.value)}</Metric>
          </Card>
        ))}
      </Grid>

      <Grid numItemsLg={2} className="gap-4">
        <Card>
          <Title>Dónde vieron tu Perfil</Title>
          <div className="mt-4 h-80">
            <DonutChart
              className="mt-4 h-80"
              data={surfaces}
              category="value"
              index="name"
              valueFormatter={(d) => fmt(d)}
              colors={["blue", "violet", "emerald", "amber"]}
            />
          </div>
        </Card>
        <Card>
          <Title>Países (búsquedas)</Title>
          <BarList
            className="mt-4"
            valueFormatter={(d: number) => fmt(d)}
            data={countries.map((c) => ({
              name: c.country,
              value: c.impressions,
            }))}
          />
          <Text className="mt-2">Ordenado por vistas</Text>
        </Card>
      </Grid>

      <Grid numItemsLg={2} className="gap-4">
        <Card>
          <Text>Veces que tu negocio apareció en Google · {range}</Text>
          <Metric>{fmt(totImpr)}</Metric>
          <div className="mt-4 h-64">
            <AreaChart
              data={chart}
              index="fecha"
              categories={["Vistas"]}
              colors={["blue"]}
              valueFormatter={(d) => fmt(d)}
              yAxisWidth={40}
            />
          </div>
        </Card>
        <Card>
          <Text>Clics · {range}</Text>
          <Metric>{fmt(totClicks)}</Metric>
          <div className="mt-4 h-64">
            <AreaChart
              data={chart}
              index="fecha"
              categories={["Clics"]}
              colors={["emerald"]}
              valueFormatter={(d) => fmt(d)}
              yAxisWidth={40}
              allowDecimals={false}
            />
          </div>
        </Card>
      </Grid>

      <Card>
        <Title>Qué buscan quienes te encuentran</Title>
        <Table className="mt-4">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Consulta</TableHeaderCell>
              <TableHeaderCell className="text-right">Vistas</TableHeaderCell>
              <TableHeaderCell className="text-right">Clics</TableHeaderCell>
              <TableHeaderCell className="text-right">Posición</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {[...queries]
              .sort((a, c) => c.impressions - a.impressions)
              .slice(0, 10)
              .map((q) => (
                <TableRow key={q.query}>
                  <TableCell>{q.query}</TableCell>
                  <TableCell className="text-right">
                    {fmt(q.impressions)}
                  </TableCell>
                  <TableCell className="text-right">{fmt(q.clicks)}</TableCell>
                  <TableCell className="text-right">
                    {q.position.toFixed(1)}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}
