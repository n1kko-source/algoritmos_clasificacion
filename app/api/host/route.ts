import { networkInterfaces } from "os";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function rank(ip: string) {
  if (ip.startsWith("192.168.56.")) return 4;
  if (ip.startsWith("192.168.")) return 0;
  if (ip.startsWith("10.")) return 1;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return 2;
  return 3;
}

export function GET() {
  const ips: string[] = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      const v4 = entry.family === "IPv4" || (entry.family as unknown) === 4;
      if (v4 && !entry.internal) ips.push(entry.address);
    }
  }
  ips.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return Response.json({ ips }, { headers: { "cache-control": "no-store" } });
}
