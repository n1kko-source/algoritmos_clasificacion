import { comandosDesde, encolar, esperar, leer, mandoConectado, publicar, touchMando, ultimoComando } from "@/lib/sala";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const fetchCache = "force-no-store";

const headers = { "cache-control": "no-store" };

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("canal") === "comandos") {
    const since = Number(url.searchParams.get("since") ?? "-1");
    if (!Number.isFinite(since) || since < 0) {
      return Response.json({ commands: [], latest: ultimoComando(), mando: mandoConectado() }, { headers });
    }
    await esperar("comandos", () => comandosDesde(since).length > 0, request.signal, 1000);
    return Response.json(
      { commands: comandosDesde(since), latest: ultimoComando(), mando: mandoConectado() },
      { headers },
    );
  }

  touchMando();
  const state = leer();
  return Response.json(
    {
      index: state.index,
      step: state.step,
      steps: typeof state.steps === "number" ? state.steps : 1,
      title: state.title,
      total: state.total,
      seq: state.seq,
      published: state.published,
    },
    { headers },
  );
}

export async function POST(request: Request) {
  let body: {
    tipo?: string;
    orden?: string;
    index?: number;
    step?: number;
    steps?: number;
    title?: string;
    total?: number;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false }, { status: 400, headers });
  }
  if (body.tipo === "mando" && (body.orden === "next" || body.orden === "prev")) {
    touchMando();
    encolar(body.orden);
    return Response.json({ ok: true }, { headers });
  }
  if (body.tipo === "presentacion" && typeof body.index === "number" && typeof body.title === "string") {
    const state = publicar({
      index: body.index,
      step: typeof body.step === "number" ? body.step : 0,
      steps: typeof body.steps === "number" && body.steps > 0 ? body.steps : 1,
      title: body.title,
      total: typeof body.total === "number" ? body.total : 0,
    });
    return Response.json({ ok: true, seq: state.seq }, { headers });
  }
  return Response.json({ ok: false }, { status: 400, headers });
}
