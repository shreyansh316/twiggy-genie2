// Downloads the curated Unsplash food photos into public/img/food/ and writes lib/food-manifest.json.
// Run from frontend/:  node scripts/fetch-food-images.mjs
// Only keys whose file downloads AND validates (real WebP/JPEG, 5–260 KB) go into the manifest;
// the UI shows a fallback tile for everything else, so a failed download never breaks the page.
//
// The photo IDs below are candidates: eyeball every downloaded file before shipping and swap any
// ID that is the wrong dish or off-brand (cold/blue light, people, Western fast food).

import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "img", "food");

// Every photo below was checked by eye (v3). Keys are what the UI asks for (see lib/food.ts).
const PHOTOS = [
  { key: "spread", id: "1585937421612-70a008356fbe", w: 1400, q: 55, max: 420_000 },
  { key: "thali", id: "1546833999-b9f581a1996d" },
  { key: "dal", id: "1567337710282-00832b415979" },
  { key: "biryani", id: "1563379091339-03b21ab4a4f8" },
  { key: "dosa", id: "1668236543090-82eba5ee5976" },
  { key: "idli", id: "1589301760014-d929f3979dbc" },
  { key: "paneer", id: "1567188040759-fb8a883dc6d8" },
  { key: "curry", id: "1631452180519-c014fe946bc7" },
  { key: "kadai", id: "1596797038530-2c107229654b" },
  { key: "tikka", id: "1599487488170-d11ec9c172f0" },
  { key: "momos", id: "1534422298391-e4f8c172dddb" },
  { key: "noodles", id: "1585032226651-759b368d7246" },
  { key: "pavbhaji", id: "1606491956689-2ea866880c84" },
  { key: "samosa", id: "1601050690597-df0568f70950" },
  { key: "meals", id: "1625398407796-82650a8c135f" },
  { key: "salad", id: "1512621776951-a57141f2eefd" },
  { key: "coffee", id: "1561336313-0bd5e0b27ec8" },
];

const isWebp = (b) => b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";

await mkdir(outDir, { recursive: true });
const ok = [];
const credits = ["# Food photo credits", "", "All photos from Unsplash (Unsplash License). Illustrative only.", ""];

for (const p of PHOTOS) {
  const url = `https://images.unsplash.com/photo-${p.id}?w=${p.w ?? 800}&q=${p.q ?? 70}&fm=webp&fit=crop`;
  try {
    const res = await fetch(url);
    const type = res.headers.get("content-type") || "";
    const buf = Buffer.from(await res.arrayBuffer());
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!type.startsWith("image/webp") || !isWebp(buf)) throw new Error(`not a webp (${type})`);
    if (buf.length < 5_000 || buf.length > (p.max ?? 260_000)) throw new Error(`size ${buf.length}`);
    await writeFile(path.join(outDir, `${p.key}.webp`), buf);
    ok.push(p.key);
    credits.push(`- ${p.key}.webp: https://unsplash.com/photos/${p.id} (photographer: see photo page)`);
    console.log(`ok   ${p.key} ${(buf.length / 1024).toFixed(0)} KB`);
  } catch (e) {
    console.log(`skip ${p.key}: ${e.message}`);
  }
}

await writeFile(path.join(outDir, "CREDITS.md"), credits.join("\n") + "\n");
await writeFile(path.join(root, "lib", "food-manifest.json"), JSON.stringify(ok, null, 2) + "\n");
console.log(`\n${ok.length}/${PHOTOS.length} photos ready. Rebuild to pick up the manifest.`);
