import { SYMBOL_PATTERN } from "@/lib/symbol";

const WEEK_SECONDS = 7 * 86_400;
const TIMEOUT_MS = 8_000;
const MAX_EMPLOYEE_AGE_YEARS = 5;

export type CompanyDescription = {
  text: string;
  url: string;
  employees: { count: number; year: number } | null;
};

type WikidataRow = Partial<
  Record<"article" | "itemLabel" | "employees" | "employeesDate", { value: string }>
>;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "company-description-lookup/1.0" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    next: { revalidate: WEEK_SECONDS },
  });
  if (!res.ok) throw new Error(`Wikimedia request failed: ${res.status}`);
  return res.json() as Promise<T>;
}

// Finds the company currently listed under this ticker on NYSE, Nasdaq or NYSE American.
function buildQuery(symbol: string): string {
  return `
    SELECT ?article ?itemLabel ?employees ?employeesDate WHERE {
      VALUES ?exchange { wd:Q13677 wd:Q82059 wd:Q846626 }
      ?item p:P414 ?listing.
      ?listing ps:P414 ?exchange; pq:P249 "${symbol}".
      FILTER NOT EXISTS { ?listing pq:P582 ?ended }
      ?article schema:about ?item; schema:isPartOf <https://en.wikipedia.org/>.
      OPTIONAL {
        ?item p:P1128 ?statement.
        ?statement ps:P1128 ?employees; pq:P585 ?employeesDate.
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }`;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// Tickers get reused, so check the article is about the company Finnhub names.
export function mentionsCompany(text: string, companyName: string): boolean {
  const firstWord = companyName.replace(/^the\s+/i, "").split(/\s+/)[0];
  const needle = normalize(firstWord);
  return needle !== "" && normalize(text).includes(needle);
}

function getLatestEmployees(rows: WikidataRow[]): CompanyDescription["employees"] {
  const latest = rows
    .filter((row) => row.employees && row.employeesDate)
    .sort((a, b) => b.employeesDate!.value.localeCompare(a.employeesDate!.value))[0];
  if (!latest) return null;

  const count = Number(latest.employees!.value);
  const year = Number(latest.employeesDate!.value.slice(0, 4));
  const isRecent = new Date().getUTCFullYear() - year <= MAX_EMPLOYEE_AGE_YEARS;
  return count > 0 && isRecent ? { count, year } : null;
}

// Null when there's no confident match.
export async function getCompanyDescription(
  symbol: string,
  companyName: string
): Promise<CompanyDescription | null> {
  if (!SYMBOL_PATTERN.test(symbol)) return null;

  const query = encodeURIComponent(buildQuery(symbol));
  const { results } = await fetchJson<{ results: { bindings: WikidataRow[] } }>(
    `https://query.wikidata.org/sparql?format=json&query=${query}`
  );
  const rows = results.bindings;
  const url = rows[0]?.article?.value;
  if (!url || rows.some((row) => row.article?.value !== url)) return null;

  const title = url.slice(url.lastIndexOf("/wiki/") + "/wiki/".length);
  const summary = await fetchJson<{ type?: string; extract?: string }>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(decodeURIComponent(title))}`
  );
  const text = summary.extract?.trim();
  if (!text || summary.type !== "standard") return null;
  if (!mentionsCompany(`${rows[0].itemLabel?.value ?? ""} ${text}`, companyName)) return null;

  return { text, url, employees: getLatestEmployees(rows) };
}
