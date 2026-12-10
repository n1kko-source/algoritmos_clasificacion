"use client";

import { useEffect, useRef, useState } from "react";
import { max } from "d3-array";
import { select } from "d3-selection";
import { scaleBand, scaleLinear, scaleLog, scalePoint, scaleRadial } from "d3-scale";
import { arc, line } from "d3-shape";
import { easeCubicOut } from "d3-ease";
import { interpolateNumber } from "d3-interpolate";
import "d3-transition";
import { BETTER, GRID, INK, MUTED, STONE, WORSE } from "@/lib/theme";
import { formatCount, formatKappa, formatPct } from "@/lib/format";

const DURATION = 800;

function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [fontTick, setFontTick] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let dead = false;
    void document.fonts?.ready.then(() => {
      if (!dead) setFontTick((n) => n + 1);
    });
    return () => {
      dead = true;
    };
  }, []);

  return { ref, ...box, fontTick };
}

function textWidth(text: string, fontSize: number): number {
  if (typeof document === "undefined") return text.length * fontSize * 0.56;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return text.length * fontSize * 0.56;
  ctx.font = `500 ${fontSize}px Manrope, sans-serif`;
  return ctx.measureText(text).width;
}

function mountSvg(host: HTMLDivElement, w: number, h: number, aria: string) {
  const svg = select(host).selectAll<SVGSVGElement, null>("svg").data([null]).join("svg");
  svg
    .attr("width", w)
    .attr("height", h)
    .attr("viewBox", `0 0 ${w} ${h}`)
    .attr("role", "img")
    .attr("aria-label", aria)
    .style("font-family", "inherit")
    .style("display", "block")
    .style("overflow", "visible");
  svg.selectAll("*").interrupt();
  svg.selectAll("*").remove();
  return svg;
}

function labelSize(row: number) {
  return Math.max(11, Math.min(21, row / 1.62));
}

function spreadY(items: { key: string; y: number }[], gap: number, minY: number, maxY: number) {
  const rows = items.map((item) => ({ ...item })).sort((a, b) => a.y - b.y || a.key.localeCompare(b.key));
  const placed = new Map<string, number>();
  if (rows.length === 0) return placed;
  for (let pass = 0; pass < 4; pass += 1) {
    for (let i = 1; i < rows.length; i += 1) {
      const floor = rows[i - 1].y + gap;
      if (rows[i].y < floor) rows[i].y = floor;
    }
    const overflow = rows[rows.length - 1].y - maxY;
    if (overflow > 0) rows.forEach((row) => {
      row.y -= overflow;
    });
    const under = minY - rows[0].y;
    if (under > 0) rows.forEach((row) => {
      row.y += under;
    });
  }
  rows.forEach((row) => placed.set(row.key, row.y));
  return placed;
}

function countUp(
  node: SVGTextElement,
  from: number,
  to: number,
  format: (value: number) => string,
) {
  const interp = interpolateNumber(from, to);
  return (t: number) => {
    node.textContent = format(interp(t));
  };
}

type ClassSlice = { label: string; value: number };

export function RadialBars({
  data,
  color,
  aria,
  markBelow,
}: {
  data: ClassSlice[];
  color: string;
  aria: string;
  markBelow?: number;
}) {
  const { ref, w, h, fontTick } = useBox();

  useEffect(() => {
    const host = ref.current;
    if (!host || w < 40 || h < 40 || data.length === 0) return;
    const svg = mountSvg(host, w, h, aria);
    const peak = Math.max(...data.map((d) => d.value), 1);
    let font = Math.max(14, Math.min(26, Math.min(w, h) / (data.length > 3 ? 15 : 11)));
    let allowance = font * 4;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const widest = Math.max(
        ...data.map((d) =>
          Math.max(textWidth(formatCount(d.value), font * 1.12), textWidth(d.label, font * 0.82)),
        ),
      );
      allowance = Math.max(widest + font * 0.7, font * 3.5);
      const room = Math.min(w, h) / 2 - allowance;
      if (room >= Math.min(w, h) * 0.22 || font <= 13) break;
      font *= 0.88;
    }
    const outerRadius = Math.max(28, Math.min(w, h) / 2 - allowance);
    const innerRadius = outerRadius * 0.16;
    const cx = w / 2;
    const cy = h / 2;
    const angle = scaleBand<string>()
      .domain(data.map((d) => d.label))
      .range([0, Math.PI * 2])
      .align(0);
    const radius = scaleRadial().domain([0, peak]).range([innerRadius, outerRadius]);
    const marked = (d: ClassSlice) => markBelow != null && d.value < markBelow;

    function sector(start: number, end: number, outer: number) {
      return (
        arc().cornerRadius(3)({
          innerRadius,
          outerRadius: Math.max(innerRadius, outer),
          startAngle: start,
          endAngle: end,
          padAngle: 0.02,
        }) ?? ""
      );
    }

    const track = svg.append("g").attr("transform", `translate(${cx},${cy})`);
    track
      .selectAll("path")
      .data(data)
      .join("path")
      .attr("fill", GRID)
      .attr("d", (d) => {
        const start = angle(d.label) ?? 0;
        return sector(start, start + angle.bandwidth(), outerRadius);
      });

    const bars = svg
      .append("g")
      .attr("transform", `translate(${cx},${cy})`)
      .selectAll("path")
      .data(data)
      .join("path")
      .attr("fill", color)
      .attr("fill-opacity", (d) => (markBelow != null && !marked(d) ? 0.34 : 1))
      .attr("stroke", (d) => (marked(d) ? color : "none"))
      .attr("stroke-width", (d) => (marked(d) ? 1.6 : 0))
      .attr("d", (d) => {
        const start = angle(d.label) ?? 0;
        return sector(start, start + angle.bandwidth(), innerRadius);
      });

    const labels = svg.append("g");
    data.forEach((d) => {
      const start = angle(d.label) ?? 0;
      const mid = start + angle.bandwidth() / 2;
      const sx = Math.sin(mid);
      const sy = -Math.cos(mid);
      const nameSize = font * 0.82;
      const countSize = font * 1.12;
      const lx = cx + sx * (outerRadius + font * 0.55);
      let ly = cy + sy * (outerRadius + font * 0.85);
      if (sy < -0.35) ly -= nameSize * 1.2;
      const anchor = sx > 0.2 ? "start" : sx < -0.2 ? "end" : "middle";
      const group = labels.append("text").attr("text-anchor", anchor).attr("opacity", 0);
      group
        .append("tspan")
        .attr("x", lx)
        .attr("y", ly)
        .attr("fill", marked(d) || markBelow == null ? color : INK)
        .attr("font-size", countSize)
        .attr("font-weight", 700)
        .style("font-variant-numeric", "tabular-nums")
        .text(formatCount(0));
      group
        .append("tspan")
        .attr("x", lx)
        .attr("dy", nameSize * 1.15)
        .attr("fill", marked(d) ? color : MUTED)
        .attr("font-size", nameSize)
        .attr("font-weight", marked(d) ? 700 : 500)
        .text(d.label);
      const line = labels
        .append("line")
        .attr("x1", cx + sx * radius(d.value))
        .attr("y1", cy + sy * radius(d.value))
        .attr("x2", cx + sx * (outerRadius + font * 0.2))
        .attr("y2", cy + sy * (outerRadius + font * 0.2))
        .attr("stroke", marked(d) ? color : GRID)
        .attr("stroke-width", 1.25)
        .attr("opacity", 0);
      group.datum({ line, value: d.value });
    });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const grow = (elapsed: number) => {
      bars.attr("d", (d) => {
        const start = angle(d.label) ?? 0;
        return sector(start, start + angle.bandwidth(), radius(d.value * elapsed));
      });
    };
    if (reduce) {
      grow(1);
      labels.selectAll<SVGTextElement, { value: number }>("text").attr("opacity", 1);
      labels.selectAll("text").each(function (datum) {
        const node = this as SVGTextElement;
        const value = (datum as { value: number }).value;
        const count = node.querySelector("tspan");
        if (count) count.textContent = formatCount(value);
      });
      labels.selectAll("line").attr("opacity", 1);
      return () => {
        svg.selectAll("*").interrupt();
      };
    }

    bars
      .transition()
      .duration(900)
      .ease(easeCubicOut)
      .attrTween("d", function (d) {
        const start = angle(d.label) ?? 0;
        const end = start + angle.bandwidth();
        const interp = interpolateNumber(0, d.value);
        return (t: number) => sector(start, end, radius(interp(t)));
      });
    labels
      .selectAll<SVGTextElement, { value: number }>("text")
      .transition()
      .delay(280)
      .duration(700)
      .ease(easeCubicOut)
      .attr("opacity", 1)
      .tween("text", function (datum) {
        const count = (this as SVGTextElement).querySelector("tspan");
        if (!count) return () => undefined;
        const interp = interpolateNumber(0, datum.value);
        return (t: number) => {
          count.textContent = formatCount(interp(t));
        };
      });
    labels.selectAll("line").transition().delay(280).duration(700).attr("opacity", 1);

    return () => {
      svg.selectAll("*").interrupt();
    };
  }, [aria, color, data, fontTick, h, markBelow, ref, w]);

  return <div ref={ref} className="h-full min-h-0 w-full" />;
}

export function LogBars({
  data,
  accent,
  aria,
}: {
  data: { label: string; seconds: number; highlight?: boolean }[];
  accent: string;
  aria: string;
}) {
  const { ref, w, h, fontTick } = useBox();

  useEffect(() => {
    const host = ref.current;
    if (!host || w < 40 || h < 40 || data.length === 0) return;
    const svg = mountSvg(host, w, h, aria);
    const samples = data.map((d) => (d.seconds >= 100 ? `${Math.round(d.seconds).toLocaleString("es-ES")} s` : `${d.seconds.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} s`));
    let font = labelSize((h - 36) / data.length);
    const widest = max(data, (d) => textWidth(d.label, font)) ?? 40;
    let gutter = Math.min(w * 0.42, Math.ceil(widest + font));
    const valueW = Math.ceil((max(samples, (label) => textWidth(label, font)) ?? 48) + font);
    if (gutter > w * 0.4) {
      font = Math.max(11, font * ((w * 0.36) / Math.max(gutter, 1)));
      gutter = Math.min(w * 0.42, Math.ceil((max(data, (d) => textWidth(d.label, font)) ?? 40) + font * 0.7));
    }
    const margin = { top: font * 0.4, right: valueW, bottom: font * 2.15, left: gutter };
    const innerW = Math.max(8, w - margin.left - margin.right);
    const innerH = Math.max(8, h - margin.top - margin.bottom);
    const row = innerH / data.length;
    font = Math.min(font, labelSize(row));
    const barH = Math.min(font * 0.82, row * 0.58);
    const x = scaleLog().domain([0.01, 2000]).range([0, innerW]).clamp(true);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
    const ticks = [0.01, 1, 100, 1000];

    ticks.forEach((tick, i) => {
      const tx = x(tick);
      g.append("line")
        .attr("x1", tx)
        .attr("x2", tx)
        .attr("y1", 0)
        .attr("y2", innerH)
        .attr("stroke", GRID)
        .attr("stroke-width", 1);
      g.append("text")
        .attr("x", tx)
        .attr("y", innerH + font * 1.25)
        .attr("text-anchor", i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle")
        .attr("fill", MUTED)
        .attr("font-size", Math.max(11, font * 0.9))
        .attr("font-weight", 500)
        .text(tick >= 1000 ? "1.000" : tick >= 1 ? String(tick) : "0,01");
    });

    g.selectAll("text.cat")
      .data(data)
      .join("text")
      .attr("x", -font * 0.45)
      .attr("y", (_, i) => row * i + row / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", "end")
      .attr("fill", INK)
      .attr("font-size", font)
      .attr("font-weight", 500)
      .text((d) => d.label);

    g.selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", 0)
      .attr("y", (_, i) => row * i + (row - barH) / 2)
      .attr("height", barH)
      .attr("width", 0)
      .attr("rx", barH / 2)
      .attr("fill", (d) => (d.highlight ? accent : STONE))
      .transition()
      .duration(DURATION)
      .ease(easeCubicOut)
      .attr("width", (d) => Math.max(2, x(Math.max(d.seconds, 0.01))));

    g.selectAll("text.val")
      .data(data)
      .join("text")
      .attr("x", (d) => x(Math.max(d.seconds, 0.01)) + font * 0.35)
      .attr("y", (_, i) => row * i + row / 2)
      .attr("dy", "0.35em")
      .attr("fill", (d) => (d.highlight ? accent : INK))
      .attr("font-size", font)
      .attr("font-weight", 600)
      .style("font-variant-numeric", "tabular-nums")
      .text("0 s")
      .transition()
      .duration(DURATION)
      .ease(easeCubicOut)
      .tween("text", function (d) {
        const node = this as SVGTextElement;
        const interp = interpolateNumber(0, d.seconds);
        return (t: number) => {
          const value = interp(t);
          node.textContent =
            d.seconds >= 100
              ? `${Math.round(value).toLocaleString("es-ES")} s`
              : `${value.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 })} s`;
        };
      });

    return () => {
      svg.selectAll("*").interrupt();
    };
  }, [accent, aria, data, fontTick, h, ref, w]);

  return <div ref={ref} className="h-full min-h-0 w-full" />;
}

export function GroupedBars({
  data,
  accent,
  aria,
}: {
  data: { label: string; accuracy: number; kappa: number; winner?: boolean }[];
  accent: string;
  aria: string;
}) {
  const { ref, w, h, fontTick } = useBox();

  useEffect(() => {
    const host = ref.current;
    if (!host || w < 40 || h < 40 || data.length === 0) return;
    const svg = mountSvg(host, w, h, aria);
    const rowGuess = (h - 36) / data.length;
    let font = Math.max(11, Math.min(18, rowGuess / 2.5));
    const nameW = max(data, (d) => textWidth(d.label, font)) ?? 48;
    const valueW = Math.ceil(
      Math.max(
        max(data, (d) => textWidth(formatPct(d.accuracy), font)) ?? 48,
        max(data, (d) => textWidth(formatKappa(d.kappa), font)) ?? 36,
      ) + font,
    );
    let gutter = Math.min(w * 0.38, Math.ceil(nameW + font));
    if (gutter > w * 0.36) {
      font = Math.max(11, font * ((w * 0.32) / gutter));
      gutter = Math.min(w * 0.38, Math.ceil((max(data, (d) => textWidth(d.label, font)) ?? 48) + font * 0.6));
    }
    const margin = { top: font * 0.45, right: valueW, bottom: font * 0.3, left: gutter };
    const innerW = Math.max(8, w - margin.left - margin.right);
    const innerH = Math.max(8, h - margin.top - margin.bottom);
    const row = innerH / data.length;
    font = Math.min(font, Math.max(11, row / 2.55));
    const barH = Math.min(font * 0.78, (row - 4) / 2.35);
    const x = scaleLinear().domain([0, 100]).range([0, innerW]);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    g.selectAll("rect.band")
      .data(data.filter((d) => d.winner))
      .join("rect")
      .attr("x", -gutter + 6)
      .attr("y", (d) => {
        const i = data.indexOf(d);
        return row * i + 1;
      })
      .attr("width", gutter + innerW + valueW - 10)
      .attr("height", row - 2)
      .attr("rx", 10)
      .attr("fill", `${accent}16`);

    const rows = data.flatMap((d, i) => [
      { ...d, kind: "acc" as const, value: d.accuracy, y: row * i + row / 2 - barH * 0.62, color: accent },
      { ...d, kind: "kap" as const, value: d.kappa * 100, y: row * i + row / 2 + barH * 0.62, color: STONE },
    ]);

    g.selectAll("rect.track")
      .data(rows)
      .join("rect")
      .attr("class", "track")
      .attr("x", 0)
      .attr("y", (d) => d.y - barH / 2)
      .attr("width", innerW)
      .attr("height", barH)
      .attr("rx", barH / 2)
      .attr("fill", GRID);

    g.selectAll("text.cat")
      .data(data)
      .join("text")
      .attr("x", -font * 0.45)
      .attr("y", (_, i) => row * i + row / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", "end")
      .attr("fill", (d) => (d.winner ? accent : INK))
      .attr("font-size", font)
      .attr("font-weight", (d) => (d.winner ? 700 : 500))
      .text((d) => d.label);

    g.selectAll("rect.bar")
      .data(rows)
      .join("rect")
      .attr("class", "bar")
      .attr("x", 0)
      .attr("y", (d) => d.y - barH / 2)
      .attr("height", barH)
      .attr("width", 0)
      .attr("rx", barH / 2)
      .attr("fill", (d) => d.color)
      .transition()
      .duration(DURATION)
      .ease(easeCubicOut)
      .attr("width", (d) => x(d.value));

    g.selectAll("text.val")
      .data(rows)
      .join("text")
      .attr("x", (d) => x(d.value) + font * 0.35)
      .attr("y", (d) => d.y)
      .attr("dy", "0.35em")
      .attr("fill", (d) => (d.kind === "acc" ? accent : MUTED))
      .attr("font-size", font * 0.92)
      .attr("font-weight", 600)
      .style("font-variant-numeric", "tabular-nums")
      .text("0")
      .transition()
      .duration(DURATION)
      .ease(easeCubicOut)
      .tween("text", function (d) {
        const node = this as SVGTextElement;
        const target = d.kind === "acc" ? d.accuracy : d.kappa;
        const interp = interpolateNumber(0, target);
        return (t: number) => {
          node.textContent = d.kind === "acc" ? formatPct(interp(t)) : formatKappa(interp(t));
        };
      });

    return () => {
      svg.selectAll("*").interrupt();
    };
  }, [accent, aria, data, fontTick, h, ref, w]);

  const swatch = "block h-[0.85cqw] w-[0.85cqw] shrink-0 rounded-[0.16cqw]";
  const keyText = "inline-flex items-center gap-[0.4cqw] text-[1.15cqw] font-semibold leading-none";
  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="mb-[0.45cqw] flex items-center gap-[1.4cqw]">
        <span className={keyText} style={{ color: INK }}>
          <span className={swatch} style={{ background: accent }} />
          Acierto
        </span>
        <span className={keyText} style={{ color: INK }}>
          <span className={swatch} style={{ background: STONE }} />
          Kappa, de 0 a 1
        </span>
      </div>
      <div ref={ref} className="min-h-0 w-full flex-1" />
    </div>
  );
}

export type SlopeSeries = {
  label: string;
  values: number[];
  color?: string;
};

function tone(series: SlopeSeries) {
  if (series.color) return series.color;
  if (series.values.length >= 2 && series.values[series.values.length - 1] >= series.values[0]) return BETTER;
  if (series.values.length >= 2) return WORSE;
  return INK;
}

export function SlopeChart({
  columns,
  series,
  format,
  aria,
  domainMin,
  domainMax,
}: {
  columns: string[];
  series: SlopeSeries[];
  format: (value: number) => string;
  aria: string;
  domainMin?: number;
  domainMax?: number;
}) {
  const { ref, w, h, fontTick } = useBox();

  useEffect(() => {
    const host = ref.current;
    if (!host || w < 40 || h < 40 || series.length === 0 || columns.length < 2) return;
    const svg = mountSvg(host, w, h, aria);
    const multi = series.length > 1;
    const vals = series.flatMap((item) => item.values);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const fixed = domainMin !== undefined && domainMax !== undefined;
    const span = Math.max(hi - lo, 0.4);
    const y0 = fixed ? domainMin : lo - span * 0.28;
    const y1 = fixed ? domainMax : hi + span * 0.28;
    let font = Math.max(12, Math.min(18, h / (multi ? series.length * 2.4 : 8)));
    const nameW = multi ? (max(series, (item) => textWidth(item.label, font)) ?? 40) : 0;
    const valueW = max(vals, (value) => textWidth(format(value), font)) ?? 40;
    const margin = multi
      ? {
          top: font * 2.1,
          right: valueW + font * 1.1,
          bottom: font * 0.8,
          left: nameW + valueW + font * 1.8,
        }
      : {
          top: font * 2.3,
          right: font,
          bottom: font * 2.4,
          left: textWidth("100", font) + font * 1.4,
        };
    const innerW = Math.max(8, w - margin.left - margin.right);
    const innerH = Math.max(8, h - margin.top - margin.bottom);
    font = Math.max(11, Math.min(font, multi ? innerH / (series.length * 1.7) : 18));
    const y = scaleLinear().domain([y0, y1]).range([innerH, 0]);
    const x = scalePoint()
      .domain(columns)
      .range([0, innerW])
      .padding(multi ? 0 : 0.18);
    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    columns.forEach((column) => {
      g.append("text")
        .attr("x", x(column) ?? 0)
        .attr("y", multi ? -font * 0.85 : innerH + font * 1.45)
        .attr("text-anchor", "middle")
        .attr("fill", MUTED)
        .attr("font-size", font * 0.92)
        .attr("font-weight", 600)
        .text(column);
    });

    if (!multi) {
      [0, 50, 100].forEach((tick) => {
        if (tick < y0 - 0.01 || tick > y1 + 0.01) return;
        g.append("line")
          .attr("x1", 0)
          .attr("x2", innerW)
          .attr("y1", y(tick))
          .attr("y2", y(tick))
          .attr("stroke", GRID);
        g.append("text")
          .attr("x", -font * 0.45)
          .attr("y", y(tick))
          .attr("dy", "0.35em")
          .attr("text-anchor", "end")
          .attr("fill", MUTED)
          .attr("font-size", font * 0.9)
          .attr("font-weight", 500)
          .text(String(tick));
      });
    }

    const pathGen = line<{ x: number; y: number }>()
      .x((d) => d.x)
      .y((d) => d.y);

    series.forEach((item) => {
      const color = tone(item);
      const points = item.values.map((value, i) => ({ x: x(columns[i]) ?? 0, y: y(value) }));
      const path = g
        .append("path")
        .attr("fill", "none")
        .attr("stroke", color)
        .attr("stroke-width", Math.max(2.5, font * 0.18))
        .attr("stroke-linecap", "round")
        .attr("stroke-linejoin", "round")
        .attr("d", pathGen(points) ?? "");
      const length = path.node()?.getTotalLength() ?? 0;
      path
        .attr("stroke-dasharray", length)
        .attr("stroke-dashoffset", length)
        .transition()
        .duration(DURATION)
        .ease(easeCubicOut)
        .attr("stroke-dashoffset", 0);

      g.selectAll(`circle.${item.label.replace(/\s/g, "")}`)
        .data(points)
        .join("circle")
        .attr("cx", (d) => d.x)
        .attr("cy", (d) => d.y)
        .attr("r", 0)
        .attr("fill", color)
        .attr("stroke", "#FFFFFF")
        .attr("stroke-width", 2)
        .transition()
        .duration(DURATION)
        .ease(easeCubicOut)
        .attr("r", Math.max(4, font * 0.28));
    });

    if (multi) {
      const gap = font * 1.45;
      const left = spreadY(
        series.map((item) => ({ key: item.label, y: y(item.values[0]) })),
        gap,
        font * 0.4,
        innerH - font * 0.2,
      );
      const right = spreadY(
        series.map((item) => ({ key: item.label, y: y(item.values[item.values.length - 1]) })),
        gap,
        font * 0.4,
        innerH - font * 0.2,
      );
      series.forEach((item) => {
        const color = tone(item);
        const yLeft = left.get(item.label) ?? y(item.values[0]);
        const yRight = right.get(item.label) ?? y(item.values[item.values.length - 1]);
        const pointLeft = y(item.values[0]);
        const pointRight = y(item.values[item.values.length - 1]);
        if (Math.abs(yLeft - pointLeft) > 5) {
          g.append("line")
            .attr("x1", 0)
            .attr("x2", -font * 0.35)
            .attr("y1", pointLeft)
            .attr("y2", yLeft)
            .attr("stroke", color)
            .attr("stroke-width", 1)
            .attr("opacity", 0.55);
        }
        if (Math.abs(yRight - pointRight) > 5) {
          g.append("line")
            .attr("x1", innerW)
            .attr("x2", innerW + font * 0.35)
            .attr("y1", pointRight)
            .attr("y2", yRight)
            .attr("stroke", color)
            .attr("stroke-width", 1)
            .attr("opacity", 0.55);
        }
        g.append("text")
          .attr("x", -valueW - font * 0.9)
          .attr("y", yLeft)
          .attr("dy", "0.35em")
          .attr("text-anchor", "end")
          .attr("fill", INK)
          .attr("font-size", font)
          .attr("font-weight", 600)
          .text(item.label);
        const leftValue = g
          .append("text")
          .attr("x", -font * 0.55)
          .attr("y", yLeft)
          .attr("dy", "0.35em")
          .attr("text-anchor", "end")
          .attr("fill", color)
          .attr("font-size", font)
          .attr("font-weight", 600)
          .style("font-variant-numeric", "tabular-nums")
          .text(format(0));
        const rightValue = g
          .append("text")
          .attr("x", innerW + font * 0.55)
          .attr("y", yRight)
          .attr("dy", "0.35em")
          .attr("fill", color)
          .attr("font-size", font)
          .attr("font-weight", 600)
          .style("font-variant-numeric", "tabular-nums")
          .text(format(0));
        leftValue
          .transition()
          .duration(DURATION)
          .ease(easeCubicOut)
          .tween("text", function () {
            return countUp(this as SVGTextElement, 0, item.values[0], format);
          });
        rightValue
          .transition()
          .duration(DURATION)
          .ease(easeCubicOut)
          .tween("text", function () {
            return countUp(this as SVGTextElement, 0, item.values[item.values.length - 1], format);
          });
      });
    } else {
      const item = series[0];
      g.selectAll("text.point")
        .data(item.values)
        .join("text")
        .attr("class", "point")
        .attr("text-anchor", "middle")
        .attr("x", (_, i) => x(columns[i]) ?? 0)
        .attr("y", (value) => y(value) - font * 0.85)
        .attr("fill", tone(item))
        .attr("font-size", font)
        .attr("font-weight", 700)
        .style("font-variant-numeric", "tabular-nums")
        .text(format(0))
        .transition()
        .duration(DURATION)
        .ease(easeCubicOut)
        .tween("text", function (value) {
          return countUp(this as SVGTextElement, 0, value as number, format);
        });
    }

    return () => {
      svg.selectAll("*").interrupt();
    };
  }, [aria, columns, domainMax, domainMin, fontTick, format, h, ref, series, w]);

  return <div ref={ref} className="h-full min-h-0 w-full" />;
}

export function Arcs({
  data,
  aria,
}: {
  data: { model: string; dataset: string; accuracy: number; kappa: number; color: string }[];
  aria: string;
}) {
  const { ref, w, h, fontTick } = useBox();

  useEffect(() => {
    const host = ref.current;
    if (!host || w < 40 || h < 40 || data.length === 0) return;
    const svg = mountSvg(host, w, h, aria);
    const font = Math.max(13, Math.min(22, w / 42));
    const colW = w / data.length;
    const radius = Math.max(42, Math.min(colW * 0.3, (h - font * 5.2) / 2));
    const thickness = Math.max(14, radius * 0.18);
    const cy = radius + font * 0.4;
    const ring = arc();

    data.forEach((d, i) => {
      const cx = colW * i + colW / 2;
      const g = svg.append("g").attr("transform", `translate(${cx},${cy})`);
      g.append("path")
        .attr(
          "d",
          ring({
            innerRadius: radius - thickness,
            outerRadius: radius,
            startAngle: 0,
            endAngle: Math.PI * 2,
          }) ?? "",
        )
        .attr("fill", GRID);
      const fore = g
        .append("path")
        .attr("fill", d.color)
        .attr(
          "d",
          ring({
            innerRadius: radius - thickness,
            outerRadius: radius,
            startAngle: 0,
            endAngle: 0,
          }) ?? "",
        );
      fore
        .transition()
        .duration(DURATION)
        .ease(easeCubicOut)
        .attrTween("d", () => {
          const interp = interpolateNumber(0, (Math.PI * 2 * d.accuracy) / 100);
          return (t: number) =>
            ring({
              innerRadius: radius - thickness,
              outerRadius: radius,
              startAngle: 0,
              endAngle: interp(t),
            }) ?? "";
        });

      const value = g
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "0.35em")
        .attr("fill", d.color)
        .attr("font-size", font * 1.25)
        .attr("font-weight", 700)
        .style("font-variant-numeric", "tabular-nums")
        .text(formatPct(0));
      value
        .transition()
        .duration(DURATION)
        .ease(easeCubicOut)
        .tween("text", function () {
          return countUp(this as SVGTextElement, 0, d.accuracy, formatPct);
        });

      const caption = svg.append("text").attr("text-anchor", "middle").attr("x", cx).attr("y", cy + radius + font * 1.45);
      caption
        .append("tspan")
        .attr("x", cx)
        .attr("fill", INK)
        .attr("font-size", font)
        .attr("font-weight", 700)
        .text(d.model);
      caption
        .append("tspan")
        .attr("x", cx)
        .attr("dy", font * 1.2)
        .attr("fill", d.color)
        .attr("font-size", font * 0.95)
        .attr("font-weight", 600)
        .text(d.dataset);
      caption
        .append("tspan")
        .attr("x", cx)
        .attr("dy", font * 1.15)
        .attr("fill", MUTED)
        .attr("font-size", font * 0.85)
        .attr("font-weight", 600)
        .text(`kappa ${formatKappa(d.kappa)}`);
    });

    return () => {
      svg.selectAll("*").interrupt();
    };
  }, [aria, data, fontTick, h, ref, w]);

  return <div ref={ref} className="h-full min-h-0 w-full" />;
}
