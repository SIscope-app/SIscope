// OpenNext generates this file during `opennextjs-cloudflare build`.
// The wrapper rewrites Cache-Control after the adapter, because cache
// interception stamps prerendered HTML with a one-year s-maxage.
import openNext from "./.open-next/worker.js";
import { overrideCacheControl } from "./lib/cache-policy";

type OpenNextWorker = {
  fetch(request: Request, env: unknown, ctx: unknown): Promise<Response>;
};

const handler = openNext as OpenNextWorker;

const worker = {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const response = await handler.fetch(request, env, ctx);
    const pathname = new URL(request.url).pathname;
    const next = overrideCacheControl(
      pathname,
      response.status,
      response.headers.get("cache-control"),
      response.headers.get("content-type"),
    );
    if (!next || next === response.headers.get("cache-control")) return response;
    const headers = new Headers(response.headers);
    headers.set("cache-control", next);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

export default worker;
