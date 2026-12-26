/* ============================================================
   元序仓库 · 管理员后台逻辑
   权限由 GitHub API 服务端校验：Token + 仓库写权限 + 管理员白名单。
   Token 仅存 sessionStorage，不进源码、localStorage 或日志。
   ============================================================ */

(function () {
  "use strict";

  const CFG = window.YUANXU_ADMIN_CONFIG || { owner: "", repo: "yuanxu-archive", branch: "main", adminLogins: [], maxUploadBytes: 20 * 1024 * 1024 };
  const SESSION_KEY = "yuanxu:admin-session:v1";
  const CATEGORIES = window.YUANXU_CATEGORIES.filter((c) => c.id !== "all" && c.id !== "favorites");
  const LABELS = { design: "设计素材", tools: "开发工具", docs: "文档模板", type: "字体排版", media: "音视频", "github-hot": "github热门仓库推送" };
  const PREVIEWS = { design: "grid", tools: "toolkit", docs: "doc", type: "glyph", media: "wave" };

  const $ = (s) => document.querySelector(s);
  const el = {
    catNav: $("#adminCatNav"),
    loginSection: $("#loginSection"),
    loginForm: $("#loginForm"),
    loginError: $("#loginError"),
    loginSubmit: $("#loginSubmit"),
    workspace: $("#adminWorkspace"),
    identity: $("#adminIdentity"),
    logoutBtn: $("#logoutBtn"),
    statTotal: $("#adminStatTotal"),
    statLocal: $("#adminStatLocal"),
    statHot: $("#adminStatHot"),
    statBuiltin: $("#adminStatBuiltin"),
    search: $("#adminSearch"),
    count: $("#adminCount"),
    grid: $("#adminGrid"),
    empty: $("#adminEmpty"),
    footnote: $("#adminFootnote"),
    openUpload: $("#openUpload"),
    uploadOverlay: $("#uploadOverlay"),
    uploadForm: $("#uploadForm"),
    uploadCategory: $("#uploadCategory"),
    uploadError: $("#uploadError"),
    uploadSubmit: $("#uploadSubmit"),
    closeUpload: $("#closeUpload"),
    cancelUpload: $("#cancelUpload"),
    dropzone: $("#dropzone"),
    fileInput: $("#uploadFiles"),
    dropzoneHint: $("#dropzoneHint"),
    uploadFileList: $("#uploadFileList"),
    uploadProgress: $("#uploadProgress"),
    progressLabel: $("#progressLabel"),
    progressPct: $("#progressPct"),
    progressFill: $("#progressFill"),
    editOverlay: $("#editOverlay"),
    editForm: $("#editForm"),
    editCode: $("#editCode"),
    editCategory: $("#editCategory"),
    editError: $("#editError"),
    closeEdit: $("#closeEdit"),
    cancelEdit: $("#cancelEdit"),
    confirmOverlay: $("#confirmOverlay"),
    confirmText: $("#confirmText"),
    closeConfirm: $("#closeConfirm"),
    cancelDelete: $("#cancelDelete"),
    confirmDelete: $("#confirmDelete"),
    toast: $("#toast")
  };

  const state = { session: null, category: "all", query: "", items: [], editingCode: null, deletingCode: null, lastFocus: null };

  /* ---------- 通用工具 ---------- */
  function escapeHTML(str) {
    return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => el.toast.classList.remove("show"), 3200);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 / 1024).toFixed(1) + " MB";
  }

  function encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function decodeBase64Utf8(b64) {
    const bin = atob(String(b64 || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8").decode(bytes);
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = () => reject(new Error("读取文件失败：" + file.name));
      reader.readAsDataURL(file);
    });
  }

  function sanitizeFilename(name) {
    return String(name).replace(/[\\/:*?"<>|]/g, "_").replace(/\s+/g, "_");
  }

  function parseList(text) {
    const m = String(text).match(/window\.YUANXU_USER_RESOURCES\s*=\s*([\s\S]*?);\s*$/);
    return m ? JSON.parse(m[1]) : [];
  }

  function serializeList(list) {
    return "/* 由管理后台维护，请勿手工编辑。 */\nwindow.YUANXU_USER_RESOURCES = " + JSON.stringify(list, null, 2) + ";\n";
  }

  function nextCode(list) {
    const max = list.reduce((n, item) => {
      const m = String(item.code || "").match(/^UP-(\d+)$/);
      return m ? Math.max(n, Number(m[1])) : n;
    }, 0);
    return "UP-" + String(max + 1).padStart(3, "0");
  }

  function allResources() {
    return (window.YUANXU_USER_RESOURCES || []).concat(
      window.YUANXU_HOT_REPOS || [],
      window.YUANXU_RESOURCES || []
    );
  }

  /* ---------- GitHub API ---------- */
  function apiError(res) {
    if (res.status === 401) return new Error("Token 无效或已过期，请重新生成后登录");
    if (res.status === 403) return new Error("权限不足或触发 GitHub API 限流，请检查 Token 的 Contents 读写权限");
    if (res.status === 404) return new Error("找不到仓库或文件，请核对仓库所有者与名称");
    return new Error("GitHub 请求失败（HTTP " + res.status + "）");
  }

  async function gh(path, options = {}) {
    const s = state.session;
    const res = await fetch("https://api.github.com" + path, {
      method: options.method || "GET",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + s.token,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (!res.ok) {
      const err = apiError(res);
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  function repoPath(sub) {
    const s = state.session;
    return "/repos/" + encodeURIComponent(s.owner) + "/" + encodeURIComponent(s.repo) +
      "/contents/" + String(sub).split("/").map(encodeURIComponent).join("/");
  }

  async function fetchRemoteList() {
    const data = await gh(repoPath("scripts/user-resources.js") + "?ref=" + encodeURIComponent(CFG.branch));
    window.YUANXU_USER_RESOURCES = parseList(decodeBase64Utf8(data.content));
  }

  async function saveRemoteList(list, message) {
    const target = repoPath("scripts/user-resources.js");
    let sha = null;
    try {
      const cur = await gh(target + "?ref=" + encodeURIComponent(CFG.branch));
      sha = cur.sha;
    } catch (err) {
      if (err.status !== 404) throw err;
    }
    const body = {
      message,
      content: encodeBase64Utf8(serializeList(list)),
      branch: CFG.branch
    };
    if (sha) body.sha = sha;
    await gh(target, { method: "PUT", body });
    window.YUANXU_USER_RESOURCES = list;
  }

  async function uploadOneFile(file, category) {
    const s = state.session;
    const base64 = await readFileAsBase64(file);
    const safe = sanitizeFilename(file.name);
    let name = safe;
    let seq = 2;
    while (true) {
      const assetPath = "assets/" + category + "/" + name;
      try {
        await gh(repoPath(assetPath) + "?ref=" + encodeURIComponent(CFG.branch));
        const dot = safe.lastIndexOf(".");
        name = dot > 0 ? safe.slice(0, dot) + "-" + seq + safe.slice(dot) : safe + "-" + seq;
        seq++;
        continue;
      } catch (err) {
        if (err.status !== 404) throw err;
      }
      await gh(repoPath(assetPath), {
        method: "PUT",
        body: {
          message: "admin upload: " + name,
          content: base64,
          branch: CFG.branch
        }
      });
      return { name, downloadUrl: "assets/" + category + "/" + encodeURI(name), path: "assets/" + category + "/" + name };
    }
  }

  async function removeAssetFile(entry) {
    if (!entry.path) return null;
    try {
      const data = await gh(repoPath(entry.path) + "?ref=" + encodeURIComponent(CFG.branch));
      await gh(repoPath(entry.path), {
        method: "DELETE",
        body: { message: "admin delete: " + entry.files[0].name, sha: data.sha, branch: CFG.branch }
      });
      return null;
    } catch (err) {
      return err.status === 404 ? null : err.message;
    }
  }

  /* ---------- 登录与会话 ---------- */
  function readSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function enterConsole() {
    el.loginSection.hidden = true;
    el.workspace.hidden = false;
    el.identity.hidden = false;
    el.logoutBtn.hidden = false;
    el.identity.textContent = "@" + state.session.login;
    el.footnote.textContent = "已连接 " + state.session.owner + "/" + state.session.repo + " · " + CFG.branch + " · 会话仅存于本次浏览器标签";
    render();
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    state.session = null;
    el.workspace.hidden = true;
    el.loginSection.hidden = false;
    el.identity.hidden = true;
    el.logoutBtn.hidden = true;
    el.loginError.hidden = true;
    showToast("已退出管理员登录");
  }

  async function handleLogin(e) {
    e.preventDefault();
    el.loginError.hidden = true;
    el.loginSubmit.disabled = true;
    el.loginSubmit.textContent = "正在验证…";
    const fd = new FormData(el.loginForm);
    const token = String(fd.get("token") || "").trim();
    const owner = String(fd.get("owner") || "").trim() || CFG.owner;
    const repo = String(fd.get("repo") || "").trim() || CFG.repo;
    try {
      if (!token || !owner || !repo) throw new Error("请填写 Token、仓库所有者与仓库名");
      const user = await fetch("https://api.github.com/user", {
        headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + token }
      }).then((res) => { if (!res.ok) throw apiError(res); return res.json(); });
      const allowed = CFG.adminLogins.length ? CFG.adminLogins : (owner ? [owner] : []);
      if (allowed.length && !allowed.includes(user.login)) {
        throw new Error("账号 @" + user.login + " 不在管理员白名单中");
      }
      state.session = { token, owner, repo, login: user.login };
      const repoInfo = await gh("/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo));
      if (!repoInfo.permissions || !repoInfo.permissions.push) {
        state.session = null;
        throw new Error("该 Token 没有仓库写权限，请确认勾选了 Contents 读写");
      }
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(state.session));
      el.loginForm.reset();
      try { await fetchRemoteList(); } catch (_) { /* 首次读取失败时仍可用本地已发布数据 */ }
      enterConsole();
      showToast("欢迎回来，@" + user.login);
    } catch (err) {
      el.loginError.textContent = err.message;
      el.loginError.hidden = false;
    } finally {
      el.loginSubmit.disabled = false;
      el.loginSubmit.textContent = "验证并进入后台";
    }
  }

  /* ---------- 卡片渲染 ---------- */
  function previewSVG(kind) {
    const wrap = (inner) => '<svg viewBox="0 0 160 112" fill="none" aria-hidden="true">' + inner + "</svg>";
    switch (kind) {
      case "grid": return wrap('<rect x="18" y="14" width="124" height="84" rx="10" stroke="currentColor" stroke-opacity=".24"/><path d="M49 14v84M80 14v84M111 14v84M18 42h124M18 70h124" stroke="currentColor" stroke-opacity=".16"/><circle cx="80" cy="56" r="30" stroke="currentColor" stroke-opacity=".55" stroke-width="1.4"/><circle cx="80" cy="56" r="4" fill="currentColor"/>');
      case "layers": return wrap('<rect x="26" y="24" width="92" height="64" rx="12" fill="currentColor" fill-opacity=".06" stroke="currentColor" stroke-opacity=".28" transform="rotate(-6 72 56)"/><rect x="44" y="30" width="80" height="52" rx="9" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-opacity=".5" stroke-width="1.3"/><path d="M56 44h40M56 56h56M56 68h28" stroke="currentColor" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>');
      case "toolkit": return wrap('<path d="M42 34 80 56 118 34M80 56v38M42 94h76" stroke="currentColor" stroke-opacity=".32" stroke-width="1.3"/><rect x="28" y="22" width="28" height="24" rx="6" fill="white" fill-opacity=".78" stroke="currentColor" stroke-opacity=".5"/><rect x="66" y="44" width="28" height="24" rx="6" fill="currentColor" fill-opacity=".12" stroke="currentColor"/><rect x="104" y="22" width="28" height="24" rx="6" fill="white" fill-opacity=".78" stroke="currentColor" stroke-opacity=".5"/>');
      case "glyph": return wrap('<path d="M20 88h120" stroke="currentColor" stroke-opacity=".35"/><text x="80" y="76" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="62" fill="currentColor" fill-opacity=".72">Aa</text>');
      default: return wrap('<path d="M14 62c14-30 26-30 40 0s26 30 40 0 26-30 40 0" stroke="currentColor" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/><circle cx="54" cy="62" r="4" fill="currentColor"/><circle cx="94" cy="62" r="4" fill="currentColor" fill-opacity=".55"/>');
    }
  }

  function renderNav() {
    const items = allResources();
    const tabs = [{ id: "all", label: "全部卡片" }].concat(CATEGORIES);
    el.catNav.innerHTML = tabs.map((t) => {
      const count = t.id === "all" ? items.length : items.filter((i) => i.category === t.id).length;
      return `<li><button class="cat-btn" type="button" data-cat="${t.id}" aria-pressed="${state.category === t.id}">
        <span>${escapeHTML(t.label)}</span><span class="cat-count">${String(count).padStart(2, "0")}</span>
      </button></li>`;
    }).join("");
  }

  function cardHTML(item) {
    const isLocal = item.source === "local";
    const badge = isLocal ? "本地上传" : item.source === "github" ? "GitHub 热门" : "内置归档";
    const actions = isLocal
      ? `<div class="admin-card-actions">
           <button class="mini-btn" type="button" data-edit="${escapeHTML(item.code)}">编辑</button>
           ${item.downloadUrl ? `<a class="mini-btn" href="${escapeHTML(item.downloadUrl)}" download="${escapeHTML(item.files[0].name)}">下载</a>` : ""}
           <button class="mini-btn mini-btn-danger" type="button" data-delete="${escapeHTML(item.code)}">删除</button>
         </div>`
      : `<p class="readonly-note">${item.source === "github" ? "每日自动同步，由 scripts/sync-hot-repos.mjs 维护" : "内置归档，请在 scripts/data.js 修改"}</p>`;

    return `<article class="admin-card">
      <div class="admin-card-preview${item.coverUrl ? " has-cover" : ""}">
        <span class="preview-code">${escapeHTML(item.code)}</span>
        ${item.coverUrl ? `<img src="${escapeHTML(item.coverUrl)}" alt="${escapeHTML(item.title)}" loading="lazy">` : previewSVG(item.preview)}
      </div>
      <div class="admin-card-body">
        <div class="admin-card-top">
          <span class="admin-card-code">${escapeHTML(item.code)}</span>
          <span class="source-badge">${badge}</span>
        </div>
        <h3 class="admin-card-title">${escapeHTML(item.title)}</h3>
        <p class="admin-card-summary">${escapeHTML(item.summary)}</p>
        <div class="admin-card-meta">
          <span>${escapeHTML(LABELS[item.category] || item.category)}</span>
          <span>${escapeHTML(item.format)}</span>
          <span>${escapeHTML(item.size)}</span>
          <span>${escapeHTML(item.updated)}</span>
        </div>
        ${actions}
      </div>
    </article>`;
  }

  function render() {
    const all = allResources();
    const local = window.YUANXU_USER_RESOURCES || [];
    const hot = window.YUANXU_HOT_REPOS || [];
    el.statTotal.textContent = String(all.length).padStart(2, "0");
    el.statLocal.textContent = String(local.length).padStart(2, "0");
    el.statHot.textContent = String(hot.length).padStart(2, "0");
    el.statBuiltin.textContent = String(window.YUANXU_RESOURCES.length).padStart(2, "0");

    const q = state.query.trim().toLowerCase();
    const list = all.filter((i) => {
      if (state.category !== "all" && i.category !== state.category) return false;
      if (q) {
        const hay = [i.code, i.title, i.summary, i.format, LABELS[i.category], ...(i.tags || [])].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    el.grid.innerHTML = list.map(cardHTML).join("");
    el.empty.hidden = list.length > 0;
    el.grid.hidden = list.length === 0;
    el.count.textContent = String(list.length).padStart(2, "0") + " CARDS";
    renderNav();
  }

  /* ---------- 弹窗控制 ---------- */
  function openOverlay(overlay, focusEl) {
    state.lastFocus = document.activeElement;
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    (focusEl || overlay.querySelector("input, select, button")).focus();
  }

  function closeOverlay(overlay) {
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  function showFormError(node, msg) {
    node.textContent = msg;
    node.hidden = false;
  }

  function revokeThumbs() {
    state.items.forEach((it) => { if (it.thumb) URL.revokeObjectURL(it.thumb); });
  }

  function readImageInfo(file) {
    return new Promise((resolve) => {
      if (!/^image\//.test(file.type || "")) { resolve(null); return; }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ thumb: url, dims: img.naturalWidth + "×" + img.naturalHeight });
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  async function setFiles(files) {
    revokeThumbs();
    const picked = Array.from(files || []);
    state.items = await Promise.all(picked.map(async (file) => {
      const info = await readImageInfo(file);
      return { file, status: "ready", message: "", thumb: info ? info.thumb : "", dims: info ? info.dims : "" };
    }));
    const totalBytes = state.items.reduce((n, it) => n + it.file.size, 0);
    if (!state.items.length) el.dropzoneHint.textContent = "支持多选，一次提交多张卡片";
    else el.dropzoneHint.textContent = "已选 " + state.items.length + " 个文件 · 合计 " + formatBytes(totalBytes);
    el.uploadProgress.hidden = true;
    renderFileList();
  }

  function renderFileList() {
    el.uploadFileList.hidden = state.items.length === 0;
    const labels = { ready: "待上传", uploading: "上传中", done: "已上传", error: "失败" };
    el.uploadFileList.innerHTML = state.items.map((it, idx) => {
      const ext = (it.file.name.split(".").pop() || "FILE").toUpperCase().slice(0, 5);
      const oversize = it.file.size > CFG.maxUploadBytes;
      return `<div class="upload-file-row${it.status === "error" ? " is-error" : ""}">
        ${it.thumb ? `<img class="file-thumb" src="${escapeHTML(it.thumb)}" alt="">` : `<span class="file-icon mono">${escapeHTML(ext)}</span>`}
        <div class="file-info">
          <strong title="${escapeHTML(it.file.name)}">${escapeHTML(it.file.name)}</strong>
          <span class="mono">${formatBytes(it.file.size)}${it.dims ? " · " + it.dims : ""}${it.status === "error" && it.message ? " · " + escapeHTML(it.message) : oversize ? '<span class="size-warn"> · 超过 20 MB</span>' : ""}</span>
        </div>
        <span class="status-badge status-${it.status}">${labels[it.status] || "待上传"}</span>
        <button class="file-remove" type="button" data-remove="${idx}" aria-label="移除 ${escapeHTML(it.file.name)}" ${it.status === "uploading" ? "disabled" : ""}>×</button>
      </div>`;
    }).join("");
  }

  function setProgress(pct, label) {
    el.uploadProgress.hidden = false;
    el.progressFill.style.width = pct + "%";
    el.progressPct.textContent = pct + "%";
    el.progressLabel.textContent = label;
  }

  function resetUploadForm() {
    el.uploadForm.reset();
    setFiles([]);
    el.uploadError.hidden = true;
    el.uploadProgress.hidden = true;
  }

  /* ---------- 上传 / 编辑 / 删除 ---------- */
  async function handleUpload(e) {
    e.preventDefault();
    el.uploadError.hidden = true;
    if (!state.items.length) { showFormError(el.uploadError, "请先选择至少一个文件"); return; }
    el.uploadSubmit.disabled = true;
    el.uploadSubmit.textContent = "提交中…";
    const totalSteps = state.items.length + 1;
    let doneSteps = state.items.filter((it) => it.status === "done").length;
    try {
      await fetchRemoteList();
      const list = (window.YUANXU_USER_RESOURCES || []).slice();
      const category = el.uploadForm.elements.category.value;
      const titlePrefix = el.uploadForm.elements.title.value.trim();
      const summary = el.uploadForm.elements.summary.value.trim() || "上传至元序仓库的资料。";
      const tags = el.uploadForm.elements.tags.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
      const created = [];
      const failed = [];
      const isImage = (name) => /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(name);

      for (const item of state.items) {
        if (item.status === "done") continue;
        const name = item.file.name;
        if (item.file.size > CFG.maxUploadBytes) {
          item.status = "error";
          item.message = "超过 20 MB";
          failed.push(name);
          doneSteps++;
          renderFileList();
          setProgress(Math.round(doneSteps / totalSteps * 100), "跳过 " + name);
          continue;
        }
        item.status = "uploading";
        item.message = "";
        renderFileList();
        setProgress(Math.round(doneSteps / totalSteps * 100), "上传 " + name);
        try {
          const res = await uploadOneFile(item.file, category);
          const title = state.items.length === 1 && titlePrefix ? titlePrefix
            : titlePrefix ? titlePrefix + " · " + res.name : res.name;
          const entry = {
            code: nextCode(list),
            title,
            category,
            format: (res.name.split(".").pop() || "FILE").toUpperCase(),
            size: formatBytes(item.file.size),
            updated: new Date().toISOString().slice(0, 10),
            downloads: 0,
            featured: false,
            preview: PREVIEWS[category] || "doc",
            tags: tags.length ? tags : [LABELS[category], "个人上传"],
            summary,
            path: res.path,
            files: [{ name: res.name, size: formatBytes(item.file.size) }],
            note: "由管理员后台上传，文件随仓库一同托管。",
            source: "local",
            downloadUrl: res.downloadUrl
          };
          if (isImage(res.name)) entry.coverUrl = res.downloadUrl;
          list.unshift(entry);
          created.push(entry);
          item.status = "done";
        } catch (err) {
          item.status = "error";
          item.message = err.message;
          failed.push(name);
        }
        doneSteps++;
        renderFileList();
        setProgress(Math.round(doneSteps / totalSteps * 100), "已处理 " + doneSteps + "/" + state.items.length);
      }

      if (created.length) {
        setProgress(Math.round(state.items.length / totalSteps * 100), "写入资料索引…");
        await saveRemoteList(list, "admin: upload " + created.length + " resource(s)");
      }
      setProgress(100, failed.length ? "完成 " + created.length + " 个，" + failed.length + " 个失败" : "已提交 " + created.length + " 张卡片");
      render();
      if (failed.length) {
        showFormError(el.uploadError, "有 " + failed.length + " 个文件未上传成功，可在上方清单查看原因后重试");
        showToast("成功 " + created.length + " 个，失败 " + failed.length + " 个");
      } else {
        closeOverlay(el.uploadOverlay);
        resetUploadForm();
        showToast("已提交 " + created.length + " 张卡片，Pages 正在发布");
      }
    } catch (err) {
      state.items.forEach((it) => { if (it.status === "uploading") { it.status = "error"; it.message = err.message; } });
      renderFileList();
      showFormError(el.uploadError, err.message);
    } finally {
      el.uploadSubmit.disabled = false;
      el.uploadSubmit.textContent = "提交到仓库";
    }
  }

  function openEdit(code) {
    const item = (window.YUANXU_USER_RESOURCES || []).find((i) => i.code === code);
    if (!item) return;
    state.editingCode = code;
    el.editCode.textContent = code;
    el.editForm.elements.title.value = item.title;
    el.editForm.elements.category.value = item.category;
    el.editForm.elements.summary.value = item.summary;
    el.editForm.elements.tags.value = (item.tags || []).join(", ");
    el.editError.hidden = true;
    openOverlay(el.editOverlay, el.editForm.elements.title);
  }

  async function handleEdit(e) {
    e.preventDefault();
    el.editError.hidden = true;
    el.editForm.querySelector('button[type="submit"]').disabled = true;
    try {
      await fetchRemoteList();
      const list = (window.YUANXU_USER_RESOURCES || []).slice();
      const idx = list.findIndex((i) => i.code === state.editingCode);
      if (idx < 0) throw new Error("该条目已不存在，请刷新后重试");
      const fd = new FormData(el.editForm);
      const tags = String(fd.get("tags") || "").split(/[,，]/).map((s) => s.trim()).filter(Boolean).slice(0, 5);
      list[idx] = {
        ...list[idx],
        title: String(fd.get("title") || "").trim(),
        category: String(fd.get("category") || "docs"),
        summary: String(fd.get("summary") || "").trim(),
        tags: tags.length ? tags : [LABELS[list[idx].category], "个人上传"]
      };
      await saveRemoteList(list, "admin: edit " + state.editingCode);
      closeOverlay(el.editOverlay);
      render();
      showToast("已保存 " + state.editingCode + " 的修改");
    } catch (err) {
      showFormError(el.editError, err.message);
    } finally {
      el.editForm.querySelector('button[type="submit"]').disabled = false;
    }
  }

  function openDelete(code) {
    const item = (window.YUANXU_USER_RESOURCES || []).find((i) => i.code === code);
    if (!item) return;
    state.deletingCode = code;
    el.confirmText.textContent = "将删除卡片「" + item.title + "（" + code + "）」及仓库中的对应文件：" + (item.files[0] ? item.files[0].name : "—") + "。此操作不可撤销。";
    openOverlay(el.confirmOverlay, el.cancelDelete);
  }

  async function handleDelete() {
    el.confirmDelete.disabled = true;
    el.confirmDelete.textContent = "删除中…";
    try {
      await fetchRemoteList();
      const list = (window.YUANXU_USER_RESOURCES || []).slice();
      const idx = list.findIndex((i) => i.code === state.deletingCode);
      if (idx < 0) throw new Error("该条目已不存在");
      const entry = list[idx];
      list.splice(idx, 1);
      await saveRemoteList(list, "admin: delete " + state.deletingCode);
      const fileError = await removeAssetFile(entry);
      closeOverlay(el.confirmOverlay);
      render();
      showToast(fileError ? "卡片已删除，但文件删除失败：" + fileError : "已删除 " + entry.code);
    } catch (err) {
      closeOverlay(el.confirmOverlay);
      showToast("删除失败：" + err.message);
    } finally {
      el.confirmDelete.disabled = false;
      el.confirmDelete.textContent = "确认删除";
    }
  }

  /* ---------- 事件 ---------- */
  function init() {
    const categoriesHTML = CATEGORIES.map((c) => `<option value="${c.id}">${escapeHTML(c.label)}</option>`).join("");
    el.uploadCategory.innerHTML = categoriesHTML;
    el.editCategory.innerHTML = categoriesHTML;

    el.loginForm.elements.owner.value = CFG.owner;
    el.loginForm.elements.repo.value = CFG.repo;

    el.loginForm.addEventListener("submit", handleLogin);
    el.logoutBtn.addEventListener("click", logout);
    el.search.addEventListener("input", () => { state.query = el.search.value; render(); });
    el.catNav.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cat]");
      if (!btn) return;
      state.category = btn.dataset.cat;
      render();
    });

    el.openUpload.addEventListener("click", () => openOverlay(el.uploadOverlay, el.dropzone));
    el.closeUpload.addEventListener("click", () => closeOverlay(el.uploadOverlay));
    el.cancelUpload.addEventListener("click", () => closeOverlay(el.uploadOverlay));
    el.uploadOverlay.addEventListener("click", (e) => { if (e.target === el.uploadOverlay) closeOverlay(el.uploadOverlay); });
    el.dropzone.addEventListener("click", () => el.fileInput.click());
    el.fileInput.addEventListener("change", () => setFiles(el.fileInput.files));
    el.uploadFileList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove]");
      if (!btn || btn.disabled) return;
      const idx = Number(btn.dataset.remove);
      const removed = state.items.splice(idx, 1)[0];
      if (removed && removed.thumb) URL.revokeObjectURL(removed.thumb);
      const totalBytes = state.items.reduce((n, it) => n + it.file.size, 0);
      el.dropzoneHint.textContent = state.items.length
        ? "已选 " + state.items.length + " 个文件 · 合计 " + formatBytes(totalBytes)
        : "支持多选，一次提交多张卡片";
      el.uploadError.hidden = true;
      renderFileList();
    });
    ["dragenter", "dragover"].forEach((ev) => el.dropzone.addEventListener(ev, (e) => { e.preventDefault(); el.dropzone.classList.add("dragging"); }));
    ["dragleave", "drop"].forEach((ev) => el.dropzone.addEventListener(ev, (e) => { e.preventDefault(); el.dropzone.classList.remove("dragging"); }));
    el.dropzone.addEventListener("drop", (e) => setFiles(e.dataTransfer.files));
    el.uploadForm.addEventListener("submit", handleUpload);

    el.closeEdit.addEventListener("click", () => closeOverlay(el.editOverlay));
    el.cancelEdit.addEventListener("click", () => closeOverlay(el.editOverlay));
    el.editOverlay.addEventListener("click", (e) => { if (e.target === el.editOverlay) closeOverlay(el.editOverlay); });
    el.editForm.addEventListener("submit", handleEdit);

    el.closeConfirm.addEventListener("click", () => closeOverlay(el.confirmOverlay));
    el.cancelDelete.addEventListener("click", () => closeOverlay(el.confirmOverlay));
    el.confirmOverlay.addEventListener("click", (e) => { if (e.target === el.confirmOverlay) closeOverlay(el.confirmOverlay); });
    el.confirmDelete.addEventListener("click", handleDelete);

    el.grid.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit]");
      if (editBtn) { openEdit(editBtn.dataset.edit); return; }
      const delBtn = e.target.closest("[data-delete]");
      if (delBtn) openDelete(delBtn.dataset.delete);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      [el.uploadOverlay, el.editOverlay, el.confirmOverlay].forEach((o) => { if (!o.hidden) closeOverlay(o); });
    });

    state.session = readSession();
    if (state.session) enterConsole();
  }

  init();
})();
