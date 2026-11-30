const voiceHall = document.querySelector("#voice-hall");
const language = document.querySelector("#voice-language");
const category = document.querySelector("#voice-category");
const voiceQuery = document.querySelector("#voice-query");
const tracks = document.querySelector("#voice-tracks");
const results = document.querySelector("#voice-results");
const voiceMore = document.querySelector("#voice-more");
const player = document.querySelector("#voice-player");
const audio = document.querySelector("#voice-audio");
const audioError = document.querySelector("#voice-error");
let catalogue;
let pendingCatalogue;
let displayed = 24;

const simplify = (text) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’ʻʼ']/g, "");
const languagePages = {
  en: "",
  ja: "/Japanese",
  zh: "/Chinese",
  ko: "/Korean",
};

function updateVoiceCategories() {
  const groups = [
    ...new Set(catalogue[language.value].map((track) => track[1])),
  ].sort();
  category.replaceChildren(
    new Option("Barchasi", ""),
    ...groups.map((group) => new Option(group, group)),
  );
}

function playTrack(title, index) {
  const next = new URL(
    "/museum-audio/" + language.value + "/" + index,
    location.origin,
  ).href;
  if (audio.src !== next) audio.src = next;
  else if (audio.error) audio.load();
  document.querySelector("#voice-playing").textContent = title;
  document.querySelector("#voice-source").href =
    "https://genshin-impact.fandom.com/wiki/Hu_Tao/Voice-Overs" +
    languagePages[language.value];
  audioError.hidden = true;
  player.hidden = false;
  audio.play().catch((error) => {
    if (error.name !== "AbortError") audioError.hidden = false;
  });
}

function renderTracks() {
  const query = simplify(voiceQuery.value.trim());
  const found = catalogue[language.value]
    .map(([title, group], index) => [title, group, index])
    .filter(
      ([title, group]) =>
        (!category.value || category.value === group) &&
        simplify(title + " " + group).includes(query),
    );
  tracks.replaceChildren(
    ...found.slice(0, displayed).map(([title, group, index]) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      const marker = document.createElement("span");
      const name = document.createElement("strong");
      const type = document.createElement("small");
      button.type = "button";
      marker.textContent = "▶";
      marker.setAttribute("aria-hidden", "true");
      name.textContent = title;
      type.textContent = group;
      button.append(marker, name, type);
      button.addEventListener("click", () => playTrack(title, index));
      row.append(button);
      return row;
    }),
  );
  voiceMore.hidden = found.length <= displayed;
  results.textContent = found.length
    ? found.length + " ta yozuv"
    : "Mos yozuv topilmadi.";
}

window.openVoiceHall = async () => {
  voiceHall.showModal();
  if (catalogue) return;
  results.textContent = "Ovozlar ro‘yxati yuklanmoqda…";
  try {
    pendingCatalogue ??= fetch("/collection/hu-tao-voices.json").then(
      (response) => {
        if (!response.ok) throw new Error();
        return response.json();
      },
    );
    catalogue = await pendingCatalogue;
    updateVoiceCategories();
    renderTracks();
  } catch {
    pendingCatalogue = null;
    results.textContent =
      "Ovozlar ro‘yxati ochilmadi. Oynani yopib, qayta ochib ko‘r.";
  }
};

language.addEventListener("change", () => {
  if (!catalogue) return;
  audio.pause();
  player.hidden = true;
  displayed = 24;
  updateVoiceCategories();
  renderTracks();
});
for (const control of [category, voiceQuery])
  control.addEventListener("input", () => {
    if (!catalogue) return;
    displayed = 24;
    renderTracks();
  });
voiceMore.addEventListener("click", () => {
  displayed += 24;
  renderTracks();
});
voiceHall.addEventListener("close", () => audio.pause());
audio.addEventListener("error", () => {
  audioError.hidden = false;
});
