// Use the original artwork for the flying silhouette. The illustration underneath stays whole.
const outline =
  "M108 254 C129 255 145 245 156 230 C166 170 202 136 245 129 C291 121 335 142 351 177 C366 206 363 235 350 264 C352 285 374 304 395 310 C407 315 397 325 382 326 C359 328 344 315 332 302 C318 344 329 396 363 429 C405 470 475 489 560 466 C575 461 585 457 594 452 C572 478 515 495 453 496 C346 499 254 460 200 409 C158 369 142 315 149 270 C135 276 109 268 108 254 Z";
document.querySelector("#spirit-outline").setAttribute("d", outline);

const art = document.querySelector("#hero-art");
const trigger = document.querySelector("#spirit-start");
const spiritAction = document.querySelector("[data-spirit-trigger]");
let lastSpiritTrigger = trigger;
const stage = document.querySelector(".spirit-stage");
const flyer = stage.querySelector(".spirit-flyer");
const dismiss = stage.querySelector(".spirit-dismiss");
const lantern = document.querySelector("#lantern-switch");
const portrait = lantern.closest(".hero-window");
const secret = stage.querySelector(".spirit-secret");
const gallerySection = document.querySelector("#galereya");
const spiritSecrets = [
  "Hu Tao: Chiroq yoqsang, arvoh ham mehmon bo‘ladi!",
  "Hu Tao: Men she’r boshlayman, arvoh qofiyasini topadi.",
  "Hu Tao: Liyue chiroqlarini sanab bo‘lguncha men yana bir she’r yozaman.",
];
let secretIndex = 0;
let dragged = false;
const motion = matchMedia("(prefers-reduced-motion: reduce)");

let position = { x: 0, y: 0 };
let velocity = { x: 0, y: 0 };
let goal = null;
let heading = 0;
let previous = 0;
let drag = null;
let steerUntil = 0;
let flightArea;
let facing = 1;
let lastSpark = 0;
let nextTarget;

function bounds() {
  const width = flyer.offsetWidth;
  const height = flyer.offsetHeight;
  const gap = 8;
  return {
    spriteWidth: width,
    spriteHeight: height,
    left: gap,
    right: Math.max(gap, stage.clientWidth - width - gap),
    top: Math.min(64, stage.clientHeight * 0.14),
    bottom: Math.max(66, stage.clientHeight - height - 60),
  };
}

function constrain(point, area = bounds()) {
  return {
    x: Math.max(area.left, Math.min(area.right, point.x)),
    y: Math.max(area.top, Math.min(area.bottom, point.y)),
  };
}

function render() {
  if (Math.abs(velocity.x) > 32) {
    const newFacing = velocity.x > 0 ? -1 : 1;
    if (newFacing !== facing) {
      facing = newFacing;
      flyer.style.setProperty("--spirit-facing", facing);
    }
  }
  flyer.style.transform = `translate3d(${position.x}px,${position.y}px,0) rotate(${heading}deg)`;
}

function spark(x, y, spread = 18) {
  if (motion.matches) return;
  const dot = document.createElement("i");
  dot.className = "spirit-dot";
  dot.setAttribute("aria-hidden", "true");
  stage.prepend(dot);
  const dx = (Math.random() - 0.5) * spread;
  const dy = 14 + Math.random() * spread;
  dot
    .animate(
      [
        { transform: `translate(${x}px,${y}px) scale(1)`, opacity: 0.85 },
        {
          transform: `translate(${x + dx}px,${y + dy}px) rotate(115deg) scale(.2)`,
          opacity: 0,
        },
      ],
      { duration: 570, easing: "ease-out" },
    )
    .finished.then(() => dot.remove());
}

function chooseGoal(area) {
  const horizontal = area.right - area.left;
  const vertical = area.bottom - area.top;
  const toRight = position.x < area.left + horizontal * 0.5;
  // Cross the middle before turning back. Vary the altitude on each pass.
  goal = {
    x: toRight
      ? area.right - Math.random() * horizontal * 0.26
      : area.left + Math.random() * horizontal * 0.26,
    y: area.top + (0.1 + Math.random() * 0.8) * vertical,
  };
}

function tick(now) {
  const elapsed = Math.min((now - previous) / 1000 || 0, 0.035);
  previous = now;
  if (!drag && now >= steerUntil && !motion.matches) {
    const area = flightArea;
    if (!goal || Math.hypot(goal.x - position.x, goal.y - position.y) < 21)
      chooseGoal(area);
    const dx = goal.x - position.x;
    const dy = goal.y - position.y;
    const distance = Math.hypot(dx, dy) || 1;
    const speed = Math.min(
      Math.max(145, stage.clientWidth * 0.22),
      35 + distance * 1.05,
    );
    const ease = 1 - Math.exp(-3.3 * elapsed);
    velocity.x += ((dx / distance) * speed - velocity.x) * ease;
    velocity.y += ((dy / distance) * speed - velocity.y) * ease;
    position = constrain(
      {
        x: position.x + velocity.x * elapsed,
        y: position.y + (velocity.y + 17 * Math.sin(now / 420)) * elapsed,
      },
      area,
    );
    heading += (Math.max(-13, Math.min(13, velocity.x / 11)) - heading) * ease;
    render();
    if (now - lastSpark > 125 && Math.abs(velocity.x) > 42) {
      lastSpark = now;
      spark(
        position.x + flightArea.spriteWidth * (facing === -1 ? 0.25 : 0.7),
        position.y + flightArea.spriteHeight * 0.68,
      );
      const heroTop = art.getBoundingClientRect().top;
      if (heroTop < innerHeight && heroTop + art.offsetHeight > 0) {
        art.style.setProperty(
          "--tao-lean",
          `${Math.max(-2, Math.min(2, heading / 6))}deg`,
        );
      }
    }
  }
  if (!motion.matches) nextTarget = requestAnimationFrame(tick);
}

function wake(event) {
  if (!stage.hidden) {
    goal = null;
    steerUntil = 0;
    return;
  }
  lastSpiritTrigger = event.currentTarget;
  const image = art.querySelector("img").getBoundingClientRect();
  stage.hidden = false;
  flightArea = bounds();
  heading = 0;
  position = constrain({
    x: image.left + image.width * 0.24 - flyer.offsetWidth / 2,
    y: image.top + image.height * 0.26 - flyer.offsetHeight / 2,
  });
  velocity = { x: 0, y: 0 };
  goal = null;
  previous = 0;
  steerUntil = 0;
  render();
  trigger.setAttribute("aria-expanded", "true");
  spiritAction.setAttribute("aria-expanded", "true");
  if (!motion.matches) {
    art.animate(
      [
        { rotate: "0deg", scale: 1 },
        { rotate: "2deg", scale: 1.026, offset: 0.3 },
        { rotate: "-1deg", scale: 1.01, offset: 0.68 },
        { rotate: "0deg", scale: 1 },
      ],
      { duration: 760, easing: "ease-in-out" },
    );
  }
  flyer.focus({ preventScroll: true, focusVisible: false });
  if (!motion.matches) nextTarget = requestAnimationFrame(tick);
}

function hide() {
  if (drag && flyer.hasPointerCapture(drag.id))
    flyer.releasePointerCapture(drag.id);
  drag = null;
  stage.hidden = true;
  secret.hidden = true;
  secret.textContent = "";
  cancelAnimationFrame(nextTarget);
  art.style.removeProperty("--tao-lean");
  trigger.setAttribute("aria-expanded", "false");
  spiritAction.setAttribute("aria-expanded", "false");
  const rect = lastSpiritTrigger.getBoundingClientRect();
  if (rect.bottom > 0 && rect.top < innerHeight)
    lastSpiritTrigger.focus({ preventScroll: true });
}

trigger.setAttribute("aria-expanded", "false");
trigger.addEventListener("click", wake);
spiritAction.addEventListener("click", wake);
lantern.hidden = false;
lantern.addEventListener("click", (event) => {
  const lit = lantern.getAttribute("aria-pressed") !== "true";
  lantern.setAttribute("aria-pressed", String(lit));
  lantern.querySelector("span").textContent = lit
    ? "Chiroqni o‘chirish"
    : "Chiroqni yoqish";
  portrait.classList.toggle("lantern-lit", lit);
  if (lit) wake(event);
  else if (lastSpiritTrigger === lantern && !stage.hidden) hide();
});
motion.addEventListener("change", () => {
  cancelAnimationFrame(nextTarget);
  if (!stage.hidden && !motion.matches) {
    previous = 0;
    nextTarget = requestAnimationFrame(tick);
  }
});
flyer.addEventListener("click", (event) => {
  if (event.detail && dragged) return;
  const galleryTop = gallerySection.getBoundingClientRect();
  const insideGallery =
    galleryTop.top < innerHeight / 2 && galleryTop.bottom > innerHeight / 2;
  secret.hidden = false;
  secret.textContent = insideGallery
    ? "Hu Tao: Bu rasmlardan birida arvohim yashirinib olgan. Topa olasanmi?"
    : spiritSecrets[secretIndex++ % spiritSecrets.length];
});
dismiss.addEventListener("click", hide);
flyer.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  dragged = false;
  drag = {
    id: event.pointerId,
    x: event.clientX - position.x,
    y: event.clientY - position.y,
    startX: event.clientX,
    startY: event.clientY,
  };
  flyer.setPointerCapture(event.pointerId);
});
flyer.addEventListener("pointermove", (event) => {
  if (drag?.id !== event.pointerId) return;
  position = constrain({
    x: event.clientX - drag.x,
    y: event.clientY - drag.y,
  });
  heading = 0;
  render();
});
function releaseSpirit(event) {
  if (drag?.id !== event.pointerId) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  dragged = Math.hypot(dx, dy) >= 12;
  const flick = event.type === "pointerup" && Math.hypot(dx, dy) >= 18;
  drag = null;
  steerUntil = 0;
  if (!motion.matches && flick) {
    velocity = {
      x: Math.max(-250, Math.min(250, dx * 2)),
      y: Math.max(-220, Math.min(220, dy * 2)),
    };
    goal = constrain({
      x: position.x + velocity.x * 0.65,
      y: position.y + velocity.y * 0.65,
    });
  } else {
    velocity = { x: 0, y: 0 };
    goal = null;
  }
  const x = position.x + flightArea.spriteWidth * 0.42;
  const y = position.y + flightArea.spriteHeight * 0.45;
  if (event.type === "pointerup")
    for (let index = 0; index < 4; index += 1) spark(x, y, 58);
}
flyer.addEventListener("pointerup", releaseSpirit);
flyer.addEventListener("pointercancel", releaseSpirit);
flyer.addEventListener("lostpointercapture", releaseSpirit);
flyer.addEventListener("keydown", (event) => {
  const step = {
    ArrowLeft: [-30, 0],
    ArrowRight: [30, 0],
    ArrowUp: [0, -30],
    ArrowDown: [0, 30],
  }[event.key];
  if (!step) return;
  event.preventDefault();
  position = constrain({ x: position.x + step[0], y: position.y + step[1] });
  steerUntil = performance.now() + 900;
  goal = null;
  render();
});
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    !stage.hidden &&
    !document.querySelector("dialog[open]")
  )
    hide();
});
window.addEventListener("resize", () => {
  if (stage.hidden) return;
  flightArea = bounds();
  position = constrain(position, flightArea);
  goal = null;
  render();
});
