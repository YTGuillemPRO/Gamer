/* ============================================================
   DIRECTORIO de IAs gratuitas — datos + filtro + buscador
   Límites verificados en diciembre 2026 (webs oficiales y
   comparativas); pueden cambiar sin aviso.
   ============================================================ */
(() => {
  const { $ } = window.GamerApp;

  const DATA = [
    /* ---------- VÍDEO ---------- */
    { name: "Google Flow", cat: "video", icon: "🪁", free: "50 créditos/día", unlimited: false,
      desc: "El estudio de vídeo de Google con Veo: unos 5 clips cortos (Lite 720p) al día gratis. Cuenta Google y +18.",
      url: "https://flow.google.com" },
    { name: "Dreamina", cat: "video", icon: "🌙", free: "120 créditos/día (EE.UU.)", unlimited: false,
      desc: "Vídeo con Seedance 2.0 de ByteDance (CapCut). Créditos diarios gratis; en plan gratis la descarga lleva marca de agua.",
      url: "https://dreamina.capcut.com" },
    { name: "Kling AI", cat: "video", icon: "🎬", free: "~66 créditos/día", unlimited: false,
      desc: "Uno de los vídeos más realistas: créditos diarios visibles en la app, 720p con marca de agua en el plan gratis.",
      url: "https://klingai.com" },
    { name: "Hailuo (MiniMax)", cat: "video", icon: "🌊", free: "créditos de bienvenida", unlimited: false,
      desc: "Créditos de registro que caducan a los 3 días. Excelente para física y movimiento. Marca de agua en el plan gratis.",
      url: "https://hailuoai.video" },
    { name: "PixVerse", cat: "video", icon: "🌪️", free: "30 créditos/día", unlimited: false,
      desc: "Efectos virales y plantillas para redes. 30 créditos diarios + 60 al empezar; exporta a 540p con marca de agua.",
      url: "https://app.pixverse.ai" },
    { name: "Luma Dream Machine", cat: "video", icon: "💎", free: "~30 generaciones/mes", unlimited: false,
      desc: "Clips rápidos y buena calidad: unas 30 generaciones al mes en web (250 en la app iOS).",
      url: "https://lumalabs.ai/dream-machine" },
    { name: "Pika", cat: "video", icon: "⚡", free: "80 créditos/mes", unlimited: false,
      desc: "Clips cortos con efectos divertidos. 80 créditos al mes en el plan gratis, hasta 480p.",
      url: "https://pika.art" },
    { name: "Runway", cat: "video", icon: "🛫", free: "125 créditos únicos", unlimited: false,
      desc: "Herramientas pro de vídeo IA. 125 créditos una sola vez al registrarte; marca de agua en el plan gratis.",
      url: "https://runwayml.com" },
    { name: "Wan 2.2 (open source)", cat: "video", icon: "🦙", free: "ilimitado*", unlimited: true,
      desc: "Modelo de vídeo open source (20k+ estrellas): gratis en Hugging Face Spaces o en tu PC, sin marcas ni cuotas. 720p24fps.",
      url: "https://github.com/Wan-Video/Wan2.2" },
    { name: "HeyGen", cat: "video", icon: "🧍", free: "3 vídeos/mes", unlimited: false,
      desc: "Avatares que hablan por ti. 3 vídeos al mes en 720p con el plan gratis.",
      url: "https://www.heygen.com" },
    { name: "Gamer · Estudio de vídeo", cat: "video", icon: "📼", free: "esta web", unlimited: true,
      desc: "Guion y escenas con IA + grabación WebM en tu navegador. Sin cuenta ni marca de agua en lo que grabes.",
      url: "#video" },

    /* ---------- JUEGOS ---------- */
    { name: "Google Playground", cat: "juegos", icon: "🕹️", free: "gratis con cuota semanal", unlimited: false,
      desc: "Creador de juegos de Google (Gemini + Nano Banana + Lyria). Gratis con créditos semanales; EE.UU., +18.",
      url: "https://playground.google" },
    { name: "PlayDrop", cat: "juegos", icon: "🪂", free: "créditos diarios gratis", unlimited: false,
      desc: "Describe, prueba y publica tu juego con un enlace. Créditos gratis a diario; el plan básico trae 10 actualizaciones por juego.",
      url: "https://playdrop.ai" },
    { name: "Rosebud", cat: "juegos", icon: "🌹", free: "10.000 créditos/semana", unlimited: false,
      desc: "Genera juegos 2D/3D jugables en el navegador con IA. Plan gratis con 10.000 créditos (recarga semanal).",
      url: "https://rosebud.ai" },
    { name: "Summer Engine", cat: "juegos", icon: "☀️", free: "plan gratis", unlimited: true,
      desc: "Motor con IA compatible con Godot 4: crea escenas y código desde texto. Registro gratis, sin tarjeta; exporta a escritorio.",
      url: "https://summerengine.com" },
    { name: "Gamer · Generador", cat: "juegos", icon: "🎮", free: "esta web", unlimited: true,
      desc: "Genera juegos HTML al instante con IA, pruébalos aquí mismo y descárgalos. Sin cuenta.",
      url: "#juegos" },

    /* ---------- IMÁGENES ---------- */
    { name: "Gemini", cat: "imagenes", icon: "🔵", free: "se renuevan cada 5 h", unlimited: false,
      desc: "Nano Banana 3 gratis para +18. Los límites se renuevan cada 5 horas con tope semanal (la última cifra publicada fue ~20/día).",
      url: "https://gemini.google.com" },
    { name: "Bing Image Creator", cat: "imagenes", icon: "🟡", free: "15 rápidas/día", unlimited: false,
      desc: "15 creaciones rápidas al día y después cola lenta (hasta 200 instrucciones/24 h). Cuenta Microsoft personal.",
      url: "https://www.bing.com/images/create" },
    { name: "Leonardo AI", cat: "imagenes", icon: "🦉", free: "150 tokens/día", unlimited: false,
      desc: "150 tokens diarios (≈15-35 imágenes) y licencia comercial. Ideal para arte de videojuegos.",
      url: "https://leonardo.ai" },
    { name: "Krea", cat: "imagenes", icon: "🌈", free: "100 unidades/día", unlimited: false,
      desc: "100 unidades al día (≈50 imágenes en Turbo) sin marca de agua.",
      url: "https://krea.ai" },
    { name: "Magnific", cat: "imagenes", icon: "🔬", free: "20 imágenes/día", unlimited: false,
      desc: "Hasta 20 imágenes al día con su propio modelo. Web en español.",
      url: "https://magnific.com" },
    { name: "Ideogram", cat: "imagenes", icon: "🔤", free: "30 créditos/semana", unlimited: false,
      desc: "El mejor para texto dentro de la imagen (logos, carteles). 30 créditos semanales.",
      url: "https://ideogram.ai" },
    { name: "Playground", cat: "imagenes", icon: "🖼️", free: "5 imágenes/3 h", unlimited: false,
      desc: "Diseña carteles, logos y posts con Playground v3: 5 imágenes cada 3 horas gratis.",
      url: "https://playground.com" },
    { name: "Craiyon", cat: "imagenes", icon: "✏️", free: "sin límite", unlimited: true,
      desc: "Sin cuenta y sin cuota: ilimitado, con marca de agua y calidad inferior.",
      url: "https://www.craiyon.com" },
    { name: "Perchance", cat: "imagenes", icon: "🎲", free: "sin límite", unlimited: true,
      desc: "Generador ilimitado que corre en tu navegador: sin registro, sin marca de agua.",
      url: "https://perchance.org/ai-image-generator" },
    { name: "Pollinations", cat: "imagenes", icon: "🌸", free: "sin registro", unlimited: true,
      desc: "La API que usa esta web: imágenes y texto gratis sin cuenta (con límite por IP).",
      url: "https://pollinations.ai" },

    /* ---------- MÚSICA ---------- */
    { name: "Suno", cat: "musica", icon: "🎵", free: "50 créditos/día", unlimited: false,
      desc: "Canciones con voz. 50 créditos diarios en v6-mini; descargas muy limitadas en el plan gratis (uso personal).",
      url: "https://suno.com" },
    { name: "Treblo", cat: "musica", icon: "♾️", free: "sin límite", unlimited: true,
      desc: "Canciones ilimitadas con derechos de uso comercial incluidos (antes Sonauto).",
      url: "https://treblo.com" },
    { name: "ElevenMusic", cat: "musica", icon: "🎼", free: "créditos mensuales", unlimited: false,
      desc: "Música con voz de ElevenLabs: plan gratis con créditos compartidos y atribución obligatoria.",
      url: "https://elevenlabs.io" },
    { name: "Mureka", cat: "musica", icon: "🪕", free: "50 Gold/día", unlimited: false,
      desc: "≈4 canciones al día con el modelo básico; las descargas son de pago.",
      url: "https://mureka.ai" },
    { name: "Stable Audio", cat: "musica", icon: "🎛️", free: "50 créditos/mes", unlimited: false,
      desc: "50 créditos al mes para instrumentales y efectos de sonido (web y plugin).",
      url: "https://stableaudio.com" },
    { name: "AIVA", cat: "musica", icon: "🎻", free: "3 descargas/mes", unlimited: false,
      desc: "3 descargas al mes de bandas sonoras; uso no comercial con atribución.",
      url: "https://www.aiva.ai" },
    { name: "Gemini (Lyria)", cat: "musica", icon: "🧠", free: "pistas de 30 s", unlimited: false,
      desc: "Genera pistas cortas gratis dentro de la app Gemini (+18).",
      url: "https://gemini.google.com" },
    { name: "Adobe Firefly", cat: "musica", icon: "🅰️", free: "generaciones/día", unlimited: false,
      desc: "Generaciones diarias gratis de música, voz y efectos; uso comercial seguro.",
      url: "https://firefly.adobe.com" },

    /* ---------- TEXTO / CHAT ---------- */
    { name: "ChatGPT", cat: "texto", icon: "💬", free: "plan gratis", unlimited: false,
      desc: "Chat de OpenAI con límites de uso e imagen. Cuenta gratuita.",
      url: "https://chatgpt.com" },
    { name: "Gemini", cat: "texto", icon: "💠", free: "plan gratis", unlimited: false,
      desc: "Asistente de Google con los modelos Gemini, gratis con límites diarios.",
      url: "https://gemini.google.com" },
    { name: "Claude", cat: "texto", icon: "🧭", free: "plan gratis", unlimited: false,
      desc: "Plan gratis de Anthropic con límites diarios; muy bueno escribiendo y programando.",
      url: "https://claude.ai" },
    { name: "DeepSeek", cat: "texto", icon: "🐋", free: "plan gratis", unlimited: false,
      desc: "Chat y razonamiento gratis (V3/R1). Interfaz web y app.",
      url: "https://www.deepseek.com" },
    { name: "Gamer · Chat", cat: "texto", icon: "🤖", free: "esta web", unlimited: true,
      desc: "El chat de arriba: modelo GPT-6 gratis sin registro, ~100 mensajes/día por IP.",
      url: "#chat" },
  ];

  const CAT_LABEL = { video: "Vídeo", juegos: "Juegos", imagenes: "Imágenes", musica: "Música", texto: "Texto" };
  let activeCat = "todo";
  let query = "";

  function render() {
    const q = query.toLowerCase();
    const items = DATA.filter(
      (it) =>
        (activeCat === "todo" || it.cat === activeCat) &&
        (!q || it.name.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q))
    );

    const grid = $("#d-grid");
    if (!items.length) {
      grid.innerHTML = `<div class="empty">No hay resultados para «${query}». Prueba con otra palabra.</div>`;
    } else {
      grid.innerHTML = items
        .map((it) => {
          const internal = it.url.startsWith("#");
          const href = internal ? it.url : it.url;
          return `
        <div class="dir-card${it.unlimited ? " unlimited" : ""}">
          <div class="dc-top">
            <span class="dc-icon">${it.icon}</span>
            <span class="dc-free${it.unlimited ? "" : " limited"}">${it.unlimited ? "♾️ " : ""}${it.free}</span>
          </div>
          <h4>${it.name}</h4>
          <span class="dc-cat">${CAT_LABEL[it.cat] || it.cat}</span>
          <p>${it.desc}</p>
          <a class="dc-link" href="${href}"${internal ? ' data-target="' + href.slice(1) + '"' : ' target="_blank" rel="noopener"'}>${internal ? "Ir a la sección ↗" : "Visitar web ↗"}</a>
        </div>`;
        })
        .join("");
    }
    $("#d-foot").textContent = `${items.length} herramientas listadas · límites verificados en diciembre 2026 en las webs oficiales y comparativas; pueden cambiar sin aviso.`;
  }

  function init() {
    render();
    $("#d-cats").addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      activeCat = chip.dataset.cat;
      $("#d-cats").querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === chip));
      render();
    });
    $("#d-search").addEventListener("input", (e) => {
      query = e.target.value.trim();
      render();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
  window.GamerDir = { render, DATA };
})();
