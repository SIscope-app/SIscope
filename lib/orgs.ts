// Provider display names and a stable brand colour for every bar, chart and legend.
// Colours are original hex values, not copied logo files.

const ORGS: Record<string, [string, string]> = {
  google: ["Google", "var(--lab-google)"],
  anthropic: ["Anthropic", "var(--lab-anthropic)"],
  openai: ["OpenAI", "var(--lab-openai)"],
  meta: ["Meta", "var(--lab-meta)"],
  xiaomi: ["Xiaomi", "var(--lab-xiaomi)"],
  moonshot: ["Moonshot AI", "var(--lab-moonshot)"],
  zai: ["Z.ai", "var(--lab-zai)"],
  deepseek: ["DeepSeek", "var(--lab-deepseek)"],
  alibaba: ["Alibaba (Qwen)", "var(--lab-alibaba)"],
  baidu: ["Baidu", "#2932e1"],
  xai: ["xAI", "var(--lab-ink)"],
  mistral: ["Mistral AI", "#fa520f"],
  amazon: ["Amazon", "#ff9900"],
  nvidia: ["NVIDIA", "#76b900"],
  tencent: ["Tencent", "#0052d9"],
  microsoft: ["Microsoft", "#00a4ef"],
  ibm: ["IBM", "#0f62fe"],
  cohere: ["Cohere", "#d18ee2"],
  minimax: ["MiniMax", "#e11d48"],
  allenai: ["Ai2", "#f0529c"],
  "allenai-uw": ["Ai2 / UW", "#f0529c"],
  "zeroone-ai": ["01.AI", "#5b4dff"],
  "reka-ai": ["Reka", "#e11d48"],
  huggingface: ["Hugging Face", "#ffd21e"],
  lmsys: ["LMSYS", "#0668E1"],
  nexusflow: ["Nexusflow", "#0f766e"],
  tsinghua: ["Tsinghua", "#660874"],
  "arcee-ai": ["Arcee AI", "#ff6a00"],
  "ai21-labs": ["AI21 Labs", "#2563eb"],
  databricks: ["Databricks", "#ff3621"],
  nousresearch: ["Nous Research", "#111111"],
  "uc-berkeley": ["UC Berkeley", "#003262"],
  openchat: ["OpenChat", "#2563eb"],
  mosaicml: ["MosaicML", "#5b4dff"],
  poolside: ["Poolside", "#4d6bfe"],
  opengvlab: ["OpenGVLab", "#76b900"],
  llava: ["LLaVA", "#d97706"],
  "prime-intellect": ["Prime Intellect", "#2563eb"],
  princeton: ["Princeton", "#e87722"],
  internlm: ["InternLM", "#00a4ef"],
  snowflake: ["Snowflake", "#29b5e8"],
  "cognitive-computations": ["Cognitive Computations", "#d18ee2"],
  tii: ["TII", "#e11d48"],
  uw: ["University of Washington", "#4b2e83"],
  "together-ai": ["Together AI", "#0ea5e9"],
  "nomic-ai": ["Nomic AI", "#5b4dff"],
  rwkv: ["RWKV", "#0f766e"],
  stanford: ["Stanford", "#8c1515"],
  openassistant: ["OpenAssistant", "#0668E1"],
  "stability-ai": ["Stability AI", "#5b4dff"],
  "microsoft-ai": ["Microsoft AI", "#00a4ef"],
  unisound: ["Unisound", "#d97706"],
  synlan: ["SynLang", "#78716c"],
  kwaikat: ["Kwaikat", "#d97706"],
  openbmb: ["OpenBMB", "#0f766e"],
  stepfun: ["StepFun", "#2563eb"],
  thinky: ["Thinking Machines", "#5b4dff"],
  meituan: ["Meituan", "#ffc300"],
  "ant-group": ["Ant Group", "#1677ff"],
  upstage: ["Upstage", "#5b4dff"],
  "inception-ai": ["Inception", "#0f766e"],
  bytedance: ["ByteDance", "#3c8cff"],
  reflection: ["Reflection AI", "#78716c"],
  other: ["Other", "#57534e"],
};

/** Labs whose mark is near-black in light mode and near-white in dark mode. */
const INK_LABS = new Set(["xai", "nousresearch"]);

export function orgName(org: string): string {
  if (ORGS[org]) return ORGS[org][0];
  if (!org) return "Other";
  return org.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function orgColor(org: string): string {
  if (INK_LABS.has(org)) return "var(--lab-ink)";
  if (ORGS[org]) return ORGS[org][1];
  let h = 0;
  for (const ch of org) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 48% 36%)`;
}

export function orgInitial(org: string): string {
  const n = orgName(org);
  return n === "xAI" ? "x" : n[0].toUpperCase();
}
