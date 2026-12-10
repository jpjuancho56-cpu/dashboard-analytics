import { Callout, Text, Title } from "@tremor/react";
import { sites, visitsByDay } from "@/lib/vercel";
import { locationStats } from "@/lib/google";
import { buildDailySeries, type LocationStat } from "@/lib/format";
import { KpiGrid } from "@/components/KpiGrid";
import { VercelVisitsChart } from "@/components/VercelVisitsChart";
import { GoogleEvolutionChart } from "@/components/GoogleEvolutionChart";

export const revalidate = 3600;

export default async function Page() {
  const siteList = sites();
  const [vercel, google] = await Promise.allSettled([
    Promise.all(siteList.map((s) => visitsByDay(s.id))),
    locationStats(),
  ]);

  const series =
    vercel.status === "fulfilled"
      ? buildDailySeries(siteList, vercel.value)
      : [];

  const totalViews =
    vercel.status === "fulfilled"
      ? vercel.value.flat().reduce((acc, day) => acc + day.views, 0)
      : 0;

  const locs: LocationStat[] =
    google.status === "fulfilled" ? google.value : [];
  const interactions = locs.reduce(
    (acc, loc) => acc + loc.calls + loc.website + loc.directions,
    0,
  );
  const rated = locs.filter((loc) => typeof loc.rating === "number");
  const avgRating = rated.length
    ? rated.reduce((acc, loc) => acc + (loc.rating ?? 0), 0) / rated.length
    : null;

  const gbpSeries = locs[0]?.series ?? [];
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <header>
        <Title className="text-2xl">Resumen de los últimos 30 días</Title>
        <Text>Sitios en Vercel y fichas de Google Business Profile</Text>
      </header>

      {vercel.status === "rejected" && (
        <Callout title="No se pudo leer Vercel" color="rose">
          {String(vercel.reason)}
        </Callout>
      )}

      {google.status === "rejected" && (
        <Callout title="No se pudo leer Google Business Profile" color="rose">
          {String(google.reason)}
        </Callout>
      )}

      <KpiGrid
        totalViews={totalViews}
        interactions={interactions}
        avgRating={avgRating}
      />

      <VercelVisitsChart
        data={series}
        categories={siteList.map((s) => s.name)}
      />

      <GoogleEvolutionChart data={gbpSeries} locationName={locs[0]?.name} />
    </main>
  );
}
