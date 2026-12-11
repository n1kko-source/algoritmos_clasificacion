import { currentSeq, pushCommand, REDIS_MISSING, redisConfigured, type MandoCommand } from "@/lib/mando-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const fetchCache = "force-no-store";

const headers = { "cache-control": "no-store" };

function missing() {
  return Response.json({ ok: false, error: REDIS_MISSING }, { status: 503, headers });
}

export async function GET() {
  if (!redisConfigured()) return missing();
  try {
    const seq = await currentSeq();
    return Response.json({ ok: true, seq }, { headers });
  } catch {
    return Response.json({ ok: false, error: "No se pudo leer el buzón" }, { status: 503, headers });
  }
}

export async function POST(request: Request) {
  if (!redisConfigured()) return missing();
  let orden: unknown;
  try {
    const body = (await request.json()) as { orden?: unknown };
    orden = body.orden;
  } catch {
    return Response.json({ ok: false }, { status: 400, headers });
  }
  if (orden !== "next" && orden !== "prev") {
    return Response.json({ ok: false }, { status: 400, headers });
  }
  try {
    const seq = await pushCommand(orden as MandoCommand);
    return Response.json({ ok: true, seq }, { headers });
  } catch {
    return Response.json({ ok: false, error: "No se pudo guardar el toque" }, { status: 503, headers });
  }
}
