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
          <DonutChart
            className="mt-4 h-80"
            data={surfaces}
            category="value"
            index="name"
            valueFormatter={(d) => fmt(d)}
            colors={["blue", "violet", "emerald", "amber"]}
          />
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
          <AreaChart
            data={chart}
            index="fecha"
            categories={["Vistas"]}
            colors={["blue"]}
            valueFormatter={(d) => fmt(d)}
            yAxisWidth={40}
          />
        </Card>
        <Card>
          <Text>Clics · {range}</Text>
          <Metric>{fmt(totClicks)}</Metric>
          <AreaChart
            data={chart}
            index="fecha"
            categories={["Clics"]}
            colors={["emerald"]}
            valueFormatter={(d) => fmt(d)}
            yAxisWidth={40}
            allowDecimals={false}
          />
        </Card>
      </Grid>
      <Card className="w-full p-4 sm:p-6">
        <Title className="text-base sm:text-lg">
          Qué buscan quienes te encuentran
        </Title>
        <Table className="mt-4 w-full">
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-full px-2 py-2 text-xs sm:px-4 sm:py-3 sm:text-sm">
                Consulta
              </TableHeaderCell>
              <TableHeaderCell className="px-2 py-2 text-right text-xs sm:px-4 sm:py-3 sm:text-sm">
                Vistas
              </TableHeaderCell>
              <TableHeaderCell className="px-2 py-2 text-right text-xs sm:px-4 sm:py-3 sm:text-sm">
                Clics
              </TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {[...queries]
              .sort((a, c) => c.impressions - a.impressions)
              .slice(0, 10)
              .map((q) => (
                <TableRow key={q.query}>
                  <TableCell className="max-w-[190px] truncate px-2 py-2 text-xs sm:max-w-none sm:whitespace-normal sm:px-4 sm:py-3 sm:text-sm">
                    <span title={q.query}>{q.query}</span>
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right text-xs tabular-nums sm:px-4 sm:py-3 sm:text-sm">
                    {fmt(q.impressions)}
                  </TableCell>
                  <TableCell className="px-2 py-2 text-right text-xs tabular-nums sm:px-4 sm:py-3 sm:text-sm">
                    {fmt(q.clicks)}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}
