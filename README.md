# dsh-markdown-enhanced-preview

DSH 右侧栏 Markdown 文件预览增强插件：默认 DSH 渲染 + 图表 / 目录 / Citation / 图片灯箱，并可切换 markstream-vue 基础渲染器。

仓库：[unknown3310v0/dsh-markdown-enhanced-preview](https://github.com/unknown3310v0/dsh-markdown-enhanced-preview) · [问题反馈](https://github.com/unknown3310v0/dsh-markdown-enhanced-preview/issues)

![Markdown 增强预览示意：图表、代码块、标题目录、渲染器切换与图片灯箱](docs/preview.svg)

## 安装

从公共 npm 安装：

```bash
dsh plugin --profile <profile> add dsh-markdown-enhanced-preview
```

本地开发目录：

```bash
dsh plugin --profile <profile> add /path/to/dsh-markdown-enhanced-preview
```

或者在应用内 **插件 → 添加插件 → 本地目录**。

兼容性：`engines.dsh` 声明 `^0.3.0-rc.3`；本版本在 DSH 0.3.0-rc.3 上构建并验证装载。

## 它做了什么

- **默认沿用 DSH 渲染**：文档正文使用宿主 `MarkdownText`，因此 GFM、KaTeX 公式、代码高亮、frontmatter 与本地图片解析的行为与内置预览一致。
- **增强**：
  - `mermaid` 代码块渲染成图；
  - `plantuml` / `puml` 代码块通过同源 PlantUML 代理渲染成图；
  - 预览顶部提供可展开的标题目录（点击跳转到对应标题）；
  - `[citation:N]` 显示为圆圈引用按钮，点击打开来源；来源从 frontmatter 的 `citations` / `sources`，或文末“引用 / 参考 / References”章节的有序链接中读取；
  - 点击独立图片打开灯箱。
- **基础渲染器切换**：预览工具栏上的按钮在 `DSH 渲染` 与 `markstream` 之间切换，偏好全局保存（`localStorage`），所有打开的 Markdown 预览共用。

## 打开方式

在右侧栏打开任意 `.md` / `.markdown` 文件。查看器下拉框默认显示 **Markdown（增强）**；内置的 **Markdown** 仍在列表中，选回它就是不带增强的纯 DSH 渲染。

## 引用来源格式

支持两种写法，frontmatter 优先：

```yaml
---
title: 示例
citations:
  - https://example.com/a
  - https://example.com/b
---
```

也接受逗号分隔或每行一个 URL 的 block scalar。或写在文档末尾：

```markdown
## 引用
1. [来源 A](https://example.com/a)
2. [来源 B](https://example.com/b)
```

找不到来源时，点击引用按钮会提示“未配置引用来源”。

## 依赖与降级

- Mermaid：优先使用页面已有的 `window.mermaid`（由已装图表插件提供），否则尝试同源 `/nebula-mermaid/vendor/mermaid.js` 或 `/api/dsh-diagrams/vendor/mermaid.js`；都失败时显示源码和原因。
- PlantUML：使用同源 `/nebula-plantuml/render`（POST `{ encoded: base64 }`），失败时显示源码和原因。
- DSH 渲染器依赖宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `MarkdownText` 导出（由 `dsh.client.inject` 声明并按需从页面模块表读取）；宿主接口变化时会自动回退到 markstream-vue，并显示提示。

## 已知限制

- 只接管 `.md` / `.markdown`；`.mdx` 不在内置 Markdown 渲染范围内，本插件也未扩展。
- 如果从查看器下拉框选回内置 `Markdown`，就是纯 DSH 原始渲染，没有增强。
- 引用按钮本质上是带 `dsh-citation=N` 片段的 Markdown 链接，不是 DOM 后处理出来的独立按钮；样式为圆圈，点击由预览容器统一处理。
- 标题目录从已渲染的 DOM 标题收集；渲染器尚未完成时目录可能暂时为空。
- markstream 模式由 markstream-vue 解析和渲染，与 DSH 渲染在边界语法、引用/脚注细节上可能存在差异；本地图片路径由插件预先重写成 `/api/file` URL。markstream 模式没有打包 `stream-diffs`，代码块使用其轻量回退渲染；需要完整代码高亮与复制/换行工具条时请用默认的 DSH 引擎。
- 不写入源文件；文件加载、分页、自动刷新和 tab 状态仍由宿主文档预览负责。
- 引擎偏好保存于浏览器本地；换浏览器或清理站点数据后会回到默认的 DSH 渲染。

## 目录结构

```
dsh-markdown-enhanced-preview/
├── package.json            # bundle + client 清单（声明 engines.dsh）
├── cordis.patch.yml        # 插入的插件行（行名必须为裸包名）
├── build.mjs               # esbuild：Host ESM + Client 冻结模块
├── icon.svg
├── locale/{zh,en}.json     # 插件标题/描述/详情
├── docs/
│   ├── DETAIL.md           # 中文详情页（单图）
│   ├── DETAIL.en.md        # 英文详情页（单图）
│   └── preview.svg         # 功能预览图
├── test/                   # 纯逻辑单元测试（node --test）
├── scripts/
│   ├── test.mjs            # esbuild 打包测试后交给 node --test
│   └── publish-npm.sh      # 发布到公共 npm 并校验版本与 tarball
├── src/
│   ├── index.ts            # Host 半：仅声明身份
│   └── client/
│       ├── index.tsx             # 注册 documentPreviews + 正文 + 工具栏动作
│       ├── DocumentBody.tsx      # frontmatter / 引擎切换 / 目录 / 灯箱 / 点击处理
│       ├── DocumentActions.tsx   # 工具栏“DSH / markstream”切换按钮
│       ├── DshEngine.tsx         # 宿主 MarkdownText + renderCode 委托
│       ├── MarkstreamEngine.tsx  # React↔Vue 桥接
│       ├── vueHost.ts            # markstream-vue 挂载与 props 更新
│       ├── MermaidBlock.tsx      # mermaid fence 渲染
│       ├── PlantUmlBlock.tsx     # plantuml / puml fence 渲染
│       ├── mermaidRuntime.ts     # 共享 Mermaid 运行时加载
│       ├── primitives.ts         # 运行时取宿主 MarkdownText（失败可回退）
│       ├── frontmatter.ts        # frontmatter 拆分、引用来源发现
│       ├── frontmatterView.tsx   # frontmatter 字段列表
│       ├── textTransform.ts      # citation 链接化、本地图片路径重写
│       ├── markdownImageUrl.ts   # /api/file 本地图片 URL 解析
│       ├── preferences.ts        # 全局引擎偏好
│       ├── theme.ts              # body[data-ds-dark-theme] 检测
│       ├── styles.ts             # 主题令牌样式
│       ├── locales.ts            # 客户端文案
│       └── types.ts
└── lib/                    # 构建产物（改 src 后重新 build）
```

## 开发

```bash
npm install
npm test              # 打包并运行 test/ 下的单元测试
npm run build         # 产出 lib/index.js 与 lib/client.js
```

改完客户端代码后刷新页面即可（`link:` 安装的目录由 Client 模块系统按文件变化重新组合；如未生效，对 profile 里的 `include:markdown-enhanced-preview` 行执行一次启用）。

### 实现要点

- **DSH 引擎**：运行时从模块表取 `@deepseek-ai/dsh-client-ui-primitives` 的 `MarkdownText`、`MarkdownDelegateProvider`、`FenceCodeBlock`、`FenceMathBlock`；`renderCode` 只接管图表 fence，其余 fence 按内置规则交回代码块/公式块。取得失败或在渲染中抛错时回退 markstream-vue。
- **markstream 引擎**：通过 `createVueHost` 把 `MarkdownRender` 挂在 React 面板里；共享 Mermaid 运行时通过 `enableMermaid(loader)` 传入，避免走 CDN。
- **Citation**：在交给渲染器前把 `[citation:N]` 变成带 `dsh-citation=N` 片段的普通 Markdown 链接，由容器上的点击处理打开真实来源；不修改渲染器 DOM，也不依赖渲染器内部结构。
- **TOC / 灯箱**：TOC 从已渲染 DOM 的标题节点收集；灯箱由容器点击事件 + React portal 实现。
- **样式**：颜色全部取宿主 `--dsw-alias-*` 令牌；markstream-vue 的基础样式随插件打包并注入一个 style 标签。
- **失败兜底**：`primitives.ts` 捕获宿主接口缺失；`EngineErrorBoundary` 捕获 DSH 渲染异常。

## 发布

`scripts/publish-npm.sh` 固定发往公共 `https://registry.npmjs.org`，并把 npm 缓存放在工作区内（本机默认 registry 是公司镜像，不能直接 `npm publish`）。

```bash
./scripts/publish-npm.sh --dry-run   # 构建、测试、打包并演练发布
./scripts/publish-npm.sh             # 正式发布，按版本号校验 registry 与 tarball sha256
NPM_OTP=123456 ./scripts/publish-npm.sh   # 账号开启发布 2FA 时传一次性验证码
```

正式发布前脚本会检查目标版本是否已存在，以及当前 npm 账号是否为该包维护者。发布后核对：

```bash
npm view dsh-markdown-enhanced-preview@<version> version --registry https://registry.npmjs.org
```

首次发布时 npm 可能先异步校验，包页与 `latest` 会晚几分钟才出现；脚本检测到 npm 的 processing 提示后最多等待 20 分钟。npm 为新包创建的 `0.0.0-stage` 是占位版本，不要 `unpublish`，正常安装会使用 `latest` 指向的正式版本。

> 移动插件目录后，必须先用 `remove_bundle` 移除，再用新路径 `install_bundle`；直接 `mv` 会留下悬空的 `link:` 链接。
