const exhibitDialog = document.querySelector("#exhibit-view");
const exhibitAdmin = document.querySelector("#exhibit-admin");

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function exhibitImage(src, alt = "") {
  const image = element("img");
  image.src = src;
  image.alt = alt;
  image.loading = "lazy";
  return image;
}

if (exhibitDialog) {
  const grid = document.querySelector("#exhibit-grid");
  const more = document.querySelector("#exhibit-more");
  const message = document.querySelector("#exhibit-view-status");
  let selectedRoom;
  let nextPage;
  let generation = 0;
  let loaded = [];
  let selectedImage = 0;
  const lightbox = document.querySelector("#exhibit-lightbox");
  const previous = document.querySelector("#lightbox-previous");
  const forward = document.querySelector("#lightbox-next");
  let swipeStart = null;

  function showImage(index) {
    selectedImage = index;
    const exhibit = loaded[index];
    const image = document.querySelector("#lightbox-image");
    image.src = exhibit.src;
    image.alt = exhibit.caption;
    document.querySelector("#lightbox-caption").textContent = exhibit.caption;
    const actions = document.querySelector("#lightbox-action");
    actions.replaceChildren();
    if (exhibit.download || exhibit.credit) {
      const link = element(
        "a",
        exhibit.download ? "JPG yuklab olish ↓" : "Rasm manbasi ↗",
        "text-link",
      );
      link.href = exhibit.credit || exhibit.src;
      if (exhibit.download) link.download = "";
      actions.append(link);
    }
    document.querySelector("#lightbox-count").textContent =
      `${index + 1} / ${loaded.length}`;
    previous.disabled = index === 0;
    forward.disabled = index === loaded.length - 1 && nextPage === null;
  }

  async function step(direction) {
    const target = selectedImage + direction;
    if (target < 0) return;
    if (target === loaded.length && nextPage !== null) {
      forward.disabled = true;
      await addExhibits();
    }
    if (!lightbox.open) return;
    if (target < loaded.length) showImage(target);
    else forward.disabled = nextPage === null;
  }

  previous.addEventListener("click", () => step(-1));
  forward.addEventListener("click", () => step(1));
  lightbox.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  });
  lightbox.addEventListener(
    "touchstart",
    (event) => {
      swipeStart =
        event.touches.length === 1 && event.target.id === "lightbox-image"
          ? event.touches[0]
          : null;
    },
    { passive: true },
  );
  lightbox.addEventListener("touchcancel", () => {
    swipeStart = null;
  });
  lightbox.addEventListener(
    "touchend",
    (event) => {
      if (!swipeStart) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - swipeStart.clientX;
      const dy = touch.clientY - swipeStart.clientY;
      swipeStart = null;
      if (
        !event.touches.length &&
        Math.abs(dx) > Math.max(35, Math.abs(dy) * 1.5)
      )
        step(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );

  async function addExhibits() {
    if (more.disabled) return;
    const current = generation;
    more.disabled = true;
    message.textContent = "Rasmlar yuklanmoqda…";
    const query = new URLSearchParams({
      id: selectedRoom.id,
      offset: nextPage,
    });
    try {
      const { images, next } = selectedRoom.gallery
        ? { images: selectedRoom.gallery, next: null }
        : await museumApi("exhibition?" + query);
      if (current !== generation) return;
      const start = loaded.length;
      loaded.push(...images);
      grid.append(
        ...images.map((image, index) => {
          const frame = element("figure", "", "exhibit-frame");
          frame.style.setProperty(
            "--entry-delay",
            Math.min(index, 7) * 42 + "ms",
          );
          const view = element("button", "", "enlarge-exhibit");
          view.type = "button";
          view.setAttribute("aria-label", image.caption + " rasmini ochish");
          view.append(exhibitImage(image.src));
          view.addEventListener("click", () => {
            showImage(start + index);
            lightbox.showModal();
          });
          frame.append(view, element("figcaption", image.caption));
          return frame;
        }),
      );
      nextPage = next;
      more.hidden = next === null;
      message.textContent = grid.children.length
        ? ""
        : "Bu zalga hali rasm joylanmagan.";
    } catch (error) {
      if (current === generation) message.textContent = error.message;
    } finally {
      if (current === generation) more.disabled = false;
    }
  }

  window.openExhibition = (room) => {
    generation += 1;
    selectedRoom = room;
    nextPage = 0;
    loaded = [];
    more.disabled = false;
    grid.replaceChildren();
    grid.dataset.frame = room.frame;
    more.hidden = true;
    document.querySelector("#exhibit-title").textContent = room.title;
    document.querySelector("#exhibit-description").textContent =
      room.description ?? room.note;
    exhibitDialog.showModal();
    return addExhibits();
  };
  more.addEventListener("click", addExhibits);
  exhibitDialog.addEventListener("close", () => {
    generation += 1;
  });
}

if (exhibitAdmin) {
  const base = "admin/exhibits/";
  const select = document.querySelector("#hall-select");
  const form = document.querySelector("#hall-form");
  const tools = document.querySelector("#hall-tools");
  const upload = document.querySelector("#image-upload");
  const publish = document.querySelector("#hall-publish");
  const archive = document.querySelector("#hall-archive");
  const archiveToggle = document.querySelector("#hall-archive-toggle");
  const archiveState = document.querySelector("#archive-state");
  const status = document.querySelector("#exhibit-status");
  const errors = document.querySelector("#exhibit-upload-errors");
  const uploadStatus = document.querySelector("#upload-status");
  const pictures = document.querySelector("#hall-images");
  const more = document.querySelector("#hall-more");
  let rooms = [];
  let active = null;
  let nextPage = null;

  async function busy(action) {
    const controls = exhibitAdmin.querySelectorAll(
      "button,select,input,textarea",
    );
    controls.forEach((control) => {
      control.disabled = true;
    });
    try {
      await action();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      exhibitAdmin
        .querySelectorAll("button,select,input,textarea")
        .forEach((control) => {
          control.disabled = false;
        });
    }
  }

  async function loadRooms(id = "") {
    const result = await museumApi(base + "halls");
    rooms = result.halls;
    select.replaceChildren(
      new Option("Yangi zal yaratish", ""),
      ...rooms.map(
        (room) =>
          new Option(
            room.title +
              (room.removed
                ? " · olib tashlangan"
                : room.builtin
                  ? " · tayyor zal"
                  : ""),
            room.id,
          ),
      ),
    );
    select.value = id;
    await showRoom();
  }

  async function showRoom() {
    active = rooms.find((room) => room.id === select.value);
    form.elements.title.value = active?.title ?? "";
    form.elements.description.value = active?.description ?? "";
    form.elements.frame.value = active?.frame ?? "gold";
    const editable = !active || (!active.builtin && !active.removed);
    form.hidden = !editable;
    tools.hidden = !active || !editable;
    archive.hidden = !active;
    if (active) {
      archiveToggle.textContent = active.removed
        ? "Zalni qaytarish"
        : "Zalni muzeydan olib tashlash";
      archiveState.textContent = active.removed
        ? "Zal muzeyda ko‘rinmaydi. Qaytarilganda avvalgi holati tiklanadi."
        : "";
    }
    document.querySelector("#hall-guide").textContent = active?.builtin
      ? "Bu muzeyning tayyor zali. Uni muzeydan olib tashlash yoki qaytarish mumkin."
      : active?.removed
        ? "Tahrirlash uchun avval zalni qaytar."
        : active
          ? "Bu yerda zalni tahrirlaysan. Pastda rasm qo‘shish va zalni ochish tugmalari bor."
          : "Zal nomini yozib saqla. Keyin rasmlarni yuklab, zalni tashrifchilarga ochasan.";
    pictures.replaceChildren();
    upload.reset();
    uploadStatus.textContent = "";
    errors.replaceChildren();
    errors.hidden = true;
    if (!active || !editable) return;
    document.querySelector("#hall-state").textContent = active.published
      ? "Tasdiqlangan tashrifchilar bu zalni ko‘ra oladi."
      : "Bu zal hozir faqat admin panelida ko‘rinadi.";
    publish.textContent = active.published
      ? "Zalni yashirish"
      : "Zalni tashrifchilarga ochish";
    await loadImages(0);
  }

  async function loadImages(offset) {
    const query = new URLSearchParams({ id: active.id, offset });
    const { images, next } = await museumApi(base + "images?" + query);
    if (!offset) pictures.replaceChildren();
    pictures.append(...images.map(editImage));
    nextPage = next;
    more.hidden = next === null;
  }

  function editImage(image) {
    const card = element("article", "", "exhibit-editor");
    const caption = element("input");
    caption.value = image.caption;
    caption.maxLength = 100;
    caption.setAttribute("aria-label", "Rasm izohi");
    const actions = element("div", "", "exhibit-actions");
    for (const [action, label] of [
      ["caption", "Izohni saqlash"],
      ["cover", "Muqova qilish"],
      ["remove", "O‘chirish"],
    ]) {
      const button = element("button", label, "secondary");
      button.type = "button";
      button.addEventListener("click", () => {
        if (action === "remove" && !confirm("Bu rasmni zaldan o‘chirasizmi?"))
          return;
        busy(async () => {
          await museumApi(base + action, {
            id: image.id,
            caption: caption.value,
          });
          if (action === "remove") await loadImages(0);
          if (action === "cover") await loadImages(0);
          status.textContent =
            action === "remove" ? "Rasm o‘chirildi." : "O‘zgarish saqlandi.";
        });
      });
      actions.append(button);
    }
    card.append(exhibitImage(image.src, image.caption), caption, actions);
    return card;
  }

  async function uploadImage(file) {
    const extensions = /\.(?:jpe?g|png|gif|webp|avif|bmp|ico)$/i;
    let body = file;
    if (
      !extensions.test(file.name) &&
      !/^image\/(?:jpeg|png|gif|webp|avif|bmp|x-icon|vnd\.microsoft\.icon)$/.test(
        file.type,
      )
    ) {
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const scale = Math.min(
          1,
          2400 / Math.max(image.naturalWidth, image.naturalHeight),
        );
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        canvas
          .getContext("2d")
          .drawImage(image, 0, 0, canvas.width, canvas.height);
        body = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/webp", 0.9),
        );
        if (!body) throw Error();
      } catch {
        throw new Error(
          "Bu formatni brauzer ocha olmadi. JPG yoki PNG nusxasini tanla.",
        );
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    const query = new URLSearchParams({
      id: active.id,
      caption: file.name.replace(/\.[^.]+$/, "").slice(0, 100),
    });
    const response = await fetch("/api/museum/" + base + "upload?" + query, {
      method: "POST",
      body,
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw new Error(payload.message || "Rasmni yuklab bo‘lmadi.");
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    if (active) values.id = active.id;
    busy(async () => {
      const result = await museumApi(base + "save", values);
      await loadRooms(result.id);
      status.textContent = values.id
        ? "O‘zgarishlar saqlandi."
        : "Zal yaratildi. Endi pastdagi formadan rasmlar qo‘sh.";
    });
  });
  select.addEventListener("change", () => busy(showRoom));
  archiveToggle.addEventListener("click", () =>
    busy(async () => {
      const { id, removed } = active;
      await museumApi(base + "visibility", { id, removed: !removed });
      await loadRooms(id);
      status.textContent = removed
        ? "Zal qaytarildi."
        : "Zal muzeydan olib tashlandi. Uni istalgan payt qaytarish mumkin.";
    }),
  );
  publish.addEventListener("click", () =>
    busy(async () => {
      await museumApi(base + "publish", {
        id: active.id,
        published: !active.published,
      });
      await loadRooms(active.id);
      status.textContent = active.published
        ? "Zal muzeyda ochildi."
        : "Zal yashirildi.";
    }),
  );
  more.addEventListener("click", () => busy(() => loadImages(nextPage)));
  upload.addEventListener("submit", (event) => {
    event.preventDefault();
    const files = [...upload.elements.images.files];
    busy(async () => {
      let success = 0;
      errors.replaceChildren();
      errors.hidden = true;
      for (const [index, file] of files.entries()) {
        uploadStatus.textContent = `Yuklanmoqda: ${index + 1} / ${files.length} · ${file.name}`;
        try {
          if (file.size > 12 * 1024 * 1024)
            throw new Error("Rasm 12 MB dan katta.");
          await uploadImage(file);
          success += 1;
        } catch (error) {
          errors.append(element("li", file.name + " — " + error.message));
        }
      }
      errors.hidden = !errors.children.length;
      await loadImages(0);
      upload.reset();
      uploadStatus.textContent = `${files.length} ta rasmdan ${success} tasi yuklandi.`;
    });
  });
  busy(loadRooms);
}
