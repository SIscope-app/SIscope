import fs from "node:fs";

const api = JSON.parse(fs.readFileSync("public/api/v0/models.json", "utf8"));
const v1 = JSON.parse(fs.readFileSync("public/api/v1/models.json", "utf8"));
const csv = fs.readFileSync("public/data/siscope-latest.csv", "utf8");
const search = JSON.parse(fs.readFileSync("public/search.json", "utf8"));
const pub = JSON.parse(fs.readFileSync("data/publish.json", "utf8"));
const pairs = JSON.parse(fs.readFileSync("data/pairs.json", "utf8"));

if (api.last_success_at !== pub.last_success_at) {
  console.error("generated API last_success_at does not match data/publish.json");
  process.exit(1);
}
if (!Array.isArray(api.sources) || api.sources.some((s) => !s.as_of || !s.id)) {
  console.error("generated API is missing source as-of dates");
  process.exit(1);
}
if (api.sources.some((s) => /artificial analysis/i.test(`${s.name} ${s.id}`))) {
  console.error("generated API includes Artificial Analysis");
  process.exit(1);
}
if (!api.count || !Array.isArray(search) || search.length < 10) {
  console.error("generated API or search index is empty");
  process.exit(1);
}
if (v1.api !== "v1" || v1.count !== api.count || v1.last_success_at !== pub.last_success_at) {
  console.error("v1 catalog does not match the snapshot");
  process.exit(1);
}
if (!v1.score_version || !String(v1.method).endsWith("/methodology")) {
  console.error("v1 catalog is missing the score version or method link");
  process.exit(1);
}
if (/artificial analysis/i.test(JSON.stringify(v1))) {
  console.error("v1 catalog includes Artificial Analysis");
  process.exit(1);
}
if (!v1.models?.length || v1.models.some((m) => m.parameters !== null)) {
  console.error("v1 catalog invented a parameter count");
  process.exit(1);
}
const sample = v1.models[0];
const one = JSON.parse(fs.readFileSync(`public/api/v1/models/${sample.slug}.json`, "utf8"));
if (one.model?.slug !== sample.slug || one.score_version !== v1.score_version) {
  console.error("per-model v1 file does not match the catalog");
  process.exit(1);
}
const csvLines = csv.trim().split("\n");
if (!csvLines[0].startsWith("slug,name,") || csvLines.length !== v1.count + 1) {
  console.error(`csv row count ${csvLines.length - 1} does not match v1 count ${v1.count}`);
  process.exit(1);
}
if (!Array.isArray(pairs) || pairs.length < 1) {
  console.error("compare pair list is empty");
  process.exit(1);
}
console.log(`generated api v0=${api.count} v1=${v1.count} csv=${csvLines.length - 1} search=${search.length} pairs=${pairs.length}`);
