import { comandosDesde, encolar, esperar, leer, mandoConectado, publicar, touchMando, ultimoComando } from "@/lib/sala";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const headers = { "cache-control": "no-store" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("canal") === "comandos") {
    const since = Number(url.searchParams.get("since") ?? "-1");
    if (!Number.isFinite(since) || since < 0) {
      return Response.json({ commands: [], latest: ultimoComando(), mando: mandoConectado() }, { headers });
    }
    await esperar("comandos", () => comandosDesde(since).length > 0, request.signal, 4000);
    return Response.json(
      { commands: comandosDesde(since), latest: ultimoComando(), mando: mandoConectado() },
      { headers },
    );
  }

  touchMando();
  const after = Number(url.searchParams.get("after") ?? "-1");
  if (Number.isFinite(after) && after >= 0 && leer().seq <= after) {
    await esperar("estado", () => leer().seq > after, request.signal, 8000);
  }
  const state = leer();
  return Response.json(
    {
      index: state.index,
      step: state.step,
      title: state.title,
      total: state.total,
      seq: state.seq,
      published: state.published,
    },
    { headers },
  );
}

export async function POST(request: Request) {
  const body = (await request.json()) as {
    tipo?: string;
    orden?: string;
    index?: number;
    step?: number;
    title?: string;
    total?: number;
  };
  if (body.tipo === "mando" && (body.orden === "next" || body.orden === "prev")) {
    touchMando();
    encolar(body.orden);
    return Response.json({ ok: true }, { headers });
  }
  if (body.tipo === "presentacion" && typeof body.index === "number" && typeof body.title === "string") {
    const state = publicar({
      index: body.index,
      step: typeof body.step === "number" ? body.step : 0,
      title: body.title,
      total: typeof body.total === "number" ? body.total : 0,
    });
    return Response.json({ ok: true, seq: state.seq }, { headers });
  }
  return Response.json({ ok: false }, { status: 400, headers });
}
