(() => {
  const teams = [
    [
      ["Zhongli", "Qalqon yarat", "Elemental qobiliyatni bosib tur."],
      [
        "Xingqiu",
        "Yomg‘ir qilichlarini chaqir",
        "Elemental portlashni bos, keyin elemental qobiliyatni ishlat.",
      ],
      [
        "Yelan",
        "Hydro yordamni ishga tushir",
        "Elemental qobiliyatni bos, keyin elemental portlashni ishlat.",
      ],
      [
        "Hutao",
        "Guide to Afterlife",
        "Elemental qobiliyatni bos. Oddiy zarbadan keyin hujumni bosib turib zaryadli zarba ber. Sog‘liqni tiklash kerak bo‘lsa, Spirit Soother ishlat.",
      ],
    ],
    [
      ["Zhongli", "Qalqon yarat", "Elemental qobiliyatni bosib tur."],
      [
        "Xingqiu",
        "Yomg‘ir qilichlarini chaqir",
        "Elemental portlashni bos, keyin elemental qobiliyatni ishlat.",
      ],
      [
        "Fischl",
        "Ozni chaqir",
        "Elemental qobiliyatni ishlat. U qayta zaryadlanayotgan bo‘lsa, elemental portlash bilan Ozni qaytar.",
      ],
      [
        "Hutao",
        "Guide to Afterlife",
        "Elemental qobiliyatni bos. Oddiy zarbadan keyin hujumni bosib turib zaryadli zarba ber. Sog‘liqni tiklash kerak bo‘lsa, Spirit Soother ishlat.",
      ],
    ],
  ];

  const rotation = document.querySelector("#rotation");
  const teamButtons = document.querySelectorAll("[data-team]");

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function illustration(path, size) {
    const image = element("img");
    image.src = path;
    image.alt = "";
    image.width = size;
    image.height = size;
    image.loading = "lazy";
    return image;
  }

  function renderTeam(team) {
    rotation.replaceChildren(
      ...team.map(([id, action, note]) => {
        const name = id === "Hutao" ? "Hu Tao" : id;
        const step = element("li");
        const heading = element("div", "rotation-character");
        heading.append(
          illustration(`/media/team/${id}.png`, 54),
          element("strong", "", name),
        );
        step.append(heading, element("h4", "", action), element("p", "", note));
        return step;
      }),
    );
  }

  for (const button of teamButtons) {
    button.addEventListener("click", () => {
      teamButtons.forEach((item) =>
        item.setAttribute("aria-pressed", item === button),
      );
      renderTeam(teams[Number(button.dataset.team)]);
    });
  }
  renderTeam(teams[0]);

  const materials = [
    ["silk", "Silk Flower", 168, "Liyue bandargohi va Wangshu Inn"],
    ["jade", "Juvenile Jade", 46, "Primo Geovishap · Tianqiu vodiysi"],
    ["nectar-1", "Whopperflower Nectar", 18, "Whopperflower"],
    ["nectar-2", "Shimmering Nectar", 30, "40+ darajali Whopperflower"],
    ["nectar-3", "Energy Nectar", 36, "60+ darajali Whopperflower"],
    [
      "agate-1",
      "Agnidus Agate Sliver",
      1,
      "Pyro Regisvine va boshqa boshliqlar",
    ],
    ["agate-2", "Agnidus Agate Fragment", 9, "Pyro boshliqlari yoki alkimyo"],
    ["agate-3", "Agnidus Agate Chunk", 9, "Pyro boshliqlari yoki alkimyo"],
    ["agate-4", "Agnidus Agate Gemstone", 6, "Pyro boshliqlari yoki alkimyo"],
    ["mora", "Mora", 420000, "Blossom of Wealth · faqat ko‘tarish xarajati"],
  ];

  const storageKey = "wangsheng-ascension-v2";
  const quantityFormat = new Intl.NumberFormat("uz-UZ");
  const progress = document.querySelector("#material-progress");
  const status = document.querySelector("#material-status");
  const feedback = document.querySelector("#material-feedback");
  const counts = Object.create(null);

  function clamp(amount, required) {
    return Math.min(required, Math.max(0, Math.trunc(Number(amount) || 0)));
  }

  try {
    const previous = JSON.parse(localStorage.getItem(storageKey));
    const legacy =
      previous === null
        ? JSON.parse(localStorage.getItem("wangsheng-ascension-v1"))
        : null;
    for (const [id, name, required] of materials) {
      counts[id] = clamp(
        previous?.[id] ?? (legacy?.[name] === true ? required : 0),
        required,
      );
    }
  } catch {
    feedback.hidden = false;
    feedback.textContent = "Saqlangan miqdorlarni o‘qib bo‘lmadi.";
  }

  function updateProgress() {
    const completed = materials.filter(
      ([id, , required]) => counts[id] === required,
    ).length;
    progress.value = completed;
    status.textContent = `${completed} / ${materials.length} tur tayyor`;
  }

  function makeMaterial([id, name, required, location]) {
    const card = element("article", "material-card");
    const header = element("div", "material-header");
    const title = element("div");
    title.append(element("h4", "", name), element("p", "", location));
    header.append(illustration(`/media/materials/${id}.png`, 52), title);

    const controls = element("div", "material-controls");
    const label = element("label", "", "Yig‘ilgan");
    const input = element("input");
    input.type = "number";
    input.inputMode = "numeric";
    input.min = "0";
    input.max = String(required);
    input.step = "1";
    input.setAttribute("aria-label", `${name} yig‘ilgan miqdori`);
    label.append(input);

    const complete = element("button", "", "Tayyor belgilash");
    complete.type = "button";
    const remaining = element("p", "material-remaining");
    const meter = element("progress");
    meter.max = required;
    meter.setAttribute("aria-label", `${name} yig‘ish jarayoni`);

    function refresh() {
      const amount = counts[id] ?? 0;
      meter.value = amount;
      card.classList.toggle("is-complete", amount === required);
      complete.textContent = amount === required ? "Nollash" : "Tayyor";
      complete.setAttribute("aria-label", `${name} · ${complete.textContent}`);
      remaining.textContent =
        amount === required
          ? `${quantityFormat.format(required)} / ${quantityFormat.format(required)} · Yig‘ildi`
          : `${quantityFormat.format(required - amount)} ta qoldi · Jami ${quantityFormat.format(required)}`;
      updateProgress();
    }

    function save(amount) {
      counts[id] = clamp(amount, required);
      try {
        localStorage.setItem(storageKey, JSON.stringify(counts));
        feedback.hidden = true;
      } catch {
        feedback.hidden = false;
        feedback.textContent = "Miqdor o‘zgardi, ammo brauzerda saqlanmadi.";
      }
      refresh();
    }

    input.value = String(counts[id] ?? 0);
    input.addEventListener("input", () => save(input.value));
    input.addEventListener("change", () => {
      input.value = String(counts[id]);
    });
    complete.addEventListener("click", () => {
      save(counts[id] === required ? 0 : required);
      input.value = String(counts[id]);
    });

    controls.append(label, complete);
    card.append(header, meter, remaining, controls);
    refresh();
    return card;
  }

  document
    .querySelector("#materials")
    .replaceChildren(...materials.map(makeMaterial));
})();
