const PROJECT_ID = "4573b764-624d-44de-9444-6d77adc01216";
/** Stable addresses outside services can call. The dev one serves only /api/public/*. */
export const PUBLISHED_URL = `https://project--${PROJECT_ID}.lovable.app`;
export const DEV_URL = `https://project--${PROJECT_ID}-dev.lovable.app`;

/** Preview hosts of this project: editor previews, numbered drafts and the dev build. */
export function isPreviewHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "127.0.0.1") return true;
  if (!h.endsWith(".lovable.app")) return false;
  const first = h.split(".")[0] ?? "";
  if (first === `project--${PROJECT_ID}-dev`) return true;
  return /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) || /^live--[0-9a-f-]{36}/.test(first);
}

/**
 * The page origin to send a customer back to after paying. Accepts the browser's origin only
 * when it is the host this request was served from; anything else goes to the published app.
 */
export function returnOrigin(browserOrigin: string, requestHost: string | null): string {
  if (!URL.canParse(browserOrigin)) return PUBLISHED_URL;
  const { protocol, host, hostname, origin } = new URL(browserOrigin);
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  if (protocol !== "https:" && !local) return PUBLISHED_URL;
  if (requestHost && host === requestHost.toLowerCase()) return origin;
  if (hostname.endsWith(".lovable.app") && hostname.includes(PROJECT_ID)) return origin;
  return PUBLISHED_URL;
}
