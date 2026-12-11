"use client";

import { useEffect } from "react";

export function Mando() {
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

  const send = (command: "next" | "prev") => {
    void fetch("/api/mando", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orden: command }),
      cache: "no-store",
    }).catch(() => undefined);
  };

  const title = "Mando";

  return (
    <main className="flex h-dvh flex-col gap-6 bg-[#F3F6F9] px-6 py-8 text-[#1A2332] touch-manipulation">
      <header>
        <h1 className="text-[32px] font-semibold leading-tight">{title}</h1>
        <p className="mt-3 text-[22px] font-medium text-[#3E4C5C]">Los botones mueven la pantalla del computador.</p>
      </header>
      <button
        type="button"
        onClick={() => send("prev")}
        className="flex flex-1 items-center justify-center rounded-[28px] bg-white text-[40px] font-semibold shadow-[0_1px_3px_rgba(26,35,50,0.08)] touch-manipulation active:bg-[#E4E9EF]"
      >
        Anterior
      </button>
      <button
        type="button"
        onClick={() => send("next")}
        className="flex flex-1 items-center justify-center rounded-[28px] bg-white text-[40px] font-semibold shadow-[0_1px_3px_rgba(26,35,50,0.08)] touch-manipulation active:bg-[#E4E9EF]"
      >
        Siguiente
      </button>
    </main>
  );
}
