"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import IntelligenceCenter from "./components/IntelligenceCenter";
import type { OemAnalysis } from "@/lib/oem-analysis";

type View = "overview" | "intelligence" | "quality" | "supplier" | "project";
type QualityIssue = {
  id: string; title: string; product: string; owner: string; severity: "高" | "中" | "低";
  status: "分析中" | "执行中" | "已关闭"; defectRate: number; rootCause: string; action: string; createdAt: string;
};
type Supplier = { id: string; name: string; category: string; quality: number; delivery: number; cost: number; audit: number };
type Project = { id: string; name: string; owner: string; progress: number; due: string; saving: number; status: "正常" | "风险" | "延期"; next: string };

const seedIssues: QualityIssue[] = [
  { id: "Q-2408-01", title: "外壳喷涂色差超标", product: "智能网关 A3", owner: "王敏", severity: "高", status: "执行中", defectRate: 2.8, rootCause: "喷涂线温湿度波动导致固化不均", action: "增加温湿度联锁与首件色差确认", createdAt: "2026-07-28" },
  { id: "Q-2407-18", title: "包装跌落测试破损", product: "工业控制器 X2", owner: "李伟", severity: "中", status: "分析中", defectRate: 1.4, rootCause: "待验证缓冲材料密度", action: "完成三组材料 DOE", createdAt: "2026-07-25" },
  { id: "Q-2407-09", title: "连接器焊点空洞", product: "电源模块 P8", owner: "陈晨", severity: "低", status: "已关闭", defectRate: 0.3, rootCause: "回流曲线峰值时间不足", action: "更新炉温参数并纳入巡检", createdAt: "2026-07-16" },
];

const seedSuppliers: Supplier[] = [
  { id: "S-018", name: "东莞精工电子", category: "结构件", quality: 92, delivery: 88, cost: 82, audit: 90 },
  { id: "S-027", name: "苏州芯联科技", category: "电子元件", quality: 86, delivery: 94, cost: 78, audit: 87 },
  { id: "S-041", name: "宁波宏达包装", category: "包装材料", quality: 72, delivery: 79, cost: 91, audit: 70 },
  { id: "S-056", name: "深圳源创电源", category: "电源模块", quality: 64, delivery: 68, cost: 76, audit: 66 },
];

const seedProjects: Project[] = [
  { id: "P-2607-03", name: "SMT 一次通过率提升", owner: "赵强", progress: 72, due: "2026-08-18", saving: 28.6, status: "正常", next: "验证新钢网开口方案" },
  { id: "P-2606-11", name: "来料检验周期缩短", owner: "周琳", progress: 48, due: "2026-08-08", saving: 12.4, status: "风险", next: "完成 A 类物料免检清单评审" },
  { id: "P-2605-06", name: "包装材料降本", owner: "刘洋", progress: 86, due: "2026-08-02", saving: 43.2, status: "延期", next: "供应商补交跌落测试报告" },
];

const scoreOf = (s: Supplier) => Math.round(s.quality * .4 + s.delivery * .25 + s.cost * .15 + s.audit * .2);
const riskOf = (score: number) => score >= 85 ? "低风险" : score >= 75 ? "需关注" : "高风险";
const uid = (prefix: string) => `${prefix}-${Date.now().toString().slice(-6)}`;

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [issues, setIssues] = useState(seedIssues);
  const [suppliers, setSuppliers] = useState(seedSuppliers);
  const [projects, setProjects] = useState(seedProjects);
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = localStorage.getItem("oem-manager-v1");
      if (saved) {
        try { const data = JSON.parse(saved); setIssues(data.issues ?? seedIssues); setSuppliers(data.suppliers ?? seedSuppliers); setProjects(data.projects ?? seedProjects); } catch { /* keep seed data */ }
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => { if (hydrated) localStorage.setItem("oem-manager-v1", JSON.stringify({ issues, suppliers, projects })); }, [issues, suppliers, projects, hydrated]);

  const stats = useMemo(() => ({
    open: issues.filter(i => i.status !== "已关闭").length,
    highRisk: suppliers.filter(s => scoreOf(s) < 75).length,
    atRisk: projects.filter(p => p.status !== "正常").length,
    saving: projects.reduce((n, p) => n + p.saving, 0).toFixed(1),
  }), [issues, suppliers, projects]);

  const toast = (message: string) => { setNotice(message); window.setTimeout(() => setNotice(""), 2600); };

  const syncAnalysis = (data: Pick<OemAnalysis, "qualityIssues" | "suppliers" | "projects">) => {
    const today = new Date().toISOString().slice(0, 10);
    const newIssues: QualityIssue[] = data.qualityIssues.map((item, index) => ({
      id: uid(`AIQ${index + 1}`), title: item.title, product: "AI 文件识别", owner: "待指定",
      severity: item.severity, status: "分析中", defectRate: item.defectRate,
      rootCause: item.rootCause, action: item.suggestedAction, createdAt: today,
    }));
    const newSuppliers: Supplier[] = data.suppliers.map((item, index) => ({
      id: uid(`AIS${index + 1}`), name: item.name, category: "AI 文件识别",
      quality: item.score, delivery: item.score, cost: item.score, audit: item.score,
    }));
    const newProjects: Project[] = data.projects.map((item, index) => ({
      id: uid(`AIP${index + 1}`), name: item.name, owner: "待指定", progress: item.progress,
      due: "待确认", saving: 0, status: item.status, next: item.nextStep,
    }));
    if (newIssues.length) setIssues(current => [...newIssues, ...current]);
    if (newSuppliers.length) setSuppliers(current => [...newSuppliers, ...current]);
    if (newProjects.length) setProjects(current => [...newProjects, ...current]);
  };

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">OM</span><div><strong>OEM IMPROVE</strong><small>AI 改善经理 · V2.0</small></div></div>
        <nav aria-label="主导航">
          <Nav active={view === "overview"} icon="⌂" label="运营总览" onClick={() => setView("overview")} />
          <Nav active={view === "intelligence"} icon="✦" label="AI 文档中心" onClick={() => setView("intelligence")} />
          <p className="nav-group">独立能力中心</p>
          <Nav active={view === "quality"} icon="◎" label="质量改善助手" count={stats.open} onClick={() => setView("quality")} />
          <Nav active={view === "supplier"} icon="◇" label="供应商管理" count={stats.highRisk} onClick={() => setView("supplier")} />
          <Nav active={view === "project"} icon="↗" label="改善项目经理" count={stats.atRisk} onClick={() => setView("project")} />
        </nav>
        <div className="sidebar-foot"><span className="pulse" /><div><strong>V2.0 系统运行正常</strong><small>三大台账 + AI 文档中心</small></div></div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div><span className="eyebrow">AI OEM OPERATIONS MANAGER</span><h1>{titles[view]}</h1></div>
          <div className="top-actions"><button className="icon-btn" aria-label="通知">♢<span /></button><div className="avatar">KL</div><div className="user"><strong>改善经理</strong><small>企业管理员</small></div></div>
        </header>

        {view === "overview" && <Overview stats={stats} issues={issues} suppliers={suppliers} projects={projects} go={setView} />}
        {view === "intelligence" && <IntelligenceCenter onSync={syncAnalysis} toast={toast} />}
        {view === "quality" && <QualityModule issues={issues} setIssues={setIssues} toast={toast} />}
        {view === "supplier" && <SupplierModule suppliers={suppliers} setSuppliers={setSuppliers} toast={toast} />}
        {view === "project" && <ProjectModule projects={projects} setProjects={setProjects} toast={toast} />}
      </section>
      {notice && <div className="toast"><span>✓</span>{notice}</div>}
    </main>
  );
}

const titles: Record<View, string> = { overview: "运营总览", intelligence: "AI 文档智能中心", quality: "AI 质量改善助手", supplier: "AI 供应商管理助手", project: "AI 改善项目经理" };

function Nav({ active, icon, label, count, onClick }: { active: boolean; icon: string; label: string; count?: number; onClick: () => void }) {
  return <button className={`nav-item ${active ? "active" : ""}`} onClick={onClick}><span className="nav-icon">{icon}</span><span>{label}</span>{count !== undefined && count > 0 && <b>{count}</b>}</button>;
}

function Overview({ stats, issues, suppliers, projects, go }: { stats: { open: number; highRisk: number; atRisk: number; saving: string }; issues: QualityIssue[]; suppliers: Supplier[]; projects: Project[]; go: (v: View) => void }) {
  const health = Math.max(0, 100 - stats.open * 4 - stats.highRisk * 8 - stats.atRisk * 5);
  return <div className="content">
    <section className="hero">
      <div><span className="pill success">● 今日运营健康度 {health}%</span><h2>早上好，改善经理</h2><p>这里汇总质量、供应商与改善项目的关键动态。当前有 <b>{stats.open + stats.highRisk + stats.atRisk} 项</b> 需要关注。</p></div>
      <div className="hero-score"><div className="ring" style={{ "--score": `${health * 3.6}deg` } as React.CSSProperties}><span>{health}</span></div><small>综合运营指数</small></div>
    </section>
    <div className="stat-grid">
      <Stat accent="orange" icon="◎" label="未关闭质量问题" value={String(stats.open)} meta="项待跟进" onClick={() => go("quality")} />
      <Stat accent="red" icon="◇" label="高风险供应商" value={String(stats.highRisk)} meta="家需专项审核" onClick={() => go("supplier")} />
      <Stat accent="blue" icon="↗" label="风险改善项目" value={String(stats.atRisk)} meta="项进度偏离" onClick={() => go("project")} />
      <Stat accent="green" icon="¥" label="预计年度收益" value={`¥${stats.saving}万`} meta="来自在途项目" onClick={() => go("project")} />
    </div>
    <div className="two-col">
      <section className="panel attention"><div className="panel-head"><div><span className="eyebrow">AI PRIORITY</span><h3>今日优先事项</h3></div><span className="date-chip">8月1日</span></div>
        <div className="priority-list">
          <Priority level="P1" tone="red" title={issues.find(i => i.severity === "高" && i.status !== "已关闭")?.title ?? "暂无高优先级问题"} note="质量 · 建议今日完成根因确认" onClick={() => go("quality")} />
          <Priority level="P1" tone="red" title={`${[...suppliers].sort((a,b) => scoreOf(a)-scoreOf(b))[0]?.name} 风险评分偏低`} note="供应商 · 需要发起现场审核" onClick={() => go("supplier")} />
          <Priority level="P2" tone="amber" title={projects.find(p => p.status === "延期")?.name ?? "项目均按期推进"} note="项目 · 里程碑已偏离计划" onClick={() => go("project")} />
        </div>
      </section>
      <section className="panel"><div className="panel-head"><div><span className="eyebrow">IMPROVEMENT PIPELINE</span><h3>改善项目组合</h3></div><button className="text-btn" onClick={() => go("project")}>查看全部 →</button></div>
        <div className="pipeline"><div className="pipeline-bar"><i style={{width:"42%"}}/><i style={{width:"31%"}}/><i style={{width:"27%"}}/></div><div className="legend"><span><b className="dot green"/>正常 {projects.filter(p=>p.status==="正常").length}</span><span><b className="dot amber"/>风险 {projects.filter(p=>p.status==="风险").length}</span><span><b className="dot red"/>延期 {projects.filter(p=>p.status==="延期").length}</span></div></div>
        <div className="savings"><span>项目预计收益</span><strong>¥ {stats.saving}<small> 万 / 年</small></strong><p>通过质量损失降低、周期优化与采购降本实现</p></div>
      </section>
    </div>
  </div>;
}

function Stat({ accent, icon, label, value, meta, onClick }: { accent: string; icon: string; label: string; value: string; meta: string; onClick: () => void }) {
  return <button className={`stat-card ${accent}`} onClick={onClick}><span className="stat-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong><p>{meta} <b>→</b></p></div></button>;
}
function Priority({ level, tone, title, note, onClick }: { level:string; tone:string; title:string; note:string; onClick:()=>void }) { return <button className="priority" onClick={onClick}><span className={`priority-level ${tone}`}>{level}</span><div><strong>{title}</strong><small>{note}</small></div><b>›</b></button>; }

function QualityModule({ issues, setIssues, toast }: { issues: QualityIssue[]; setIssues: React.Dispatch<React.SetStateAction<QualityIssue[]>>; toast: (s:string)=>void }) {
  const [showForm, setShowForm] = useState(false); const [selected, setSelected] = useState<QualityIssue | null>(issues[0] ?? null); const [report, setReport] = useState(false);
  const add = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); const item: QualityIssue = { id: uid("Q"), title: String(f.get("title")), product: String(f.get("product")), owner: String(f.get("owner")), severity: f.get("severity") as QualityIssue["severity"], status: "分析中", defectRate: Number(f.get("rate")), rootCause: String(f.get("cause")) || "待通过 5Why 与现场验证确认", action: "待制定纠正与预防措施", createdAt: new Date().toISOString().slice(0,10) }; setIssues(v => [item, ...v]); setSelected(item); setShowForm(false); toast("质量问题已创建，8D 分析已初始化"); };
  const createReport = () => { if (!selected) return; setReport(true); toast("8D 报告已自动生成"); };
  return <div className="content"><div className="module-intro"><div><span className="module-no">01 / QUALITY</span><h2>从问题发现到闭环验证</h2><p>结构化管理质量问题，自动整理 8D 报告和改善行动。</p></div><button className="primary" onClick={() => setShowForm(true)}>＋ 新建质量问题</button></div>
    <div className="module-kpis"><Mini label="本月问题" value={String(issues.length)} note="含演示数据"/><Mini label="平均不良率" value={`${(issues.reduce((n,i)=>n+i.defectRate,0)/issues.length).toFixed(1)}%`} note="目标 ≤ 1.0%"/><Mini label="闭环率" value={`${Math.round(issues.filter(i=>i.status==="已关闭").length/issues.length*100)}%`} note="持续改善中"/></div>
    <div className="split"><section className="panel table-panel"><div className="panel-head"><h3>质量问题台账</h3><span className="muted">{issues.length} 条记录</span></div><div className="table-wrap"><table><thead><tr><th>问题</th><th>等级</th><th>状态</th><th>不良率</th></tr></thead><tbody>{issues.map(i=><tr key={i.id} className={selected?.id===i.id?"selected":""} onClick={()=>{setSelected(i);setReport(false)}}><td><strong>{i.title}</strong><small>{i.id} · {i.product}</small></td><td><Tag text={i.severity} tone={i.severity==="高"?"red":i.severity==="中"?"amber":"blue"}/></td><td>{i.status}</td><td>{i.defectRate}%</td></tr>)}</tbody></table></div></section>
      <section className="panel detail">{selected ? <><div className="panel-head"><div><span className="eyebrow">8D ANALYSIS</span><h3>{selected.id}</h3></div><button className="primary small" onClick={createReport}>生成 8D 报告</button></div><h4>{selected.title}</h4><div className="detail-grid"><Detail label="责任人" value={selected.owner}/><Detail label="创建日期" value={selected.createdAt}/><Detail label="当前阶段" value={selected.status}/><Detail label="问题等级" value={selected.severity}/></div><div className="analysis-block"><span>D4 根本原因</span><p>{selected.rootCause}</p></div><div className="analysis-block"><span>D5 永久纠正措施</span><p>{selected.action}</p></div><button className="secondary full" onClick={()=>{setIssues(v=>v.map(i=>i.id===selected.id?{...i,status:i.status==="分析中"?"执行中":"已关闭"}:i));toast("问题状态已推进到下一阶段")}}>推进至下一阶段 →</button></> : <Empty text="请选择一个质量问题"/>}</section>
    </div>{showForm && <Modal title="新建质量问题" close={()=>setShowForm(false)}><form onSubmit={add} className="form"><Field name="title" label="问题描述" placeholder="例如：装配间隙超差" required/><div className="form-row"><Field name="product" label="产品 / 机型" placeholder="产品名称" required/><Field name="owner" label="负责人" placeholder="姓名" required/></div><div className="form-row"><Select name="severity" label="严重等级" options={["高","中","低"]}/><Field name="rate" label="当前不良率 (%)" type="number" placeholder="1.5" required/></div><Field name="cause" label="已知原因（可选）" placeholder="若未知，系统将标记为待分析"/><button className="primary full" type="submit">创建并启动 8D</button></form></Modal>}
    {report && selected && <Modal title={`${selected.id} · 8D 报告`} close={()=>setReport(false)}><div className="report"><div className="report-title"><span>OEM QUALITY</span><h2>8D 问题解决报告</h2><p>{selected.title} · {selected.product}</p></div>{["D1 团队组建","D2 问题描述","D3 临时遏制措施","D4 根本原因","D5 永久纠正措施","D6 措施验证","D7 预防再发生","D8 团队认可"].map((d,n)=><div className="report-row" key={d}><b>{d}</b><p>{n===1?`当前不良率 ${selected.defectRate}%，影响产品 ${selected.product}`:n===3?selected.rootCause:n===4?selected.action:n<3?"由质量、工程、生产与供应链联合推进":"按计划执行并保留验证证据"}</p></div>)}</div></Modal>}
  </div>;
}

function SupplierModule({ suppliers, setSuppliers, toast }: { suppliers: Supplier[]; setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>; toast:(s:string)=>void }) {
  const [selected, setSelected] = useState(suppliers[0]); const [showForm,setShowForm]=useState(false);
  const add=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);const s:Supplier={id:uid("S"),name:String(f.get("name")),category:String(f.get("category")),quality:Number(f.get("quality")),delivery:Number(f.get("delivery")),cost:Number(f.get("cost")),audit:Number(f.get("audit"))};setSuppliers(v=>[...v,s]);setSelected(s);setShowForm(false);toast("供应商已加入评估矩阵");};
  return <div className="content"><div className="module-intro"><div><span className="module-no">02 / SUPPLIER</span><h2>用统一标准识别供应链风险</h2><p>综合质量、交付、成本与审核表现，自动分级并给出处置建议。</p></div><button className="primary" onClick={()=>setShowForm(true)}>＋ 添加供应商</button></div>
    <div className="module-kpis"><Mini label="在评供应商" value={String(suppliers.length)} note="覆盖核心品类"/><Mini label="平均得分" value={String(Math.round(suppliers.reduce((n,s)=>n+scoreOf(s),0)/suppliers.length))} note="满分 100"/><Mini label="高风险" value={String(suppliers.filter(s=>scoreOf(s)<75).length)} note="建议专项审核"/></div>
    <div className="split supplier-layout"><section className="panel table-panel"><div className="panel-head"><h3>供应商绩效矩阵</h3><span className="muted">权重：质量 40% · 交付 25%</span></div><div className="table-wrap"><table><thead><tr><th>供应商</th><th>综合分</th><th>风险</th></tr></thead><tbody>{[...suppliers].sort((a,b)=>scoreOf(b)-scoreOf(a)).map(s=><tr key={s.id} className={selected?.id===s.id?"selected":""} onClick={()=>setSelected(s)}><td><strong>{s.name}</strong><small>{s.category} · {s.id}</small></td><td><div className="score-cell"><b>{scoreOf(s)}</b><i><em style={{width:`${scoreOf(s)}%`}}/></i></div></td><td><Tag text={riskOf(scoreOf(s))} tone={scoreOf(s)<75?"red":scoreOf(s)<85?"amber":"green"}/></td></tr>)}</tbody></table></div></section>
      <section className="panel detail">{selected&&<><div className="panel-head"><div><span className="eyebrow">SUPPLIER PROFILE</span><h3>{selected.name}</h3></div><span className={`grade ${scoreOf(selected)<75?"bad":""}`}>{scoreOf(selected)>=85?"A":scoreOf(selected)>=75?"B":"C"}</span></div><div className="radar-list"><Meter label="质量表现" value={selected.quality}/><Meter label="准时交付" value={selected.delivery}/><Meter label="成本竞争力" value={selected.cost}/><Meter label="体系审核" value={selected.audit}/></div><div className={`risk-box ${scoreOf(selected)<75?"danger":""}`}><b>AI 风险判断：{riskOf(scoreOf(selected))}</b><p>{scoreOf(selected)<75?"建议 7 日内发起专项审核，冻结新项目定点并要求提交改善计划。":"建议维持常规监控，季度复核关键绩效指标。"}</p></div><button className="secondary full" onClick={()=>toast("供应商审核报告已生成并归档")}>生成审核报告</button></>}</section></div>
    {showForm&&<Modal title="新增供应商评估" close={()=>setShowForm(false)}><form onSubmit={add} className="form"><div className="form-row"><Field name="name" label="供应商名称" placeholder="公司名称" required/><Field name="category" label="供应品类" placeholder="例如：结构件" required/></div><p className="form-hint">请输入 0–100 分的最近一期表现</p><div className="form-row"><Field name="quality" label="质量表现" type="number" placeholder="85" required/><Field name="delivery" label="准时交付" type="number" placeholder="85" required/></div><div className="form-row"><Field name="cost" label="成本竞争力" type="number" placeholder="80" required/><Field name="audit" label="体系审核" type="number" placeholder="85" required/></div><button className="primary full" type="submit">计算风险并保存</button></form></Modal>}
  </div>;
}

function ProjectModule({ projects,setProjects,toast }:{projects:Project[];setProjects:React.Dispatch<React.SetStateAction<Project[]>>;toast:(s:string)=>void}){
  const [showForm,setShowForm]=useState(false); const [weekly,setWeekly]=useState(false);
  const add=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const f=new FormData(e.currentTarget);const p:Project={id:uid("P"),name:String(f.get("name")),owner:String(f.get("owner")),progress:0,due:String(f.get("due")),saving:Number(f.get("saving")),status:"正常",next:String(f.get("next"))};setProjects(v=>[p,...v]);setShowForm(false);toast("改善项目已创建，提醒已开启");};
  const advance=(id:string)=>{setProjects(v=>v.map(p=>p.id===id?{...p,progress:Math.min(100,p.progress+10),status:p.progress+10>=100?"正常":p.status}:p));toast("项目进度已更新 +10%");};
  return <div className="content"><div className="module-intro"><div><span className="module-no">03 / PROJECT</span><h2>让每一项改善按期产生收益</h2><p>追踪里程碑、自动识别延期风险，并一键生成管理周报。</p></div><div className="button-row"><button className="secondary" onClick={()=>setWeekly(true)}>生成周报</button><button className="primary" onClick={()=>setShowForm(true)}>＋ 新建项目</button></div></div>
    <div className="module-kpis"><Mini label="在途项目" value={String(projects.length)} note="跨部门协同"/><Mini label="平均进度" value={`${Math.round(projects.reduce((n,p)=>n+p.progress,0)/projects.length)}%`} note="按里程碑计算"/><Mini label="预计年收益" value={`¥${projects.reduce((n,p)=>n+p.saving,0).toFixed(1)}万`} note="待财务确认"/></div>
    <section className="panel project-board"><div className="panel-head"><div><h3>项目组合看板</h3><span className="muted">点击“更新”推进项目进度</span></div><div className="legend"><span><b className="dot green"/>正常</span><span><b className="dot amber"/>风险</span><span><b className="dot red"/>延期</span></div></div><div className="project-list">{projects.map(p=><article className="project-card" key={p.id}><div className="project-top"><div><span>{p.id}</span><h4>{p.name}</h4></div><Tag text={p.status} tone={p.status==="正常"?"green":p.status==="风险"?"amber":"red"}/></div><div className="project-meta"><span>负责人 <b>{p.owner}</b></span><span>截止 <b>{p.due}</b></span><span>年收益 <b>¥{p.saving}万</b></span></div><div className="progress-head"><span>完成进度</span><b>{p.progress}%</b></div><div className="progress"><i style={{width:`${p.progress}%`}}/></div><div className="next-step"><span>下一步</span><p>{p.next}</p><button onClick={()=>advance(p.id)}>更新 +10%</button></div></article>)}</div></section>
    {showForm&&<Modal title="新建改善项目" close={()=>setShowForm(false)}><form onSubmit={add} className="form"><Field name="name" label="项目名称" placeholder="例如：装配线换型时间缩短" required/><div className="form-row"><Field name="owner" label="项目负责人" placeholder="姓名" required/><Field name="due" label="计划完成日期" type="date" required/></div><Field name="saving" label="预计年度收益（万元）" type="number" placeholder="20" required/><Field name="next" label="首个行动项" placeholder="需要完成的第一件事" required/><button className="primary full" type="submit">创建项目并开启跟踪</button></form></Modal>}
    {weekly&&<Modal title="OEM 改善管理周报" close={()=>setWeekly(false)}><div className="weekly"><div className="weekly-head"><span>WEEK 31 · 2026</span><h2>改善项目管理周报</h2><p>运营改善办公室 · 自动生成</p></div><div className="weekly-stats"><Mini label="项目总数" value={String(projects.length)} note="本周组合"/><Mini label="风险 / 延期" value={String(projects.filter(p=>p.status!=="正常").length)} note="需管理层关注"/><Mini label="预计收益" value={`¥${projects.reduce((n,p)=>n+p.saving,0).toFixed(1)}万`} note="年度化"/></div><h4>本周管理建议</h4><ul>{projects.filter(p=>p.status!=="正常").map(p=><li key={p.id}><b>{p.name}</b>：{p.next}，负责人 {p.owner}。</li>)}</ul><button className="primary full" onClick={()=>toast("周报已确认，可复制用于例会")}>确认周报内容</button></div></Modal>}
  </div>;
}

function Mini({label,value,note}:{label:string;value:string;note:string}){return <div className="mini"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>}
function Tag({text,tone}:{text:string;tone:string}){return <span className={`tag ${tone}`}>{text}</span>}
function Detail({label,value}:{label:string;value:string}){return <div><span>{label}</span><b>{value}</b></div>}
function Meter({label,value}:{label:string;value:number}){return <div className="meter"><div><span>{label}</span><b>{value}</b></div><i><em style={{width:`${value}%`}}/></i></div>}
function Empty({text}:{text:string}){return <div className="empty">{text}</div>}
function Modal({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-head"><h3>{title}</h3><button onClick={close} aria-label="关闭">×</button></div>{children}</section></div>}
function Field({name,label,placeholder,type="text",required=false}:{name:string;label:string;placeholder?:string;type?:string;required?:boolean}){return <label className="field"><span>{label}</span><input name={name} type={type} placeholder={placeholder} required={required} min={type==="number"?0:undefined} max={type==="number"?100:undefined}/></label>}
function Select({name,label,options}:{name:string;label:string;options:string[]}){return <label className="field"><span>{label}</span><select name={name}>{options.map(o=><option key={o}>{o}</option>)}</select></label>}
