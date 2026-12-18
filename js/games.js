/* ============================================================
   GENERADOR DE JUEGOS — pide HTML a la IA, lo pinta en un
   iframe sandboxed, con descarga / copia / apertura + demos
   ============================================================ */
(() => {
  const { $, toast, setStatus, spinner, download, esc } = window.GamerApp;

  let currentHtml = "";
  let currentName = "mi-juego";

  const SYS =
    "Eres un generador de juegos HTML5 profesionales. Respondes SOLO con un archivo HTML completo y autocontenido " +
    "(HTML+CSS+JS en un solo archivo, sin recursos externos, sin CDN, sin imágenes externas, sin localStorage). " +
    "Reglas: máximo 130 líneas; canvas a pantalla completa responsive; controles de teclado (flechas/WASD) y táctil si encaja; " +
    "pantalla de inicio, puntuación, game over y reinicio con una tecla; estética neón oscura " +
    "(fondo #0a0a12, acentos cian #00f0ff y morado #9d4edd); textos en español. No escribas explicaciones ni markdown: solo el HTML.";

  function extractHtml(raw) {
    let t = raw.trim();
    const fence = t.match(/```(?:html)?\s*([\s\S]*?)```/i);
    if (fence) t = fence[1].trim();
    const start = t.search(/<!DOCTYPE|<html/i);
    if (start > 0) t = t.slice(start);
    if (/<\/html>\s*$/i.test(t)) return t;
    if (/<html/i.test(t)) return t + "\n</html>"; // recortado por tokens: intenta cerrarlo
    return null;
  }

  function slug(s) {
    return (
      s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "mi-juego"
    );
  }

  function loadIntoFrame(html) {
    $("#g-frame").srcdoc = html;
    $("#g-overlay").classList.add("hide");
    $("#g-tools").hidden = false;
    $("#g-code").textContent = html;
    currentHtml = html;
  }

  async function generate() {
    const idea = $("#g-idea").value.trim();
    if (!idea) return toast("Escribe qué juego quieres.", "warn");

    $("#g-create").disabled = true;
    setStatus("#g-status", spinner("La IA está programando tu juego…"));
    try {
      const out = await GamerAPI.text(
        [
          { role: "system", content: SYS },
          {
            role: "user",
            content: `Juego: ${idea}. Devuelve solo el código HTML del juego.`,
          },
        ],
        (ms) => setStatus("#g-status", spinner(`Esperando turno de la IA: ${Math.ceil(ms / 1000)} s`))
      );
      const html = extractHtml(out);
      if (!html) throw new Error("La IA no devolvió código HTML. Prueba a reformular la idea.");
      loadIntoFrame(html);
      currentName = slug(idea);
      setStatus(
        "#g-status",
        `🎮 ¡Listo! Haz clic dentro del juego para enfocarlo.${out.length > 5600 ? " ⚠ Vino muy justa de límites: si algo falla, simplifica la idea." : ""}`,
        "ok"
      );
    } catch (e) {
      setStatus("#g-status", "⚠ " + e.message, "err");
    } finally {
      $("#g-create").disabled = false;
    }
  }

  async function loadDemo(file, name) {
    try {
      const res = await fetch(file);
      if (!res.ok) throw new Error("archivo no encontrado");
      const html = await res.text();
      loadIntoFrame(html);
      currentName = name;
      setStatus("#g-status", `🕹️ Demo «${name}» cargada. Haz clic dentro para jugar.`, "ok");
    } catch (e) {
      setStatus("#g-status", "⚠ No se pudo cargar la demo: " + e.message, "err");
    }
  }

  function init() {
    $("#g-create").addEventListener("click", generate);
    $("#g-idea").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) generate();
    });
    // chips de ideas rápidas
    $("#g-chips").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      $("#g-idea").value = chip.dataset.fill || "";
      $("#g-idea").focus();
    });
    $("#g-restart").addEventListener("click", () => {
      if (currentHtml) $("#g-frame").srcdoc = currentHtml; // recarga el iframe
    });
    $("#g-code-btn").addEventListener("click", () => {
      const pre = $("#g-code");
      pre.hidden = !pre.hidden;
      $("#g-code-btn").textContent = pre.hidden ? "👁 Ver código" : "🙈 Ocultar código";
    });
    $("#g-download").addEventListener("click", () => {
      if (!currentHtml) return;
      const blob = new Blob([currentHtml], { type: "text/html" });
      download(URL.createObjectURL(blob), currentName + ".html");
    });
    $("#g-copy").addEventListener("click", async () => {
      if (!currentHtml) return;
      try {
        await navigator.clipboard.writeText(currentHtml);
        toast("Código copiado al portapapeles.", "ok");
      } catch (_) {
        toast("No se pudo copiar (permiso del navegador). Usa «Descargar».", "warn");
      }
    });
    $("#g-open").addEventListener("click", () => {
      if (!currentHtml) return;
      const blob = new Blob([currentHtml], { type: "text/html" });
      window.open(URL.createObjectURL(blob), "_blank", "noopener");
    });
    $("#g-demo-snake").addEventListener("click", () => loadDemo("games/snake.html", "culebra-neon"));
    $("#g-demo-pong").addEventListener("click", () => loadDemo("games/pong.html", "pong-neon"));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
