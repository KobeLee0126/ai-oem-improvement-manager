"use client";

import { ChangeEvent, DragEvent, useEffect, useMemo, useState } from "react";
import type { OemAnalysis } from "@/lib/oem-analysis";

const ACCEPT = ".pdf,.xlsx,.xls,.csv,.tsv,.eml,.txt,.png,.jpg,.jpeg,.webp";
const MAX_FILES = 5;
const MAX_SIZE = 15 * 1024 * 1024;
const priorityOrder = { P0: 0, P1: 1, P2: 2 } as const;

type SyncPayload = Pick<OemAnalysis, "qualityIssues" | "suppliers" | "projects">;

export default function IntelligenceCenter({ onSync, toast }: { onSync: (data: SyncPayload) => void; toast: (message: string) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [analyses, setAnalyses] = useState<OemAnalysis[]>([]);
  const [context, setContext] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [model, setModel] = useState("gpt-5.6-terra");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/analyses").then(async response => {
      if (!response.ok) throw new Error("历史记录加载失败");
      return response.json() as Promise<{ analyses: OemAnalysis[]; aiConfigured: boolean; model: string }>;
    }).then(data => {
      setAnalyses(data.analyses ?? []);
      setAiConfigured(data.aiConfigured);
      setModel(data.model || "gpt-5.6-terra");
    }).catch(() => setAiConfigured(false));
  }, []);

  const addFiles = (incoming: File[]) => {
    setError("");
    const oversized = incoming.find(file => file.size > MAX_SIZE);
    if (oversized) return setError(`${oversized.name} 超过 15 MB，请压缩后重试。`);
    setFiles(current => {
      const merged = [...current];
      for (const file of incoming) if (!merged.some(item => item.name === file.name && item.size === file.size)) merged.push(file);
      if (merged.length > MAX_FILES) setError(`一次最多分析 ${MAX_FILES} 个文件，已保留前 ${MAX_FILES} 个。`);
      return merged.slice(0, MAX_FILES);
    });
  };

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };
  const drop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault(); setDragging(false); addFiles(Array.from(event.dataTransfer.files));
  };

  const analyze = async () => {
    if (!files.length) return setError("请先选择至少一个文件。");
    setBusy(true); setProgress(0); setError("");
    const completed: OemAnalysis[] = [];
    try {
      for (let index = 0; index < files.length; index += 1) {
        const form = new FormData(); form.append("file", files[index]); form.append("context", context);
        const response = await fetch("/api/analyze", { method: "POST", body: form });
        const data = await response.json() as { analysis?: OemAnalysis; aiConfigured?: boolean; error?: string };
        if (!response.ok || !data.analysis) throw new Error(data.error || `${files[index].name} 分析失败`);
        completed.push(data.analysis); setAiConfigured(Boolean(data.aiConfigured)); setProgress(index + 1);
      }
      setAnalyses(current => [...completed.reverse(), ...current.filter(old => !completed.some(item => item.id === old.id))].slice(0, 30));
      setFiles([]); toast(`已完成 ${completed.length} 份文件的读取与整理`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "分析失败，请稍后重试"); }
    finally { setBusy(false); }
  };

  const combined = useMemo(() => {
    const health = analyses.length ? Math.round(analyses.reduce((sum, item) => sum + item.healthScore, 0) / analyses.length) : 0;
    const risks = analyses.flatMap(item => item.risks.map(risk => ({ ...risk, source: item.fileName }))).sort((a, b) => riskWeight(b.level) - riskWeight(a.level));
    const actions = analyses.flatMap(item => item.actions.map(action => ({ ...action, source: item.fileName }))).sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    const metrics = analyses.flatMap(item => item.keyMetrics.map(metric => ({ ...metric, source: item.fileName }))).slice(0, 8);
    const dataQuality = [...new Set(analyses.flatMap(item => item.dataQuality))];
    return { health, risks, actions, metrics, dataQuality };
  }, [analyses]);

  const syncLatest = () => {
    if (!analyses.length) return;
    const payload = {
      qualityIssues: analyses.flatMap(item => item.qualityIssues),
      suppliers: analyses.flatMap(item => item.suppliers),
      projects: analyses.flatMap(item => item.projects),
    };
    onSync(payload); toast("AI 识别结果已同步到质量、供应商和项目台账");
  };

  return <div className="content intelligence-content">
    <section className="intelligence-hero">
      <div><span className="module-no">V2.0 / DOCUMENT INTELLIGENCE</span><h2>把分散文件，变成可执行的运营决策</h2><p>上传 Excel、PDF、邮件或现场图片，系统自动读取、归类并生成统一看板与行动建议。</p></div>
      <div className={`ai-state ${aiConfigured ? "live" : "preview"}`}><span>{aiConfigured ? "AI" : "本地"}</span><div><strong>{aiConfigured ? "AI 分析已就绪" : "预分析模式"}</strong><small>{aiConfigured ? model : "配置 API Key 后启用完整语义分析"}</small></div></div>
    </section>

    <div className="ingest-grid">
      <section className="panel upload-panel">
        <div className="panel-head"><div><span className="eyebrow">01 / INGEST</span><h3>导入业务资料</h3></div><span className="muted">最多 5 份 · 单份 ≤ 15 MB</span></div>
        <label className={`dropzone ${dragging ? "dragging" : ""}`} onDragEnter={() => setDragging(true)} onDragLeave={() => setDragging(false)} onDragOver={event => event.preventDefault()} onDrop={drop}>
          <input type="file" multiple accept={ACCEPT} onChange={choose} disabled={busy}/><span className="drop-icon">⇧</span><strong>拖入文件，或点击选择</strong><small>支持 Excel / CSV · PDF · EML 邮件 · JPG / PNG 图片</small>
        </label>
        {files.length > 0 && <div className="file-queue">{files.map((file, index) => <div className="file-row" key={`${file.name}-${file.size}`}><span className="file-type">{extension(file.name)}</span><div><strong>{file.name}</strong><small>{formatSize(file.size)}</small></div>{busy && index < progress ? <b className="file-done">✓ 已完成</b> : <button aria-label={`移除 ${file.name}`} disabled={busy} onClick={() => setFiles(items => items.filter(item => item !== file))}>×</button>}</div>)}</div>}
        <label className="context-field"><span>补充背景（可选）</span><textarea value={context} maxLength={2000} onChange={event => setContext(event.target.value)} placeholder="例如：这是本月供应商来料质量数据，请重点关注重复缺陷和交付风险。" /></label>
        {error && <div className="inline-error">! {error}</div>}
        <button className="primary full analyze-btn" disabled={busy || !files.length} onClick={analyze}>{busy ? `正在分析 ${progress + 1}/${files.length}…` : `开始 AI 分析${files.length ? `（${files.length}）` : ""}`}</button>
        <p className="privacy-note">隐私说明：原始文件仅用于本次解析，不长期保存；系统只保存结构化结论和看板数据。</p>
      </section>

      <section className="panel quick-guide"><div className="panel-head"><div><span className="eyebrow">HOW IT WORKS</span><h3>系统会自动完成</h3></div></div>
        <ol><li><b>01</b><div><strong>读取与识别</strong><small>识别表格字段、报告文字、邮件内容和图片信息</small></div></li><li><b>02</b><div><strong>统一整理</strong><small>归入质量、供应商、项目、交付和成本维度</small></div></li><li><b>03</b><div><strong>风险判断</strong><small>标注证据、影响范围与数据缺口</small></div></li><li><b>04</b><div><strong>生成行动</strong><small>按 P0 / P1 / P2 排序，明确负责人和期限</small></div></li></ol>
      </section>
    </div>

    <section className="dashboard-section">
      <div className="dashboard-title"><div><span className="eyebrow">02 / UNIFIED DASHBOARD</span><h2>统一经营看板</h2><p>{analyses.length ? `已汇总 ${analyses.length} 份资料，最近更新 ${formatDate(analyses[0]?.analyzedAt)}` : "上传第一份资料后，这里会自动生成汇总结果。"}</p></div>{analyses.length > 0 && <button className="secondary" onClick={syncLatest}>同步到现有台账 →</button>}</div>
      <div className="ai-kpi-grid"><DashboardKpi label="已分析资料" value={String(analyses.length)} note="最多显示最近 30 份" tone="blue"/><DashboardKpi label="综合健康度" value={analyses.length ? `${combined.health}` : "—"} note="AI 综合判断 / 100" tone={combined.health < 70 ? "red" : "green"}/><DashboardKpi label="高风险事项" value={String(combined.risks.filter(item => item.level === "高").length)} note="需优先确认" tone="red"/><DashboardKpi label="待执行行动" value={String(combined.actions.length)} note={`${combined.actions.filter(item => item.priority === "P0" || item.priority === "P1").length} 项为 P0 / P1`} tone="orange"/></div>

      {!analyses.length ? <div className="empty-dashboard"><span>⌁</span><strong>统一看板等待第一份资料</strong><p>你可以先上传一份质量月报、供应商评分表、客户邮件或现场问题图片。</p></div> : <>
        {combined.metrics.length > 0 && <section className="panel metrics-panel"><div className="panel-head"><h3>AI 提取的关键指标</h3><span className="muted">来自已上传资料</span></div><div className="metric-cards">{combined.metrics.map((metric, index) => <article key={`${metric.label}-${index}`}><span>{metric.label}</span><strong>{metric.value}</strong><small className={`metric-${metric.status}`}>{metric.trend} · {metric.source}</small></article>)}</div></section>}
        <div className="insight-grid">
          <section className="panel"><div className="panel-head"><div><span className="eyebrow">RISKS</span><h3>风险与证据</h3></div><span className="muted">{combined.risks.length} 项</span></div><div className="risk-list">{combined.risks.slice(0, 8).map((risk, index) => <article key={`${risk.title}-${index}`}><Tag level={risk.level}/><div><strong>{risk.title}</strong><p>{risk.evidence}</p><small>影响：{risk.impact} · 来源：{risk.source}</small></div></article>)}{!combined.risks.length && <p className="empty-line">暂未发现明确风险，请结合数据质量提示人工复核。</p>}</div></section>
          <section className="panel"><div className="panel-head"><div><span className="eyebrow">ACTIONS</span><h3>建议行动清单</h3></div><span className="muted">按优先级排列</span></div><div className="action-list">{combined.actions.slice(0, 10).map((action, index) => <article key={`${action.title}-${index}`}><span className={`action-priority ${action.priority.toLowerCase()}`}>{action.priority}</span><div><strong>{action.title}</strong><p>{action.reason}</p><small>{action.owner} · {action.due} · {action.source}</small></div></article>)}</div></section>
        </div>
        <div className="insight-grid history-grid">
          <section className="panel"><div className="panel-head"><h3>资料分析记录</h3><span className="muted">结构化结论已保存</span></div><div className="analysis-history">{analyses.map(item => <article key={item.id ?? `${item.fileName}-${item.analyzedAt}`}><div className="history-score">{item.healthScore}</div><div><strong>{item.fileName}</strong><p>{item.summary}</p><small>{item.documentType} · {item.mode === "ai" ? "AI 分析" : "本地预分析"} · {formatDate(item.analyzedAt)}</small></div></article>)}</div></section>
          <section className="panel quality-panel"><div className="panel-head"><h3>数据质量提醒</h3><span className="muted">结论使用前请确认</span></div>{combined.dataQuality.length ? <ul>{combined.dataQuality.map(item => <li key={item}>{item}</li>)}</ul> : <div className="quality-ok">✓ 暂未发现明显数据缺口</div>}</section>
        </div>
      </>}
    </section>
  </div>;
}

function DashboardKpi({ label, value, note, tone }: { label: string; value: string; note: string; tone: string }) { return <div className={`ai-kpi ${tone}`}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>; }
function Tag({ level }: { level: "高" | "中" | "低" }) { return <span className={`risk-tag risk-${level}`}>{level}</span>; }
function riskWeight(level: "高" | "中" | "低") { return level === "高" ? 3 : level === "中" ? 2 : 1; }
function extension(name: string) { return name.split(".").pop()?.toUpperCase() || "FILE"; }
function formatSize(bytes: number) { return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`; }
function formatDate(value?: string) { if (!value) return "刚刚"; return new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }
