#!/usr/bin/env node
/* ============================================================
   元序仓库 · 本地资料上传脚本（零依赖，Node 18+）

   用法：
     node scripts/add-resource.mjs "文件完整路径" \
       --title "资源名称" --category design \
       --summary "一句话说明" --tags "标签1,标签2"

   会把文件复制到 assets/<分类>/，并在 scripts/user-resources.js
   追加一条资源记录。提交并 push 后 GitHub Pages 自动发布。
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const OUTPUT = path.join(HERE, "user-resources.js");

const CATEGORY_MAP = {
  design: "design", "设计素材": "design", "设计": "design",
  tools: "tools", "开发工具": "tools", "工具": "tools",
  docs: "docs", "文档模板": "docs", "文档": "docs",
  type: "type", "字体排版": "type", "字体": "type",
  media: "media", "音视频": "media"
};
const LABELS = {
  design: "设计素材", tools: "开发工具", docs: "文档模板",
  type: "字体排版", media: "音视频"
};
const PREVIEWS = {
  design: "grid", tools: "toolkit", docs: "doc",
  type: "glyph", media: "wave"
};

function fail(msg) {
  console.error("[上传资料] " + msg);
  process.exit(1);
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(1) + " MB";
}

function parseArgs(argv) {
  const opts = {};
  let filePath = "";
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (argv[i + 1] && !argv[i + 1].startsWith("--")) opts[key] = argv[++i];
      else opts[key] = true;
    } else if (!filePath) {
      filePath = a;
    }
  }
  return { filePath, opts };
}

function readList() {
  if (!fs.existsSync(OUTPUT)) return [];
  const raw = fs.readFileSync(OUTPUT, "utf8");
  const match = raw.match(/window\.YUANXU_USER_RESOURCES\s*=\s*([\s\S]*?);\s*$/);
  return match ? JSON.parse(match[1]) : [];
}

function writeList(list) {
  const stamp = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const content =
    "/* 由 scripts/add-resource.mjs 自动维护于 " + stamp + "，请勿手工编辑。 */\n" +
    "window.YUANXU_USER_RESOURCES = " + JSON.stringify(list, null, 2) + ";\n";
  fs.writeFileSync(OUTPUT, content, "utf8");
}

function main() {
  const { filePath, opts } = parseArgs(process.argv.slice(2));
  if (!filePath) fail("用法：node scripts/add-resource.mjs <文件路径> --title <名称> --category <分类> --summary <说明> [--tags 标签1,标签2]");
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) fail("找不到文件：" + filePath);

  const title = String(opts.title || path.basename(filePath, path.extname(filePath))).trim();
  const categoryKey = String(opts.category || "").trim().toLowerCase();
  const category = CATEGORY_MAP[categoryKey] || CATEGORY_MAP[opts.category];
  if (!category) fail("--category 必须是：design / tools / docs / type / media（或对应中文分类名）");
  const summary = String(opts.summary || "").trim() || "上传至元序仓库的个人资料。";
  const tags = String(opts.tags || "").split(/[,，]/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
  const format = String(opts.format || path.extname(filePath).slice(1) || "FILE").toUpperCase();

  const destDir = path.join(ROOT, "assets", category);
  fs.mkdirSync(destDir, { recursive: true });
  const baseName = path.basename(filePath).replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, "_");

  // 同名文件幂等：内容一致则复用，避免重复复制
  let finalName = baseName;
  let dest = path.join(destDir, finalName);
  const srcBuf = fs.readFileSync(filePath);
  let n = 2;
  while (fs.existsSync(dest)) {
    if (fs.readFileSync(dest).equals(srcBuf)) break;
    const ext = path.extname(baseName);
    finalName = baseName.slice(0, baseName.length - ext.length) + "-" + n + ext;
    dest = path.join(destDir, finalName);
    n++;
  }
  if (!fs.existsSync(dest)) fs.writeFileSync(dest, srcBuf);

  const downloadUrl = "assets/" + category + "/" + encodeURI(finalName);
  const list = readList();
  const existing = list.find((item) => item.downloadUrl === downloadUrl);
  if (existing) {
    console.log("[上传资料] 该资料已收录：" + existing.code + " " + existing.title + "，未重复添加");
    return;
  }

  const maxNum = list.reduce((max, item) => {
    const m = String(item.code || "").match(/^UP-(\d+)$/);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  const size = formatSize(srcBuf.length);
  const entry = {
    code: "UP-" + String(maxNum + 1).padStart(3, "0"),
    title,
    category,
    format,
    size,
    updated: new Date().toISOString().slice(0, 10),
    downloads: 0,
    featured: false,
    preview: PREVIEWS[category],
    tags: tags.length ? tags : [LABELS[category], "个人上传"],
    summary,
    path: "assets/" + category + "/" + finalName,
    files: [{ name: finalName, size }],
    note: "由本地资料上传生成，文件随仓库一同托管。",
    source: "local",
    downloadUrl
  };

  list.unshift(entry);
  writeList(list);
  console.log("[上传资料] 已收录 " + entry.code + " " + title + " [" + LABELS[category] + "] → " + downloadUrl);
  console.log("[上传资料] 共 " + list.length + " 条本地资料；提交并 push 后即可在站点下载。");
}

main();
