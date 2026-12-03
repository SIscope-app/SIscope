import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import slugs from "./data/slugs.json";
import pairs from "./data/pairs.json";
import { TASKS } from "./lib/task-meta";

const KNOWN = new Set(slugs);
const PAIRS = new Set(pairs);
const TASK_SLUGS = new Set(TASKS.map((t) => t.slug));

/** Old collision slugs. The plus models now live at command-r-plus, so the numbered leftovers move. */
const MOVED: Record<string, string> = {
  "command-r-2": "command-r",
  "command-r-08-2024-2": "command-r-08-2024",
};

function decoded(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * Unknown model, job, and comparison URLs never reach the page shell.
 * With Cache Components the shell streams as 200 before notFound() can change the status,
 * so the rejection happens here.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/developers" || pathname === "/developers/") {
    const url = request.nextUrl.clone();
    url.pathname = "/api";
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/best-for" || pathname === "/best-for/") {
    const url = request.nextUrl.clone();
    url.pathname = "/best";
    return NextResponse.redirect(url, 308);
  }
  const bestFor = pathname.match(/^\/best-for\/([^/]+)$/);
  if (bestFor) {
    const task = decoded(bestFor[1]);
    if (!task) return miss(request);
    const url = request.nextUrl.clone();
    url.pathname = `/best/${task}`;
    return NextResponse.redirect(url, 308);
  }

  const model = pathname.match(/^\/models\/([^/]+)$/);
  if (model) {
    const slug = decoded(model[1]);
    if (!slug) return miss(request);
    const next = MOVED[slug];
    if (next) {
      const url = request.nextUrl.clone();
      url.pathname = `/models/${next}`;
      return NextResponse.redirect(url, 308);
    }
    if (KNOWN.has(slug)) return NextResponse.next();
    return miss(request);
  }

  const best = pathname.match(/^\/best\/([^/]+)$/);
  if (best) {
    const task = decoded(best[1]);
    if (!task || !TASK_SLUGS.has(task)) return miss(request);
    return NextResponse.next();
  }

  const pair = pathname.match(/^\/compare\/([^/]+)$/);
  if (pair) {
    const key = decoded(pair[1]);
    if (!key || !PAIRS.has(key)) return miss(request);
    return NextResponse.next();
  }

  return NextResponse.next();
}

function miss(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/model-missing";
  return NextResponse.rewrite(url, {
    status: 404,
    headers: { "x-robots-tag": "noindex" },
  });
}

export const config = {
  matcher: ["/models/:slug", "/best/:task", "/best-for", "/best-for/:task", "/compare/:pair", "/developers"],
};
