"use client";

import { useEffect, useState } from "react";

type RemoteState = {
  index: number;
  total: number;
  title: string;
};

function isState(data: unknown): data is RemoteState & { seq: number; published: boolean } {
  if (!data || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return typeof row.index === "number" && typeof row.total === "number" && typeof row.title === "string" && typeof row.seq === "number";
}

export function Mando() {
  const [state, setState] = useState<RemoteState | null>(null);
  const [waiting, setWaiting] = useState(true);

  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const ask = async () => {
      try {
        if ("wakeLock" in navigator) lock = await navigator.wakeLock.request("screen");
      } catch {
        lock = null;
      }
    };
    void ask();
    const onVis = () => {
      if (document.visibilityState === "visible") void ask();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release();
    };
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    let seq = -1;
    const run = async () => {
      while (!ctrl.signal.aborted) {
        try {
          const res = await fetch(`/api/sala?canal=estado&after=${seq}`, { signal: ctrl.signal, cache: "no-store" });
          if (!res.ok) throw new Error("sala");
          const data: unknown = await res.json();
          if (ctrl.signal.aborted || !isState(data)) continue;
          seq = data.seq;
          if (data.published && data.total > 0) {
            setState({ index: data.index, total: data.total, title: data.title });
            setWaiting(false);
          } else {
            setState(null);
            setWaiting(true);
          }
        } catch {
          if (ctrl.signal.aborted) return;
          await new Promise((resolve) => window.setTimeout(resolve, 800));
        }
      }
    };
    void run();
    return () => ctrl.abort();
  }, []);

  const send = (command: "next" | "prev") => {
    void fetch("/api/sala", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tipo: "mando", orden: command }),
    });
  };

  const total = state?.total ?? 0;
  const n = state ? state.index + 1 : 0;
  const title = state?.title ?? (waiting ? "Abre la presentación en el computador" : "Conectando");
  const progress = total > 0 ? (n / total) * 100 : 0;

  return (
    <main className="flex h-dvh flex-col gap-6 bg-[#F3F6F9] px-6 py-8 text-[#1A2332]">
      <header>
        <h1 className="text-[32px] font-semibold leading-tight">{title}</h1>
        <p className="mt-3 text-[28px] font-medium tabular-nums text-[#3E4C5C]">
          {total > 0 ? `${n} / ${total}` : "— / —"}
        </p>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#E4E9EF]" aria-hidden>
          <div className="h-full rounded-full bg-[#1A2332] transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </header>
      <button
        type="button"
        onClick={() => send("prev")}
        className="flex flex-1 items-center justify-center rounded-[28px] bg-white text-[40px] font-semibold shadow-[0_1px_3px_rgba(26,35,50,0.08)] active:bg-[#E4E9EF]"
      >
        Anterior
      </button>
      <button
        type="button"
        onClick={() => send("next")}
        className="flex flex-1 items-center justify-center rounded-[28px] bg-white text-[40px] font-semibold shadow-[0_1px_3px_rgba(26,35,50,0.08)] active:bg-[#E4E9EF]"
      >
        Siguiente
      </button>
    </main>
  );
}
