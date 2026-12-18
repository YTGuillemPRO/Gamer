/* ============================================================
   CHAT con IA — historial simple sobre el endpoint de texto
   ============================================================ */
(() => {
  const { $, esc } = window.GamerApp;

  const history = []; // [{role, content}]
  const SYS =
    "Eres GamerBot, el asistente amable de la web Gamer. Respondes en español, de forma breve y con energía gamer. " +
    "Ayudas con ideas de juegos, guiones de vídeo, prompts para IA y dudas generales. Evitas política y contenido adulto.";

  function bubble(role, text) {
    const div = document.createElement("div");
    div.className = "msg " + role;
    div.innerHTML = `<div class="bubble">${esc(text)}</div>`;
    $("#c-msgs").appendChild(div);
    $("#c-msgs").scrollTop = $("#c-msgs").scrollHeight;
    return div;
  }

  async function send() {
    const input = $("#c-input");
    const text = input.value.trim();
    if (!text || $("#c-send").disabled) return;
    input.value = "";
    input.style.height = "auto";
    bubble("user", text);
    history.push({ role: "user", content: text });

    $("#c-send").disabled = true;
    const typing = bubble("ia", "⏳ pensando…");
    typing.classList.add("typing");
    const setWait = (ms) => {
      typing.querySelector(".bubble").textContent = `⏳ turno de IA: ${Math.ceil(ms / 1000)} s`;
    };

    try {
      // límite de prompt de la API (~16.000 chars): recortamos historial
      const trimmed = history.slice(-10).map((m) => ({
        role: m.role,
        content: m.content.length > 500 ? m.content.slice(0, 500) + "…" : m.content,
      }));
      const reply = await GamerAPI.text([{ role: "system", content: SYS }, ...trimmed], setWait);
      typing.remove();
      history.push({ role: "assistant", content: reply });
      bubble("ia", reply);
    } catch (e) {
      typing.remove();
      bubble("ia", "⚠ " + e.message);
      history.pop(); // el intento fallido no ensucia el historial
    } finally {
      $("#c-send").disabled = false;
      input.focus();
    }
  }

  function init() {
    $("#c-send").addEventListener("click", send);
    $("#c-clear").addEventListener("click", () => {
      history.length = 0;
      $("#c-msgs").innerHTML = `<div class="msg ia"><div class="bubble">Conversación vaciada. ¡Pregunta lo que quieras! 🎮</div></div>`;
    });
    $("#c-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });
    $("#c-input").addEventListener("input", function () {
      this.style.height = "auto";
      this.style.height = Math.min(120, this.scrollHeight) + "px";
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
