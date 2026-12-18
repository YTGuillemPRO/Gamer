/* ============================================================
   GENERADOR DE IMÁGENES — galería con descargar / abrir / borrar
   ============================================================ */
(() => {
  const { $, toast, setStatus, spinner, download, randSeed, esc } = window.GamerApp;

  let busy = false;

  function addCard(url, prompt, seed, fmt) {
    const grid = $("#i-gallery");
    const empty = grid.querySelector(".empty");
    if (empty) empty.remove();
    const cls = fmt === "768x768" ? " square" : fmt === "576x1024" ? " tall" : "";
    const name = `gamer-img-${seed}.jpg`;
    const card = document.createElement("figure");
    card.className = "gal-item" + cls;
    card.innerHTML = `
      <img src="${url}" alt="${esc(prompt)}" loading="lazy" />
      <div class="gal-actions">
        <a href="${url}" download="${name}" title="Descargar">⬇ Descargar</a>
        <button type="button" data-act="open" title="Abrir en pestaña">↗ Abrir</button>
        <button type="button" data-act="rm" title="Borrar">🗑</button>
      </div>`;
    card.querySelector('[data-act="open"]').addEventListener("click", () =>
      window.open(url, "_blank", "noopener")
    );
    card.querySelector('[data-act="rm"]').addEventListener("click", () => {
      card.remove();
      URL.revokeObjectURL(url);
      if (!grid.querySelector(".gal-item"))
        grid.innerHTML = `<div class="empty">Tu galería está vacía. Genera tu primera imagen.</div>`;
    });
    grid.prepend(card);
  }

  async function generate() {
    if (busy) return;
    const prompt = $("#i-prompt").value.trim();
    if (!prompt) return toast("Escribe qué quieres dibujar.", "warn");

    busy = true;
    $("#i-gen").disabled = true;
    const fmt = $("#i-formato").value; // p. ej. "1024x576"
    const [w, h] = fmt.split("x").map(Number);
    const seed = Number($("#i-seed").value) || randSeed();
    $("#i-seed").value = seed;

    setStatus("#i-status", spinner("Generando tu imagen…"));
    try {
      const style = $("#i-estilo").value;
      const url = await GamerAPI.image(
        style ? `${prompt}, ${style}, highly detailed, no text` : `${prompt}, highly detailed, no text`,
        { width: w, height: h, seed, safe: true },
        (ms) => setStatus("#i-status", spinner(`Esperando turno de la IA: ${Math.ceil(ms / 1000)} s`))
      );
      addCard(url, prompt, seed, fmt);
      setStatus("#i-status", "✨ Imagen lista. Puedes descargarla o generar otra variación (prueba otra semilla).", "ok");
    } catch (e) {
      setStatus("#i-status", "⚠ " + e.message, "err");
    } finally {
      busy = false;
      $("#i-gen").disabled = false;
    }
  }

  function init() {
    $("#i-gen").addEventListener("click", generate);
    $("#i-dice").addEventListener("click", () => {
      $("#i-seed").value = randSeed();
      toast("🎲 Nueva semilla: ¡genera para ver otra variación!");
    });
    $("#i-prompt").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) generate();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
