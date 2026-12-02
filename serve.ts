// Sprout Hollow — serve.ts
// Tiny local static server for play-testing: `node serve.ts` then open
// http://localhost:8080/ (or ?shot=cover&seed=7 for a screenshot setup).
// Standard library only; serves game/ at the root, nothing else.

import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = new URL(".", import.meta.url).pathname;
const root = join(fileURLToPath(new URL("./game/", import.meta.url)));
const PORT = 8080;

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost").pathname;
  const rel = url === "/" ? "index.html" : url.replace(/^\/+/, "");
  const file = normalize(join(root, rel));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found: " + rel);
    return;
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});

server.listen(PORT, () => {
  console.log("Sprout Hollow at http://localhost:" + PORT + "/");
});
