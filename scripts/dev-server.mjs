/**
 * Local stand-in for Vercel, for testing the certificate system:
 * serves the built site (dist/) like "cleanUrls", applies the /verify/:id
 * rewrite from vercel.json and runs the functions in /api.
 *
 *   npm run build && DATABASE_URL=... npm run dev:api
 *
 * Environment variables come from the shell (see README.md).
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(fileURLToPath(import.meta.url), "../..");
const dist = join(root, "dist");
const port = Number(process.env.PORT || 4300);
process.env.NODE_ENV ||= "development";

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
};

async function fileFor(pathname) {
  const clean = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  for (const candidate of [clean, `${clean}.html`, join(clean, "index.html")]) {
    const file = join(dist, candidate);
    if (!file.startsWith(dist)) return null;
    try {
      if ((await stat(file)).isFile()) return file;
    } catch {}
  }
  return null;
}

async function runApi(name, req, url, body) {
  const mod = await import(pathToFileURL(join(root, "api", `${name}.js`)).href);
  const handler = mod[req.method];
  if (!handler) return new Response("Method not allowed", { status: 405 });
  const request = new Request(url, { method: req.method, headers: req.headers, body: body?.length ? body : undefined });
  return handler(request);
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks);

    let response;
    const verify = url.pathname.match(/^\/verify\/([^/]+)$/);
    if (verify) {
      url.pathname = "/api/verify-page";
      url.search = `?id=${verify[1]}`;
    }
    const api = url.pathname.match(/^\/api\/([\w-]+)$/);
    if (api) {
      response = await runApi(api[1], req, url, body);
    } else {
      const file = await fileFor(url.pathname === "/" ? "/index.html" : url.pathname);
      response = file
        ? new Response(await readFile(file), { headers: { "content-type": types[extname(file)] || "application/octet-stream" } })
        : new Response(await readFile(join(dist, "404.html")), { status: 404, headers: { "content-type": types[".html"] } });
    }

    const headers = {};
    response.headers.forEach((v, k) => (headers[k] = v));
    res.writeHead(response.status, headers);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (err) {
    console.error(err);
    res.writeHead(500, { "content-type": "text/plain" });
    res.end("Server error");
  }
}).listen(port, () => console.log(`Local site with API on http://localhost:${port}`));
