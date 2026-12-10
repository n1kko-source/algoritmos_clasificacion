"use client";

import { useId, useMemo } from "react";
import {
  area,
  arc as arcShape,
  curveBasis,
  curveCatmullRom,
  line,
  stack,
  stackOffsetWiggle,
  symbol,
  symbolCircle,
  symbolDiamond,
  symbolSquare,
  symbolTriangle,
  type SeriesPoint,
} from "d3-shape";

const VW = 1600;
const VH = 900;
const PALETTE = [
  "#2563EB",
  "#0EA5E9",
  "#14B8A6",
  "#22C55E",
  "#84CC16",
  "#EAB308",
  "#F97316",
  "#EF4444",
  "#EC4899",
  "#8B5CF6",
  "#6366F1",
  "#B45309",
  "#0F766E",
  "#6D28D9",
];

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexPath(r: number) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.PI / 3) * i;
    return `${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`;
  });
  return `M${pts.join("L")}Z`;
}

function pick(rand: () => number, count: number) {
  const colors: string[] = [];
  const bag = [...PALETTE];
  for (let i = 0; i < count; i += 1) {
    const index = Math.floor(rand() * bag.length);
    colors.push(bag.splice(index, 1)[0] ?? PALETTE[i % PALETTE.length]);
  }
  return colors;
}

type Row = { a: number; b: number; c: number };

function Mini({ kind, seed, box }: { kind: number; seed: number; box: number }) {
  const rand = mulberry(seed);
  const colors = pick(rand, 4);
  const delay = `${(seed % 9) * 0.18}s`;
  const s = box;

  if (kind === 0) {
    const n = 7;
    const gap = s * 0.06;
    const bw = (s * 1.55 - gap * (n - 1)) / n;
    return (
      <g>
        <line x1={-s * 0.82} x2={s * 0.82} y1={s * 0.62} y2={s * 0.62} stroke="#E7E5E4" strokeWidth="1.5" />
        {Array.from({ length: n }, (_, i) => {
          const h = s * (0.28 + rand() * 0.85);
          return (
            <rect
              key={i}
              className="hex-grow"
              x={-s * 0.78 + i * (bw + gap)}
              y={s * 0.62 - h}
              width={bw}
              height={h}
              rx={2}
              fill={colors[i % colors.length]}
              style={{ animationDelay: `calc(${delay} + ${i * 0.08}s)` }}
            />
          );
        })}
      </g>
    );
  }

  if (kind === 1) {
    const pts = Array.from({ length: 14 }, (_, i) => {
      const x = -s + (2 * s * i) / 13;
      const y = Math.sin(i * 0.7 + seed) * s * 0.38 + (rand() - 0.5) * s * 0.18;
      return [x, y] as [number, number];
    });
    const fill = area<[number, number]>()
      .x((d) => d[0])
      .y0(s * 0.72)
      .y1((d) => d[1])
      .curve(curveBasis);
    const stroke = line<[number, number]>()
      .x((d) => d[0])
      .y((d) => d[1])
      .curve(curveBasis);
    return (
      <g>
        <path d={fill(pts) ?? ""} fill={colors[0]} opacity="0.28" />
        <path className="hex-draw" pathLength={100} d={stroke(pts) ?? ""} fill="none" stroke={colors[0]} strokeWidth="2.4" style={{ animationDelay: delay }} />
      </g>
    );
  }

  if (kind === 2) {
    const types = [symbolCircle, symbolDiamond, symbolTriangle, symbolSquare];
    return (
      <g>
        {Array.from({ length: 18 }, (_, i) => {
          const gen = symbol().type(types[i % types.length]).size(20 + rand() * 90);
          const x = -s * 0.75 + rand() * s * 1.5;
          const y = -s * 0.7 + rand() * s * 1.35;
          return (
            <path
              key={i}
              className="hex-pop"
              d={gen() ?? ""}
              transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
              fill={colors[i % colors.length]}
              opacity={0.85}
              style={{ animationDelay: `calc(${delay} + ${i * 0.05}s)` }}
            />
          );
        })}
      </g>
    );
  }

  if (kind === 3) {
    const data: Row[] = Array.from({ length: 16 }, () => ({
      a: 8 + rand() * 18,
      b: 6 + rand() * 16,
      c: 5 + rand() * 14,
    }));
    const stacked = stack<Row>()
      .keys(["a", "b", "c"])
      .offset(stackOffsetWiggle)(data);
    const yExtent = 40;
    const areaGen = area<SeriesPoint<Row>>()
      .x((_, i) => -s + (2 * s * i) / (data.length - 1))
      .y0((d) => (d[0] / yExtent) * s)
      .y1((d) => (d[1] / yExtent) * s)
      .curve(curveCatmullRom.alpha(0.5));
    return (
      <g>
        {stacked.map((layer, i) => (
          <path key={layer.key} d={areaGen(layer) ?? ""} fill={colors[i]} opacity="0.8" />
        ))}
      </g>
    );
  }

  if (kind === 4) {
    return (
      <g>
        {colors.map((color, series) => {
          const pts = Array.from({ length: 10 }, (_, i) => {
            const x = -s * 0.85 + (s * 1.7 * i) / 9;
            const y = -s * 0.55 + series * s * 0.28 + Math.sin(i * 0.8 + series) * s * 0.12;
            return [x, y] as [number, number];
          });
          const d = line<[number, number]>()
            .x((p) => p[0])
            .y((p) => p[1])
            .curve(curveCatmullRom.alpha(0.5))(pts);
          return (
            <path
              key={color}
              className="hex-draw"
              pathLength={100}
              d={d ?? ""}
              fill="none"
              stroke={color}
              strokeWidth="2"
              style={{ animationDelay: `calc(${delay} + ${series * 0.15}s)` }}
            />
          );
        })}
      </g>
    );
  }

  if (kind === 5) {
    const ring = arcShape();
    const slices = [0.34, 0.22, 0.18, 0.26];
    let start = -Math.PI / 2;
    return (
      <g>
        {slices.map((share, i) => {
          const end = start + share * Math.PI * 2;
          const d = ring({ innerRadius: s * 0.38, outerRadius: s * 0.78, startAngle: start, endAngle: end });
          start = end;
          return <path key={i} className="hex-pop" d={d ?? ""} fill={colors[i]} style={{ animationDelay: `calc(${delay} + ${i * 0.1}s)` }} />;
        })}
      </g>
    );
  }

  if (kind === 6) {
    const n = 5;
    const bh = s * 0.16;
    return (
      <g>
        {Array.from({ length: n }, (_, i) => {
          const w = s * (0.45 + rand() * 0.9);
          const y = -s * 0.62 + i * (bh + s * 0.08);
          return (
            <rect
              key={i}
              className="hex-grow-x"
              x={-s * 0.7}
              y={y}
              width={w}
              height={bh}
              rx={bh / 2}
              fill={colors[i % colors.length]}
              style={{ animationDelay: `calc(${delay} + ${i * 0.1}s)`, transformOrigin: "left center" }}
            />
          );
        })}
      </g>
    );
  }

  const left = [-s * 0.15, s * 0.05, -s * 0.35, s * 0.22];
  const right = [s * 0.42, -s * 0.28, s * 0.1, -s * 0.48];
  return (
    <g>
      {colors.map((color, i) => (
        <g key={color}>
          <line
            x1={-s * 0.55}
            x2={s * 0.55}
            y1={left[i]}
            y2={right[i]}
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            className="hex-draw"
            pathLength={100}
            style={{ animationDelay: `calc(${delay} + ${i * 0.12}s)` }}
          />
          <circle cx={-s * 0.55} cy={left[i]} r="4" fill={color} />
          <circle cx={s * 0.55} cy={right[i]} r="4" fill={color} />
        </g>
      ))}
    </g>
  );
}

export function HexField() {
  const uid = useId().replace(/:/g, "");
  const tiles = useMemo(() => {
    const radius = 150;
    const colStep = Math.sqrt(3) * radius + 20;
    const rowStep = radius * 1.5 + 16;
    const list: { x: number; y: number; kind: number; seed: number; blank: boolean }[] = [];
    let n = 0;
    for (let col = -1; col <= 7; col += 1) {
      for (let row = -1; row <= 5; row += 1) {
        const x = 70 + col * colStep;
        const y = row * rowStep + (Math.abs(col) % 2 ? rowStep / 2 : 0) - 30;
        list.push({
          x,
          y,
          kind: n % 8,
          seed: n * 17 + 3,
          blank: n % 11 === 4,
        });
        n += 1;
      }
    }
    return { list, radius };
  }, []);

  return (
    <svg
      viewBox={`0 0 ${VW} ${VH}`}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      {tiles.list.map((tile, index) => {
        const id = `${uid}-hex-${index}`;
        return (
          <g key={id} transform={`translate(${tile.x.toFixed(1)} ${tile.y.toFixed(1)})`}>
            <path d={hexPath(tiles.radius)} fill={tile.blank ? "#F3F1EC" : "#FFFFFF"} stroke="#E7E5E4" strokeWidth="3" />
            {tile.blank ? null : (
              <>
                <clipPath id={id}>
                  <path d={hexPath(tiles.radius - 16)} />
                </clipPath>
                <g clipPath={`url(#${id})`}>
                  <Mini kind={tile.kind} seed={tile.seed} box={tiles.radius - 28} />
                </g>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
