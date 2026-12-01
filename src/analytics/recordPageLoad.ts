import {headers} from "next/headers";
import {after} from "next/server";

const osloDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Oslo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const automatedAgent = /bot|spider|crawler|headless|curl|wget|preview|slurp/i;

export async function recordPageLoad(pathname: string) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token || process.env.VERCEL_ENV !== "production") return;

  const request = await headers();
  const agent = request.get("user-agent");
  const destination = request.get("sec-fetch-dest");
  const purpose = [
    request.get("sec-purpose"),
    request.get("purpose"),
  ].join(" ");
  if (
    !request.get("accept")?.includes("text/html") ||
    (destination && destination !== "document") ||
    request.has("rsc") ||
    request.has("next-router-prefetch") ||
    /prefetch|prerender/i.test(purpose) ||
    !agent ||
    automatedAgent.test(agent)
  ) {
    return;
  }

  const date = osloDate.format(new Date());
  const key = "borntofeast:page-loads:" + date.slice(0, 7);

  after(async () => {
    try {
      const response = await fetch(new URL("/multi-exec", url), {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["HINCRBY", key, "total", 1],
          ["HINCRBY", key, "page|" + pathname, 1],
          ["HINCRBY", key, "day|" + date, 1],
        ]),
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });
      const results: unknown = response.ok ? await response.json() : null;
      if (!Array.isArray(results) || results.length !== 3 ||
        results.some((entry) => typeof entry?.result !== "number")) {
        console.warn("Page-load counter write failed", response.status);
      }
    } catch {
      console.warn("Page-load counter was unavailable");
    }
  });
}
