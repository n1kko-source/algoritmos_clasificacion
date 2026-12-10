"use client";

import { useEffect, useRef, useState } from "react";
import type { DataConnection } from "peerjs";

type RemoteState = {
  index: number;
  total: number;
  title: string;
};

function isState(data: unknown): data is RemoteState {
  if (!data || typeof data !== "object") return false;
  const row = data as Record<string, unknown>;
  return typeof row.index === "number" && typeof row.total === "number" && typeof row.title === "string";
}

export function Mando() {
  const [state, setState] = useState<RemoteState | null>(null);
  const [missingSala, setMissingSala] = useState(false);
  const connRef = useRef<DataConnection | null>(null);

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
    const sala = new URLSearchParams(window.location.search).get("sala");
    if (!sala) {
      setMissingSala(true);
      return;
    }
    let dead = false;
    let peer: { destroy: () => void } | null = null;

    (async () => {
      const { default: Peer } = await import("peerjs");
      if (dead) return;
      const created = new Peer();
      peer = created;
      let tries = 0;
      const connect = () => {
        if (dead || tries >= 4) return;
        tries += 1;
        const conn = created.connect(sala, { reliable: true });
        connRef.current = conn;
        conn.on("data", (data: unknown) => {
          if (isState(data)) setState(data);
        });
        conn.on("error", () => {
          window.setTimeout(connect, 700);
        });
      };
      created.on("open", connect);
    })();

    return () => {
      dead = true;
      peer?.destroy();
    };
  }, []);

  const send = (command: "next" | "prev") => {
    const conn = connRef.current;
    if (conn?.open) conn.send(command);
  };

  const total = state?.total ?? 0;
  const n = state ? state.index + 1 : 0;
  const title = state?.title ?? (missingSala ? "Sin sala" : "Conectando");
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
