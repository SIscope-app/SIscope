/** Browser + short edge cache for HTML and RSC. Daily deploys must show up within minutes. */
export const HTML_CACHE_CONTROL = "public, max-age=0, s-maxage=300, stale-while-revalidate=60";

/** Hashed Next.js build files never change under the same URL. */
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

/** Public JSON snapshots should revalidate instead of sitting in a year-long cache. */
export const FRESH_CACHE_CONTROL = "public, max-age=0, must-revalidate";

const YEAR_EDGE = /(?:^|[,\s])s-maxage=31536000(?:$|[,\s])/i;
const MONTH_SWR = /(?:^|[,\s])stale-while-revalidate=2592000(?:$|[,\s])/i;

export function isHashedStaticAsset(pathname: string): boolean {
  return pathname.startsWith("/_next/static/");
}

export function isFreshPublicData(pathname: string): boolean {
  return (
    pathname === "/search.json" ||
    pathname.startsWith("/api/") ||
    pathname.startsWith("/data/")
  );
}

/**
 * Cache-Control the custom worker should send, or null to leave the origin header alone.
 * OpenNext writes a one-year s-maxage on prerendered HTML; that header is for a CDN in
 * front of Next.js and must not reach browsers or Cloudflare's edge on this Worker.
 */
export function overrideCacheControl(
  pathname: string,
  status: number,
  current: string | null,
  contentType: string | null,
): string | null {
  if (isHashedStaticAsset(pathname)) return IMMUTABLE_CACHE_CONTROL;
  if (isFreshPublicData(pathname) && status >= 200 && status < 400) return FRESH_CACHE_CONTROL;
  if (status === 404 || status >= 500) return null;
  if (status < 200 || status >= 400) return null;

  const cc = current ?? "";
  const ct = (contentType ?? "").toLowerCase();
  if (YEAR_EDGE.test(cc) || MONTH_SWR.test(cc)) return HTML_CACHE_CONTROL;
  if (ct.includes("text/html") || ct.includes("text/x-component")) return HTML_CACHE_CONTROL;
  return null;
}
