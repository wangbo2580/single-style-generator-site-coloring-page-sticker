// Postbuild: fetches the OpenCV.js engine the photo-to-line-art tool runs on
// into the exported site, so the page loads it from its own origin
// (/runtime/opencvjs/opencv.js) — same-origin, no CORS questions, and the
// 800 ms first-result window holds on a slow start. The bytes are pinned:
// URL and sha256 must match exactly, or the build fails instead of shipping
// code nobody reviewed.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENGINE_URL = "https://docs.opencv.org/4.8.0/opencv.js";
const ENGINE_SHA256 = "806cb5646afa6fa946b736afa1beaf1443bdfda718404d75f9794ddc2c10b1cc";
const ENGINE_BYTES = 9991739;
const OUT = join(process.cwd(), "dist", "runtime", "opencvjs", "opencv.js");
const CACHE = join(process.cwd(), ".cache", "opencv-4.8.0.js");

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function take(buf, label) {
  if (buf.length !== ENGINE_BYTES) {
    throw new Error(`${label}: ${buf.length} bytes, expected ${ENGINE_BYTES}`);
  }
  const got = sha256(buf);
  if (got !== ENGINE_SHA256) {
    throw new Error(`${label}: sha256 ${got}, expected ${ENGINE_SHA256}`);
  }
  return buf;
}

async function download() {
  let last;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(ENGINE_URL, { redirect: "follow" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return take(Buffer.from(await res.arrayBuffer()), ENGINE_URL);
    } catch (err) {
      last = err;
    }
  }
  throw last;
}

async function main() {
  let buf = null;
  for (const p of [OUT, CACHE]) {
    if (existsSync(p)) {
      try {
        buf = take(readFileSync(p), p);
        break;
      } catch {
        // stale or truncated copy — refetch
      }
    }
  }
  if (!buf) buf = await download();
  mkdirSync(join(OUT, ".."), { recursive: true });
  writeFileSync(OUT, buf);
  mkdirSync(join(CACHE, ".."), { recursive: true });
  writeFileSync(CACHE, buf);
  console.log(`fetch-runtime: opencv.js ${buf.length} bytes -> dist/runtime/opencvjs/ (sha256 ok)`);
}

main().catch((err) => {
  console.error("fetch-runtime failed:", err.message);
  process.exit(1);
});
