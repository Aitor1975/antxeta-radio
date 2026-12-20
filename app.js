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
const dockTitle = document.querySelector("#dock-title");
const scheduleData = window.ANTXETA_PROGRAMME;
const scheduleDays = document.querySelector("#schedule-days");
const scheduleList = document.querySelector("#schedule-list");
const currentProgramme = document.querySelector("#current-programme");
const currentProgrammeTime = document.querySelector("#current-programme-time");
const nextProgramme = document.querySelector("#next-programme");
const nextProgrammeTime = document.querySelector("#next-programme-time");
const localTime = document.querySelector("#local-time");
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
const municipalitySources = [
  { id: "irun", name: "Irun", url: "https://www.irun.org/es/agenda", host: "irun.org" },
  { id: "hondarribia", name: "Hondarribia", url: "https://www.hondarribia.eus/es/agenda", host: "hondarribia.eus" },
  { id: "hendaia", name: "Hendaia · Hendaye", url: "https://www.hendaye.fr/fr/agenda/", host: "hendaye.fr" },
];
let selectedScheduleDay = getZonedDateParts(new Date()).day;
let lastScheduleDay = selectedScheduleDay;

audio.volume = Number(volume.value);
setPlaying(false);
updateMediaSession("Antxeta Irratia en directo");
loadTelegramPosts();
renderScheduleDays();
updateNowOnAir();
renderSchedule(selectedScheduleDay);
loadMunicipalAgenda();
window.setInterval(updateNowOnAir, 30000);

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
      dockTitle.textContent = title;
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
    dockTitle.textContent = "Antxeta Irratia en directo";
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

function getZonedDateParts(date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: scheduleData.timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const dayIds = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    day: dayIds[values.weekday],
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}

function getMinutesFromTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function renderScheduleDays() {
  const today = getZonedDateParts(new Date()).day;
  scheduleDays.replaceChildren(...scheduleData.days.map((day) => {
    const button = document.createElement("button");
    button.className = "schedule-day";
    button.type = "button";
    button.setAttribute("aria-pressed", String(day.id === selectedScheduleDay));
    button.textContent = day.name;
    if (day.id === today) button.dataset.today = "true";
    button.addEventListener("click", () => {
      selectedScheduleDay = day.id;
      renderScheduleDays();
      renderSchedule(selectedScheduleDay);
    });
    return button;
  }));
}

function updateNowOnAir() {
  const now = new Date();
  const parts = getZonedDateParts(now);
  const minuteNow = parts.hour * 60 + parts.minute;
  const today = scheduleData.days.find((day) => day.id === parts.day);
  if (parts.day !== lastScheduleDay) {
    lastScheduleDay = parts.day;
    selectedScheduleDay = parts.day;
    renderScheduleDays();
    renderSchedule(selectedScheduleDay);
  }
  const todayEvents = today.events
    .map(([time, title], index) => ({ time, title, index, minutes: getMinutesFromTime(time) }))
    .sort((a, b) => a.minutes - b.minutes || a.index - b.index);
  const current = todayEvents.filter((event) => event.minutes <= minuteNow).at(-1);
  const next = todayEvents.find((event) => event.minutes > minuteNow);

  localTime.textContent = new Intl.DateTimeFormat("es-ES", {
    timeZone: scheduleData.timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);

  if (current) {
    currentProgramme.textContent = current.title;
    currentProgrammeTime.textContent = `Desde las ${current.time} · ${today.name}`;
  } else {
    currentProgramme.textContent = "Emisión fuera de la parrilla publicada";
    currentProgrammeTime.textContent = `Hoy, ${today.name}`;
  }

  if (next) {
    nextProgramme.textContent = next.title;
    nextProgrammeTime.textContent = `Hoy · ${next.time}`;
  } else {
    const tomorrow = scheduleData.days[(parts.day + 1) % scheduleData.days.length];
    nextProgramme.textContent = tomorrow.events[0][1];
    nextProgrammeTime.textContent = `${tomorrow.name} · ${tomorrow.events[0][0]}`;
  }

  if (selectedScheduleDay === parts.day) updateScheduleCurrentHighlight(minuteNow);
}

function renderSchedule(dayId) {
  const day = scheduleData.days.find((item) => item.id === dayId);
  const currentDay = getZonedDateParts(new Date());
  const isToday = currentDay.day === dayId;
  const minuteNow = currentDay.hour * 60 + currentDay.minute;
  const entries = day.events.map(([time, title], index) => ({ time, title, index }));

  scheduleList.replaceChildren(...entries.map((entry) => {
    const item = document.createElement("li");
    item.className = "schedule-item";
    item.dataset.start = entry.time;
    const time = document.createElement("time");
    time.textContent = entry.time;
    const name = document.createElement("span");
    name.textContent = entry.title;
    item.append(time, name);

    return item;
  }));
  if (isToday) updateScheduleCurrentHighlight(minuteNow);
}

function updateScheduleCurrentHighlight(minuteNow) {
  const items = Array.from(scheduleList.children);
  let currentItem;
  for (const item of items) {
    item.classList.remove("schedule-item-current");
    item.removeAttribute("aria-current");
    item.querySelector(".schedule-live-badge")?.remove();
    if (getMinutesFromTime(item.dataset.start) <= minuteNow) currentItem = item;
  }
  if (!currentItem) return;
  currentItem.classList.add("schedule-item-current");
  currentItem.setAttribute("aria-current", "time");
  const badge = document.createElement("span");
  badge.className = "schedule-live-badge";
  badge.textContent = "AHORA";
  currentItem.append(badge);
}

async function loadMunicipalAgenda() {
  await Promise.all(municipalitySources.map(loadMunicipalityAgenda));
}

async function loadMunicipalityAgenda(source) {
  const list = document.querySelector(`#agenda-${source.id}`);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`https://r.jina.ai/${source.url}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Official agenda request returned ${response.status}`);
    const markdown = await response.text();
    const items = parseOfficialAgenda(markdown, source).slice(0, 3);

    if (items.length === 0) throw new Error("No agenda entries were found");
    list.replaceChildren(...items.map(({ title, url }) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = title;
      item.append(link);
      return item;
    }));
  } catch (error) {
    const item = document.createElement("li");
    item.className = "municipal-loading";
    item.textContent = "Consulta la agenda en la web municipal.";
    list.replaceChildren(item);
  } finally {
    window.clearTimeout(timeout);
  }
}

function parseOfficialAgenda(markdown, source) {
  const ignoredTitles = new Set([
    "agenda", "inicio", "home", "leer más", "más información", "ver más",
    "accesibilidad", "contacto", "cookies", "política de privacidad",
  ]);
  const candidates = [];
  const links = markdown.matchAll(/\[([^\]]{4,180})\]\((https?:\/\/[^)\s]+)\)/g);

  for (const [, rawTitle, rawUrl] of links) {
    try {
      const url = new URL(rawUrl);
      if (url.hostname !== source.host && url.hostname !== `www.${source.host}`) continue;
      const path = url.pathname.toLocaleLowerCase("es");
      const isAgendaItem = /agenda|event|evento|actualite|actualidad|noticia|news|manifestation/.test(path)
        || (path === new URL(source.url).pathname && url.search.length > 0);
      if (!isAgendaItem) continue;
      const title = getPlainText(rawTitle);
      if (!title || ignoredTitles.has(title.toLocaleLowerCase("es"))) continue;
      if (candidates.some((candidate) => candidate.url === url.href)) continue;
      candidates.push({ title: truncateText(title, 110), url: url.href });
    } catch (error) {
      continue;
    }
  }
  return candidates;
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
