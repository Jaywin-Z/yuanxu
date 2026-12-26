#!/usr/bin/env node
/* ============================================================
   元序仓库 · GitHub 热门仓库每日推送（零依赖，Node 18+）

   规则：
     - 每天从 GitHub 按 star 数降序取 5 个尚未收录的仓库
     - 总数最多 80 条，超出后自动清理最早推送的条目（FIFO）
     - 每天只推送一次（幂等：检测到当天已推送即跳过）
     - 每条含一段作用描述、仓库地址与官方预览图

   用法：
     node scripts/sync-hot-repos.mjs [--dry-run] [--date YYYY-MM-DD]
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT = path.join(HERE, "hot-repos.js");
const DAILY_COUNT = 5;
const MAX_ITEMS = 80;
const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const dateArg = args[args.indexOf("--date") + 1];
const TODAY = /^\d{4}-\d{2}-\d{2}$/.test(dateArg || "")
  ? dateArg
  : new Date().toISOString().slice(0, 10);

function fail(msg) {
  console.error("[热门仓库] " + msg);
  process.exit(1);
}

function formatStars(n) {
  return n >= 1000 ? "★ " + (n / 1000).toFixed(1) + "k" : "★ " + n;
}

function readList() {
  if (!fs.existsSync(OUTPUT)) return [];
  const raw = fs.readFileSync(OUTPUT, "utf8");
  const m = raw.match(/window\.YUANXU_HOT_REPOS\s*=\s*([\s\S]*?);\s*$/);
  return m ? JSON.parse(m[1]) : [];
}

function buildSummary(repo) {
  const lang = repo.language || "多语言";
  const stars = formatStars(repo.stargazers_count || 0);
  const desc = String(repo.description || "").trim().replace(/\s+/g, " ");
  const topics = (repo.topics || []).slice(0, 3).join("、");
  if (desc) {
    return `${repo.full_name} 是一个以 ${lang} 为主的开源项目，目前获得 ${stars} 颗星标。它的具体作用是：${desc}`;
  }
  if (topics) {
    return `${repo.full_name} 聚焦 ${topics} 方向，使用 ${lang} 开发，目前获得 ${stars} 颗星标，仓库内提供完整源码与使用说明。`;
  }
  return `${repo.full_name} 使用 ${lang} 开发，目前获得 ${stars} 颗星标，可直接前往仓库查看源码、文档与发布记录。`;
}

function toEntry(repo, code) {
  const stars = formatStars(repo.stargazers_count || 0);
  const tags = [...new Set([repo.language || "开源", ...(repo.topics || []).slice(0, 2), "GitHub 热门"])]
    .filter(Boolean).slice(0, 5);
  return {
    code,
    title: repo.full_name,
    category: "github-hot",
    format: "GITHUB",
    size: stars,
    updated: TODAY,
    downloads: 0,
    featured: false,
    preview: "toolkit",
    tags,
    summary: buildSummary(repo),
    path: "github-hot/" + repo.full_name,
    files: [{ name: repo.full_name, size: stars }],
    note: "按 GitHub star 数自动收录的高星开源仓库，内容与链接均来自 GitHub 官方接口。",
    source: "github",
    repoUrl: repo.html_url,
    coverUrl: "https://opengraph.githubassets.com/1/" + repo.full_name,
    stars: repo.stargazers_count || 0,
    language: repo.language || "多语言"
  };
}

async function fetchPage(page) {
  const apiBase = (process.env.GITHUB_API_BASE || "https://api.github.com").replace(/\/$/, "");
  const url = apiBase + "/search/repositories?q=" +
    encodeURIComponent("stars:>5000 fork:false archived:false") +
    "&sort=stars&order=desc&per_page=100&page=" + page;
  const headers = { "Accept": "application/vnd.github+json", "User-Agent": "YuanxuArchive-HotRepos/1.0" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    if (res.status === 403 || res.status === 429) {
      fail("GitHub API 限流（HTTP " + res.status + "），请配置 GITHUB_TOKEN 后重试，不绕过频率限制");
    }
    fail("GitHub 搜索接口失败：HTTP " + res.status);
  }
  const json = await res.json();
  return Array.isArray(json.items) ? json.items : [];
}

async function main() {
  const existing = readList();
  if (existing.some((i) => i.updated === TODAY)) {
    console.log("[热门仓库] " + TODAY + " 已推送过，跳过（幂等）");
    return;
  }
  const seen = new Set(existing.map((i) => i.title));
  const picked = [];
  for (let page = 1; page <= 3 && picked.length < DAILY_COUNT; page++) {
    const items = await fetchPage(page);
    if (!items.length) break;
    for (const repo of items) {
      if (repo.archived || repo.fork || seen.has(repo.full_name)) continue;
      seen.add(repo.full_name);
      picked.push(repo);
      if (picked.length >= DAILY_COUNT) break;
    }
  }
  if (picked.length < DAILY_COUNT) {
    console.warn("[热门仓库] 本次仅可取到 " + picked.length + " 个未收录仓库");
  }
  if (!picked.length) {
    console.log("[热门仓库] 没有可新增的仓库，跳过");
    return;
  }

  const maxNum = existing.reduce((n, i) => {
    const m = String(i.code || "").match(/^GH-(\d+)$/);
    return m ? Math.max(n, Number(m[1])) : n;
  }, 0);
  const newEntries = picked.map((repo, idx) => toEntry(repo, "GH-" + String(maxNum + idx + 1).padStart(3, "0")));
  const merged = newEntries.slice().reverse().concat(existing).slice(0, MAX_ITEMS);
  const removed = existing.length + newEntries.length - merged.length;

  console.log("[热门仓库] " + TODAY + " 新增 " + newEntries.length + " 条：" +
    newEntries.map((i) => i.code + " " + i.title + " (" + i.size + ")").join(" | "));
  console.log("[热门仓库] 当前共 " + merged.length + " 条" + (removed ? "，已清理最早 " + removed + " 条" : ""));

  if (DRY_RUN) {
    console.log("[热门仓库] --dry-run 模式，未写入文件");
    return;
  }
  const stamp = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";
  const content = "/* 由 scripts/sync-hot-repos.mjs 自动生成于 " + stamp + "，请勿手工编辑。 */\n" +
    "window.YUANXU_HOT_REPOS = " + JSON.stringify(merged, null, 2) + ";\n";
  const previous = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8") : "";
  const prevData = previous.replace(/^[\s\S]*?window\.YUANXU_HOT_REPOS\s*=\s*/, "").trim().replace(/;\s*$/, "");
  if (prevData === JSON.stringify(merged, null, 2)) {
    console.log("[热门仓库] 内容无变化，跳过写入");
    return;
  }
  fs.writeFileSync(OUTPUT, content, "utf8");
  console.log("[热门仓库] 已写入 " + path.basename(OUTPUT));
}

main().catch((err) => fail(err.message));
