const form = document.querySelector("#admin-unlock");
const statusMessage = document.querySelector("#admin-unlock-status");
if (new URLSearchParams(location.search).get("password") === "changed")
  statusMessage.textContent = "Parol yangilandi. Yangi parol bilan kir.";
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  statusMessage.textContent = "";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok || !result.unlocked)
      throw new Error(result.message || "Panelni ochib bo‘lmadi.");
    form.reset();
    location.replace("/admin");
  } catch (error) {
    statusMessage.textContent = error.message;
    button.disabled = false;
  }
});
