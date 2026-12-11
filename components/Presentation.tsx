"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { Mando } from "@/components/Mando";
import { SlideBody } from "@/components/SlideBody";
import { slides } from "@/lib/slides";

type Nav = { index: number; step: number; dir: number };

function ExpandIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden className="mr-2 inline-block align-[-3px]">
      <path
        d="M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Presentation() {
  const [role, setRole] = useState<"desk" | "phone" | null>(null);

  useEffect(() => {
    const phone = window.matchMedia("(pointer: coarse)").matches && window.matchMedia("(max-width: 900px)").matches;
    setRole(phone ? "phone" : "desk");
  }, []);

  if (role === "phone") return <Mando />;
  if (role !== "desk") return <div className="h-screen w-screen bg-[#F3F6F9]" />;
  return <Desk />;
}

function Desk() {
  const [nav, setNav] = useState<Nav>({ index: 0, step: 0, dir: 1 });
  const [full, setFull] = useState(false);
  const [linked, setLinked] = useState(false);
  const [mandoUrl, setMandoUrl] = useState<string | null>(null);
  const nextRef = useRef<() => void>(() => undefined);
  const prevRef = useRef<() => void>(() => undefined);

  const next = useCallback(() => {
    setNav((current) => {
      const slide = slides[current.index];
      if (current.step < slide.steps - 1) return { ...current, step: current.step + 1, dir: 1 };
      if (current.index < slides.length - 1) return { index: current.index + 1, step: 0, dir: 1 };
      return current;
    });
  }, []);

  const prev = useCallback(() => {
    setNav((current) => {
      if (current.step > 0) return { ...current, step: current.step - 1, dir: -1 };
      if (current.index > 0) {
        const index = current.index - 1;
        return { index, step: slides[index].steps - 1, dir: -1 };
      }
      return current;
    });
  }, []);

  nextRef.current = next;
  prevRef.current = prev;

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void document.documentElement.requestFullscreen().catch(() => undefined);
  }, []);

  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    void fetch("/api/sala", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tipo: "presentacion",
        index: nav.index,
        step: nav.step,
        title: slides[nav.index].title,
        total: slides.length,
        steps: slides[nav.index].steps,
      }),
    }).catch(() => undefined);
    return () => ctrl.abort();
  }, [nav.index, nav.step]);

  useEffect(() => {
    const ctrl = new AbortController();
    let lastId = -1;
    const run = async () => {
      while (!ctrl.signal.aborted) {
        const timeout = new AbortController();
        const timer = window.setTimeout(() => timeout.abort(), 2500);
        const stopTimeout = () => timeout.abort();
        ctrl.signal.addEventListener("abort", stopTimeout);
        try {
          const res = await fetch(`/api/sala?canal=comandos&since=${lastId}&t=${Date.now()}`, {
            signal: timeout.signal,
            cache: "no-store",
          });
          if (!res.ok) throw new Error("sala");
          const data = (await res.json()) as { commands?: { id: number; cmd: "next" | "prev" }[]; latest?: number; mando?: boolean };
          if (ctrl.signal.aborted) return;
          setLinked(Boolean(data.mando));
          if (lastId < 0) {
            lastId = data.latest ?? 0;
            continue;
          }
          for (const item of data.commands ?? []) {
            if (item.id <= lastId) continue;
            lastId = item.id;
            if (item.cmd === "next") nextRef.current();
            else prevRef.current();
          }
        } catch {
          if (ctrl.signal.aborted) return;
          await new Promise((resolve) => window.setTimeout(resolve, 200));
        } finally {
          window.clearTimeout(timer);
          ctrl.signal.removeEventListener("abort", stopTimeout);
        }
      }
    };
    void run();
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    const current = window.location.hostname;
    const virtual = current.startsWith("192.168.56.") || current.startsWith("192.168.232.");
    void fetch("/api/host", { signal: ctrl.signal, cache: "no-store" })
      .then((res) => res.json())
      .then((data: { ips?: string[] }) => {
        const ips = data.ips ?? [];
        const onLan = current !== "localhost" && current !== "127.0.0.1" && !virtual && ips.includes(current);
        const ip = onLan ? current : ips[0];
        if (!ip) return;
        const port = window.location.port ? `:${window.location.port}` : "";
        setMandoUrl(`http://${ip}${port}/mando`);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown" || event.key === " ") {
        event.preventDefault();
        next();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        prev();
      } else if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        toggleFull();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, toggleFull]);

  const onPointer = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    if (x <= rect.width * 0.08) prev();
    else if (x >= rect.width * 0.92) next();
  };

  const slide = slides[nav.index];

  return (
    <div
      className={`flex h-screen w-screen items-center justify-center text-[#1A2332] ${nav.index === 0 ? "bg-white" : "bg-[#F3F6F9]"}`}
    >
      <div
        data-frame
        data-index={nav.index}
        data-step={nav.step}
        className={`relative select-none overflow-hidden ${nav.index === 0 ? "bg-white" : "bg-[#F3F6F9]"}`}
        style={{
          width: "min(100vw, calc(100vh * 16 / 9))",
          height: "min(100vh, calc(100vw * 9 / 16))",
          containerType: "size",
        }}
        onClick={onPointer}
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={nav.index}
            initial={{ opacity: 0, x: nav.dir >= 0 ? 28 : -28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: nav.dir >= 0 ? -28 : 28 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            {nav.index === 0 ? (
              <SlideBody index={0} step={nav.step} />
            ) : (
              <div className="flex h-full flex-col px-[4cqw] pb-[2.6cqw] pt-[2.8cqw]">
                <header>
                  <h1 className="slide-title">{slide.title}</h1>
                  <div className="mt-[0.7cqw] h-[0.22cqw] w-[3.2cqw] rounded-full" style={{ background: slide.accent }} />
                </header>
                <div className="mt-[1.5cqw] min-h-0 flex-1">
                  <SlideBody index={nav.index} step={nav.step} />
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {full ? null : (
        <button
          type="button"
          onClick={toggleFull}
          className="fixed right-5 top-5 z-20 rounded-full bg-[#1A2332] px-5 py-3 text-[16px] font-semibold text-white shadow-[0_10px_30px_rgba(26,35,50,0.18)]"
        >
          <ExpandIcon />
          Presentar
        </button>
      )}
      {linked || !mandoUrl ? null : (
        <aside className="fixed bottom-4 left-1/2 z-20 w-[min(92vw,300px)] -translate-x-1/2 rounded-2xl bg-white px-4 py-3 text-[#1A2332] shadow-[0_10px_30px_rgba(26,35,50,0.16)]">
          <p className="text-[15px] font-semibold">Mando del celular</p>
          <p className="mt-1 text-[13px] leading-snug text-[#3E4C5C]">Escanea con el celular, en la misma red Wi-Fi. Los botones mueven esta pantalla.</p>
          <div className="mt-3 flex justify-center rounded-xl bg-white">
            <QRCodeSVG value={mandoUrl} size={148} bgColor="#ffffff" fgColor="#1A2332" level="M" />
          </div>
          <p className="mt-2 break-all text-center text-[12px] text-[#3E4C5C]">{mandoUrl}</p>
        </aside>
      )}
    </div>
  );
}
