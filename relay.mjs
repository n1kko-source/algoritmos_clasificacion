import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const port = 3010;
const root = dirname(fileURLToPath(import.meta.url));
const page = () => readFileSync(join(root, "public", "mando.html"));
const clients = new Set();

function wifiAddress() {
  const ips = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      const v4 = entry.family === "IPv4" || entry.family === 4;
      if (v4 && !entry.internal) ips.push(entry.address);
    }
  }
  const rank = (ip) => {
    if (ip.startsWith("192.168.56.") || ip.startsWith("192.168.232.")) return 4;
    if (ip.startsWith("192.168.")) return 0;
    if (ip.startsWith("10.")) return 1;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return 2;
    return 3;
  };
  ips.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return ips[0] ?? null;
}

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Private-Network", "true");
  res.setHeader("Cache-Control", "no-store");
}

const server = createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  cors(res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && (path === "/" || path === "/mando.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(page());
    return;
  }

  if (req.method === "GET" && path === "/host") {
    const ip = wifiAddress();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ url: ip ? `http://${ip}:${port}/` : null }));
    return;
  }

  if (req.method === "GET" && path === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }

  if (req.method === "GET" && path === "/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 800\n\n");
    clients.add(res);
    const ping = setInterval(() => {
      res.write(": ping\n\n");
    }, 15000);
    req.on("close", () => {
      clearInterval(ping);
      clients.delete(res);
    });
    return;
  }

  if (req.method === "POST" && (path === "/next" || path === "/prev")) {
    const cmd = path.slice(1);
    const frame = `data: ${cmd}\n\n`;
    for (const client of clients) client.write(frame);
    res.writeHead(204);
    res.end();
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(port, "0.0.0.0", () => {
  const ip = wifiAddress();
  console.log(`Mando listo en http://${ip ?? "127.0.0.1"}:${port}/`);
});
