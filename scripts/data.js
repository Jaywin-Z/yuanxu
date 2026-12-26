/* ============================================================
   元序仓库 · 站点配置与资源数据
   部署到 GitHub 后，把 repoOwner 填成你的 GitHub 用户名即可，
   站内所有仓库链接会自动指向真实仓库。
   ============================================================ */

window.YUANXU_CONFIG = {
  repoOwner: "",
  repoName: "yuanxu-archive",
  branch: "main"
};

window.YUANXU_CATEGORIES = [
  { id: "all",        label: "全部资源" },
  { id: "design",     label: "设计素材" },
  { id: "tools",      label: "开发工具" },
  { id: "docs",       label: "文档模板" },
  { id: "type",       label: "字体排版" },
  { id: "media",      label: "音视频" },
  { id: "github-hot", label: "github热门仓库推送" },
  { id: "favorites",  label: "我的收藏" }
];

window.YUANXU_RESOURCES = [
  {
    code: "YX-001",
    title: "星轨网格系统",
    category: "design",
    format: "SVG",
    size: "1.2 MB",
    updated: "2026-12-18",
    downloads: 1842,
    featured: true,
    preview: "grid",
    tags: ["栅格", "背景", "可编辑"],
    summary: "一套基于 8px 基线的响应式网格与星轨装饰线，含浅色/深色两版矢量源文件，可直接铺在页面底层或导入设计稿。",
    path: "design/star-grid-system",
    files: [
      { name: "star-grid-light.svg", size: "612 KB" },
      { name: "star-grid-dark.svg", size: "604 KB" },
      { name: "README.md", size: "4 KB" }
    ],
    note: "所有线条均为独立图层，改色只需替换 CSS 变量 --grid-ink。",
    sampleKind: "svg-grid"
  },
  {
    code: "YX-002",
    title: "柔光玻璃组件规范",
    category: "design",
    format: "CSS",
    size: "86 KB",
    updated: "2026-12-12",
    downloads: 1520,
    preview: "layers",
    tags: ["玻璃拟态", "设计令牌", "浅色"],
    summary: "整理自本站的磨砂玻璃令牌与组件配方：模糊半径、高光描边、三级环境阴影与对比度校验表。",
    path: "design/glass-tokens",
    files: [
      { name: "tokens.css", size: "12 KB" },
      { name: "glass.css", size: "38 KB" },
      { name: "contrast-check.md", size: "36 KB" }
    ],
    note: "令牌层与组件层分离，替换语义变量即可整体换肤。",
    sampleKind: "css-glass"
  },
  {
    code: "YX-003",
    title: "目录索引生成器",
    category: "tools",
    format: "SH",
    size: "12 KB",
    updated: "2026-12-20",
    downloads: 967,
    preview: "toolkit",
    tags: ["脚本", "自动化", "目录"],
    summary: "扫描当前仓库目录并生成带文件大小与更新时间的 Markdown 索引，适合为资源库自动维护清单。",
    path: "tools/index-generator",
    files: [
      { name: "generate-index.sh", size: "8 KB" },
      { name: "example-output.md", size: "3 KB" },
      { name: "LICENSE", size: "1 KB" }
    ],
    note: "仅依赖 POSIX shell 与 find，macOS / Linux 开箱即用。",
    sampleKind: "sh-script"
  },
  {
    code: "YX-004",
    title: "资源归档模板集",
    category: "docs",
    format: "MD",
    size: "42 KB",
    updated: "2026-12-15",
    downloads: 1304,
    preview: "doc",
    tags: ["Markdown", "归档", "清单"],
    summary: "包含资源条目、更新日志与许可说明三套 Markdown 骨架，统一字段顺序，方便多人协作收录。",
    path: "docs/archive-templates",
    files: [
      { name: "entry-template.md", size: "6 KB" },
      { name: "changelog-template.md", size: "4 KB" },
      { name: "license-note.md", size: "32 KB" }
    ],
    note: "字段与本站「投递资源」表单保持一致，可直接复制进仓库。",
    sampleKind: "md-template"
  },
  {
    code: "YX-005",
    title: "等宽字重对照表",
    category: "type",
    format: "PDF",
    size: "2.1 MB",
    updated: "2026-11-28",
    downloads: 742,
    preview: "glyph",
    tags: ["等宽", "排版", "字重"],
    summary: "横向对比七款开源等宽字体在数字、标点与代码块中的表现，并标注适合长文阅读的字号与行高。",
    path: "type/monospace-specimen",
    files: [
      { name: "monospace-specimen.pdf", size: "2.0 MB" },
      { name: "sample-pairs.css", size: "104 KB" }
    ],
    note: "印刷版与屏幕版分开排版，数字均启用 tabular-nums。"
  },
  {
    code: "YX-006",
    title: "界面动效曲线集",
    category: "design",
    format: "JSON",
    size: "18 KB",
    updated: "2026-12-09",
    downloads: 1108,
    preview: "wave",
    tags: ["动效", "缓动", "令牌"],
    summary: "按微交互、常规过渡、场景切换三档整理的 cubic-bezier 参数与错峰延迟表，附降级动效检查项。",
    path: "design/motion-curves",
    files: [
      { name: "motion.json", size: "9 KB" },
      { name: "usage.md", size: "9 KB" }
    ],
    note: "所有时长基准与本站一致：160ms / 320ms / 640ms。",
    sampleKind: "json-motion"
  },
  {
    code: "YX-007",
    title: "项目复盘文档骨架",
    category: "docs",
    format: "MDX",
    size: "26 KB",
    updated: "2026-11-19",
    downloads: 618,
    preview: "doc",
    tags: ["复盘", "结构", "协作"],
    summary: "从背景、决策、数据到遗留问题的固定章节，把复盘从自由发挥变成可检索的档案。",
    path: "docs/retrospective-skeleton",
    files: [
      { name: "retrospective.mdx", size: "18 KB" },
      { name: "checklist.md", size: "8 KB" }
    ],
    note: "章节编号稳定，便于跨季度横向对照。"
  },
  {
    code: "YX-008",
    title: "线性图标基线网格",
    category: "type",
    format: "SVG",
    size: "640 KB",
    updated: "2026-12-02",
    downloads: 1395,
    preview: "grid",
    tags: ["图标", "24px", "描边"],
    summary: "24×24 网格与 1.6px 描边规范，附 36 枚高频界面图标的矢量母版，统一圆角与端点。",
    path: "type/icon-baseline",
    files: [
      { name: "baseline-24.svg", size: "48 KB" },
      { name: "icons-core.zip", size: "580 KB" },
      { name: "spec.md", size: "12 KB" }
    ],
    note: "图标只保留信息含义，纯装饰图形不建议入库。"
  },
  {
    code: "YX-009",
    title: "仓库健康检查脚本",
    category: "tools",
    format: "JSON",
    size: "24 KB",
    updated: "2026-12-22",
    downloads: 834,
    preview: "toolkit",
    tags: ["检查", "CI", "配置"],
    summary: "一份可直接放进 GitHub Actions 的配置清单：校验死链、缺失缩略图、重复编号与过大文件。",
    path: "tools/repo-health-check",
    files: [
      { name: "check-config.json", size: "6 KB" },
      { name: "workflow.yml", size: "12 KB" },
      { name: "README.md", size: "6 KB" }
    ],
    note: "发现问题时输出非零退出码，可阻断合并。",
    sampleKind: "json-config"
  },
  {
    code: "YX-010",
    title: "环境音采样包 · 第一辑",
    category: "media",
    format: "WAV",
    size: "18.4 MB",
    updated: "2026-11-11",
    downloads: 521,
    preview: "wave",
    tags: ["环境音", "无版权", "48kHz"],
    summary: "雨声、纸张翻动与远处风铃三组 48kHz 立体声采样，适合产品演示与短片铺底。",
    path: "media/ambient-pack-01",
    files: [
      { name: "rain-window.wav", size: "7.2 MB" },
      { name: "paper-turn.wav", size: "4.6 MB" },
      { name: "distant-chime.wav", size: "6.6 MB" }
    ],
    note: "采样均做过峰值归一，可直接叠人声不抢频段。"
  },
  {
    code: "YX-011",
    title: "接口文档写作模板",
    category: "docs",
    format: "MD",
    size: "31 KB",
    updated: "2026-10-30",
    downloads: 1029,
    preview: "doc",
    tags: ["API", "接口", "示例"],
    summary: "把请求参数、响应结构、错误码与边界条件固定成四段式，减少前后端对接时的来回确认。",
    path: "docs/api-doc-template",
    files: [
      { name: "endpoint.md", size: "16 KB" },
      { name: "error-codes.md", size: "9 KB" },
      { name: "changelog.md", size: "6 KB" }
    ],
    note: "所有示例均使用可复制的 JSON 请求体。"
  },
  {
    code: "YX-012",
    title: "片头转场无声动效",
    category: "media",
    format: "MP4",
    size: "6.7 MB",
    updated: "2026-11-05",
    downloads: 463,
    preview: "layers",
    tags: ["转场", "无声", "1080p"],
    summary: "四组 1080p / 60fps 的柔光推入与淡出转场，无音轨，可直接作为视频片头或演示切换。",
    path: "media/soft-transition-pack",
    files: [
      { name: "soft-push-in.mp4", size: "1.8 MB" },
      { name: "glass-dissolve.mp4", size: "1.7 MB" },
      { name: "index-rise.mp4", size: "1.6 MB" },
      { name: "vertical-veil.mp4", size: "1.6 MB" }
    ],
    note: "H.264 编码，兼容主流剪辑软件与浏览器直放。"
  }
];

/* 真实可下载的示例文件内容 —— 下载按钮不造假，拿去即可用 */
window.YUANXU_BUILD_SAMPLE = function (kind, title, code) {
  switch (kind) {
    case "svg-grid":
      return {
        filename: "star-grid-light.svg",
        mime: "image/svg+xml;charset=utf-8",
        content: `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
  <defs>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#0057d9" stroke-opacity=".12" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="480" height="320" fill="#eaf2fb"/>
  <rect width="480" height="320" fill="url(#grid)"/>
  <circle cx="360" cy="96" r="64" fill="none" stroke="#0057d9" stroke-opacity=".28" stroke-width="1"/>
  <circle cx="360" cy="96" r="96" fill="none" stroke="#0057d9" stroke-opacity=".14" stroke-dasharray="4 6"/>
</svg>
`
      };
    case "css-glass":
      return {
        filename: "glass-tokens.css",
        mime: "text/css;charset=utf-8",
        content: `/* 元序仓库 · ${code} ${title} — 柔光玻璃令牌 */
:root {
  --glass-bg: rgba(255, 255, 255, 0.56);
  --glass-edge: rgba(255, 255, 255, 0.88);
  --glass-blur: blur(22px) saturate(150%);
  --glass-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --shadow-ambient: 0 8px 28px rgba(18, 66, 129, 0.12);
  --radius-glass: 22px;
}

.glass-surface {
  background: var(--glass-bg);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-edge);
  box-shadow: var(--glass-highlight), var(--shadow-ambient);
  border-radius: var(--radius-glass);
}
`
      };
    case "json-motion":
      return {
        filename: "motion.json",
        mime: "application/json;charset=utf-8",
        content: JSON.stringify({
          name: `${code} ${title}`,
          easing: {
            exit: "cubic-bezier(0.16, 1, 0.3, 1)",
            enter: "ease-out"
          },
          durationMs: { micro: 160, base: 320, scene: 640 },
          staggerMs: 80,
          reducedMotion: "disable-all"
        }, null, 2) + "\n"
      };
    case "json-config":
      return {
        filename: "check-config.json",
        mime: "application/json;charset=utf-8",
        content: JSON.stringify({
          name: `${code} ${title}`,
          checks: {
            duplicateCode: true,
            emptyDescription: true,
            orphanCategory: true,
            maxFileSizeMB: 25,
            requireReadme: true
          },
          failOnWarning: false
        }, null, 2) + "\n"
      };
    case "md-template":
      return {
        filename: "entry-template.md",
        mime: "text/markdown;charset=utf-8",
        content: `# ${title}

- 编号：YX-000
- 分类：文档模板
- 格式：MD
- 体积：—
- 更新：2026-12-26

## 简介
一句话说明这份资源解决什么问题。

## 文件清单
| 文件 | 体积 | 说明 |
| --- | --- | --- |
| README.md | 4 KB | 使用说明 |

## 使用注意
写明依赖、许可与边界条件。
`
      };
    case "sh-script":
      return {
        filename: "generate-index.sh",
        mime: "text/x-shellscript;charset=utf-8",
        content: `#!/bin/sh
# 元序仓库 · ${code} ${title}
# 用法：sh generate-index.sh <目录>
set -eu
dir="\${1:-.}"
printf '| 路径 | 大小 |\\n| --- | --- |\\n'
find "$dir" -type f ! -name '.DS_Store' | sort | while IFS= read -r file; do
  size=$(wc -c < "$file" | tr -d ' ')
  printf '| %s | %s B |\\n' "$file" "$size"
done
`
      };
    default:
      return null;
  }
};
