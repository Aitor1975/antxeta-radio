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
let connectionTimer;
let connectionFailed = false;

audio.volume = Number(volume.value);

function setPlaying(isPlaying) {
  player.classList.toggle("playing", isPlaying);
  playButton.setAttribute("aria-label", isPlaying ? "Pausar la emisión" : "Escuchar en directo");
  playHint.textContent = isPlaying ? "Estás escuchando Antxeta" : "Toca para escuchar";
  status.textContent = isPlaying ? "Emitiendo ahora" : "Radio local, en directo";
  liveDot.style.color = isPlaying ? "" : "#767681";
}

playButton.addEventListener("click", async () => {
  window.clearTimeout(connectionTimer);
  connectionFailed = false;
  errorMessage.hidden = true;
  if (!audio.paused) {
    audio.pause();
    return;
  }

  playHint.textContent = "Conectando…";
  connectionTimer = window.setTimeout(() => {
    if (player.classList.contains("playing")) return;
    connectionFailed = true;
    audio.pause();
    setPlaying(false);
    playHint.textContent = "Toca para volver a intentar";
    errorText.textContent = getPlaybackErrorMessage();
    errorMessage.hidden = false;
  }, 15000);

  try {
    await audio.play();
  } catch (error) {
    window.clearTimeout(connectionTimer);
    connectionFailed = true;
    setPlaying(false);
    playHint.textContent = "Toca para volver a intentar";
    errorText.textContent = getPlaybackErrorMessage();
    errorMessage.hidden = false;
  }
});

audio.addEventListener("playing", () => {
  window.clearTimeout(connectionTimer);
  errorMessage.hidden = true;
  setPlaying(true);
});

audio.addEventListener("pause", () => {
  setPlaying(false);
  if (connectionFailed) playHint.textContent = "Toca para volver a intentar";
});

audio.addEventListener("error", () => {
  window.clearTimeout(connectionTimer);
  connectionFailed = true;
  setPlaying(false);
  playHint.textContent = "Toca para volver a intentar";
  errorText.textContent = getPlaybackErrorMessage();
  errorMessage.hidden = false;
});

function getPlaybackErrorMessage() {
  if (location.protocol === "https:") {
    return "La app se carga por HTTPS, pero la señal usa HTTP. El navegador puede bloquearla dentro de la página. Para escuchar aquí, Antxeta necesita ofrecer la señal por HTTPS o autorizar un proxy HTTPS; mientras tanto, prueba abrirla directamente.";
  }
  return "No se pudo reproducir la emisión. Comprueba tu conexión o prueba abrirla directamente.";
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
