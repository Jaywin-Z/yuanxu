/* ============================================================
   元序仓库 · 管理员后台配置
   部署到 GitHub 后填写 owner 与 adminLogins；Token 不写在此处，
   由管理员在后台登录时输入，仅保存在 sessionStorage。
   ============================================================ */

window.YUANXU_ADMIN_CONFIG = {
  owner: "",
  repo: "yuanxu-archive",
  branch: "main",
  // 允许的管理员 GitHub 登录名；留空则沿用 owner，允许所有有仓库写权限的协作者
  adminLogins: [],
  // 单文件上传上限（字节），兼顾 GitHub Contents API 限制
  maxUploadBytes: 20 * 1024 * 1024
};
