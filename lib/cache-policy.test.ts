import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FRESH_CACHE_CONTROL,
  HTML_CACHE_CONTROL,
  IMMUTABLE_CACHE_CONTROL,
  overrideCacheControl,
} from "./cache-policy";

test("prerendered HTML year cache is replaced with the short fresh policy", () => {
  assert.equal(
    overrideCacheControl("/", 200, "s-maxage=31536000, stale-while-revalidate=2592000", "text/html; charset=utf-8"),
    HTML_CACHE_CONTROL,
  );
  assert.equal(
    overrideCacheControl("/leaderboard", 200, "s-maxage=31536000, stale-while-revalidate=2592000", "text/html; charset=utf-8"),
    HTML_CACHE_CONTROL,
  );
});

test("RSC payloads get the same short fresh policy", () => {
  assert.equal(
    overrideCacheControl("/", 200, "s-maxage=31536000, stale-while-revalidate=2592000", "text/x-component"),
    HTML_CACHE_CONTROL,
  );
});

test("hashed static assets stay immutable", () => {
  assert.equal(
    overrideCacheControl("/_next/static/chunks/app.js", 200, "public, max-age=0, must-revalidate", "application/javascript"),
    IMMUTABLE_CACHE_CONTROL,
  );
});

test("public JSON snapshots revalidate", () => {
  assert.equal(overrideCacheControl("/api/v1/models.json", 200, "public, max-age=0, must-revalidate", "application/json"), FRESH_CACHE_CONTROL);
  assert.equal(overrideCacheControl("/data/models.json", 200, null, "application/json"), FRESH_CACHE_CONTROL);
  assert.equal(overrideCacheControl("/search.json", 200, null, "application/json"), FRESH_CACHE_CONTROL);
});

test("404 and 500 keep OpenNext no-store headers", () => {
  assert.equal(
    overrideCacheControl("/models/missing", 404, "private, no-cache, no-store, max-age=0, must-revalidate", "text/html; charset=utf-8"),
    null,
  );
  assert.equal(overrideCacheControl("/", 500, "private, no-cache, no-store, max-age=0, must-revalidate", "text/html"), null);
});

test("already-fresh HTML is left alone when it is not a year-long cache", () => {
  assert.equal(overrideCacheControl("/robots.txt", 200, "public, max-age=0, must-revalidate", "text/plain"), null);
});
