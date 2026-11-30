export function stripHtml(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(div|p|li|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/<\/?[a-z]+[^>]*>?/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export function extractSearchTerms(query: string | null | undefined): string[] {
  const q = (query ?? "").trim();
  if (!q) return [];
  const rawTerms = q
    .split(/[&+]/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 1);
  return Array.from(new Set(rawTerms)).sort((a, b) => b.length - a.length);
}

export function splitHighlightSegments(
  text: string | null | undefined,
  query: string | null | undefined
): HighlightSegment[] {
  const input = text ?? "";
  if (!input) return [];
  const terms = extractSearchTerms(query);
  if (terms.length === 0) return [{ text: input, match: false }];

  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  const out: HighlightSegment[] = [];
  let lastIdx = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input)) !== null) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    if (m.index > lastIdx) {
      out.push({ text: input.slice(lastIdx, m.index), match: false });
    }
    out.push({ text: m[0], match: true });
    lastIdx = m.index + m[0].length;
  }
  if (lastIdx < input.length) {
    out.push({ text: input.slice(lastIdx), match: false });
  }
  return out.length ? out : [{ text: input, match: false }];
}

export function hasArabicOrUrdu(text: string | null | undefined): boolean {
  if (!text) return false;
  return /[\u0600-\u06FF]/.test(text);
}

export interface SearchClause {
  where: string;
  params: (string | number)[];
}

export function buildSearchWhere(
  columns: string[],
  query: string,
  exact = false
): SearchClause {
  const q = query.trim();
  if (!q) return { where: "1=1", params: [] };
  const isOr = q.includes("+") && !q.includes("&");
  const terms = (isOr ? q.split("+") : q.split("&"))
    .map((t) => t.trim())
    .filter(Boolean);
  if (!terms.length) return { where: "1=1", params: [] };

  const joiner = isOr ? " OR " : " AND ";
  const termSql: string[] = [];
  const params: (string | number)[] = [];

  for (const term of terms) {
    const colSql: string[] = [];
    for (const col of columns) {
      if (exact) {
        colSql.push(
          `(CAST(${col} AS TEXT) LIKE ? OR CAST(${col} AS TEXT) LIKE ? OR CAST(${col} AS TEXT) LIKE ? OR LOWER(CAST(${col} AS TEXT)) = LOWER(?))`
        );
        params.push(`${term} %`, `% ${term}`, `% ${term} %`, term);
      } else {
        colSql.push(`CAST(${col} AS TEXT) LIKE ?`);
        params.push(`%${term}%`);
      }
    }
    termSql.push(`(${colSql.join(" OR ")})`);
  }
  return { where: `(${termSql.join(joiner)})`, params };
}

const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Ula",
  "Jumada al-Akhirah",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qi'dah",
  "Dhu al-Hijjah",
];

export function getHijriDateString(date = new Date(), adjustmentDays = 0): string {
  const d = new Date(date.getTime() + adjustmentDays * 86400000);
  const day = d.getDate();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();
  let jd =
    Math.floor((1461 * (year + 4800 + Math.floor((month - 14) / 12))) / 4) +
    Math.floor((367 * (month - 2 - 12 * Math.floor((month - 14) / 12))) / 12) -
    Math.floor((3 * Math.floor((year + 4900 + Math.floor((month - 14) / 12)) / 100)) / 4) +
    day -
    32075;
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const hMonth = Math.floor((24 * l) / 709);
  const hDay = l - Math.floor((709 * hMonth) / 24);
  const hYear = 30 * n + j - 30;
  return `${hDay} ${HIJRI_MONTHS[Math.max(0, Math.min(11, hMonth - 1))]} ${hYear} AH`;
}

export interface PrayerTimesResult {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  qiblaBearing: number;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}
function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function formatHour(hours: number): string {
  const hNorm = ((hours % 24) + 24) % 24;
  const h = Math.floor(hNorm);
  const m = Math.round((hNorm - h) * 60);
  const hh = m === 60 ? (h + 1) % 24 : h;
  const mm = m === 60 ? 0 : m;
  const ampm = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
}

export function computeQiblaBearing(lat: number, lon: number): number {
  const kaabaLat = toRad(21.422487);
  const kaabaLon = toRad(39.826206);
  const pLat = toRad(lat);
  const dLon = kaabaLon - toRad(lon);
  const y = Math.sin(dLon);
  const x = Math.cos(pLat) * Math.tan(kaabaLat) - Math.sin(pLat) * Math.cos(dLon);
  return Math.round(((toDeg(Math.atan2(y, x)) % 360) + 360) % 360);
}

export function computePrayerTimes(
  lat: number,
  lon: number,
  date = new Date(),
  hanafi = true
): PrayerTimesResult {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  const tz = -date.getTimezoneOffset() / 60;

  // Solar declination & equation of time
  const g = toRad((360 / 365.25) * (dayOfYear - 81));
  const decl = toRad(23.44) * Math.sin(g);
  const eqt =
    (9.87 * Math.sin(2 * g) - 7.53 * Math.cos(g) - 1.5 * Math.sin(g)) / 60;
  const solarNoon = 12 + tz - lon / 15 - eqt;

  const hourAngle = (angleDeg: number): number => {
    const num =
      Math.sin(toRad(angleDeg)) - Math.sin(toRad(lat)) * Math.sin(decl);
    const den = Math.cos(toRad(lat)) * Math.cos(decl);
    const cosH = Math.max(-0.999, Math.min(0.999, num / den));
    return toDeg(Math.acos(cosH)) / 15;
  };

  const sunriseH = solarNoon - hourAngle(-0.833);
  const sunsetH = solarNoon + hourAngle(-0.833);
  const fajrH = solarNoon - hourAngle(-18);
  const ishaH = solarNoon + hourAngle(-18);

  const shadowFactor = hanafi ? 2 : 1;
  const asrAngle = toDeg(
    Math.atan(1 / (shadowFactor + Math.tan(Math.abs(toRad(lat) - decl))))
  );
  const asrH = solarNoon + hourAngle(asrAngle);

  return {
    fajr: formatHour(fajrH),
    sunrise: formatHour(sunriseH),
    dhuhr: formatHour(solarNoon + 2 / 60),
    asr: formatHour(asrH),
    maghrib: formatHour(sunsetH + 1 / 60),
    isha: formatHour(ishaH),
    qiblaBearing: computeQiblaBearing(lat, lon),
  };
}
