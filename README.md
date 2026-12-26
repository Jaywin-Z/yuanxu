# 元序仓库 · 纯静态版（含可拖动缩放时间悬浮窗）

蓝白柔光玻璃风格的资源分享站点，纯静态、零构建依赖，可直接托管到 GitHub Pages。本版不含云端存储，资料文件随仓库一同保存。

## 目录

```
├── index.html / admin.html     # 前台与管理后台
├── styles/                     # tokens / base / components / admin
├── scripts/
│   ├── data.js                 # 站点配置、分类与内置归档
│   ├── main.js                 # 前台筛选、搜索、排序、收藏与详情
│   ├── clock.js                # 右侧楷体实时时间（可拖动缩放）
│   ├── admin-config.js         # 后台配置（owner / adminLogins）
│   ├── admin.js                # 后台 GitHub API 鉴权与卡片管理
│   ├── add-resource.mjs        # 命令行上传脚本
│   ├── hot-repos.js            # 每日高星仓库数据
│   ├── sync-hot-repos.mjs      # 每日热门仓库同步脚本
│   └── user-resources.js       # 后台上传生成的资源数据
└── .github/workflows/          # deploy.yml / hot-repos.yml
```

## 时间悬浮窗

右侧常驻楷体时间卡，秒级更新日期、时间与星期；可拖动定位，滚轮或「− ↺ ＋」按钮缩放（0.7–1.8 倍），双击或点 ↺ 复位，位置与缩放保存在 localStorage；窄屏自动收成右下角紧凑胶囊（后台登录页在右上角）。

## 托管到 GitHub Pages

```bash
git init
git add .
git commit -m "Init Yuanxu Archive"
git branch -M main
git remote add origin https://github.com/<你的用户名>/yuanxu-archive.git
git push -u origin main
```

在仓库 **Settings → Pages → Build and deployment**，Source 选 **GitHub Actions**，地址形如 `https://<你的用户名>.github.io/yuanxu-archive/`。

## 上传资料

- 管理后台 `admin.html`：填 GitHub Personal Access Token（仅授权本仓库、Contents 读写）、所有者与仓库名登录；上传的文件写入 `assets/<分类>/`，卡片写入 `scripts/user-resources.js`。
- 命令行：`node scripts/add-resource.mjs "文件路径" --title "标题" --category design --summary "说明"`，随后 `git add . && git commit && git push`。
- 先在 `scripts/data.js` 填 `repoOwner`、`scripts/admin-config.js` 填 `owner` 与 `adminLogins`。

## 每日热门仓库

顶部分类「github热门仓库推送」由 `.github/workflows/hot-repos.yml` 每天北京时间 09:00 自动推送 5 条，最多 80 条、FIFO 清理，超过 20 条自动按每 20 条分组。
