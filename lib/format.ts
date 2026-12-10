export interface DailyVisit {
  date: string;
  views: number;
}

export interface SiteItem {
  id: string;
  name: string;
}

export interface LocationStat {
  name: string;
  calls: number;
  website: number;
  directions: number;
  rating?: number | null;
}

export type GooglePoint = {
  label: string;
  impresiones: number;
  clics: number;
};

export interface LocationStat {
  name: string;
  calls: number;
  website: number;
  directions: number;
  rating?: number | null;
  reviews?: number;
  series?: GooglePoint[];
}

export const fmtNumber = (value: number): string =>
  value.toLocaleString("es-UY");

export function buildDailySeries(
  siteList: SiteItem[],
  resultsBySite: DailyVisit[][],
): Record<string, string | number>[] {
  const byDate = new Map<string, Record<string, string | number>>();

  resultsBySite.forEach((days, siteIndex) => {
    const siteName = siteList[siteIndex]?.name;
    if (!siteName) return;

    days.forEach((day) => {
      const row = byDate.get(day.date) ?? { date: day.date };
      row[siteName] = day.views;
      byDate.set(day.date, row);
    });
  });

  return [...byDate.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );
}

export const fmt = (n: number) => n.toLocaleString("es-UY");
export const day = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("es-UY", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export const sum = <T>(a: T[], f: (x: T) => number) =>
  a.reduce((t, x) => t + f(x), 0);
