"use client";

import { useEffect, useRef, useState } from "react";

type RemoteState = {
  index: number;
  step: number;
  steps: number;
  total: number;
  title: string;
};

function moveLocal(current: RemoteState, command: "next" | "prev"): RemoteState {
  if (command === "next") {
    if (current.step + 1 < current.steps) return { ...current, step: current.step + 1 };
    if (current.index + 1 < current.total) return { ...current, index: current.index + 1, step: 0, steps: 1, title: "…" };
    return current;
  }
  if (current.step > 0) return { ...current, step: current.step - 1 };
  if (current.index > 0) return { ...current, index: current.index - 1, step: 0, steps: 1, title: "…" };
  return current;
}

function isState(data: unknown): data is RemoteState & { published: boolean } {
  if (!data || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return (
    typeof row.index === "number" &&
    typeof row.step === "number" &&
    typeof row.steps === "number" &&
    typeof row.total === "number" &&
    typeof row.title === "string"
  );
}

export function Mando() {
  const [state, setState] = useState<RemoteState | null>(null);
  const [waiting, setWaiting] = useState(true);
  const pollRef = useRef<AbortController | null>(null);
  const lastSent = useRef(0);
  const holdUntil = useRef(0);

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
    let stopped = false;
    const run = async () => {
      while (!stopped) {
        const ctrl = new AbortController();
        pollRef.current = ctrl;
        try {
          const res = await fetch(`/api/sala?canal=estado&t=${Date.now()}`, { signal: ctrl.signal, cache: "no-store" });
          if (!res.ok) throw new Error("sala");
          const data: unknown = await res.json();
          if (!stopped && isState(data) && Date.now() >= holdUntil.current) {
            if (data.published && data.total > 0) {
              setState({ index: data.index, step: data.step, steps: data.steps, total: data.total, title: data.title });
              setWaiting(false);
            } else {
              setState(null);
              setWaiting(true);
            }
          }
        } catch {
          if (stopped) return;
        }
        if (stopped) return;
        await new Promise((resolve) => window.setTimeout(resolve, 350));
      }
    };
    void run();
    return () => {
      stopped = true;
      pollRef.current?.abort();
    };
  }, []);

  const send = (command: "next" | "prev", minGap = 80) => {
    const now = Date.now();
    if (now - lastSent.current < minGap) return;
    lastSent.current = now;
    holdUntil.current = now + 900;
    setState((current) => (current ? moveLocal(current, command) : current));
    const post = async (left: number) => {
      try {
        const res = await fetch("/api/sala", {
          method: "POST",
          headers: { "content-type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({ tipo: "mando", orden: command }),
        });
        if (!res.ok) throw new Error("sala");
      } catch {
        if (left > 0) {
          await new Promise((resolve) => window.setTimeout(resolve, 180));
          await post(left - 1);
        }
      }
    };
    void post(2);
  };

  const total = state?.total ?? 0;
  const n = state ? state.index + 1 : 0;
  const title = state?.title ?? (waiting ? "Abre la presentación en el computador" : "Conectando");
  const progress = total > 0 ? (n / total) * 100 : 0;

  return (
    <main className="flex h-dvh flex-col gap-6 bg-[#F3F6F9] px-6 py-8 text-[#1A2332] touch-manipulation">
      <header>
        <h1 className="text-[32px] font-semibold leading-tight">{title}</h1>
        <p className="mt-3 text-[28px] font-medium tabular-nums text-[#3E4C5C]">
          {total > 0 ? `${n} / ${total}` : "— / —"}
        </p>
        {state && state.steps > 1 ? (
          <p className="mt-1 text-[22px] font-medium tabular-nums text-[#3E4C5C]">
            Paso {state.step + 1} de {state.steps}
          </p>
        ) : null}
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#E4E9EF]" aria-hidden>
          <div className="h-full rounded-full bg-[#1A2332] transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </header>
      <button
        type="button"
        onPointerDown={(event) => {
          event.preventDefault();
          send("prev");
        }}
        onClick={() => send("prev", 450)}
        className="flex flex-1 items-center justify-center rounded-[28px] bg-white text-[40px] font-semibold shadow-[0_1px_3px_rgba(26,35,50,0.08)] touch-manipulation active:bg-[#E4E9EF]"
      >
        Anterior
      </button>
      <button
        type="button"
        onPointerDown={(event) => {
          event.preventDefault();
          send("next");
        }}
        onClick={() => send("next", 450)}
        className="flex flex-1 items-center justify-center rounded-[28px] bg-white text-[40px] font-semibold shadow-[0_1px_3px_rgba(26,35,50,0.08)] touch-manipulation active:bg-[#E4E9EF]"
      >
        Siguiente
      </button>
    </main>
  );
}
