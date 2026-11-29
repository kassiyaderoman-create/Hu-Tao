const sectionLinks = [...document.querySelectorAll("header nav a[href^='#']")];
const sections = sectionLinks.map((link) => document.querySelector(link.hash));
let navFrame = 0;

function updateSection() {
  navFrame = 0;
  const readingLine = Math.min(innerHeight * 0.4, 240);
  let active = -1;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top <= readingLine) active = index;
  });
  sectionLinks.forEach((link, index) => {
    if (index === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function scheduleSectionUpdate() {
  if (!navFrame) navFrame = requestAnimationFrame(updateSection);
}

addEventListener("scroll", scheduleSectionUpdate, { passive: true });
addEventListener("resize", scheduleSectionUpdate);
updateSection();
