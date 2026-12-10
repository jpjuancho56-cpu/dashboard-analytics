import { readCsvLocations } from "./gbp-csv";

export const gbpMode = () =>
  (process.env.GBP_DATA_MODE ?? "csv").trim().toLowerCase();

export type Loc = { id: string; name: string };
export type LocStats = {
  name: string;
  calls: number;
  website: number;
  directions: number;
  rating?: number;
  reviews?: number;
};

const METRICS = [
  "CALL_CLICKS",
  "WEBSITE_CLICKS",
  "BUSINESS_DIRECTION_REQUESTS",
];

export function locations(): Loc[] {
  return (process.env.GBP_LOCATIONS ?? "")
    .split(",")
    .filter(Boolean)
    .map((s) => {
      const [id, name] = s.split(":");
      return { id: id.trim(), name: (name ?? id).trim() };
    });
}

async function accessToken(): Promise<string> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN!,
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Google OAuth ${r.status}: ${await r.text()}`);
  return (await r.json()).access_token;
}

const ymd = (d: Date, p: string) =>
  `dailyRange.${p}.year=${d.getUTCFullYear()}&dailyRange.${p}.month=${d.getUTCMonth() + 1}&dailyRange.${p}.day=${d.getUTCDate()}`;

export async function locationStats(days = 30): Promise<LocStats[]> {
  if (gbpMode() === "csv") return readCsvLocations();

  const token = await accessToken();
  const headers = { Authorization: `Bearer ${token}` };
  const end = new Date(Date.now() - 3 * 864e5); // la API tiene ~2-3 días de retraso
  const start = new Date(end.getTime() - days * 864e5);

  return Promise.all(
    locations().map(async (loc) => {
      const url =
        `https://businessprofileperformance.googleapis.com/v1/locations/${loc.id}:fetchMultiDailyMetricsTimeSeries?` +
        METRICS.map((m) => `dailyMetrics=${m}`).join("&") +
        `&${ymd(start, "start_date")}&${ymd(end, "end_date")}`;
      const r = await fetch(url, { headers, next: { revalidate: 3600 } });
      if (!r.ok)
        throw new Error(`GBP ${loc.name} ${r.status}: ${await r.text()}`);
      const j = await r.json();

      const sum: Record<string, number> = {};
      for (const g of j.multiDailyMetricTimeSeries ?? [])
        for (const s of g.dailyMetricTimeSeries ?? [])
          sum[s.dailyMetric] = (s.timeSeries?.datedValues ?? []).reduce(
            (a: number, v: any) => a + Number(v.value ?? 0),
            0,
          );

      const out: LocStats = {
        name: loc.name,
        calls: sum.CALL_CLICKS ?? 0,
        website: sum.WEBSITE_CLICKS ?? 0,
        directions: sum.BUSINESS_DIRECTION_REQUESTS ?? 0,
      };

      if (process.env.GBP_ACCOUNT) {
        const rv = await fetch(
          `https://mybusiness.googleapis.com/v4/accounts/${process.env.GBP_ACCOUNT}/locations/${loc.id}/reviews?pageSize=1`,
          { headers, next: { revalidate: 3600 } },
        );
        if (rv.ok) {
          const d = await rv.json();
          out.rating = d.averageRating;
          out.reviews = d.totalReviewCount;
        }
      }
      return out;
    }),
  );
}
