const audio = document.querySelector("#radio");
const player = document.querySelector(".player");
const playButton = document.querySelector("#play-button");
const playHint = document.querySelector("#play-hint");
const status = document.querySelector("#status");
const liveDot = document.querySelector("#live-dot");
const volume = document.querySelector("#volume");
const volumeValue = document.querySelector("#volume-value");
const errorMessage = document.querySelector("#error-message");
const errorText = document.querySelector("#error-text");
const installButton = document.querySelector("#install-button");
const programTitle = document.querySelector("#program-title");
const streamDetails = document.querySelector("#stream-details");
let connectionTimer;
let connectionInterval;
let connectionFailed = false;
let metadataInterval;
let connectionStartedAt;
const connectionTimeoutMs = 60000;
const metadataRefreshMs = 30000;
const metadataUrl = new URL("/status-json.xsl", audio.currentSrc || audio.querySelector("source").src);
const telegramPosts = document.querySelector("#telegram-posts");
const telegramFeedUrl = "https://rsshub.app/telegram/channel/antxetairratia";
const telegramChannelUrl = "https://t.me/antxetairratia";

audio.volume = Number(volume.value);
updateMediaSession("Antxeta Irratia en directo");
loadTelegramPosts();

function setPlaying(isPlaying) {
  player.classList.toggle("playing", isPlaying);
  playButton.setAttribute("aria-label", isPlaying ? "Pausar la emisión" : "Escuchar en directo");
  playHint.textContent = isPlaying ? "Estás escuchando Antxeta" : "Toca para escuchar";
  status.textContent = isPlaying ? "Emitiendo ahora" : "Radio local, en directo";
  liveDot.style.color = isPlaying ? "" : "#767681";
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
  }
}

playButton.addEventListener("click", async () => {
  window.clearTimeout(connectionTimer);
  window.clearInterval(connectionInterval);
  connectionFailed = false;
  errorMessage.hidden = true;
  if (!audio.paused) {
    audio.pause();
    return;
  }

  playHint.textContent = "Conectando…";
  connectionStartedAt = Date.now();
  connectionInterval = window.setInterval(() => {
    const elapsed = Math.floor((Date.now() - connectionStartedAt) / 1000);
    playHint.textContent = `Conectando… ${elapsed} s`;
  }, 1000);
  connectionTimer = window.setTimeout(() => {
    if (player.classList.contains("playing")) return;
    window.clearInterval(connectionInterval);
    connectionFailed = true;
    audio.pause();
    setPlaying(false);
    playHint.textContent = "Toca para volver a intentar";
    errorText.textContent = `La conexión supera ${connectionTimeoutMs / 1000} segundos. Comprueba tu conexión e inténtalo de nuevo, o abre la lista de emisión.`;
    errorMessage.hidden = false;
  }, connectionTimeoutMs);

  try {
    await audio.play();
  } catch (error) {
    window.clearTimeout(connectionTimer);
    window.clearInterval(connectionInterval);
    connectionFailed = true;
    setPlaying(false);
    playHint.textContent = "Toca para volver a intentar";
    errorText.textContent = getPlaybackErrorMessage();
    errorMessage.hidden = false;
  }
});

audio.addEventListener("playing", () => {
  window.clearTimeout(connectionTimer);
  window.clearInterval(connectionInterval);
  errorMessage.hidden = true;
  setPlaying(true);
  status.textContent = "Emitiendo ahora";
  playHint.textContent = "Estás escuchando Antxeta";
  refreshStreamMetadata();
  window.clearInterval(metadataInterval);
  metadataInterval = window.setInterval(refreshStreamMetadata, metadataRefreshMs);
});

audio.addEventListener("pause", () => {
  window.clearInterval(metadataInterval);
  setPlaying(false);
  if (connectionFailed) playHint.textContent = "Toca para volver a intentar";
});

audio.addEventListener("error", () => {
  window.clearTimeout(connectionTimer);
  window.clearInterval(connectionInterval);
  connectionFailed = true;
  setPlaying(false);
  playHint.textContent = "Toca para volver a intentar";
  errorText.textContent = getPlaybackErrorMessage();
  errorMessage.hidden = false;
});

audio.addEventListener("waiting", () => {
  if (player.classList.contains("playing")) {
    status.textContent = "Recuperando la señal…";
  }
});

function getPlaybackErrorMessage() {
  return "No se pudo reproducir el audio. Comprueba tu conexión o abre la lista de emisión para verificar el enlace.";
}

async function refreshStreamMetadata() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(metadataUrl, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Metadata endpoint returned ${response.status}`);

    const payload = await response.json();
    const sources = payload?.icestats?.source;
    const sourceList = Array.isArray(sources) ? sources : sources ? [sources] : [];
    const source = sourceList.find((item) =>
      typeof item.listenurl === "string" && new URL(item.listenurl).pathname.includes("/antxeta1"),
    ) || sourceList[0];

    if (!source) throw new Error("No stream metadata was found");

    const title = typeof source.title === "string" && source.title.trim()
      ? source.title.trim()
      : "Antxeta Irratia en directo";
    programTitle.textContent = title;
    updateMediaSession(title);

    const details = [];
    const bitrate = Number(source.bitrate);
    const listeners = Number(source.listeners);
    if (Number.isFinite(bitrate) && bitrate > 0) details.push(`${bitrate} kbps`);
    if (Number.isFinite(listeners) && listeners >= 0) {
      details.push(`${listeners} oyente${listeners === 1 ? "" : "s"}`);
    }
    streamDetails.textContent = details.length
      ? `En directo · ${details.join(" · ")}`
      : "Emisión en directo · metadatos disponibles";
  } catch (error) {
    programTitle.textContent = "Antxeta Irratia en directo";
    streamDetails.textContent = "Emisión en directo · metadatos de programa no disponibles";
    updateMediaSession("Antxeta Irratia en directo");
  } finally {
    window.clearTimeout(timeout);
  }
}

function updateMediaSession(title) {
  if (!("mediaSession" in navigator) || !("MediaMetadata" in window)) return;

  navigator.mediaSession.metadata = new MediaMetadata({
    title,
    artist: "Antxeta Irratia",
    album: "Radio en directo · 90.5 / 89.7 FM",
    artwork: [{
      src: new URL("./antxeta-logo.jpg", document.baseURI).href,
      sizes: "385x385",
      type: "image/jpeg",
    }],
  });

  for (const [action, handler] of [
    ["play", () => playButton.click()],
    ["pause", () => audio.pause()],
  ]) {
    try {
      navigator.mediaSession.setActionHandler(action, handler);
    } catch (error) {
      console.info(`La acción ${action} no está disponible en este dispositivo.`);
    }
  }
}

async function loadTelegramPosts() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(telegramFeedUrl, {
      headers: { Accept: "application/rss+xml, application/xml, text/xml" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Telegram feed returned ${response.status}`);

    const xmlText = await response.text();
    const feed = new DOMParser().parseFromString(xmlText, "application/xml");
    if (feed.querySelector("parsererror")) throw new Error("Telegram feed is not valid XML");

    const entries = Array.from(feed.querySelectorAll("item, entry")).slice(0, 5);
    if (entries.length === 0) throw new Error("Telegram channel has no public feed entries");

    telegramPosts.replaceChildren(...entries.map(createTelegramPost));
  } catch (error) {
    const message = document.createElement("li");
    message.className = "telegram-state";
    message.textContent = "No se pudieron cargar ahora los titulares. Puedes leer las publicaciones directamente en Telegram.";
    telegramPosts.replaceChildren(message);
  } finally {
    window.clearTimeout(timeout);
  }
}

function createTelegramPost(entry) {
  const fields = Array.from(entry.children);
  const getField = (...names) => fields.find((field) => names.includes(field.localName.toLowerCase()));
  const titleField = getField("title");
  const descriptionField = getField("description", "encoded", "content", "summary");
  const linkField = getField("link");
  const dateField = getField("pubdate", "published", "updated", "date");
  const title = getPlainText(titleField?.textContent || descriptionField?.textContent || "Publicación de Antxeta");
  const description = getPlainText(descriptionField?.textContent || "");
  const postLink = normalizeTelegramLink(linkField?.getAttribute("href") || linkField?.textContent);

  const item = document.createElement("li");
  item.className = "telegram-post";

  const link = document.createElement("a");
  link.href = postLink;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = truncateText(title, 140);
  item.append(link);

  if (description && description !== title) {
    const summary = document.createElement("p");
    summary.textContent = truncateText(description, 240);
    item.append(summary);
  }

  const parsedDate = dateField ? new Date(dateField.textContent.trim()) : null;
  if (parsedDate && Number.isFinite(parsedDate.getTime())) {
    const date = document.createElement("time");
    date.dateTime = parsedDate.toISOString();
    date.textContent = new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(parsedDate);
    item.append(date);
  }

  return item;
}

function getPlainText(value) {
  const documentFragment = new DOMParser().parseFromString(value, "text/html");
  return (documentFragment.body.textContent || "").replace(/\s+/g, " ").trim();
}

function truncateText(value, limit) {
  return value.length > limit ? `${value.slice(0, limit - 1).trimEnd()}…` : value;
}

function normalizeTelegramLink(value) {
  try {
    const url = new URL(value, telegramChannelUrl);
    if (url.protocol === "https:" && ["t.me", "telegram.me"].includes(url.hostname)) return url.href;
  } catch (error) {
    console.info("No se pudo interpretar el enlace de una publicación de Telegram.");
  }
  return telegramChannelUrl;
}

volume.addEventListener("input", () => {
  audio.volume = Number(volume.value);
  volumeValue.textContent = `${Math.round(audio.volume * 100)}%`;
});

let installPrompt;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = undefined;
  installButton.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installPrompt = undefined;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.error("No se pudo registrar el modo sin conexión:", error);
    });
  });
}
