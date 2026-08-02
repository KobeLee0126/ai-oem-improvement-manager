export type RiskLevel = "高" | "中" | "低";
export type ActionPriority = "P0" | "P1" | "P2";

export type OemAnalysis = {
  id?: string;
  fileName: string;
  fileType: string;
  analyzedAt: string;
  mode: "ai" | "local";
  documentType: string;
  summary: string;
  healthScore: number;
  keyMetrics: Array<{ label: string; value: string; trend: string; status: RiskLevel }>;
  risks: Array<{ level: RiskLevel; title: string; evidence: string; impact: string }>;
  actions: Array<{ priority: ActionPriority; title: string; owner: string; due: string; reason: string }>;
  qualityIssues: Array<{ title: string; severity: RiskLevel; defectRate: number; rootCause: string; suggestedAction: string }>;
  suppliers: Array<{ name: string; score: number; risk: RiskLevel; reason: string }>;
  projects: Array<{ name: string; progress: number; status: "正常" | "风险" | "延期"; nextStep: string }>;
  dataQuality: string[];
};

const riskLevel = { type: "string", enum: ["高", "中", "低"] } as const;

export const oemAnalysisSchema = {
  type: "object",
  additionalProperties: false,
  required: ["documentType", "summary", "healthScore", "keyMetrics", "risks", "actions", "qualityIssues", "suppliers", "projects", "dataQuality"],
  properties: {
    documentType: { type: "string" },
    summary: { type: "string" },
    healthScore: { type: "integer", minimum: 0, maximum: 100 },
    keyMetrics: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["label", "value", "trend", "status"],
        properties: { label: { type: "string" }, value: { type: "string" }, trend: { type: "string" }, status: riskLevel },
      },
    },
    risks: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["level", "title", "evidence", "impact"],
        properties: { level: riskLevel, title: { type: "string" }, evidence: { type: "string" }, impact: { type: "string" } },
      },
    },
    actions: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["priority", "title", "owner", "due", "reason"],
        properties: {
          priority: { type: "string", enum: ["P0", "P1", "P2"] }, title: { type: "string" },
          owner: { type: "string" }, due: { type: "string" }, reason: { type: "string" },
        },
      },
    },
    qualityIssues: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["title", "severity", "defectRate", "rootCause", "suggestedAction"],
        properties: {
          title: { type: "string" }, severity: riskLevel, defectRate: { type: "number", minimum: 0 },
          rootCause: { type: "string" }, suggestedAction: { type: "string" },
        },
      },
    },
    suppliers: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["name", "score", "risk", "reason"],
        properties: { name: { type: "string" }, score: { type: "integer", minimum: 0, maximum: 100 }, risk: riskLevel, reason: { type: "string" } },
      },
    },
    projects: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["name", "progress", "status", "nextStep"],
        properties: {
          name: { type: "string" }, progress: { type: "integer", minimum: 0, maximum: 100 },
          status: { type: "string", enum: ["正常", "风险", "延期"] }, nextStep: { type: "string" },
        },
      },
    },
    dataQuality: { type: "array", items: { type: "string" } },
  },
} as const;

export function extractOutputText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const output = (payload as { output?: unknown }).output;
  if (!Array.isArray(output)) return null;
  for (const item of output) {
    if (!item || typeof item !== "object" || (item as { type?: string }).type !== "message") continue;
    const content = (item as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    const text = content.find(part => part && typeof part === "object" && (part as { type?: string }).type === "output_text") as { text?: string } | undefined;
    if (text?.text) return text.text;
  }
  return null;
}
