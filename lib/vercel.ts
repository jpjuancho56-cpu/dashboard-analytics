const API = "https://api.vercel.com/v1/query/web-analytics/visits/aggregate";
const iso = (d: Date) => d.toISOString().slice(0, 10);

export type Site = { id: string; name: string };
export type Day = { date: string; views: number };

export function sites(): Site[] {
  return (process.env.VERCEL_PROJECTS ?? "")
    .split(",")
    .filter(Boolean)
    .map((s) => {
      const [id, name] = s.split(":");
      return { id: id.trim(), name: (name ?? id).trim() };
    });
}

export async function visitsByDay(
  projectId: string,
  days = 30,
): Promise<Day[]> {
  const qs = new URLSearchParams({
    projectId,
    by: "day",
    since: iso(new Date(Date.now() - days * 864e5)),
    until: iso(new Date()),
  });
  if (process.env.VERCEL_TEAM_ID) qs.set("teamId", process.env.VERCEL_TEAM_ID);

  const r = await fetch(`${API}?${qs}`, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN}` },
    next: { revalidate: 3600 },
  });
  if (!r.ok) throw new Error(`Vercel ${r.status}: ${await r.text()}`);

  const j = await r.json();
  // Normalizador tolerante: ajústalo al esquema real que veas en tu respuesta.
  const rows: any[] = j.data ?? j.results ?? [];
  return rows.map((x) => ({
    date: String(x.timestamp ?? x.date ?? x.day).slice(0, 10),
    views: Number(x.pageviews ?? x.count ?? x.pageViews ?? x.visits ?? 0),
  }));
}
