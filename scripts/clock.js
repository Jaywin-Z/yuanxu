/* ============================================================
   元序仓库 · 右侧实时时间（楷体，秒级更新，可拖动与缩放）
   位置与缩放保存在 localStorage；双击或点 ↺ 复位。
   ============================================================ */

(function () {
  "use strict";

  const pad = (n) => String(n).padStart(2, "0");
  const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const STORE_KEY = "yuanxu:clock-widget:v2";
  const MIN_SCALE = 0.7;
  const MAX_SCALE = 1.8;
  const STEP = 0.1;

  const widget = document.getElementById("timeWidget");
  const dateEl = document.getElementById("clockDate");
  const timeEl = document.getElementById("clockTime");
  const weekEl = document.getElementById("clockWeek");
  if (!dateEl || !timeEl || !weekEl) return;

  function tick() {
    const now = new Date();
    dateEl.textContent = now.getFullYear() + "年" + pad(now.getMonth() + 1) + "月" + pad(now.getDate()) + "日";
    timeEl.textContent = pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
    weekEl.textContent = WEEKDAYS[now.getDay()];
  }
  tick();
  setInterval(tick, 1000);
  if (!widget) return;

  function readState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return { x: null, y: null, scale: 1 };
      const v = JSON.parse(raw);
      return {
        x: typeof v.x === "number" ? v.x : null,
        y: typeof v.y === "number" ? v.y : null,
        scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number(v.scale) || 1))
      };
    } catch (_) {
      return { x: null, y: null, scale: 1 };
    }
  }

  let state = readState();

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) { /* 无痕模式忽略 */ }
  }

  function clamp(x, y) {
    const rect = widget.getBoundingClientRect();
    return {
      x: Math.max(8, Math.min(window.innerWidth - rect.width - 8, x)),
      y: Math.max(8, Math.min(window.innerHeight - rect.height - 8, y))
    };
  }

  function applyState() {
    widget.style.scale = String(state.scale);
    if (typeof state.x === "number" && typeof state.y === "number") {
      widget.style.left = state.x + "px";
      widget.style.top = state.y + "px";
      widget.style.right = "auto";
      widget.style.bottom = "auto";
      widget.style.transform = "none";
      const pos = clamp(state.x, state.y);
      if (pos.x !== state.x || pos.y !== state.y) {
        state.x = pos.x;
        state.y = pos.y;
        widget.style.left = pos.x + "px";
        widget.style.top = pos.y + "px";
      }
    }
  }

  function setScale(next) {
    state.scale = Math.round(Math.min(MAX_SCALE, Math.max(MIN_SCALE, next)) * 100) / 100;
    widget.style.scale = String(state.scale);
    save();
  }

  function reset() {
    state = { x: null, y: null, scale: 1 };
    widget.style.left = "";
    widget.style.top = "";
    widget.style.right = "";
    widget.style.bottom = "";
    widget.style.transform = "";
    widget.style.scale = "";
    try { localStorage.removeItem(STORE_KEY); } catch (_) { /* 忽略 */ }
  }

  function ensureVisible() {
    if (typeof state.x !== "number" || typeof state.y !== "number") return;
    const rect = widget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const pos = clamp(rect.left, rect.top);
    if (Math.abs(pos.x - rect.left) > 1 || Math.abs(pos.y - rect.top) > 1) {
      state.x = pos.x;
      state.y = pos.y;
      applyState();
      save();
    }
    const r = widget.getBoundingClientRect();
    if (r.right < 0 || r.left > window.innerWidth || r.bottom < 0 || r.top > window.innerHeight) reset();
  }

  applyState();
  ensureVisible();

  let drag = null;
  widget.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const rect = widget.getBoundingClientRect();
    drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, left: rect.left, top: rect.top, moved: false };
    if (widget.setPointerCapture) widget.setPointerCapture(e.pointerId);
  });

  widget.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    widget.classList.add("dragging");
    const pos = clamp(drag.left + dx, drag.top + dy);
    state.x = pos.x;
    state.y = pos.y;
    applyState();
  });

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    widget.classList.remove("dragging");
    if (drag.moved) save();
    drag = null;
  }
  widget.addEventListener("pointerup", endDrag);
  widget.addEventListener("pointercancel", endDrag);

  widget.addEventListener("wheel", (e) => {
    e.preventDefault();
    setScale(state.scale + (e.deltaY < 0 ? STEP : -STEP));
  }, { passive: false });

  widget.addEventListener("dblclick", (e) => {
    if (e.target.closest("button")) return;
    reset();
  });

  widget.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-clock-action]");
    if (!btn) return;
    const action = btn.dataset.clockAction;
    if (action === "zoom-in") setScale(state.scale + STEP);
    else if (action === "zoom-out") setScale(state.scale - STEP);
    else if (action === "reset") reset();
  });

  window.addEventListener("resize", ensureVisible);
})();
