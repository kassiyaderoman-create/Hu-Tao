const featuredVideo = document.querySelector("#video-feature");
const videoPoster = featuredVideo.querySelector("img");
const videoTitle = featuredVideo.querySelector("h4");
const videoCategory = featuredVideo.querySelector(".video-category");
const videoChoices = document.querySelectorAll(".video-choice");
const videoReducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

videoChoices.forEach((choice) => {
  choice.addEventListener("click", (event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (matchMedia("(max-width: 700px)").matches && event.detail) {
      featuredVideo.scrollIntoView({ block: "start" });
    }
    if (choice.hasAttribute("aria-current")) return;

    const previous = document.querySelector(".video-choice[aria-current]");
    previous.removeAttribute("aria-current");
    choice.setAttribute("aria-current", "true");
    featuredVideo.href = choice.href;
    videoTitle.textContent = choice.querySelector("strong").textContent;
    videoCategory.textContent = choice.querySelector("small").textContent;
    videoPoster.src = choice.querySelector("img").src;

    if (!videoReducedMotion.matches) {
      videoPoster.getAnimations().forEach((animation) => animation.cancel());
      videoPoster.animate([{ opacity: 0.45 }, { opacity: 1 }], {
        duration: 250,
        easing: "ease-out",
      });
    }
  });
});
