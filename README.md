# AI OEM 改善经理

面向 OEM 企业质量经理、采购经理与运营负责人的一体化改善工作台。

## 三个独立模块

- **AI 质量改善助手**：质量问题台账、8D 分析、状态推进与报告生成。
- **AI 供应商管理助手**：质量/交付/成本/审核加权评分、风险分级与审核建议。
- **AI 改善项目经理**：项目进度、收益、里程碑、风险提醒与管理周报。

运营总览会把三个模块的风险、优先事项与预计收益自动汇总成统一决策视图。当前版本使用浏览器本地存储，可直接试用；生产落地时可继续接入企业数据库、SSO、邮件提醒与内部 AI 模型。

## 本地运行

```bash
npm install
npm run dev
```

打开 `http://localhost:3000`。

## 验证

```bash
npm run lint
npm test
```

## 技术栈

Next.js 16、React 19、TypeScript、Tailwind CSS、vinext / Cloudflare Workers。
