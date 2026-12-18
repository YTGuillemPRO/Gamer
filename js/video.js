/* ============================================================
   ESTUDIO DE VÍDEO — guion IA → imágenes IA → animación en
   canvas (Ken Burns + fundidos) → grabación WebM con MediaRecorder
   ============================================================ */
(() => {
  const { $, toast, setStatus, spinner, download, randSeed, esc } = window.GamerApp;

  const FORMAT_SIZE = { "16:9": [1024, 576], "9:16": [576, 1024], "1:1": [768, 768] };
  const TRANS = 0.7; // segundos de fundido cruzado

  const st = {
    scenes: [],       // [{text, url, img, error, loading}]
    dur: 3,
    format: "16:9",
    title: "",
    playing: false,
    recording: false,
    raf: 0,
    startT: 0,
    audioEl: null,
  };

  const canvas = $("#v-canvas");
  const ctx = canvas.getContext("2d");

  /* ---------------- ESCENAS ---------------- */
  function lines() {
    return $("#v-escenas").value
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function syncScenes() {
    const ls = lines();
    // reutiliza imágenes por coincidencia de texto (aguanta reordenar/insertar)
    const byText = new Map();
    for (const s of st.scenes) {
      if (s.url && !byText.has(s.text)) byText.set(s.text, s);
    }
    st.scenes = ls.map((text) => {
      const match = byText.get(text);
      if (match) {
        byText.delete(text);
        return match;
      }
      return { text, url: null, img: null, error: null, loading: false };
    });
    renderScenes();
    refreshControls();
  }

  function renderScenes() {
    const box = $("#v-scenes");
    if (!st.scenes.length) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = st.scenes
      .map((s, i) => {
        let cls = "", sym = "⏳";
        if (s.error) { cls = " error"; sym = "⚠️"; }
        else if (s.loading) sym = "✨";
        else if (s.url) { cls = " done"; sym = "✅"; }
        const thumb = s.url
          ? `<img class="thumb" src="${s.url}" alt="" />`
          : "";
        return `<div class="scene-item${cls}"><span class="num">${i + 1}</span>${thumb}<span class="txt" title="${esc(s.text)}">${esc(s.text)}</span><span class="st" title="${esc(s.error || "")}">${sym}</span></div>`;
      })
      .join("");
  }

  function refreshControls() {
    const ready = st.scenes.some((s) => s.url);
    $("#v-play").disabled = !ready || st.recording;
    $("#v-record").disabled = !ready || st.recording;
    // en cuanto hay imagen, enseña el primer fotograma y quita el cartel
    if (ready && !st.playing && !st.recording && !$("#v-overlay").classList.contains("hide")) {
      $("#v-overlay").classList.add("hide");
      drawFrame(0);
    }
  }

  /* ---------------- GUION IA ---------------- */
  async function makeGuion() {
    const idea = $("#v-idea").value.trim();
    if (!idea) return toast("Escribe primero tu idea de vídeo.", "warn");
    const n = Math.min(8, Math.max(2, Number($("#v-count").value) || 4));
    const estilo = $("#v-estilo").selectedOptions[0].textContent.replace(/^[^\wÁÉÍÓÚÜÑáéíóúüñ]+/, "");
    const formato = $("#v-formato").value;

    $("#v-guion").disabled = true;
    setStatus("#v-status", spinner(`Creando guion de ${n} escenas…`), "busy");
    $("#v-eta").textContent = "";

    try {
      const out = await GamerAPI.text(
        [
          {
            role: "system",
            content:
              "Eres guionista de vídeos cortos para redes sociales. Respondes en español y SOLO con las escenas, una por línea: sin numeración, sin viñetas, sin comillas, sin explicaciones. Cada línea es una descripción visual concreta y filmable (qué se ve), máximo 18 palabras.",
          },
          {
            role: "user",
            content:
              `Idea del vídeo: ${idea}\nEstilo visual: ${estilo}\nFormato: ${formato}\n` +
              `Devuelve exactamente ${n} escenas, una por línea.`,
          },
        ],
        (ms) => {
          $("#v-eta").textContent = `⏳ turno de IA: ${Math.ceil(ms / 1000)} s`;
        }
      );
      const parsed = out
        .split("\n")
        .map((l) => l.replace(/^\s*\d+[.)\-–—]\s*/, "").replace(/^[-*•\s]+/, "").trim())
        .filter(Boolean)
        .slice(0, n);
      if (!parsed.length) throw new Error("La IA no devolvió escenas.");
      $("#v-escenas").value = parsed.join("\n");
      st.scenes = [];
      syncScenes();
      setStatus("#v-status", `✨ Guion listo: ${parsed.length} escenas. Pulsa «Generar imágenes» (o súbelas tú).`, "ok");
      $("#v-eta").textContent = "";
    } catch (e) {
      setStatus("#v-status", "⚠ " + e.message, "err");
      $("#v-eta").textContent = "";
    } finally {
      $("#v-guion").disabled = false;
    }
  }

  /* ---------------- IMÁGENES ---------------- */
  async function genImages() {
    syncScenes();
    if (!st.scenes.length) return toast("No hay escenas: crea un guion o escribe las escenas a mano.", "warn");

    const estilo = $("#v-estilo").value;
    const formato = $("#v-formato").value;
    const [w, h] = FORMAT_SIZE[formato];
    const safe = $("#v-safe").checked;

    $("#v-gen").disabled = true;
    $("#v-guion").disabled = true;
    try {
      let done = 0, failed = 0, firstErr = "";
      for (let i = 0; i < st.scenes.length; i++) {
        const s = st.scenes[i];
        if (s.url) { done++; continue; }
        s.loading = true; s.error = null;
        renderScenes();
        const orient =
          formato === "9:16"
            ? "vertical portrait composition"
            : formato === "1:1"
            ? "square composition"
            : "wide cinematic composition";
        const prompt = `${s.text}, ${estilo}, ${orient}, highly detailed, no text, no watermark`;
        try {
          s.url = await GamerAPI.image(
            prompt,
            { width: w, height: h, seed: randSeed(), safe },
            (ms) => {
              $("#v-eta").textContent = `⏳ turno de imagen ${i + 1}/${st.scenes.length}: ${Math.ceil(ms / 1000)} s`;
            }
          );
          s.img = await loadImage(s.url);
          done++;
        } catch (e) {
          s.error = e.message.length > 48 ? "límite de la IA" : e.message;
          if (!firstErr) firstErr = e.message;
          failed++;
        }
        s.loading = false;
        renderScenes();
        $("#v-eta").textContent = "";
      }
      refreshControls();
      if (done && !failed)
        setStatus("#v-status", `🎬 ${done} imágenes listas. Mira la vista previa o graba el vídeo.`, "ok");
      else if (done && failed)
        setStatus("#v-status", `${done} listas, ${failed} fallidas (${firstErr}). Vuelve a pulsar para reintentar las fallidas.`, "warn");
      else setStatus("#v-status", "⚠ Ninguna imagen pudo generarse: " + firstErr, "err");
    } finally {
      $("#v-gen").disabled = false;
      $("#v-guion").disabled = false;
    }
  }

  function loadImage(url) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error("imagen corrupta"));
      im.src = url;
    });
  }

  /* ---------------- SUBIR IMÁGENES PROPIAS ---------------- */
  async function uploadFiles(files) {
    const arr = Array.from(files).slice(0, 12);
    if (!arr.length) return;
    let added = 0;
    for (const f of arr) {
      const url = URL.createObjectURL(f);
      let img = null;
      try { img = await loadImage(url); } catch (_) { continue; }
      st.scenes.push({ text: f.name.replace(/\.[^.]+$/, ""), url, img, error: null, loading: false });
      added++;
    }
    if (!added) return;
    $("#v-escenas").value = st.scenes.map((s) => s.text).join("\n");
    renderScenes();
    refreshControls();
    setStatus("#v-status", `📁 ${added} imagen(es) tuyas añadidas al vídeo.`, "ok");
  }

  /* ---------------- DIBUJO ---------------- */
  function drawCover(img, progress, sceneIdx, extraZoom) {
    const cw = canvas.width, ch = canvas.height;
    const zoom = (1 + 0.1 * progress) * extraZoom;
    const base = Math.max(cw / img.width, ch / img.height);
    const scale = base * zoom;
    const iw = img.width * scale, ih = img.height * scale;
    const dir = sceneIdx % 2 ? -1 : 1;
    const dx = (cw - iw) / 2 + dir * (progress - 0.5) * (iw - cw) * 0.35;
    const dy = (ch - ih) / 2 + dir * (0.5 - progress) * (ih - ch) * 0.2;
    ctx.drawImage(img, dx, dy, iw, ih);
  }

  function drawFrame(t) {
    const n = st.scenes.length;
    const dur = st.dur;
    const cw = canvas.width, ch = canvas.height;

    ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, "#0a0a14");
    g.addColorStop(1, "#14102a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, ch);

    if (!n) {
      ctx.fillStyle = "#565170";
      ctx.font = `600 ${Math.round(cw * 0.035)}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Genera tus imágenes para ver el vídeo", cw / 2, ch / 2);
      return;
    }

    const idx = Math.min(Math.floor(t / dur), n - 1);
    const localT = t - idx * dur;
    const cropZoom = $("#v-crop").checked ? 1.14 : 1;
    const cur = st.scenes[idx];

    if (cur && cur.img && cur.img.complete) {
      drawCover(cur.img, localT / dur, idx, cropZoom);
    }

    // fundido hacia la siguiente escena
    if (idx < n - 1 && localT > dur - TRANS) {
      const nxt = st.scenes[idx + 1];
      if (nxt && nxt.img && nxt.img.complete) {
        const a = (localT - (dur - TRANS)) / TRANS;
        ctx.globalAlpha = a;
        drawCover(nxt.img, (localT - (dur - TRANS)) / dur, idx + 1, cropZoom);
        ctx.globalAlpha = 1;
      }
    }

    // título
    const title = st.title.trim();
    if (title && t < 2.6) {
      const a = t < 0.5 ? t / 0.5 : t > 1.9 ? Math.max(0, (2.6 - t) / 0.7) : 1;
      ctx.globalAlpha = a;
      const fs = Math.round(cw * 0.055);
      ctx.font = `bold ${fs}px "Chakra Petch", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = Math.max(3, fs * 0.14);
      ctx.strokeStyle = "rgba(0,0,0,.75)";
      ctx.fillStyle = "#fff";
      const y = ch * 0.85;
      ctx.strokeText(title, cw / 2, y, cw * 0.9);
      ctx.fillText(title, cw / 2, y, cw * 0.9);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------------- BUCLE (vista previa / grabación) ---------------- */
  const totalDur = () => Math.max(st.scenes.length, 1) * st.dur;

  function loop(now) {
    const t = (now - st.startT) / 1000;
    const total = totalDur();
    if (st.recording && t >= total) {
      drawFrame(Math.max(0, total - 0.001));
      finishRecording();
      return;
    }
    drawFrame(st.recording ? t : t % total);
    st.raf = requestAnimationFrame(loop);
  }

  function hideOverlay() {
    $("#v-overlay").classList.add("hide");
  }

  function startPreview() {
    if (st.playing) return stopPreview();
    if (!st.scenes.some((s) => s.url)) return toast("Genera imágenes primero.", "warn");
    syncScenes();
    st.title = $("#v-titulo").value;
    st.playing = true;
    $("#v-play").textContent = "⏹ Detener";
    hideOverlay();
    if (st.audioEl) {
      st.audioEl.currentTime = 0;
      st.audioEl.loop = true;
      st.audioEl.play().catch(() => {});
    }
    st.startT = performance.now();
    st.raf = requestAnimationFrame(loop);
  }

  function stopPreview() {
    st.playing = false;
    cancelAnimationFrame(st.raf);
    $("#v-play").textContent = "▶ Vista previa";
    if (st.audioEl && !st.recording) st.audioEl.pause();
  }

  /* ---------------- GRABACIÓN ---------------- */
  function pickMime() {
    if (typeof MediaRecorder === "undefined") return null;
    const cands = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9",
      "video/webm",
      "video/mp4",
    ];
    return cands.find((m) => MediaRecorder.isTypeSupported(m)) || "";
  }

  let rec = null, chunks = [];

  async function record() {
    if (st.recording) return;
    if (!st.scenes.some((s) => s.url)) return toast("Genera imágenes primero.", "warn");
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream)
      return toast("Tu navegador no soporta grabación. Prueba con Chrome, Edge o Firefox.", "warn", 6000);

    stopPreview();
    syncScenes();
    st.title = $("#v-titulo").value;
    hideOverlay();

    const stream = canvas.captureStream(30);
    if (st.audioEl) {
      st.audioEl.currentTime = 0;
      st.audioEl.loop = true;
      try { await st.audioEl.play(); } catch (_) {}
      try {
        const cap = st.audioEl.captureStream ? st.audioEl.captureStream() : null;
        if (cap) cap.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      } catch (_) {}
    }

    const mime = pickMime();
    chunks = [];
    try {
      rec = mime
        ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 })
        : new MediaRecorder(stream);
    } catch (e) {
      st.audioEl && st.audioEl.pause();
      return toast("No se pudo iniciar la grabación: " + e.message, "err");
    }

    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      const type = (rec && rec.mimeType) || "video/webm";
      const blob = new Blob(chunks, { type: type.split(";")[0] });
      const url = URL.createObjectURL(blob);
      addVideo(url, blob.size, type.includes("mp4") ? "mp4" : "webm");
      cleanupRec();
      setStatus("#v-status", `⏺ Vídeo grabado (${(blob.size / 1024 / 1024).toFixed(1)} MB). Está en «Mis vídeos».`, "ok");
    };

    try {
      rec.start(200);
    } catch (e) {
      rec = null;
      st.audioEl && st.audioEl.pause();
      return toast("No se pudo iniciar la grabación: " + e.message, "err");
    }
    st.recording = true;
    refreshControls();
    st.startT = performance.now();
    st.raf = requestAnimationFrame(loop);
    const total = Math.round(totalDur());
    setStatus("#v-status", spinner(`Grabando… 0/${total} s`), "busy");
    const tick = setInterval(() => {
      if (!st.recording) return clearInterval(tick);
      const t = Math.min(Math.round((performance.now() - st.startT) / 1000), total);
      setStatus("#v-status", spinner(`Grabando… ${t}/${total} s`), "busy");
    }, 500);
  }

  function finishRecording() {
    if (rec && rec.state !== "inactive") rec.stop();
    else cleanupRec();
  }

  function cleanupRec() {
    st.recording = false;
    rec = null;
    cancelAnimationFrame(st.raf);
    if (st.audioEl) st.audioEl.pause();
    refreshControls();
  }

  function addVideo(url, size, ext) {
    const list = $("#v-videos");
    const empty = list.querySelector(".empty");
    if (empty) empty.remove();
    const item = document.createElement("div");
    item.className = "video-item";
    const name = `gamer-${Date.now()}.${ext}`;
    item.innerHTML = `
      <video controls src="${url}"></video>
      <div class="vi-info">
        <div class="vi-name">📼 ${name}</div>
        <div class="vi-meta">${(size / 1024 / 1024).toFixed(1)} MB · ${st.scenes.length} escenas · ${st.format}</div>
        <div class="btn-row vi-actions">
          <button class="btn btn-primary" data-act="dl">⬇ Descargar</button>
          <button class="btn btn-ghost" data-act="rm">🗑 Quitar</button>
        </div>
      </div>`;
    item.querySelector('[data-act="dl"]').addEventListener("click", () => download(url, name));
    item.querySelector('[data-act="rm"]').addEventListener("click", () => {
      item.remove();
      URL.revokeObjectURL(url);
      if (!list.querySelector(".video-item"))
        list.innerHTML = `<div class="empty">Todavía no has grabado ningún vídeo.</div>`;
    });
    list.prepend(item);
  }

  /* ---------------- EVENTOS ---------------- */
  function init() {
    $("#v-dur").addEventListener("input", () => {
      st.dur = Number($("#v-dur").value);
      $("#v-dur-val").textContent = st.dur;
      if (st.playing) st.startT = performance.now();
    });
    $("#v-formato").addEventListener("change", () => {
      st.format = $("#v-formato").value;
      const [w, h] = FORMAT_SIZE[st.format];
      canvas.width = w;
      canvas.height = h;
      const wrap = canvas.closest(".canvas-wrap");
      wrap.classList.toggle("vertical", st.format === "9:16");
      wrap.classList.toggle("square", st.format === "1:1");
      drawFrame(0);
    });
    $("#v-escenas").addEventListener("input", () => {
      clearTimeout(st._syncT);
      st._syncT = setTimeout(syncScenes, 400);
    });
    $("#v-guion").addEventListener("click", makeGuion);
    $("#v-gen").addEventListener("click", genImages);
    $("#v-play").addEventListener("click", startPreview);
    $("#v-record").addEventListener("click", record);
    $("#v-upload").addEventListener("change", (e) => {
      uploadFiles(e.target.files);
      e.target.value = "";
    });
    $("#v-audio").addEventListener("change", (e) => {
      const f = e.target.files[0];
      if (st.audioEl) {
        st.audioEl.pause();
        URL.revokeObjectURL(st.audioEl.src);
        st.audioEl = null;
      }
      if (!f) return;
      st.audioEl = new Audio(URL.createObjectURL(f));
      toast(`🎵 Audio «${f.name}» se añadirá al vídeo grabado (y a la vista previa).`);
    });

    drawFrame(0);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
