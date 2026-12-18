/* ============================================================
   GAMER.ia — núcleo: navegación, toasts, ajustes, utilidades
   ============================================================ */
window.GamerApp = (() => {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  /* ---------------- TOASTS ---------------- */
  function toast(msg, type = "info", ms = 4200) {
    const box = $("#toasts");
    const el = document.createElement("div");
    el.className = "toast " + type;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 350);
    }, ms);
  }

  /* ---------------- NAVEGACIÓN ---------------- */
  const SECTIONS = ["inicio", "video", "juegos", "imagenes", "chat", "directorio"];

  function show(target) {
    if (!SECTIONS.includes(target)) target = "inicio";
    SECTIONS.forEach((id) => {
      const sec = document.getElementById(id);
      if (sec) sec.hidden = id !== target;
    });
    $$("#main-nav .nav-btn").forEach((b) =>
      b.classList.toggle("active", b.dataset.target === target)
    );
    $("#main-nav").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", "#" + target);
    if (target === "directorio" && window.GamerDir) GamerDir.render();
  }

  function bindNav() {
    document.addEventListener("click", (e) => {
      const el = e.target.closest("[data-target]");
      if (el && el.dataset.target) {
        e.preventDefault();
        show(el.dataset.target);
      }
    });
    $("#nav-toggle").addEventListener("click", () =>
      $("#main-nav").classList.toggle("open")
    );
  }

  /* ---------------- AJUSTES (clave API) ---------------- */
  function refreshBadge() {
    const badge = $("#api-badge");
    const withKey = GamerAPI.hasKey();
    badge.textContent = withKey ? "⚡ con clave" : "🟢 sin clave";
    badge.classList.toggle("with-key", withKey);
  }

  function bindSettings() {
    const modal = $("#modal");
    $("#btn-settings").addEventListener("click", () => {
      $("#m-key").value = GamerAPI.hasKey() ? localStorage.getItem("gamer_pollinations_key") || "" : "";
      $("#m-status").textContent = GamerAPI.hasKey()
        ? "Ahora mismo estás usando tu clave (más rápido)."
        : "Ahora mismo estás en plan gratuito (con esperas entre peticiones).";
      $("#m-status").className = "status";
      modal.hidden = false;
      $("#m-key").focus();
    });
    $("#m-close").addEventListener("click", () => (modal.hidden = true));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.hidden = true;
    });
    $("#m-save").addEventListener("click", () => {
      const v = $("#m-key").value.trim();
      if (!v) {
        $("#m-status").textContent = "Pega una clave que empiece por sk_.";
        $("#m-status").className = "status err";
        return;
      }
      GamerAPI.setKey(v);
      refreshBadge();
      $("#m-status").textContent = "✅ Clave guardada en este navegador.";
      $("#m-status").className = "status ok";
      toast("Clave guardada. Todo irá más rápido.", "ok");
      setTimeout(() => (modal.hidden = true), 700);
    });
    $("#m-clear").addEventListener("click", () => {
      GamerAPI.setKey("");
      $("#m-key").value = "";
      refreshBadge();
      $("#m-status").textContent = "Clave eliminada: vuelves al plan gratuito.";
      $("#m-status").className = "status ok";
      toast("Clave eliminada. Plan gratuito activo.");
    });
  }

  /* ---------------- UTILIDADES ---------------- */
  /** Actualiza el cuadro de estado de una sección. */
  function setStatus(el, html, type = "") {
    const node = typeof el === "string" ? $(el) : el;
    if (!node) return;
    node.innerHTML = html;
    node.className = "status" + (type ? " " + type : "");
  }

  function spinner(label) {
    return `<span class="spinner"></span>${label}`;
  }

  /** Descarga un blob/URL como archivo. */
  function download(url, filename) {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const randSeed = () => Math.floor(Math.random() * 999999999);

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
    );

  /* ---------------- INIT ---------------- */
  function init() {
    bindNav();
    bindSettings();
    refreshBadge();
    const hash = (location.hash || "#inicio").slice(1);
    show(hash);
  }

  document.addEventListener("DOMContentLoaded", init);

  return { $, $$, toast, show, setStatus, spinner, download, randSeed, esc, refreshBadge };
})();
