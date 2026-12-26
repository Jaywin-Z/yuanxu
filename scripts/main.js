/* ============================================================
   元序仓库 · 交互层
   分类筛选 / 搜索 / 格式 / 排序 / 收藏 / 详情抽屉 / 投递 / 入场
   ============================================================ */

(function () {
  "use strict";

  const CONFIG = window.YUANXU_CONFIG;
  const CATEGORIES = window.YUANXU_CATEGORIES;
  const STORE_FAV = "yuanxu:favorites:v1";
  const STORE_CUSTOM = "yuanxu:custom:v1";

  const $ = (sel) => document.querySelector(sel);
  const el = {
    catNav: $("#catNav"),
    cardGrid: $("#cardGrid"),
    emptyState: $("#emptyState"),
    filterCurrent: $("#filterCurrent"),
    filterCount: $("#filterCount"),
    groupBar: $("#groupBar"),
    formatSelect: $("#formatSelect"),
    sortSelect: $("#sortSelect"),
    favToggle: $("#favToggle"),
    searchForm: $("#searchForm"),
    searchInput: $("#searchInput"),
    searchJump: $("#searchJump"),
    resetFilters: $("#resetFilters"),
    statTotal: $("#statTotal"),
    statCats: $("#statCats"),
    statNew: $("#statNew"),
    statUpdated: $("#statUpdated"),
    openSubmit: $("#openSubmit"),
    submitForm: $("#submitForm"),
    submitCategory: $("#submitCategory"),
    closeModal: $("#closeModal"),
    cancelSubmit: $("#cancelSubmit"),
    modalOverlay: $("#modalOverlay"),
    formError: $("#formError"),
    drawerOverlay: $("#drawerOverlay"),
    drawerBody: $("#drawerBody"),
    drawerCode: $("#drawerCode"),
    closeDrawer: $("#closeDrawer"),
    toast: $("#toast"),
    headerRepo: $("#headerRepo"),
    footerRepo: $("#footerRepo")
  };

  const state = {
    category: "all",
    query: "",
    format: "all",
    sort: "newest",
    hotGroup: 0,
    favOnly: false,
    favorites: readJSON(STORE_FAV, []),
    custom: readJSON(STORE_CUSTOM, []),
    lastFocus: null
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : fallback;
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      showToast("本机存储不可用，本次修改仅在当前页面有效");
    }
  }

  function escapeHTML(str) {
    return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function cloudCards() {
    return (window.YUANXU_CLOUD_RESOURCES || []).map((row) => ({
      code: "CL-" + String(row.id).padStart(3, "0"),
      cloudId: row.id,
      title: row.title,
      category: row.category,
      format: row.format || "FILE",
      size: row.size || "—",
      updated: String(row.created_at || "").slice(0, 10),
      summary: row.summary || "",
      tags: row.tags || [],
      preview: "doc",
      files: [{ name: row.title, size: row.size || "—" }],
      note: "文件存储于云端，仅登录后可下载。",
      source: "cloud",
      storagePath: row.storage_path
    }));
  }

  function allResources() {
    return state.custom.concat(
      cloudCards(),
      window.YUANXU_USER_RESOURCES || [],
      window.YUANXU_HOT_REPOS || [],
      window.YUANXU_RESOURCES
    );
  }

  function categoryLabel(id) {
    const found = CATEGORIES.find((c) => c.id === id);
    return found ? found.label : "其他";
  }

  function repoUrl(path) {
    const cfg = CONFIG;
    if (!cfg.repoOwner) {
      return "https://github.com/search?q=" + encodeURIComponent(cfg.repoName) + "&type=repositories";
    }
    return "https://github.com/" + encodeURIComponent(cfg.repoOwner) + "/" +
      encodeURIComponent(cfg.repoName) + "/tree/" + encodeURIComponent(cfg.branch) +
      (path ? "/" + path.split("/").map(encodeURIComponent).join("/") : "");
  }

  /* ---------- 抽象几何预览：按内容类型给不同图形 ---------- */
  function previewSVG(kind) {
    const wrap = (inner) => '<svg viewBox="0 0 160 112" fill="none" aria-hidden="true">' + inner + "</svg>";
    switch (kind) {
      case "grid":
        return wrap(`
          <rect x="18" y="14" width="124" height="84" rx="10" stroke="currentColor" stroke-opacity=".24" stroke-width="1"/>
          <path d="M49 14v84M80 14v84M111 14v84M18 42h124M18 70h124" stroke="currentColor" stroke-opacity=".16" stroke-width="1"/>
          <circle cx="80" cy="56" r="30" stroke="currentColor" stroke-opacity=".55" stroke-width="1.4"/>
          <circle cx="80" cy="56" r="44" stroke="currentColor" stroke-opacity=".22" stroke-dasharray="3 5"/>
          <circle cx="80" cy="56" r="4" fill="currentColor"/>
        `);
      case "layers":
        return wrap(`
          <rect x="26" y="24" width="92" height="64" rx="12" fill="currentColor" fill-opacity=".06" stroke="currentColor" stroke-opacity=".28" stroke-width="1.3" transform="rotate(-6 72 56)"/>
          <rect x="36" y="22" width="96" height="66" rx="12" fill="white" fill-opacity=".7" stroke="currentColor" stroke-opacity=".42" stroke-width="1.3" transform="rotate(5 84 55)"/>
          <rect x="44" y="30" width="80" height="52" rx="9" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-opacity=".5" stroke-width="1.3"/>
          <path d="M56 44h40M56 56h56M56 68h28" stroke="currentColor" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>
        `);
      case "toolkit":
        return wrap(`
          <path d="M42 34 80 56 118 34M80 56v38M42 94h76" stroke="currentColor" stroke-opacity=".32" stroke-width="1.3"/>
          <rect x="28" y="22" width="28" height="24" rx="6" fill="white" fill-opacity=".78" stroke="currentColor" stroke-opacity=".5" stroke-width="1.3"/>
          <rect x="66" y="44" width="28" height="24" rx="6" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.4"/>
          <rect x="104" y="22" width="28" height="24" rx="6" fill="white" fill-opacity=".78" stroke="currentColor" stroke-opacity=".5" stroke-width="1.3"/>
          <circle cx="42" cy="94" r="8" fill="white" fill-opacity=".85" stroke="currentColor" stroke-opacity=".45" stroke-width="1.3"/>
          <circle cx="118" cy="94" r="8" fill="white" fill-opacity=".85" stroke="currentColor" stroke-opacity=".45" stroke-width="1.3"/>
          <circle cx="80" cy="56" r="3" fill="currentColor"/>
        `);
      case "doc":
        return wrap(`
          <rect x="38" y="12" width="84" height="90" rx="9" fill="white" fill-opacity=".78" stroke="currentColor" stroke-opacity=".42" stroke-width="1.3"/>
          <path d="M52 34h56M52 46h42M52 58h56M52 70h34M52 82h48" stroke="currentColor" stroke-opacity=".32" stroke-width="2.2" stroke-linecap="round"/>
          <rect x="38" y="12" width="16" height="24" rx="4" fill="currentColor" fill-opacity=".18"/>
          <circle cx="106" cy="82" r="9" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-opacity=".5" stroke-width="1.2"/>
        `);
      case "glyph":
        return wrap(`
          <path d="M20 88h120" stroke="currentColor" stroke-opacity=".35" stroke-width="1.2"/>
          <path d="M20 26v68M140 26v68" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="3 4"/>
          <text x="80" y="76" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="62" font-weight="500" fill="currentColor" fill-opacity=".72">Aa</text>
          <path d="M62 94v6M80 94v10M98 94v6" stroke="currentColor" stroke-opacity=".4" stroke-width="1.2"/>
        `);
      default:
        return wrap(`
          <path d="M14 62c14-30 26-30 40 0s26 30 40 0 26-30 40 0 14 22 12 22" stroke="currentColor" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M14 76c14-22 26-22 40 0s26 22 40 0 26-22 40 0" stroke="currentColor" stroke-opacity=".22" stroke-width="1.2" stroke-linecap="round"/>
          <circle cx="54" cy="62" r="4" fill="currentColor"/>
          <circle cx="94" cy="62" r="4" fill="currentColor" fill-opacity=".55"/>
          <circle cx="134" cy="62" r="4" fill="currentColor" fill-opacity=".3"/>
        `);
    }
  }

  /* ---------- 筛选与排序 ---------- */
  function visibleResources() {
    const q = state.query.trim().toLowerCase();
    let list = allResources().filter((item) => {
      if (state.favOnly || state.category === "favorites") {
        if (!state.favorites.includes(item.code)) return false;
      } else if (state.category !== "all" && item.category !== state.category) {
        return false;
      }
      if (state.format !== "all" && item.format !== state.format) return false;
      if (q) {
        const hay = [item.code, item.title, item.summary, item.format, categoryLabel(item.category), ...(item.tags || [])]
          .join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = list.slice();
    if (state.sort === "popular") list.sort((a, b) => b.downloads - a.downloads);
    else if (state.sort === "code") list.sort((a, b) => a.code.localeCompare(b.code));
    else list.sort((a, b) => b.updated.localeCompare(a.updated));
    return list;
  }

  function renderNav() {
    const items = allResources();
    el.catNav.innerHTML = CATEGORIES.map((cat) => {
      const count = cat.id === "all" ? items.length
        : cat.id === "favorites" ? state.favorites.length
        : items.filter((i) => i.category === cat.id).length;
      const active = state.category === cat.id && !state.favOnly;
      return `<li><button class="cat-btn" type="button" data-cat="${cat.id}" aria-pressed="${active}">
        <span>${escapeHTML(cat.label)}</span><span class="cat-count">${String(count).padStart(2, "0")}</span>
      </button></li>`;
    }).join("");
  }

  function renderFormats() {
    const formats = [...new Set(allResources().map((i) => i.format))].sort();
    el.formatSelect.innerHTML = '<option value="all">全部格式</option>' +
      formats.map((f) => `<option value="${escapeHTML(f)}">${escapeHTML(f)}</option>`).join("");
    el.formatSelect.value = state.format;
  }

  function renderStats() {
    const items = allResources();
    const thisMonth = items.filter((i) => i.updated.startsWith("2026-12")).length;
    el.statTotal.textContent = String(items.length).padStart(2, "0");
    el.statCats.textContent = String(CATEGORIES.length - 2).padStart(2, "0");
    el.statNew.textContent = String(thisMonth).padStart(2, "0");
    el.statUpdated.textContent = items.map((i) => i.updated).sort().slice(-1)[0].replace(/-/g, ".").slice(0, 7);
  }

  function cardHTML(item, featured) {
    const fav = state.favorites.includes(item.code);
    return `<article class="card${featured ? " is-featured" : ""}" data-code="${escapeHTML(item.code)}">
      <div class="card-preview${item.coverUrl ? " has-cover" : ""}">
        <span class="preview-code">${escapeHTML(item.code)}</span>
        ${item.coverUrl ? `<img src="${escapeHTML(item.coverUrl)}" alt="${escapeHTML(item.title)}" loading="lazy">` : previewSVG(item.preview)}
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="card-cat">${escapeHTML(categoryLabel(item.category))}</span>
          <span class="card-meta-right">
            ${item.source === "cloud" ? '<span class="source-badge">云端文件</span>' : item.source === "local" ? '<span class="source-badge">已上传</span>' : item.source === "github" ? '<span class="source-badge">GitHub 热门</span>' : ""}
            <span class="format-badge">${escapeHTML(item.format)}</span>
          </span>
        </div>
        <h3 class="card-title">${escapeHTML(item.title)}</h3>
        <p class="card-summary">${escapeHTML(item.summary)}</p>
        <div class="card-tags">${(item.tags || []).map((t) => `<span class="tag">${escapeHTML(t)}</span>`).join("")}</div>
        <div class="card-foot">
          <div class="card-specs">
            <span>${escapeHTML(item.size)}</span>
            <span>${escapeHTML(item.updated.slice(5))}</span>
          </div>
          <div class="card-actions">
            <button class="fav-btn" type="button" data-fav="${escapeHTML(item.code)}" aria-pressed="${fav}" aria-label="${fav ? "取消收藏" : "收藏"}${escapeHTML(item.title)}" title="${fav ? "取消收藏" : "收藏"}">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 16.4s-6.2-3.9-6.2-8.1A3.5 3.5 0 0 1 10 6.1a3.5 3.5 0 0 1 6.2 2.2c0 4.2-6.2 8.1-6.2 8.1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>
            </button>
            <button class="detail-btn" type="button" data-detail="${escapeHTML(item.code)}">详情 →</button>
          </div>
        </div>
      </div>
    </article>`;
  }

  function renderGrid() {
    const list = visibleResources();
    const isDefaultView = state.category === "all" && !state.favOnly &&
      !state.query.trim() && state.format === "all" && state.sort === "newest";
    // 「github热门仓库推送」超过 20 条时，在该分类下自动按每 20 条分组排布
    let displayList = list;
    if (state.category === "github-hot" && list.length > 20) {
      const size = 20;
      const groups = Math.ceil(list.length / size);
      if (state.hotGroup >= groups) state.hotGroup = 0;
      el.groupBar.hidden = false;
      el.groupBar.innerHTML = '<div class="group-label mono">自动分组 · 每 20 条一组</div><div class="group-tabs">' +
        Array.from({ length: groups }, (_, i) => {
          const slice = list.slice(i * size, (i + 1) * size);
          const range = slice[slice.length - 1].updated.slice(5) + " – " + slice[0].updated.slice(5);
          const active = i === state.hotGroup;
          return `<button class="group-btn${active ? " is-active" : ""}" type="button" data-group="${i}" aria-pressed="${active}">第 ${i + 1} 组 <span class="mono">${range}</span></button>`;
        }).join("") + "</div>";
      displayList = list.slice(state.hotGroup * size, (state.hotGroup + 1) * size);
    } else {
      el.groupBar.hidden = true;
    }

    el.cardGrid.innerHTML = displayList.map((item, idx) => cardHTML(item, isDefaultView && idx === 0)).join("");
    el.emptyState.hidden = list.length > 0;
    el.cardGrid.hidden = list.length === 0;

    const label = state.favOnly || state.category === "favorites" ? "我的收藏"
      : state.category === "all" ? "全部分类" : categoryLabel(state.category);
    const extras = [state.format !== "all" ? state.format : "", state.query.trim() ? "「" + state.query.trim() + "」" : ""]
      .filter(Boolean).join(" · ");
    el.filterCurrent.textContent = extras ? label + " · " + extras : label;
    el.filterCount.textContent = String(list.length).padStart(2, "0") + " ITEMS";
    el.favToggle.setAttribute("aria-pressed", String(state.favOnly));
  }

  function renderAll() {
    renderNav();
    renderFormats();
    renderStats();
    renderGrid();
  }

  /* ---------- 详情抽屉 ---------- */
  function openDrawer(code) {
    const item = allResources().find((i) => i.code === code);
    if (!item) return;
    state.lastFocus = document.activeElement;
    el.drawerCode.textContent = item.code;
    const sample = window.YUANXU_BUILD_SAMPLE(item.sampleKind, item.title, item.code);
    const isHot = item.source === "github";
    const isCloud = item.source === "cloud";
    const link = isHot ? item.repoUrl : repoUrl(item.path);
    const linkText = isCloud ? (item.storagePath || "云端存储") : isHot ? link : item.path + "/";

    el.drawerBody.innerHTML = `
      ${item.coverUrl ? `<img class="drawer-cover" src="${escapeHTML(item.coverUrl)}" alt="${escapeHTML(item.title)}">` : ""}
      <span class="drawer-cat">${escapeHTML(categoryLabel(item.category))} · ${escapeHTML(item.format)}${isHot ? " · GitHub 热门" : isCloud ? " · 云端文件" : ""}</span>
      <h2 id="drawerTitle">${escapeHTML(item.title)}</h2>
      <p class="drawer-summary">${escapeHTML(item.summary)}</p>
      <div class="drawer-tags">${(item.tags || []).map((t) => `<span class="tag">${escapeHTML(t)}</span>`).join("")}</div>
      <dl class="drawer-facts">
        <div class="fact"><dt>归档编号</dt><dd>${escapeHTML(item.code)}</dd></div>
        <div class="fact"><dt>文件格式</dt><dd>${escapeHTML(item.format)}</dd></div>
        <div class="fact"><dt>体积</dt><dd>${escapeHTML(item.size)}</dd></div>
        <div class="fact"><dt>最近更新</dt><dd>${escapeHTML(item.updated)}</dd></div>
      </dl>
      <p class="drawer-section-title">文件清单</p>
      <ul class="file-list">${item.files.map((f) => `<li><span>${escapeHTML(f.name)}</span><span>${escapeHTML(f.size)}</span></li>`).join("")}</ul>
      <p class="drawer-section-title">${isCloud ? "云端存储" : isHot ? "仓库地址" : "仓库路径"}</p>
      <div class="path-box">
        <code id="drawerPath">${escapeHTML(linkText)}</code>
        <button class="path-copy" type="button" id="copyPath">复制</button>
      </div>
      <p class="drawer-note">${escapeHTML(item.note)}</p>
      <div class="drawer-actions">
        ${isCloud
          ? item.storagePath ? '<button class="btn btn-primary" type="button" id="cloudDownload">登录后下载文件 ↓</button>' : ""
          : item.downloadUrl
            ? `<a class="btn btn-primary" href="${escapeHTML(item.downloadUrl)}" download="${escapeHTML(item.files[0].name)}">下载文件 ↓</a>`
            : sample ? '<button class="btn btn-primary" type="button" id="downloadSample">下载示例文件</button>' : ""}
        ${isCloud
          ? '<a class="btn btn-glass" href="admin.html">前往管理后台 ↗</a>'
          : `<a class="btn ${isHot ? "btn-primary" : "btn-glass"}" href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer">${isHot ? "打开 GitHub 仓库 ↗" : "前往 GitHub 获取 ↗"}</a>`}
      </div>
    `;

    el.drawerOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    $("#drawerOverlay .detail-drawer").focus();

    $("#copyPath").addEventListener("click", () => copyText(linkText, isCloud ? "云端路径已复制" : isHot ? "仓库地址已复制" : "仓库路径已复制"));
    if (isCloud && item.storagePath) {
      $("#cloudDownload").addEventListener("click", async () => {
        const cloud = window.YUANXU_CLOUD;
        if (!cloud) { showToast("云服务不可用"); return; }
        const sess = await cloud.auth.getSession();
        if (sess.error || !sess.data) {
          showToast("请先在管理后台登录后再下载文件");
          return;
        }
        const signed = await cloud.storage.createSignedUrl(item.storagePath, 600);
        if (signed.error) { showToast("获取下载链接失败：" + signed.error.message); return; }
        const a = document.createElement("a");
        a.href = signed.data;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.click();
      });
    }
    if (!isCloud && !item.downloadUrl && sample) {
      $("#downloadSample").addEventListener("click", () => {
        const blob = new Blob([sample.content], { type: sample.mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = sample.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("已下载 " + sample.filename);
      });
    }
  }

  function closeDrawer() {
    if (el.drawerOverlay.hidden) return;
    el.drawerOverlay.hidden = true;
    document.body.style.overflow = "";
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function openModal() {
    state.lastFocus = document.activeElement;
    el.formError.hidden = true;
    el.submitCategory.innerHTML = CATEGORIES.filter((c) => c.id !== "all" && c.id !== "favorites")
      .map((c) => `<option value="${c.id}">${escapeHTML(c.label)}</option>`).join("");
    el.modalOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    el.submitForm.focus();
  }

  function closeModal() {
    if (el.modalOverlay.hidden) return;
    el.modalOverlay.hidden = true;
    document.body.style.overflow = "";
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  /* ---------- 工具 ---------- */
  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2600);
  }

  function copyText(text, okMsg) {
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast(okMsg);
      } catch (_) {
        showToast("复制失败，请手动选取路径");
      }
      ta.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(fallback);
    } else {
      fallback();
    }
  }

  function scrollToArchive() {
    document.getElementById("archive").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- 事件绑定 ---------- */
  el.catNav.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cat]");
    if (!btn) return;
    state.category = btn.dataset.cat;
    state.favOnly = false;
    state.hotGroup = 0;
    renderAll();
    if (state.category !== "all") scrollToArchive();
  });

  el.groupBar.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-group]");
    if (!btn) return;
    state.hotGroup = Number(btn.dataset.group);
    renderGrid();
  });

  el.cardGrid.addEventListener("click", (e) => {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      const code = favBtn.dataset.fav;
      const idx = state.favorites.indexOf(code);
      if (idx >= 0) state.favorites.splice(idx, 1);
      else state.favorites.push(code);
      writeJSON(STORE_FAV, state.favorites);
      renderAll();
      showToast(idx >= 0 ? "已取消收藏" : "已加入收藏");
      return;
    }
    const detailBtn = e.target.closest("[data-detail]");
    if (detailBtn) openDrawer(detailBtn.dataset.detail);
  });

  el.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.query = el.searchInput.value;
    renderGrid();
    scrollToArchive();
  });
  el.searchInput.addEventListener("input", () => {
    state.query = el.searchInput.value;
    renderGrid();
  });
  el.searchJump.addEventListener("click", () => {
    el.searchInput.focus();
    el.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  el.formatSelect.addEventListener("change", () => {
    state.format = el.formatSelect.value;
    renderGrid();
  });
  el.sortSelect.addEventListener("change", () => {
    state.sort = el.sortSelect.value;
    renderGrid();
  });
  el.favToggle.addEventListener("click", () => {
    state.favOnly = !state.favOnly;
    if (state.favOnly) state.category = "all";
    renderAll();
  });
  el.resetFilters.addEventListener("click", () => {
    state.category = "all";
    state.query = "";
    state.format = "all";
    state.sort = "newest";
    state.favOnly = false;
    el.searchInput.value = "";
    el.formatSelect.value = "all";
    el.sortSelect.value = "newest";
    renderAll();
  });

  el.closeDrawer.addEventListener("click", closeDrawer);
  el.drawerOverlay.addEventListener("click", (e) => {
    if (e.target === el.drawerOverlay) closeDrawer();
  });
  el.closeModal.addEventListener("click", closeModal);
  el.cancelSubmit.addEventListener("click", closeModal);
  el.modalOverlay.addEventListener("click", (e) => {
    if (e.target === el.modalOverlay) closeModal();
  });
  el.openSubmit.addEventListener("click", openModal);

  el.submitForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(el.submitForm);
    const title = String(fd.get("title") || "").trim();
    const summary = String(fd.get("summary") || "").trim();
    const format = String(fd.get("format") || "").trim().toUpperCase();
    const category = String(fd.get("category") || "design");
    const tags = String(fd.get("tags") || "").split(/[,，]/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
    if (!title || !summary || !format) {
      el.formError.textContent = "请完整填写资源名称、格式与说明。";
      el.formError.hidden = false;
      return;
    }
    const nextNum = allResources().length + 1;
    const item = {
      code: "YX-" + String(nextNum).padStart(3, "0"),
      title,
      summary,
      category,
      format,
      size: "本地条目",
      updated: new Date().toISOString().slice(0, 10),
      downloads: 0,
      preview: "layers",
      tags: tags.length ? tags : ["本地暂存"],
      path: category + "/" + title.replace(/\s+/g, "-").toLowerCase(),
      files: [{ name: "resource." + format.toLowerCase(), size: "—" }],
      note: "此条目暂存于本机浏览器，正式收录请提交至 GitHub 仓库。",
      local: true
    };
    state.custom.unshift(item);
    writeJSON(STORE_CUSTOM, state.custom);
    el.submitForm.reset();
    closeModal();
    renderAll();
    showToast("已暂存「" + title + "」到本机");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      closeModal();
      return;
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === "/" && !typing && el.drawerOverlay.hidden && el.modalOverlay.hidden) {
      e.preventDefault();
      el.searchInput.focus();
    }
  });

  /* ---------- 入场序列与滚动显现 ---------- */
  function initReveal() {
    const targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -24px 0px" });
    targets.forEach((t) => io.observe(t));
  }

  /* ---------- 云端资源读取 ---------- */
  async function loadCloudResources() {
    const cloud = window.YUANXU_CLOUD;
    if (!cloud || !cloud.database) return;
    const { data, error } = await cloud.database.from("resources")
      .select("*").order("created_at", { ascending: false });
    if (error || !data) return;
    window.YUANXU_CLOUD_RESOURCES = data;
    renderAll();
  }

  /* ---------- 启动 ---------- */
  const repoLinks = [el.headerRepo, el.footerRepo];
  repoLinks.forEach((a) => { a.href = repoUrl(""); });
  renderAll();
  initReveal();
  loadCloudResources();
})();
