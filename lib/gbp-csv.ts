"use server";
import { promises as fs } from "fs";
import path from "path";
import type { LocStats } from "./google";

export type Business = {
  name: string;
  address: string;
  searchMobile: number;
  searchDesktop: number;
  mapsMobile: number;
  mapsDesktop: number;
  calls: number;
  messages: number;
  bookings: number;
  directions: number;
  website: number;
};
export type Metrics = {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
};
export type DailyRow = Metrics & { date: string };
export type QueryRow = Metrics & { query: string };
export type CountryRow = Metrics & { country: string };
export type CsvReport = {
  business: Business[];
  daily: DailyRow[];
  queries: QueryRow[];
  countries: CountryRow[];
};

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Soporta "12.5%", "1,234" (miles con coma) y vacíos.
function num(s: string | undefined): number {
  const t = (s ?? "").replace("%", "").trim();
  if (/^\d{1,3}(,\d{3})+$/.test(t)) return Number(t.replace(/,/g, ""));
  return Number(t.replace(",", ".")) || 0;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    cur = "",
    q = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

// Devuelve filas como objetos con las cabeceras normalizadas (sin tildes, minúsculas).
async function load(
  dir: string,
  base: string,
): Promise<Record<string, string>[]> {
  const files = await fs.readdir(dir);
  // Compara sin tildes: en macOS "Gráfico.csv" puede venir en otra forma Unicode que en Linux.
  const file = files.find((f) => norm(f) === `${base}.csv`);
  if (!file) return [];
  const [head, ...rows] = parseCsv(
    await fs.readFile(path.join(dir, file), "utf-8"),
  );
  const keys = head.map(norm);
  return rows.map((r) =>
    Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])),
  );
}

const metrics = (r: Record<string, string>): Metrics => ({
  clicks: num(r["clics"]),
  impressions: num(r["impresiones"]),
  ctr: num(r["ctr"]),
  position: num(r["posicion"]),
});

export async function readCsvReport(): Promise<CsvReport> {
  const dir = path.join(process.cwd(), process.env.GBP_CSV_DIR ?? "data/gbp");
  const [perf, grafico, consultas, paises] = await Promise.all([
    load(dir, "performance_report"),
    load(dir, "grafico"),
    load(dir, "consultas"),
    load(dir, "paises"),
  ]);

  return {
    // El reporte trae una fila de descripciones debajo de la cabecera: se descarta porque no tiene código de tienda.
    business: perf
      .filter((r) => r["codigo de tienda"])
      .map((r) => ({
        name: r["nombre de la empresa"],
        address: r["direccion"],
        searchMobile: num(r["busqueda de google (dispositivos moviles)"]),
        searchDesktop: num(
          r["busqueda de google (computadoras de escritorio)"],
        ),
        mapsMobile: num(r["google maps (dispositivos moviles)"]),
        mapsDesktop: num(r["google maps (computadoras de escritorio)"]),
        calls: num(r["llamadas"]),
        messages: num(r["mensajes"]),
        bookings: num(r["reservas"]),
        directions: num(r["direcciones"]),
        website: num(r["clics en el sitio web"]),
      })),
    daily: grafico
      .map((r) => ({ date: r["fecha"], ...metrics(r) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    queries: consultas.map((r) => ({
      query: r["consultas principales"],
      ...metrics(r),
    })),
    countries: paises.map((r) => ({ country: r["pais"], ...metrics(r) })),
  };
}

// Compatible con el resto del dashboard (misma forma que la API).
export async function readCsvLocations(): Promise<LocStats[]> {
  const { business } = await readCsvReport();
  return business.map((b) => ({
    name: b.name,
    calls: b.calls,
    website: b.website,
    directions: b.directions,
  }));
}
