const voiceStatus = document.querySelector("#voice-status");
const voiceLines = [...document.querySelectorAll(".voice-line")];

voiceLines.forEach((line) => {
  const button = line.querySelector("button");
  const icon = button.querySelector("span");
  const audio = line.querySelector("audio");
  const title = button.dataset.voice;
  function showPlaying(playing) {
    line.classList.toggle("is-playing", playing);
    button.setAttribute(
      "aria-label",
      `${title} parchasini ${playing ? "pauza qilish" : "tinglash"}`,
    );
    icon.textContent = playing ? "Ⅱ" : "▶";
  }
  button.addEventListener("click", () => {
    voiceStatus.hidden = true;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    voiceLines.forEach((other) => {
      if (other !== line) other.querySelector("audio").pause();
    });
    audio.play().catch((error) => {
      if (error.name === "AbortError") return;
      voiceStatus.textContent =
        "Ovoz ochilmadi. Yana bir marta urinib ko‘ring.";
      voiceStatus.hidden = false;
    });
  });
  audio.addEventListener("play", () => showPlaying(true));
  audio.addEventListener("pause", () => showPlaying(false));
  audio.addEventListener("ended", () => showPlaying(false));
});

const wallpaperPreview = document.querySelector("#wallpaper-preview");
const wallpaperImage = document.querySelector("#wallpaper-image");
const wallpaperDownload = document.querySelector("#wallpaper-download");
const wallpaperLock = document.querySelector("#wallpaper-lock");
const wallpaperClock = document.querySelector("#wallpaper-clock");
function setWallpaperLock(enabled) {
  wallpaperLock.setAttribute("aria-pressed", String(enabled));
  wallpaperPreview.classList.toggle("is-lock-preview", enabled);
  wallpaperLock.textContent = enabled
    ? "Oddiy rasmni ko‘rish"
    : "Qulf ekranida ko‘rish";
  if (!enabled) return;
  const now = new Date();
  wallpaperClock.querySelector("strong").textContent = new Intl.DateTimeFormat(
    "uz-UZ",
    {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    },
  ).format(now);
  wallpaperClock.querySelector("small").textContent = new Intl.DateTimeFormat(
    "uz-UZ",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
    },
  ).format(now);
}
wallpaperLock.addEventListener("click", () => {
  setWallpaperLock(wallpaperLock.getAttribute("aria-pressed") !== "true");
});
document.querySelectorAll("[data-wallpaper]").forEach((button) => {
  button.addEventListener("click", () => {
    const title = button.querySelector("span").textContent;
    const path = `media/${button.dataset.wallpaper}.jpg`;
    wallpaperImage.src = path;
    wallpaperImage.alt = title;
    document.querySelector("#wallpaper-title").textContent = title;
    wallpaperDownload.href = path;
    wallpaperDownload.download = `${button.dataset.wallpaper}.jpg`;
    setWallpaperLock(false);
    wallpaperPreview.showModal();
  });
});
