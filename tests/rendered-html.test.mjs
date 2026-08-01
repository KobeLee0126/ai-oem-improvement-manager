import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the complete AI OEM manager", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>AI OEM 改善经理<\/title>/i);
  assert.match(html, /运营总览/);
  assert.match(html, /质量改善助手/);
  assert.match(html, /供应商管理/);
  assert.match(html, /改善项目经理/);
  assert.match(html, /综合运营指数/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape|react-loading-skeleton/i);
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
  assert.match(layout, /\/og\.png/);
  await access(new URL("../public/og.png", import.meta.url));
  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
});
