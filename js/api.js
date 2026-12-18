/* ============================================================
   GAMER.ia — capa de API (Pollinations) con cola de límites
   Plan gratuito: ~1 imagen / 45 s y ~100 textos / día por IP.
   Opcional: clave sk_ de enter.pollinations.ai (más rápido).
   ============================================================ */
window.GamerAPI = (() => {
  const KEY_STORAGE = "gamer_pollinations_key";
  const GAP_FREE = 45_000;   // intervalo mínimo entre peticiones gratuitas
  const GAP_KEY = 1_500;     // con clave, solo un pequeño respiro
  const MAX_WAIT = 130_000;  // si toca esperar más → cuota diaria agotada

  let key = "";
  try { key = localStorage.getItem(KEY_STORAGE) || ""; } catch (_) {}

  const hasKey = () => /^sk_/.test(key);
  const getMode = () => (hasKey() ? "key" : "free");

  function setKey(k) {
    key = (k || "").trim();
    try {
      if (key) localStorage.setItem(KEY_STORAGE, key);
      else localStorage.removeItem(KEY_STORAGE);
    } catch (_) {}
    // cambiar de modo reinicia la espera pendiente (p. ej. tras una cuota diaria)
    if (queueText) queueText.reset();
    if (queueImage) queueImage.reset();
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function parseRetryAfter(header) {
    if (!header) return null;
    const secs = Number(header);
    if (Number.isFinite(secs)) return Math.max(0, secs * 1000);
    const when = Date.parse(header);
    if (!Number.isNaN(when)) return Math.max(0, when - Date.now());
    return null;
  }

  /* Cuenta atrás visible mientras la cola espera el turno */
  async function tickWait(ms, onWait) {
    let left = ms;
    while (left > 0) {
      if (onWait) onWait(left);
      const step = Math.min(left, 500);
      await sleep(step);
      left -= step;
    }
    if (onWait) onWait(0);
  }

  /* Cola serializada con hueco mínimo entre arranques + reintentos en 402/429 */
  function makeQueue(gap) {
    let chain = Promise.resolve();
    let nextAt = 0;
    function schedule(task, onWait) {
      const run = async () => {
        let attempt = 0;
        for (;;) {
          const wait = nextAt - Date.now();
          if (wait > 0) {
            if (wait > MAX_WAIT) {
              const mins = Math.max(1, Math.round(wait / 60000));
              throw new Error(
                wait >= 3_600_000
                  ? "Cuota diaria del plan gratuito agotada. Vuelve mañana (00:00 UTC) o añade una clave gratis en ⚙️."
                  : `Límite gratuito: la IA pide esperar ~${mins} min antes de la siguiente petición.`
              );
            }
            await tickWait(wait, onWait);
          }
          nextAt = Date.now() + gap(); // reserva el hueco antes de disparar
          attempt++;
          try {
            return await task();
          } catch (e) {
            if (e && e.retryAfter != null && attempt < 4) {
              nextAt = Date.now() + e.retryAfter;
              continue;
            }
            throw e;
          }
        }
      };
      const p = chain.then(run, run);
      chain = p.then(() => {}, () => {});
      return p;
    }
    schedule.reset = () => {
      nextAt = 0;
    };
    return schedule;
  }

  let queueText = null;
  let queueImage = null;

  const gapFree = () => (hasKey() ? GAP_KEY : GAP_FREE);
  queueText = makeQueue(gapFree);
  queueImage = makeQueue(gapFree);

  async function errFromResponse(res, fallback) {
    let msg = "";
    try {
      const body = await res.text();
      try {
        const j = JSON.parse(body);
        msg = (j.error && (j.error.message || j.error)) || j.message || j.error || "";
        if (typeof msg === "object") msg = JSON.stringify(msg);
      } catch (_) {
        // a veces devuelven una tarjeta HTML de error
        const plain = body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        msg = plain.slice(0, 240);
      }
    } catch (_) {}
    return (msg || fallback).toString().trim();
  }

  function withRetryInfo(err, res) {
    const ra = parseRetryAfter(res.headers.get("Retry-After"));
    if ((res.status === 402 || res.status === 429) && ra != null) err.retryAfter = ra;
    else if (res.status === 402 || res.status === 429) err.retryAfter = GAP_FREE;
    return err;
  }

  /* ---------------- TEXTO ---------------- */
  function flatten(messages) {
    // usado como fallback por GET: la URL tiene límite (~16.000 chars)
    return messages
      .map((m) => {
        const who =
          m.role === "system" ? "Instrucciones" : m.role === "user" ? "Usuario" : "Asistente";
        const body =
          m.content.length > 500 ? m.content.slice(0, 500) + "…" : m.content;
        return `${who}: ${body}`;
      })
      .join("\n");
  }

  async function textGetFallback(messages) {
    const q = flatten(messages).slice(0, 15000);
    let res;
    try {
      res = await fetch("https://text.pollinations.ai/" + encodeURIComponent(q));
    } catch (_) {
      throw new Error("No se pudo contactar con la IA de texto. Revisa tu conexión.");
    }
    if (!res.ok) {
      const msg = await errFromResponse(res, `El servidor de IA respondió ${res.status}.`);
      const err = new Error(
        res.status === 402 || res.status === 429 ? "Límite gratuito de texto alcanzado: " + msg : msg
      );
      throw withRetryInfo(err, res);
    }
    const txt = (await res.text()).trim();
    if (!txt) throw new Error("La IA devolvió una respuesta vacía.");
    return txt;
  }

  async function textClassic(messages) {
    // 1) POST /openai (OpenAI-compatible) — preferido
    let res = null;
    try {
      res = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai", messages }),
      });
    } catch (_) {
      // red caída O CORS/preflight bloqueado → fallback GET (petición simple)
      return textGetFallback(messages);
    }

    if (!res.ok) {
      // 400 = cuerpo no aceptado (p. ej. el modelo) → probamos por GET
      if (res.status === 400) return textGetFallback(messages);
      const msg = await errFromResponse(res, `El servidor de IA respondió ${res.status}.`);
      const err = new Error(
        res.status === 402 || res.status === 429
          ? "Límite gratuito de texto alcanzado: " + msg
          : msg
      );
      throw withRetryInfo(err, res);
    }

    let data;
    try {
      data = await res.json();
    } catch (_) {
      return textGetFallback(messages);
    }
    const content =
      data && data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : null;
    if (!content) throw new Error("La IA devolvió una respuesta vacía.");
    return content;
  }

  async function textWithKey(messages) {
    let res;
    try {
      res = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify({ model: "openai/gpt-5.4-nano", messages }),
      });
    } catch (_) {
      throw new Error("No se pudo contactar con la API con clave. Revisa tu conexión.");
    }
    if (!res.ok) {
      const msg = await errFromResponse(res, `La API con clave respondió ${res.status}.`);
      const err = new Error(msg);
      err.badKey = res.status === 401 || res.status === 403;
      throw err;
    }
    const data = await res.json();
    const content =
      data && data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content
        : null;
    if (!content) throw new Error("La IA devolvió una respuesta vacía.");
    return content;
  }

  /**
   * msgs: [{role, content}] — devuelve el texto de la respuesta.
   * onWait(ms) se llama durante las esperas de la cola.
   */
  function text(messages, onWait) {
    return queueText(async () => {
      if (hasKey()) {
        try {
          return await textWithKey(messages);
        } catch (e) {
          if (!e.badKey) throw e;
          window.GamerApp?.toast?.("La clave no vale para texto; usando el plan gratuito.", "warn");
        }
      }
      return textClassic(messages);
    }, onWait);
  }

  /* ---------------- IMÁGENES ---------------- */
  async function imageClassic(prompt, { width, height, seed, safe }) {
    const url =
      "https://image.pollinations.ai/prompt/" +
      encodeURIComponent(prompt) +
      `?width=${width}&height=${height}&seed=${seed}` +
      (safe ? "&safe=true" : "") +
      "&nologo=true";
    let res;
    try {
      res = await fetch(url);
    } catch (_) {
      throw new Error("No se pudo contactar con la IA de imágenes. Revisa tu conexión.");
    }
    if (!res.ok) {
      const msg = await errFromResponse(res, `El servidor de imágenes respondió ${res.status}.`);
      const err = new Error(
        res.status === 402 || res.status === 429 ? "Límite gratuito de imágenes: " + msg : msg
      );
      throw withRetryInfo(err, res);
    }
    const ct = res.headers.get("content-type") || "";
    if (!ct.startsWith("image/")) {
      throw new Error("El servidor devolvió algo raro en lugar de una imagen.");
    }
    return URL.createObjectURL(await res.blob());
  }

  async function imageWithKey(prompt, { width, height, seed, safe }) {
    const url =
      "https://gen.pollinations.ai/image/" +
      encodeURIComponent(prompt) +
      `?model=black-forest-labs/flux.1-schnell&width=${width}&height=${height}&seed=${seed}` +
      (safe ? "&safe=true" : "");
    let res;
    try {
      res = await fetch(url, { headers: { Authorization: "Bearer " + key } });
    } catch (_) {
      throw new Error("No se pudo contactar con la API con clave. Revisa tu conexión.");
    }
    if (!res.ok) {
      const msg = await errFromResponse(res, `La API con clave respondió ${res.status}.`);
      const err = new Error(msg);
      err.badKey = res.status === 401 || res.status === 403;
      throw err;
    }
    const ct = res.headers.get("content-type") || "";
    if (!ct.startsWith("image/")) throw new Error("La API con clave no devolvió una imagen.");
    return URL.createObjectURL(await res.blob());
  }

  /** Genera una imagen y devuelve una URL de blob lista para <img> y canvas. */
  function image(prompt, opts, onWait) {
    return queueImage(async () => {
      if (hasKey()) {
        try {
          return await imageWithKey(prompt, opts);
        } catch (e) {
          if (!e.badKey) throw e;
          window.GamerApp?.toast?.("La clave no vale para imágenes; usando el plan gratuito.", "warn");
        }
      }
      return imageClassic(prompt, opts);
    }, onWait);
  }

  return { text, image, hasKey, getMode, setKey };
})();
