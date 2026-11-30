(() => {
  const seal = document.querySelector("#admin-seal");
  let active = null;
  seal.hidden = false;

  function cancelHold() {
    if (!active) return;
    clearTimeout(active.timer);
    active = null;
    seal.classList.remove("is-held");
  }

  seal.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || active) return;
    seal.setPointerCapture(event.pointerId);
    seal.classList.add("is-held");
    active = {
      x: event.clientX,
      y: event.clientY,
      timer: setTimeout(() => location.assign("/admin"), 3000),
    };
  });

  seal.addEventListener("pointermove", (event) => {
    if (
      active &&
      Math.hypot(event.clientX - active.x, event.clientY - active.y) > 14
    )
      cancelHold();
  });
  for (const type of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
    "blur",
  ])
    seal.addEventListener(type, cancelHold);
  seal.addEventListener("contextmenu", (event) => event.preventDefault());
  seal.addEventListener("click", (event) => {
    if (event.detail === 0) location.assign("/admin");
  });
})();
