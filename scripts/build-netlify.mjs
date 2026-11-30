import { cp, mkdir, rm } from "node:fs/promises";

const output = new URL("../netlify-dist/", import.meta.url);
const source = new URL("../public/", import.meta.url);

const publicFiles = [
  "index.html",
  "style.css",
  "wangsheng.css",
  "extras.css",
  "polish.css",
  "sections.css",
  "guide.css",
  "arrival.css",
  "site.js",
  "explore.js",
  "videos.js",
  "seal.js",
  "build-planner.js",
  "motion.js",
  "extras.js",
  "spirit.js",
  "polish.js",
  "liyue.webp",
  "hutao.webp",
  "cherries.webp",
  "fan.webp",
  "demo.jpg",
  "teaser.jpg",
  "media",
];

await rm(output, { force: true, recursive: true });
await mkdir(output, { recursive: true });
await Promise.all(
  publicFiles.map((name) =>
    cp(new URL(name, source), new URL(name, output), { recursive: true }),
  ),
);
