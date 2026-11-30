import {
  mkdir,
  readFile,
  readdir,
  writeFile,
  copyFile,
} from "node:fs/promises";
import { extname, join } from "node:path";

const formats = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".mp3": "audio/mpeg",
};
async function files(directory, prefix = "") {
  const result = {};
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, item.name);
    const key = `${prefix}/${item.name}`;
    if (item.isDirectory()) Object.assign(result, await files(path, key));
    else if (formats[extname(item.name)])
      result[key] = [
        formats[extname(item.name)],
        (await readFile(path)).toString("base64"),
      ];
  }
  return result;
}

const assets = await files("public");
const collection = await files("collection", "/collection");
const voiceCatalog = JSON.parse(
  await readFile("collection/hu-tao-voices.json", "utf8"),
);
for (const [language, tracks] of Object.entries(voiceCatalog)) {
  for (const index of tracks.keys()) {
    const clip = `/collection/voices/${language}-${index}.mp3`;
    if (!Object.hasOwn(collection, clip))
      throw new Error(`Missing voice recording: ${clip}`);
  }
}
const source =
  (await readFile("worker/exhibitions.js", "utf8")) +
  "\n" +
  (await readFile("worker/museum-admin.js", "utf8")) +
  "\n" +
  (await readFile("worker/index.js", "utf8"));
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
await writeFile(
  "dist/server/index.js",
  `const assets = ${JSON.stringify(assets)};\nconst collection = ${JSON.stringify(collection)};\n${source}`,
);
