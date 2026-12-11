const API = "https://api.vercel.com/v1/query/web-analytics/visits/aggregate";

export type Site = { id: string; name: string };
export type Day = { date: string; views: number };

export function sites(): Site[] {
  return (process.env.PROJECTS ?? "")
    .split(",")
    .filter(Boolean)
    .map((s) => {
      const [id, name] = s.split(":");
      return { id: id.trim(), name: (name ?? id).trim() };
    });
}
export async function visitsByDay(projectId: string): Promise<Day[]> {
  const now = new Date();
  const todayISO = now.toISOString().slice(0, 10);
  const since = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);

  const qs = new URLSearchParams({
    projectId,
    by: "day",
    since,
    until: todayISO,
  });
  if (process.env.VERCEL_TEAM_ID) qs.set("teamId", process.env.VERCEL_TEAM_ID);

  const r = await fetch(`${API}?${qs}`, {
    headers: { Authorization: `Bearer ${process.env.DASHBOARD_VERCEL_TOKEN}` },
    next: { revalidate: 3600 },
  });
  if (!r.ok) throw new Error(`Vercel ${r.status}: ${await r.text()}`);

  const j = await r.json();
  const rows: any[] = j.data ?? j.results ?? [];

  const mapped = rows.map((x) => {
    const raw = String(x.timestamp ?? x.date ?? x.day);
    return {
      iso: raw.slice(0, 10),
      views: Number(x.pageviews ?? x.count ?? x.pageViews ?? x.visits ?? 0),
    };
  });

  const filtered = mapped.filter((d) => d.iso <= todayISO);

  return filtered.map((d) => ({
    date: d.iso.slice(8, 10),
    views: d.views,
  }));
}
