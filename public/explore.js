function choices(attribute, change) {
  const buttons = document.querySelectorAll(`[data-${attribute}]`);
  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      buttons.forEach((item) =>
        item.setAttribute("aria-pressed", item === button),
      );
      change(button.dataset[attribute]);
    }),
  );
}

const pictures = [
  {
    title: "Hu Tao va uning sharpasi",
    image: "hutao.webp",
    type: "character",
    credit: "© HoYoverse · rasm manbasi",
    url: "https://www.animecharactersdatabase.com/characters.php?id=108257",
  },
  {
    title: "Cherries Snow",
    image: "cherries.webp",
    type: "character",
    credit: "© HoYoverse · rasm manbasi",
    url: "https://genshin-info.ru/wiki/personazhi/kostyumy/vishni-pod-snegom/",
  },
  {
    title: "Liyue chiroqlar bayrami",
    image: "liyue.webp",
    type: "liyue",
    credit: "© HoYoverse / PlayStation Blog",
    url: "https://blog.playstation.com/2021/01/22/genshin-impact-version-1-3-releases-february-3-celebrate-the-new-year-in-teyvat/",
  },
  {
    title: "Olovli kapalaklar",
    image: "fan.webp",
    type: "fan",
    credit: "Fan-art · takeno omoti",
    url: "https://wall.alphacoders.com/big.php?i=1306071",
  },
  {
    title: "Cherries Snow · portret",
    image: "media/cherries-portret.webp",
    type: "character",
    credit: "© HoYoverse · telefon foni",
    url: "https://www.youtube.com/watch?v=C5SHoixaJ80",
  },
  {
    title: "Liyue bandargohi",
    image: "media/liyue-bandargohi.webp",
    type: "liyue",
    credit: "© HoYoverse / PlayStation Blog",
    url: "https://blog.playstation.com/2021/01/22/genshin-impact-version-1-3-releases-february-3-celebrate-the-new-year-in-teyvat/",
  },
  {
    title: "Fragrance in Thaw",
    image: "media/videos/2dcaQiLBqEo.jpg",
    type: "character",
    credit: "© HoYoverse · rasmiy video muqovasi",
    url: "https://www.youtube.com/watch?v=2dcaQiLBqEo",
  },
  {
    title: "Yangi libos namoyishi",
    image: "media/videos/C5SHoixaJ80.jpg",
    type: "character",
    credit: "© HoYoverse · rasmiy video muqovasi",
    url: "https://www.youtube.com/watch?v=C5SHoixaJ80",
  },
];
const chapters = [
  [
    "Wangshengning 77-rahbari",
    "Hu Tao Liyuedagi Wangsheng dafn marosimlari uyini boshqaradi. U marosimlarni sinchiklab o‘tkazadi va tiriklar bilan ruhlar olami o‘rtasidagi muvozanatni saqlashga intiladi.",
    2,
  ],
  [
    "Liyue ko‘chalaridagi she’rlar",
    "Hu Tao she’r yozishni va hazillashishni yaxshi ko‘radi. Uning she’rlari Liyue aholisi orasida og‘izdan og‘izga tarqalgan.",
    0,
  ],
  [
    "Hamkasb va do‘stlar",
    "Zhongli Wangshengning maslahatchisi. Liyuedagi do‘stlari orasida oshpaz Xiangling ham bor. Hu Taoning Cherries Snow libosi Xianglingning sovg‘asi.",
    1,
  ],
];
const chapterImage = document.querySelector("#chapter-image");
const chapterCredit = document.querySelector("#chapter-credit");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

choices("chapter", (index) => {
  const [title, copy, art] = chapters[index];
  const picture = pictures[art];
  document.querySelector("#chapter-title").textContent = title;
  document.querySelector("#chapter-text").textContent = copy;
  if (chapterImage.getAttribute("src") !== picture.image) {
    chapterImage.src = picture.image;
    chapterImage.alt = picture.title;
    chapterCredit.textContent = picture.credit;
    chapterCredit.href = picture.url;
    if (!reduceMotion.matches) {
      chapterImage.getAnimations().forEach((animation) => animation.cancel());
      chapterImage.animate([{ opacity: 0.55 }, { opacity: 1 }], {
        duration: 260,
        easing: "ease-out",
      });
    }
  }
});

const galleryDialog = document.querySelector("#gallery");
const galleryImage = document.querySelector("#gallery-image");
const galleryCredit = document.querySelector("#gallery-credit");
const galleryCount = document.querySelector("#gallery-count");
const galleryPosition = document.querySelector("#gallery-position");
let filtered = pictures;
let activePicture = 0;
function showPicture(index, direction = 0) {
  activePicture = (index + filtered.length) % filtered.length;
  const current = filtered[activePicture];
  galleryImage.src = current.image;
  galleryImage.alt = current.title;
  document.querySelector("#gallery-title").textContent = current.title;
  galleryPosition.textContent = `${activePicture + 1} / ${filtered.length}`;
  if (!reduceMotion.matches) {
    galleryImage.getAnimations().forEach((animation) => animation.cancel());
    galleryImage.animate(
      [
        { opacity: 0.35, transform: `translateX(${direction * 24}px)` },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 280, easing: "ease-out" },
    );
  }
  galleryCredit.href = current.url;
  galleryCredit.textContent = current.credit;
  galleryDialog.classList.toggle("can-swipe", filtered.length > 1);
  document.querySelector("#previous-art").disabled = filtered.length < 2;
  document.querySelector("#next-art").disabled = filtered.length < 2;
}
function renderGallery(filter) {
  filtered = pictures.filter(
    (picture) => filter === "all" || picture.type === filter,
  );
  const cards = filtered.map((picture, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.classList.toggle(
      "gallery-feature",
      index === 0 && filtered.length > 2,
    );
    button.dataset.artType = picture.type;
    const image = document.createElement("img");
    image.src = picture.image;
    image.alt = "";
    image.loading = "lazy";
    const title = document.createElement("strong");
    title.textContent = picture.title;
    const credit = document.createElement("small");
    credit.textContent = picture.credit;
    const frame = document.createElement("span");
    frame.className = "gallery-art";
    frame.append(image);
    const caption = document.createElement("span");
    caption.className = "gallery-caption";
    caption.append(title, credit);
    button.append(frame, caption);
    button.addEventListener("click", () => {
      showPicture(index);
      galleryDialog.showModal();
    });
    return button;
  });
  galleryCount.textContent = `${filtered.length} ta rasm`;
  document.querySelector("#gallery-items").replaceChildren(...cards);
  if (!reduceMotion.matches) {
    cards.forEach((card, index) => {
      card.animate(
        [
          { opacity: 0.45, translate: "0 9px" },
          { opacity: 1, translate: "0 0" },
        ],
        {
          duration: 330,
          delay: Math.min(index, 5) * 35,
          easing: "ease-out",
          fill: "backwards",
        },
      );
    });
  }
}
document
  .querySelector("[data-gallery-cover]")
  .addEventListener("click", (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    const cover = event.currentTarget.getAttribute("href");
    let index = filtered.findIndex((picture) => picture.image === cover);
    if (index === -1) {
      document.querySelector('[data-filter="all"]').click();
      index = filtered.findIndex((picture) => picture.image === cover);
    }
    showPicture(index);
    galleryDialog.showModal();
  });

choices("filter", renderGallery);
renderGallery("all");
function stepPicture(direction) {
  if (filtered.length > 1) showPicture(activePicture + direction, direction);
}

document.querySelector("#previous-art").onclick = () => stepPicture(-1);
document.querySelector("#next-art").onclick = () => stepPicture(1);
galleryDialog.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    stepPicture(event.key === "ArrowLeft" ? -1 : 1);
  }
});
const fullscreen = document.querySelector("#fullscreen-art");
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await galleryDialog.requestFullscreen();
  } catch {
    fullscreen.textContent = "To‘liq ekran ochilmadi";
  }
};
document.addEventListener("fullscreenchange", () => {
  fullscreen.textContent = document.fullscreenElement
    ? "To‘liq ekrandan chiqish"
    : "To‘liq ekran";
});
galleryDialog.addEventListener("close", () => {
  if (document.fullscreenElement === galleryDialog)
    document.exitFullscreen().catch(() => {});
});

let swipeStart = null;
galleryImage.addEventListener(
  "touchstart",
  (event) => {
    swipeStart = event.touches.length === 1 ? event.touches[0] : null;
  },
  { passive: true },
);
galleryImage.addEventListener("touchcancel", () => {
  swipeStart = null;
});
galleryImage.addEventListener(
  "touchend",
  (event) => {
    if (!swipeStart || event.touches.length) {
      swipeStart = null;
      return;
    }
    const touch = event.changedTouches[0];
    const horizontal = touch.clientX - swipeStart.clientX;
    const vertical = touch.clientY - swipeStart.clientY;
    swipeStart = null;
    if (
      filtered.length > 1 &&
      Math.abs(horizontal) > Math.max(38, Math.abs(vertical) * 1.5)
    ) {
      stepPicture(horizontal < 0 ? 1 : -1);
    }
  },
  { passive: true },
);
