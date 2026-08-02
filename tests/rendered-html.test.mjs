import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("server-renders the complete AI OEM manager", async () => {
  const [page, layout] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(layout, /AI OEM 改善经理 2\.0/);
  assert.match(page, /运营总览/);
  assert.match(page, /质量改善助手/);
  assert.match(page, /供应商管理/);
  assert.match(page, /改善项目经理/);
  assert.match(page, /AI 文档中心/);
  assert.match(page, /V2\.0/);
  assert.match(page, /综合运营指数/);
  assert.doesNotMatch(page, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
});

test("ships independent workflows, persistence, responsive styling and social preview", async () => {
  const [page, css, layout] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(page, /生成 8D 报告/);
  assert.match(page, /生成审核报告/);
  assert.match(page, /生成周报/);
  assert.match(page, /localStorage\.setItem\("oem-manager-v1"/);
  assert.match(page, /scoreOf.*quality \* \.4/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(layout, /\/og-v2\.png/);
  await access(new URL("../public/og-v2.png", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});

test("v2 provides secure multi-format AI analysis and persistent structured results", async () => {
  const [component, analyzeApi, listApi, config] = await Promise.all([
    readFile(new URL("../app/components/IntelligenceCenter.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/analyze/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/analyses/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  ]);
  assert.match(component, /\.pdf,.xlsx,.xls,.csv,.tsv,.eml,.txt,.png,.jpg,.jpeg,.webp/);
  assert.match(component, /统一经营看板/);
  assert.match(component, /同步到现有台账/);
  assert.match(analyzeApi, /https:\/\/api\.openai\.com\/v1\/responses/);
  assert.match(analyzeApi, /input_file/);
  assert.match(analyzeApi, /input_image/);
  assert.match(analyzeApi, /store: false/);
  assert.doesNotMatch(analyzeApi, /INSERT INTO.*file_data/i);
  assert.match(listApi, /ORDER BY created_at DESC LIMIT 30/);
  assert.equal(JSON.parse(config).d1, "DB");
});
