import { Callout, Text, Title } from "@tremor/react";
import { sites, visitsByDay } from "@/lib/vercel";
import { gbpMode, locationStats } from "@/lib/google";
import { readCsvReport } from "@/lib/gbp-csv";
import { VercelVisitsChart } from "@/components/VercelVisitsChart";
import { ProfileSection } from "@/components/ProfileSection";
import { GoogleChart } from "@/components/GoogleChart";

const REFUGIO_PROJECT_ID = "prj_gswj1iewKHzABRv5EuBOCCHZVVDO";
const SERIES_KEY = "Vistas";
export const revalidate = 3600;

export default async function Page() {
  const list = sites();
  const refugioSite = list.find((s) => s.id === REFUGIO_PROJECT_ID);

  const csv = gbpMode() === "csv";
  const [vercel, google] = await Promise.allSettled([
    refugioSite ? visitsByDay(refugioSite.id) : Promise.resolve([]),
    csv ? readCsvReport() : locationStats(),
  ]);

  let series: Record<string, string | number>[] = [];
  let totalViews = 0;

  if (vercel.status === "fulfilled") {
    const byDate = new Map<string, Record<string, string | number>>();

    vercel.value.forEach((d) => {
      const row = byDate.get(d.date) ?? { date: d.date, [SERIES_KEY]: 0 };
      row[SERIES_KEY] = Number(row[SERIES_KEY] ?? 0) + d.views;
      totalViews += d.views;
      byDate.set(d.date, row);
    });
    series = [...byDate.values()].sort((a, b) =>
      String(a.date).localeCompare(String(b.date)),
    );
  }
  console.log(series);
  const report =
    csv && google.status === "fulfilled"
      ? (google.value as Awaited<ReturnType<typeof readCsvReport>>)
      : null;
  const apiLocs =
    !csv && google.status === "fulfilled"
      ? (google.value as Awaited<ReturnType<typeof locationStats>>)
      : [];

  const dataGoogle = apiLocs.map((l) => ({
    name: l.name,
    calls: l.calls,
    website: l.website,
    directions: l.directions,
  }));

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6 max-sm:p-3">
      <header>
        <Title className="text-2xl">Panel de analíticas</Title>
        <Text>Sitios en Vercel y Perfil de Negocio de Google</Text>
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

      <section className="space-y-4">
        <Title>Sitios web (Mes de Diciembre)</Title>
        <VercelVisitsChart
          categories={[SERIES_KEY]}
          series={series}
          totalViews={totalViews}
        />
      </section>

      {report && <ProfileSection report={report} />}

      {!csv && apiLocs.length > 0 && <GoogleChart data={dataGoogle} />}
    </main>
  );
}
