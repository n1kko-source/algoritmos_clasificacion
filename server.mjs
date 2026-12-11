import { createServer, get as httpGet } from "node:http";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, parse } from "node:url";

const require = createRequire(import.meta.url);
const next = require("next");

const port = 3000;
const dev = process.env.NODE_ENV !== "production";
const root = dirname(fileURLToPath(import.meta.url));
const app = next({ dev, hostname: "localhost", port, dir: root });
const handle = app.getRequestHandler();

function wifiAddress() {
  const ips = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      const v4 = entry.family === "IPv4" || entry.family === 4;
      if (!v4 || entry.internal) continue;
      if (entry.address.startsWith("192.168.56.") || entry.address.startsWith("192.168.232.")) continue;
      ips.push(entry.address);
    }
  }
  const rank = (ip) => {
    if (ip.startsWith("192.168.1.")) return 0;
    if (ip.startsWith("192.168.")) return 1;
    if (ip.startsWith("10.")) return 2;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return 3;
    return 4;
  };
  ips.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return ips[0] ?? null;
}

function mandoUrl() {
  const ip = wifiAddress();
  return ip ? `http://${ip}:${port}/mando` : null;
}

let deck = null;

function publish(command) {
  const current = deck;
  if (!current) return;
  try {
    current.write(`data: ${command}\n\n`);
  } catch {
    if (deck === current) deck = null;
  }
}

await app.prepare();

const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;

  if (req.method === "GET" && (path === "/mando" || path === "/mando.html")) {
    res.writeHead(200, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(readFileSync(join(root, "public", "mando.html")));
    return;
  }

  if (req.method === "GET" && path === "/health") {
    res.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end("ok");
    return;
  }

  if (req.method === "GET" && path === "/host") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify({ url: mandoUrl() }));
    return;
  }

  if (req.method === "GET" && path === "/events") {
    req.socket?.setNoDelay(true);
    req.socket?.setTimeout(0);
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 800\n\n");
    deck = res;
    const ping = setInterval(() => {
      if (deck === res) res.write(": ping\n\n");
    }, 15000);
    const drop = () => {
      clearInterval(ping);
      if (deck === res) deck = null;
    };
    req.on("close", drop);
    res.on("error", drop);
    return;
  }

  if (req.method === "POST" && (path === "/next" || path === "/prev")) {
    req.resume();
    publish(path.slice(1));
    res.writeHead(204, { "Cache-Control": "no-store" });
    res.end();
    return;
  }

  try {
    await handle(req, res, parse(req.url ?? "/", true));
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

server.requestTimeout = 0;
server.on("error", (error) => {
  console.error(error);
  process.exit(1);
});

function loopbackServesMando() {
  return new Promise((resolve) => {
    const req = httpGet(`http://127.0.0.1:${port}/health`, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => {
        body += chunk;
      });
      res.on("end", () => resolve(body.trim() === "ok"));
    });
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
  });
}

server.listen(port, "0.0.0.0", async () => {
  const url = mandoUrl();
  const ip = wifiAddress();
  console.log(ip ? `Presentación en http://${ip}:${port}` : `Presentación en http://127.0.0.1:${port}`);
  console.log(url ? `Mando en ${url}` : "Mando sin IP de Wi-Fi");
  if (ip && !(await loopbackServesMando())) {
    console.log(`127.0.0.1:${port} lo responde otro programa. Abre la presentación en http://${ip}:${port}`);
  }
});
