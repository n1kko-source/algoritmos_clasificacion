"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { Mando } from "@/components/Mando";
import { SlideBody } from "@/components/SlideBody";
import { slides } from "@/lib/slides";

type Nav = { index: number; step: number; dir: number };

let openDeck: EventSource | null = null;
let appliedSeq = 0;

function connectDeck(
  since: number,
  onCommand: (command: string) => void,
  onStatus: (open: boolean) => void,
) {
  openDeck?.close();
  const source = new EventSource(`/api/mando/events?since=${since}`);
  openDeck = source;
  source.onopen = () => {
    if (openDeck === source) onStatus(true);
  };
  source.onerror = () => {
    if (openDeck === source) onStatus(false);
  };
  source.onmessage = (event) => {
    if (openDeck !== source) return;
    let seq = Number.NaN;
    let command = "";
    try {
      const data = JSON.parse(String(event.data)) as { seq?: unknown; cmd?: unknown };
      seq = Number(data.seq);
      command = String(data.cmd ?? "");
    } catch {
      return;
    }
    if (!Number.isFinite(seq) || seq <= appliedSeq) return;
    appliedSeq = seq;
    if (command === "next" || command === "prev") onCommand(command);
  };
  return source;
}

function releaseDeck(source: EventSource | null) {
  source?.close();
  if (source && openDeck === source) openDeck = null;
}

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
  const [listening, setListening] = useState(false);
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
    let alive = true;
    let source: EventSource | null = null;
    let failTimer = 0;
    setMandoUrl(`${window.location.origin}/mando.html`);
    const markOpen = () => {
      window.clearTimeout(failTimer);
      if (alive) setListening(true);
    };
    const markClosed = () => {
      window.clearTimeout(failTimer);
      failTimer = window.setTimeout(() => {
        if (alive) setListening(false);
      }, 2500);
    };
    const timer = window.setTimeout(() => {
      void (async () => {
        if (!alive) return;
        let since = appliedSeq;
        try {
          const res = await fetch("/api/mando", { cache: "no-store" });
          const data = (await res.json()) as { ok?: boolean; seq?: unknown };
          const seq = Number(data.seq);
          if (res.ok && data.ok && Number.isFinite(seq) && seq > since) since = seq;
        } catch {
          since = appliedSeq;
        }
        if (!alive) return;
        if (since > appliedSeq) appliedSeq = since;
        source = connectDeck(
          appliedSeq,
          (command) => {
            if (!alive) return;
            if (command === "next") nextRef.current();
            else if (command === "prev") prevRef.current();
          },
          (open) => {
            if (open) markOpen();
            else markClosed();
          },
        );
      })();
    }, 0);
    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.clearTimeout(failTimer);
      releaseDeck(source);
    };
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
      <aside className="fixed bottom-4 left-4 z-20 w-[min(92vw,300px)] rounded-2xl bg-white px-4 py-3 text-[#1A2332] shadow-[0_10px_30px_rgba(26,35,50,0.16)]">
        <p className="text-[15px] font-semibold">{listening ? "Mando escuchando" : "Mando desconectado"}</p>
        {mandoUrl ? (
          <>
            <p className="mt-1 text-[13px] leading-snug text-[#3E4C5C]">Ábrela en el celular.</p>
            <div className="mt-3 flex justify-center rounded-xl bg-white">
              <QRCodeSVG value={mandoUrl} size={148} bgColor="#ffffff" fgColor="#1A2332" level="M" />
            </div>
            <p className="mt-2 break-all text-center text-[16px] font-semibold">{mandoUrl}</p>
          </>
        ) : null}
      </aside>
    </div>
  );
}
