async function museumApi(path, data) {
  const options = data
    ? {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      }
    : {};
  const response = await fetch(`/api/museum/${path}`, options);
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error("Kirishni tekshirib bo‘lmadi. Sahifani yangilab ko‘ring.");
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.message || "So‘rov bajarilmadi.");
  return payload;
}

const messages = {
  new: "Isming va muzey kodini yozib so‘rov yubor. Administrator so‘rovingni ko‘rib chiqadi.",
  pending:
    "So‘rov yuborildi. Administrator tasdiqlagach, zallar shu brauzerda ochiladi.",
  denied:
    "So‘rov rad etildi. Yangi kod olgan bo‘lsang, qayta so‘rov yuborishing mumkin.",
  revoked: "Muzeyga kirish yopildi. Administrator bilan bog‘lan.",
};

const gate = document.querySelector("#museum-gate");
const admin = document.querySelector("#admin-code");

if (gate) {
  const gateState = document.querySelector("#gate-state");
  const requestForm = document.querySelector("#museum-request");
  const roomSection = document.querySelector("#museum-rooms");
  const roomList = document.querySelector("#room-list");
  const viewer = document.querySelector("#room-view");
  const videos = document.querySelector("#museum-videos");
  const search = document.querySelector("#room-search");
  const searchStatus = document.querySelector("#room-search-status");
  const refreshStatus = document.querySelector("#refresh-museum-status");
  let rooms = [];
  let statusTimer;

  const searchText = (value) =>
    value
      .toLocaleLowerCase("uz")
      .normalize("NFKC")
      .replace(/[‘’ʻʼ']/g, "");
  function renderRooms() {
    const query = searchText(search.value.trim());
    const visible = rooms.filter((room) =>
      searchText(room.title + " " + (room.note ?? "")).includes(query),
    );
    roomList.replaceChildren(
      ...visible.map((room) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "museum-room-card";
        if (room.audio) button.classList.add("voice-room-card");
        const image = document.createElement("img");
        if (room.image) {
          image.src = room.image;
          image.alt = "";
          image.loading = "lazy";
          button.append(image);
        }
        const label = document.createElement("strong");
        label.textContent = room.title;
        button.append(label);
        if (room.managed || room.gallery) {
          const count = document.createElement("small");
          count.textContent =
            (room.image_count ?? room.gallery.length) + " ta eksponat";
          button.append(count);
        }
        const arrow = document.createElement("span");
        arrow.className = "room-card-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "↗";
        button.append(arrow);
        button.addEventListener("click", () => openRoom(room));
        return button;
      }),
    );
    searchStatus.textContent = !visible.length
      ? "Mos zal topilmadi."
      : query
        ? visible.length + " ta zal topildi."
        : "";
  }
  search.addEventListener("input", renderRooms);

  function openRoom(room) {
    if (room.audio) return window.openVoiceHall();
    if (room.managed || room.gallery) return openExhibition(room);
    const image = document.querySelector("#room-image");
    image.src = room.image;
    image.alt = room.alt;
    document.querySelector("#room-title").textContent = room.title;
    document.querySelector("#room-note").textContent = room.note;
    const actions = document.querySelector("#room-actions");
    actions.replaceChildren();
    if (room.file) {
      const download = document.createElement("a");
      download.className = "primary";
      download.href = room.image;
      download.download = room.file;
      download.textContent = "Telefon fonini yuklab olish ↓";
      actions.append(download);
    }
    videos.hidden = !room.videos;
    viewer.showModal();
  }

  async function displayStatus({ state, reference }) {
    requestForm.hidden = !["new", "denied"].includes(state);
    refreshStatus.hidden = state !== "pending" && state !== "revoked";
    clearTimeout(statusTimer);
    if (state === "pending") statusTimer = setTimeout(checkMuseumStatus, 12000);
    gate.querySelectorAll(".museum-steps li").forEach((step, index) => {
      const current = state === "pending" ? 1 : 0;
      if (index === current) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
    if (state !== "approved") {
      const message = messages[state] ?? "Kirish holati topilmadi.";
      const statusText = reference
        ? `${message} So‘rov raqami: ${reference}.`
        : message;
      if (gateState.textContent !== statusText)
        gateState.textContent = statusText;
      return;
    }
    ({ rooms } = await museumApi("rooms"));
    renderRooms();
    gate.hidden = true;
    roomSection.hidden = false;
    const entrance = document.querySelector(".museum-entrance");
    entrance.href = "#museum-rooms";
    entrance.textContent = "Ko‘rgazma zallariga ↓";
  }

  async function checkMuseumStatus() {
    clearTimeout(statusTimer);
    refreshStatus.disabled = true;
    try {
      await displayStatus(await museumApi("status"));
    } catch (error) {
      gateState.textContent = error.message;
      if (!refreshStatus.hidden)
        statusTimer = setTimeout(checkMuseumStatus, 12000);
    } finally {
      refreshStatus.disabled = false;
    }
  }

  checkMuseumStatus();
  refreshStatus.addEventListener("click", checkMuseumStatus);
  requestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = requestForm.querySelector("button");
    submit.disabled = true;
    try {
      await displayStatus(
        await museumApi(
          "request",
          Object.fromEntries(new FormData(requestForm)),
        ),
      );
      requestForm.reset();
    } catch (error) {
      gateState.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
}

if (admin) {
  const requestList = document.querySelector("#request-list");
  const adminStatus = document.querySelector("#admin-status");
  const codeState = document.querySelector("#code-state");
  const refresh = document.querySelector("#refresh-requests");
  const keyLogout = document.querySelector("#admin-key-logout");
  keyLogout.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await museumApi("admin/logout", {});
      location.replace("/admin");
    } catch (error) {
      document.querySelector("#admin-key-logout-status").textContent =
        error.message;
    }
  });
  const states = {
    pending: "Kutilmoqda",
    approved: "Tasdiqlangan",
    denied: "Rad etilgan",
    revoked: "Kirish yopilgan",
  };

  const requestFilter = document.querySelector("#request-filter");
  const requestSearch = document.querySelector("#request-search");
  const requestCounts = document.querySelector("#request-counts");
  let latestRequests = [];

  function renderRequests() {
    const query = requestSearch.value.trim().toLocaleLowerCase("uz");
    const matching = latestRequests.filter(
      ({ state, display_name, reference }) =>
        (!requestFilter.value || state === requestFilter.value) &&
        (!query ||
          (display_name + " " + (reference ?? ""))
            .toLocaleLowerCase("uz")
            .includes(query)),
    );
    const pending = latestRequests.filter(
      ({ state }) => state === "pending",
    ).length;
    requestCounts.textContent = `${pending} ta kutilmoqda · ${latestRequests.length} ta so‘rov`;
    requestList.replaceChildren(...matching.map(makeRow));
    adminStatus.textContent = matching.length
      ? ""
      : "Bu tanlov bo‘yicha so‘rov yo‘q.";
  }
  requestFilter.addEventListener("change", renderRequests);
  requestSearch.addEventListener("input", renderRequests);

  function makeRow(record) {
    const row = document.createElement("article");
    row.className = "request-row";
    const title = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = record.display_name;
    const detail = document.createElement("small");
    detail.textContent = `${states[record.state]} · ${new Date(record.created_at).toLocaleDateString("uz-UZ")}${record.reference ? " · " + record.reference : ""}`;
    title.append(name, detail);
    row.append(title);
    const buttons = document.createElement("div");
    buttons.className = "request-buttons";
    const actions =
      record.state === "pending"
        ? [
            ["approved", "Tasdiqlash"],
            ["denied", "Rad etish"],
          ]
        : record.state === "approved"
          ? [["revoked", "Kirishni yopish"]]
          : record.state === "revoked"
            ? [["restore", "Kirishni qayta ochish"]]
            : [];
    for (const [decision, label] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = ["approved", "restore"].includes(decision) ? "primary" : "secondary";
      button.textContent = label;
      button.addEventListener("click", async () => {
        const controls = [...buttons.querySelectorAll("button")];
        controls.forEach((control) => {
          control.disabled = true;
        });
        try {
          await museumApi("admin/decision", { id: record.user_id, decision });
          await loadRequests();
        } catch (error) {
          adminStatus.textContent = error.message;
          controls.forEach((control) => {
            control.disabled = false;
          });
        }
      });
      buttons.append(button);
    }
    row.append(buttons);
    return row;
  }

  async function loadRequests() {
    refresh.disabled = true;
    try {
      const { configured, requests } = await museumApi("admin/requests");
      codeState.textContent = configured
        ? "Kirish kodi o‘rnatilgan."
        : "Birinchi kirish kodini o‘rnating.";
      latestRequests = requests;
      renderRequests();
    } catch (error) {
      adminStatus.textContent = error.message;
    } finally {
      refresh.disabled = false;
    }
  }

  admin.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = admin.querySelector("button");
    submit.disabled = true;
    try {
      const { message } = await museumApi(
        "admin/code",
        Object.fromEntries(new FormData(admin)),
      );
      codeState.textContent = message;
      admin.reset();
    } catch (error) {
      codeState.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
  refresh.addEventListener("click", loadRequests);
  loadRequests();
}
