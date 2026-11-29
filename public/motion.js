const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const emberField = document.querySelector(".embers");

function drawEmbers() {
  emberField.replaceChildren();
  if (reducedMotion.matches) return;
  const count = matchMedia("(max-width: 700px)").matches ? 7 : 16;
  for (let index = 0; index < count; index += 1) {
    const ember = document.createElement("i");
    ember.style.setProperty("--x", `${25 + ((index * 29) % 69)}%`);
    ember.style.setProperty("--y", `${25 + ((index * 17) % 66)}%`);
    ember.style.setProperty("--delay", `-${index * 0.73}s`);
    ember.style.setProperty("--duration", `${5 + (index % 6)}s`);
    emberField.append(ember);
  }
}
drawEmbers();
reducedMotion.addEventListener("change", drawEmbers);

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        if (!reducedMotion.matches) {
          target.animate(
            [
              { opacity: 0.48, transform: "translateY(22px)" },
              { opacity: 1, transform: "translateY(0)" },
            ],
            { duration: 570, easing: "cubic-bezier(.2,.8,.25,1)" },
          );
        }
        reveal.unobserve(target);
      });
    },
    { threshold: 0.24 },
  );
  document
    .querySelectorAll(
      "main h2, .gallery-grid, .section-art, .archive figure, .build-grid, .wallpaper-grid",
    )
    .forEach((section) => reveal.observe(section));
}
