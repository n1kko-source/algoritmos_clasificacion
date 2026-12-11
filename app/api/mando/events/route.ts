import { commandsAfter, REDIS_MISSING, redisConfigured } from "@/lib/mando-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
export const fetchCache = "force-no-store";

const POLL_MS = 300;
const HOLD_MS = 50_000;

function openingCursor(request: Request) {
  const url = new URL(request.url);
  const querySince = Number(url.searchParams.get("since") ?? "0");
  const lastEvent = Number(request.headers.get("last-event-id") ?? "");
  let cursor = Number.isFinite(querySince) && querySince >= 0 ? Math.floor(querySince) : 0;
  if (Number.isFinite(lastEvent) && lastEvent > cursor) cursor = Math.floor(lastEvent);
  return cursor;
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", done);
      resolve();
    }, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}

export async function GET(request: Request) {
  if (!redisConfigured()) {
    return Response.json({ ok: false, error: REDIS_MISSING }, { status: 503, headers: { "cache-control": "no-store" } });
  }

  const encoder = new TextEncoder();
  let closed = false;
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  const send = async (chunk: string) => {
    if (closed) return;
    await writer.write(encoder.encode(chunk));
  };

  const finish = async () => {
    if (closed) return;
    closed = true;
    try {
      await writer.close();
    } catch {
      /* the client already left */
    }
  };

  request.signal.addEventListener("abort", () => {
    void finish();
  });

  void (async () => {
    const deadline = Date.now() + HOLD_MS;
    let lastPing = Date.now();
    let cursor = 0;
    try {
      cursor = openingCursor(request);
      await send("retry: 800\n\n");
      while (!closed && !request.signal.aborted && Date.now() < deadline) {
        const page = await commandsAfter(cursor);
        for (const item of page.commands) {
          await send(`id: ${item.seq}\ndata: ${JSON.stringify({ seq: item.seq, cmd: item.cmd })}\n\n`);
        }
        cursor = Math.max(cursor, page.scanned);
        const now = Date.now();
        if (now - lastPing >= 5_000) {
          await send(": ping\n\n");
          lastPing = now;
        }
        if (closed || request.signal.aborted || now >= deadline) break;
        await sleep(POLL_MS, request.signal);
      }
    } catch {
      try {
        await send(`event: error\ndata: ${JSON.stringify({ ok: false, error: "No se pudo leer el buzón" })}\n\n`);
      } catch {
        /* the client already left */
      }
    } finally {
      await finish();
    }
  })();

  return new Response(stream.readable, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
