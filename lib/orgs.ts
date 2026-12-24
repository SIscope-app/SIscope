// Provider display names and soft avatar colours (lettered monograms, no logos).
const ORGS: Record<string, [string, string]> = {
  google: ["Google", "#8fc9f0"],
  anthropic: ["Anthropic", "#e9b98f"],
  openai: ["OpenAI", "#a8dcc4"],
  meta: ["Meta", "#a9b8f5"],
  xiaomi: ["Xiaomi", "#f5c08a"],
  moonshot: ["Moonshot AI", "#c9b3ef"],
  zai: ["Z.ai", "#9fd8d0"],
  deepseek: ["DeepSeek", "#9fb7ee"],
  alibaba: ["Alibaba (Qwen)", "#f2b0a0"],
  baidu: ["Baidu", "#a9cbef"],
  xai: ["xAI", "#c9ced6"],
  mistral: ["Mistral AI", "#f5cf8a"],
  amazon: ["Amazon", "#f3c58f"],
  nvidia: ["NVIDIA", "#b5dd8f"],
  tencent: ["Tencent", "#9fc4f0"],
  microsoft: ["Microsoft", "#a3d0f0"],
  ibm: ["IBM", "#a8b8e8"],
  cohere: ["Cohere", "#d7b8e8"],
  minimax: ["MiniMax", "#f0a8b8"],
  allenai: ["Ai2", "#f0c8a0"],
  "allenai-uw": ["Ai2 / UW", "#f0c8a0"],
  "zeroone-ai": ["01.AI", "#c9b3ef"],
  "reka-ai": ["Reka", "#f0a8b8"],
  huggingface: ["Hugging Face", "#f5cf8a"],
  lmsys: ["LMSYS", "#a9b8f5"],
  nexusflow: ["Nexusflow", "#9fd8d0"],
  tsinghua: ["Tsinghua", "#a9cbef"],
  "arcee-ai": ["Arcee AI", "#f2b0a0"],
  "ai21-labs": ["AI21 Labs", "#a8dcc4"],
  databricks: ["Databricks", "#f5c08a"],
  nousresearch: ["Nous Research", "#c9ced6"],
  "uc-berkeley": ["UC Berkeley", "#8fc9f0"],
  openchat: ["OpenChat", "#b8d8f0"],
  mosaicml: ["MosaicML", "#d0c8f0"],
  poolside: ["Poolside", "#9fb7ee"],
  opengvlab: ["OpenGVLab", "#b5dd8f"],
  llava: ["LLaVA", "#e9b98f"],
  "prime-intellect": ["Prime Intellect", "#a8c0f8"],
  princeton: ["Princeton", "#f3c58f"],
  internlm: ["InternLM", "#a3d0f0"],
  snowflake: ["Snowflake", "#9fc4f0"],
  "cognitive-computations": ["Cognitive Computations", "#d7b8e8"],
  tii: ["TII", "#f0a8b8"],
  uw: ["University of Washington", "#8fc9f0"],
  "together-ai": ["Together AI", "#a8d0e8"],
  "nomic-ai": ["Nomic AI", "#c0b0f0"],
  rwkv: ["RWKV", "#b8e0d0"],
  stanford: ["Stanford", "#f2b0a0"],
  openassistant: ["OpenAssistant", "#a9b8f5"],
  "stability-ai": ["Stability AI", "#c9b3ef"],
  "microsoft-ai": ["Microsoft AI", "#a3d0f0"],
  unisound: ["Unisound", "#f5cf8a"],
  synlan: ["SynLang", "#d8d0c0"],
  kwaikat: ["Kwaikat", "#f0c8a0"],
  openbmb: ["OpenBMB", "#9fd8d0"],
  stepfun: ["StepFun", "#b8d8f0"],
  thinky: ["Thinking Machines", "#d0c8f0"],
  meituan: ["Meituan", "#f8d878"],
  "ant-group": ["Ant Group", "#a8d0e8"],
  upstage: ["Upstage", "#c0b0f0"],
  "inception-ai": ["Inception", "#b8e0d0"],
  bytedance: ["ByteDance", "#a8c0f8"],
  reflection: ["Reflection AI", "#d8d0c0"],
  other: ["Other", "#c8ccd2"],
};

export function orgName(org: string): string {
  if (ORGS[org]) return ORGS[org][0];
  if (!org) return "Other";
  return org.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function orgColor(org: string): string {
  if (ORGS[org]) return ORGS[org][1];
  let h = 0;
  for (const ch of org) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `hsl(${h} 55% 78%)`;
}

export function orgInitial(org: string): string {
  const n = orgName(org);
  return n === "xAI" ? "x" : n[0].toUpperCase();
}
