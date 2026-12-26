# 元序仓库 · Yuanxu Archive

一个蓝白柔光玻璃风格的资源分享静态站点，可直接托管到 GitHub Pages。

## 设计定调

- **受众**：需要快速查找、取用与归档设计素材、开发工具、文档模板、字体排版与音视频的创作者与开发者。
- **方向**：极致极简的「档案库」——大留白、精确间距、统一编号，而非泛泛的 modern & clean。
- **字体**：展示字 Noto Serif SC + Cormorant Garamond，正文 Noto Sans SC，编号与元数据 IBM Plex Mono；均通过 Google Fonts 按需加载并设 `font-display: swap`。
- **配色**：冰雾蓝白基底 `#EAF2FB` / 深海蓝正文 `#0B2545` / 锐利钴蓝唯一强调 `#0057D9`。主色 60% / 辅助雾面 30% / 强调 10%；刻意避开常见的蓝紫渐变。
- **材质**：半透明磨砂玻璃（`backdrop-filter: blur(22px) saturate(150%)`）+ 白色高光内描边 + 天青径向柔光 + 3–5% 细颗粒噪点 + 三级环境色阴影。
- **记忆点**：顶部悬浮的玻璃分类条、带 YX—001 编号的档案卡片与首屏右侧的柔光折射球。

## 目录结构

```
.
├── index.html                     # 语义结构、顶部分类导航、首屏、目录、原则与弹层
├── admin.html                     # 管理员后台（卡片式资料管理）
├── styles/
│   ├── tokens.css                 # 设计令牌：颜色、字阶、间距、圆角、阴影、动效
│   ├── base.css                   # 重置、排版、柔光氛围层、焦点与降级动效
│   ├── components.css             # 玻璃导航、卡片、抽屉、弹窗与响应式
│   └── admin.css                  # 后台登录、统计与卡片管理样式
├── assets/                        # 本地上传的资料文件，按分类分子目录
├── scripts/
│   ├── data.js                    # 站点配置、分类、资源数据与可下载示例
│   ├── main.js                    # 筛选、搜索、排序、收藏、详情、投递与入场
│   ├── add-resource.mjs           # 本地资料上传脚本（复制文件 + 生成条目）
│   ├── admin-config.js            # 管理员后台配置（owner / 白名单 / 上传上限）
│   ├── admin.js                   # 后台鉴权、卡片渲染与 GitHub API 读写
│   ├── user-resources.js          # 上传生成的资源数据（自动生成，勿手改）
│   ├── hot-repos.js               # 自动生成的高星仓库推送数据（勿手改）
│   └── sync-hot-repos.mjs         # 每日 GitHub 高星仓库同步脚本
├── .github/workflows/
│   ├── deploy.yml                 # 推送 main 自动部署 GitHub Pages
│   └── hot-repos.yml              # 每日 09:00 推送 5 条 GitHub 高星仓库
└── .nojekyll                      # 保留以下划线开头的静态资源
```

## 本地预览

纯静态站点，无需构建步骤。任选其一：

```bash
python -m http.server 8080
# 打开 http://localhost:8080
```

或直接双击 `index.html` 打开。

## 托管到 GitHub

1. 在 GitHub 新建仓库，名称建议 `yuanxu-archive`。关于「私人用」的可见性：
   - **GitHub 免费账号**：Pages 只支持公开仓库。可以建公开仓库，靠 `admin.html` 的管理员登录限制上传（访客只能浏览，不能上传）；若连站点都不希望被外人访问，需升级 GitHub Pro/Team，或改用 Cloudflare Pages 绑定私有仓库（源码私有，但站点链接仍可访问）。
   - **GitHub Pro / Team**：私有仓库可直接开启 Pages。要实现「仅登录用户可访问站点」，还需 GitHub Enterprise Cloud 组织账号。
2. 在本目录执行：

```bash
git init
git add .
git commit -m "Init Yuanxu Archive"
git branch -M main
git remote add origin https://github.com/<你的用户名>/yuanxu-archive.git
git push -u origin main
```

3. 打开仓库 **Settings → Pages → Build and deployment**，Source 选择 **GitHub Actions**。推送后 `.github/workflows/deploy.yml` 会自动发布，地址形如 `https://<你的用户名>.github.io/yuanxu-archive/`。
   - 也可不用 Actions：Source 选择 **Deploy from a branch**，Branch 选 `main` / `/ (root)`，保存即可。
4. 编辑 `scripts/data.js` 顶部的 `repoOwner` 与 `scripts/admin-config.js` 的 `owner`、`adminLogins`，填入你的 GitHub 用户名；站内仓库链接与管理后台白名单即生效。

> 站点无构建依赖、无后端、无本地图片，部署后打开即用。

## 站内功能

- 顶部玻璃分类导航：全部分类 / 设计素材 / 开发工具 / 文档模板 / 字体排版 / 音视频 / 我的收藏，带实时计数。
- 实时检索（支持 `/` 快捷键）、格式筛选、按更新时间 / 热度 / 编号排序。
- 收藏夹使用 `localStorage` 持久化。
- 详情抽屉：文件清单、仓库路径一键复制、文本类资源可直接下载真实示例文件、直达 GitHub 对应目录。
- 投递资源：静态站点下将新条目暂存于本机浏览器，正式收录建议通过 GitHub Issue 或 Pull Request 提交。

## GitHub 热门仓库推送

顶部分类「github热门仓库推送」由 `scripts/sync-hot-repos.mjs` 每日自动维护：

- 每天按 star 数降序从未收录的仓库中取 5 条，写入 `scripts/hot-repos.js`；同一天重复运行会自动跳过（幂等）。
- 每条包含一段基于 GitHub 官方字段生成的仓库作用描述、star 数、语言、仓库地址与 GitHub 官方预览图（`opengraph.githubassets.com`）；卡片点击「详情 →」可一键打开仓库。
- 上限 80 条，超出后自动清理最早推送的条目（FIFO）。
- 该分类下超过 20 条时，页面自动按每 20 条一组排布，提供分组切换条。

本地试跑或手动补推：

```bash
node scripts/sync-hot-repos.mjs --dry-run
node scripts/sync-hot-repos.mjs
```

托管到 GitHub 后，`.github/workflows/hot-repos.yml` 会在每天北京时间 09:00 自动执行、提交并触发 Pages 重新发布；也可在 Actions 页面手动触发。若遇到 GitHub API 限流，配置 `GITHUB_TOKEN` 后重试，脚本不绕过频率限制。

## 管理员后台

访问 `admin.html`（前台页脚也有入口）。后台以**卡片**形式展示仓库全部资料，支持按分类筛选、搜索、上传、编辑与删除。

**权限模型**：纯静态站点不能用前端密码做安全鉴权，因此这里由 GitHub 服务端把守写入权限——管理员输入自己的 GitHub Personal Access Token（仅授权本仓库、勾选 Contents 读写），后台校验登录名是否在白名单、以及该 Token 是否具备仓库写权限，全部通过才进入管理界面。Token 只保存在 `sessionStorage`，关闭标签页即清除，不进源码、localStorage 或日志。

启用步骤：
1. 编辑 `scripts/admin-config.js`，填入 `owner`（GitHub 用户名）、`repo`，并建议把 GitHub 登录名写入 `adminLogins` 白名单（留空则允许 `owner` 及所有有仓库写权限的协作者）。
2. GitHub → 头像 → Settings → Developer settings → Personal access tokens → 新建只授权 `yuanxu-archive` 的 Token，勾选 **Contents: Read and write**。
3. 打开 `admin.html`，填入 Token、所有者与仓库名登录。
4. 登录后点「上传资料」选择文件（可多选拖放）并填卡片信息：窗口会列出每个文件的体积、图片尺寸与缩略图，可逐个移除；提交时按步骤显示进度与逐文件状态（等待 / 上传中 / 已上传 / 失败），失败文件可单独重试，已成功文件不会重复上传。提交后文件进入 `assets/<分类>/`，索引写入 `scripts/user-resources.js`，GitHub Pages 自动发布；图片资料的卡片会自动显示真实缩略图。卡片上的「编辑 / 删除 / 下载」仅对 `UP—` 上传条目可用；`YX—` 内置与 `GH—` 热门仓库条目为只读并标明修改位置。

> 上传单文件上限 20 MB；同名文件自动加序号，不覆盖已有文件。删除会先移除索引再删除仓库文件，若文件删除失败会明确提示。

## 自己上传资料

站点是纯静态托管，站内「投递一份资源」表单只把条目暂存于本机浏览器，别人看不到。要真正发布资料，用下面任一方式把文件放进仓库并 push：

**方式 A：一条命令上传（推荐）**

```bash
node scripts/add-resource.mjs "D:/path/to/我的资料.zip" \
  --title "资料名称" --category tools \
  --summary "一句话说明这份资料的内容" --tags "标签1,标签2"
```

`--category` 可选 `design / tools / docs / type / media`（也支持中文分类名）。脚本会把文件复制到 `assets/<分类>/`，并在 `scripts/user-resources.js` 追加一条 `UP—001` 编号的记录；重复上传同一文件不会重复添加。随后 `git add . && git commit -m "add resource" && git push`，网站自动更新，访客可在详情页直接下载原文件。

**方式 B：GitHub 网页端直接上传**

不用命令行时，打开仓库网页 → 进入 `assets/` 对应分类目录 → 点 **Add file → Upload files** 上传文件；再打开 `scripts/user-resources.js` 点铅笔图标，按已有条目格式加一条包含 `downloadUrl` 的记录，提交后自动发布。

**方式 C：只加链接，不存文件**

在 `scripts/data.js` 的 `YUANXU_RESOURCES` 数组里追加一条对象，把 `path` 指向网盘/外部地址即可；或在站内点「投递一份资源」先本机预览效果。

## 自检结果

| 项目 | 结果 |
| --- | --- |
| 展示字 / 正文字 | Noto Serif SC + Cormorant Garamond / Noto Sans SC + IBM Plex Mono，均不在禁用清单 |
| 正文对比度 | `#0B2545` on `#EAF2FB` ≈ 13.4:1；`#486884` on `#EAF2FB` ≈ 5.1:1；均 ≥ 4.5:1 |
| 色彩纪律 | 蓝白主导，钴蓝为唯一强调色，无蓝紫渐变 |
| 入场序列 | 5 组错峰 80ms，IntersectionObserver 触发，仅动 opacity / transform |
| 动效降级 | `prefers-reduced-motion: reduce` 下全部关闭 |
| 可访问性 | 语义地标、唯一 h1、44×44px 最小点击区、可见 focus-visible、键盘可达与 Esc 关闭弹层 |
| 状态覆盖 | 默认 / 悬停 / 按下 / 聚焦 / 禁用 / 空态 / 表单错误 / Toast 反馈 |
| 响应式 | 1440 / 768 / 375px 三档布局：3 列 → 2 列 → 1 列，导航与工具条自适应换行 |
