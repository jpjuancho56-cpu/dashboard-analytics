import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { GooglePoint, LocationStat } from "./format";
export type { GooglePoint, LocationStat };
export type LocStats = LocationStat;

export type Loc = { id: string; name: string };

const METRICS = [
  "CALL_CLICKS",
  "WEBSITE_CLICKS",
  "BUSINESS_DIRECTION_REQUESTS",
];

export function locations(): Loc[] {
  return (process.env.GBP_LOCATIONS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const idx = s.indexOf(":");
      if (idx === -1) return { id: s, name: s };
      return {
        id: s.slice(0, idx).trim(),
        name: s.slice(idx + 1).trim() || s.slice(0, idx).trim(),
      };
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

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    const next = line[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseCsvRows(content: string): Record<string, string>[] {
  const clean = content.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];

  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const commas = (lines[0].match(/,/g) ?? []).length;
  const semis = (lines[0].match(/;/g) ?? []).length;
  const delimiter = semis > commas ? ";" : ",";

  const headers = splitCsvLine(lines[0], delimiter).map((h) =>
    h.toLowerCase().replace(/^"|"$/g, "").trim(),
  );

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line, delimiter);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = (values[idx] ?? "").replace(/^"|"$/g, "").trim();
    });
    return row;
  });
}

function parseNum(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/\s+/g, "").replace(/[^\d.,-]/g, "");
  const normalized =
    cleaned.includes(",") && !cleaned.includes(".")
      ? cleaned.replace(",", ".")
      : cleaned.replace(/,/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

interface CsvAccumulator {
  calls: number;
  website: number;
  directions: number;
  rating?: number;
  reviews?: number;
  detectedName?: string;
}
function accumulateExplicitActions(
  rows: Record<string, string>[],
  acc: CsvAccumulator,
) {
  for (const row of rows) {
    const nameCandidate =
      row["name"] ||
      row["nombre"] ||
      row["location"] ||
      row["ubicación"] ||
      row["ubicacion"] ||
      row["ficha"] ||
      row["perfil de negocio"];
    if (nameCandidate && !acc.detectedName) {
      acc.detectedName = nameCandidate;
    }

    acc.calls += parseNum(
      row["calls"] ??
        row["llamadas"] ??
        row["phone calls"] ??
        row["llamadas telefónicas"] ??
        row["call_clicks"],
    );
    acc.website += parseNum(
      row["website"] ??
        row["sitio web"] ??
        row["clics en el sitio web"] ??
        row["website clicks"] ??
        row["website_clicks"],
    );
    acc.directions += parseNum(
      row["direcciones"] ??
        row["directions"] ??
        row["cómo llegar"] ??
        row["como llegar"] ??
        row["solicitudes de cómo llegar"] ??
        row["directions requests"] ??
        row["business_direction_requests"],
    );

    const label = (
      row["metric"] ??
      row["métrica"] ??
      row["metrica"] ??
      row["interacción"] ??
      row["interaccion"] ??
      row["acción"] ??
      row["accion"] ??
      row["tipo"] ??
      row["type"] ??
      ""
    ).toLowerCase();

    const val = parseNum(
      row["value"] ??
        row["valor"] ??
        row["total"] ??
        row["count"] ??
        row["cantidad"] ??
        row["clics"] ??
        row["interacciones"],
    );

    if (label.includes("llamada") || label.includes("call")) {
      acc.calls += val;
    } else if (
      label.includes("sitio web") ||
      label.includes("website") ||
      label.includes("web")
    ) {
      acc.website += val;
    } else if (
      label.includes("cómo llegar") ||
      label.includes("como llegar") ||
      label.includes("direcciones") ||
      label.includes("direction")
    ) {
      acc.directions += val;
    }

    const ratingRaw =
      row["rating"] ??
      row["calificación"] ??
      row["calificacion"] ??
      row["puntuación"] ??
      row["average rating"];
    if (ratingRaw) {
      const r = parseNum(ratingRaw);
      if (r > 0) acc.rating = r;
    }

    const reviewsRaw =
      row["reviews"] ??
      row["reseñas"] ??
      row["resenas"] ??
      row["total reviews"];
    if (reviewsRaw) {
      const rev = parseNum(reviewsRaw);
      if (rev > 0) acc.reviews = rev;
    }
  }
}

function applyTemporaryClicksAndImpressions(
  filesData: { file: string; rows: Record<string, string>[] }[],
  acc: CsvAccumulator,
): GooglePoint[] {
  const targetFile =
    filesData.find(
      (f) =>
        f.file.toLowerCase().includes("gráfico") ||
        f.file.toLowerCase().includes("grafico"),
    ) ??
    filesData.find((f) =>
      f.rows.some(
        (r) =>
          "clics" in r ||
          "clicks" in r ||
          "impresiones" in r ||
          "impressions" in r,
      ),
    ) ??
    filesData[0];
  if (!targetFile) return [];

  const points: GooglePoint[] = [];

  for (const row of targetFile.rows) {
    const firstKey = Object.keys(row)[0];
    const label =
      row["hora (utc-03:00)"] ||
      row["fecha"] ||
      row["date"] ||
      row["hora"] ||
      (firstKey ? row[firstKey] : "") ||
      `Punto ${points.length + 1}`;

    const impresiones = parseNum(row["impresiones"] ?? row["impressions"]);
    const clics = parseNum(row["clics"] ?? row["clicks"]);

    points.push({ label, impresiones, clics });

    if (acc.calls === 0 && acc.website === 0 && acc.directions === 0) {
      acc.website += clics;
      acc.calls += impresiones;
    }
  }

  return points;
}

async function readCsvLocations(): Promise<LocStats[]> {
  const dirEnv = process.env.GBP_CSV_DIR?.trim() || "data/gbp";
  const resolvedDir = path.resolve(process.cwd(), dirEnv);

  let csvFiles: string[] = [];
  try {
    const entries = await readdir(resolvedDir);
    csvFiles = entries.filter((f) => f.toLowerCase().endsWith(".csv"));
  } catch {
    throw new Error(`No existe la carpeta CSV "${dirEnv}".`);
  }

  if (csvFiles.length === 0) {
    throw new Error(`No se encontraron archivos .csv en "${dirEnv}".`);
  }

  const acc: CsvAccumulator = {
    calls: 0,
    website: 0,
    directions: 0,
  };

  const filesData: { file: string; rows: Record<string, string>[] }[] = [];

  for (const file of csvFiles) {
    const raw = await readFile(path.join(resolvedDir, file), "utf8");
    const rows = parseCsvRows(raw);
    filesData.push({ file, rows });
    accumulateExplicitActions(rows, acc);
  }

  applyTemporaryClicksAndImpressions(filesData, acc);

  const configured = locations();
  const displayName =
    configured[0]?.name ?? acc.detectedName ?? "Google Business Profile";

  const stat: LocStats = {
    name: displayName,
    calls: acc.calls,
    website: acc.website,
    directions: acc.directions,
  };
  if (acc.rating !== undefined) stat.rating = acc.rating;
  if (acc.reviews !== undefined) stat.reviews = acc.reviews;

  return [stat];
}

export async function locationStats(days = 30): Promise<LocStats[]> {
  const mode = (process.env.GBP_DATA_MODE ?? "csv").trim().toLowerCase();
  if (mode === "csv") {
    return readCsvLocations();
  }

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
