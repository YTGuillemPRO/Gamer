# 🎮 GAMER.ia — crea vídeos, juegos y más con las mejores IAs gratis

Estudio web **100% gratis y sin registro** para crear con IA directamente en el navegador:

| Sección | Qué hace |
| --- | --- |
| 🎬 **Estudio de vídeo** | La IA escribe el guion, dibuja cada escena (Pollinations) y tú exportas un **vídeo WebM real** grabado en tu navegador (canvas + MediaRecorder). Ken Burns, fundidos, título, música propia opcional y subida de tus imágenes. |
| 🎮 **Generador de juegos** | Describe un juego y la IA devuelve un **archivo HTML completo**: se juega aquí mismo (iframe con sandbox) y se descarga/comparte. Incluye dos demos sin IA (serpiente y pong). |
| 🖼️ **Imágenes** | Genera imágenes con estilo, formato y semilla; galería con descarga. |
| 💬 **Chat** | Chat con IA sin registro (~100 mensajes/día por IP en plan gratuito). |
| 📚 **Directorio** | Las mejores IAs gratuitas de 2026 (vídeo, juegos, imágenes, música, texto) con sus **límites reales verificados en diciembre de 2026**. |

## Cómo funciona (y sus límites)

- Todo usa la **API gratuita de [Pollinations](https://pollinations.ai)**: sin claves, sin backend, sin datos subidos.
- El plan gratuito espacia las peticiones (**~1 imagen cada 45 s** y **~100 textos al día** por IP). La web las **encola sola**, muestra cuenta atrás y reintenta ante un `402` usando la cabecera `Retry-After`.
- Los vídeos se generan **enteramente en tu navegador** (el canvas se graba con `MediaRecorder`): no hay servidor de vídeo ni límite de duración impuesto por nosotros. El límite real es la cola de imágenes de la IA.
- **Opcional:** en ⚙️ Ajustes puedes pegar una clave gratis de [enter.pollinations.ai/keys](https://enter.pollinations.ai/keys) para saltarte las esperas. Se guarda solo en `localStorage`.

## Arrancar en local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

No hay build ni dependencias: HTML + CSS + JS puro.

## Estructura

```
index.html          — toda la interfaz (SPA con secciones)
css/styles.css      — tema oscuro neón, responsive
js/api.js           — cola + reintentos de la API (texto e imágenes)
js/app.js           — navegación, toasts, ajustes de clave
js/video.js         — guion → imágenes → canvas → MediaRecorder
js/games.js         — generación de juegos + demos + descarga
js/images.js        — generador de imágenes con galería
js/chat.js          — chat con IA
js/directory.js     — datos curados del directorio + filtro
games/*.html        — demos incluidas (serpiente, pong)
```

## Notas

- Grabar vídeo funciona en **Chrome, Edge y Firefox** (requiere `MediaRecorder` + `canvas.captureStream`).
- Los planes gratuitos de terceros del directorio cambian a menudo: comprueba siempre en la web oficial.
- Proyecto sin afiliación con Pollinations ni con las herramientas listadas.
