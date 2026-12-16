"use client";

import { Arcs, GroupedBars, LogBars, RadialBars, SlopeChart } from "@/components/charts";
import { AmesIcon, GlassIcon, WisconsinIcon } from "@/components/DatasetIcons";
import { Reveal } from "@/components/Reveal";
import { formatKappa, formatPct } from "@/lib/format";
import {
  amesAlgorithms,
  amesBuild,
  amesClasses,
  glassAlgorithms,
  glassBoost,
  glassClasses,
  glassForestSeeds,
  glassWrapper,
  wisconsinAlgorithms,
  wisconsinClasses,
  wisconsinShift,
  winners,
} from "@/lib/study";
import { AMES, BETTER, GLASS, WORSE, WISCONSIN } from "@/lib/theme";

const claim = "slide-claim text-[#1A2332]";

const glassBoostColumns = glassBoost.map((d) => d.label);
const glassBoostSeries = [{ label: "AdaBoost", values: glassBoost.map((d) => d.accuracy), color: GLASS }];
const glassShiftSeries = glassWrapper.map((d) => ({ label: d.label, values: [d.before, d.after] }));
const wisconsinShiftSeries = wisconsinShift.map((d) => ({ label: d.label, values: [d.before, d.after] }));

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[1.4cqw] bg-white px-[1.3cqw] py-[0.9cqw] shadow-[0_1px_2px_rgba(26,35,50,0.04),0_16px_40px_rgba(26,35,50,0.05)] ${className}`}
    >
      {children}
    </div>
  );
}

function Dot({ color }: { color: string }) {
  return <span className="mr-[0.45cqw] inline-block h-[0.7cqw] w-[0.7cqw] translate-y-[-0.08cqw] rounded-[0.18cqw]" style={{ background: color }} />;
}

function Up({ children }: { children: React.ReactNode }) {
  return <span className="text-[#0F766E]">{children}</span>;
}

function Down({ children }: { children: React.ReactNode }) {
  return <span className="text-[#B91C1C]">{children}</span>;
}

function DatasetName({ icon, name }: { icon: React.ReactNode; name: string }) {
  return (
    <div className="flex items-center gap-[0.7cqw]">
      {icon}
      <span
        className="text-[1.7cqw] font-semibold leading-none text-[#1A2332]"
        style={{ textShadow: "0 0 10px #fff, 0 0 3px #fff" }}
      >
        {name}
      </span>
    </div>
  );
}

export function SlideBody({ index, step }: { index: number; step: number }) {
  switch (index) {
    case 0:
      return <Cover />;
    case 1:
      return <Method step={step} />;
    case 2:
      return <GlassModels step={step} />;
    case 3:
      return <GlassSeeds step={step} />;
    case 4:
      return <GlassSelection step={step} />;
    case 5:
      return <WisconsinModels step={step} />;
    case 6:
      return <WisconsinSelection step={step} />;
    case 7:
      return <AmesTime step={step} />;
    case 8:
      return <AmesModels step={step} />;
    case 9:
      return <ThreeWinners step={step} />;
    case 10:
      return <Repeats step={step} />;
    case 11:
      return <BestClassifiers step={step} />;
    case 12:
      return <BestEvaluators step={step} />;
    case 13:
      return <BestSearches step={step} />;
    case 14:
      return <Lessons step={step} />;
    default:
      return <Close />;
  }
}

function Cover() {
  const lift = { textShadow: "0 0 12px #fff, 0 0 3px #fff" };
  return (
    <div className="relative h-full overflow-hidden bg-white">
      <img
        src="/portada-fondo.png"
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full translate-x-[12%] object-cover object-left"
      />
      <div className="relative z-10 flex h-full max-w-[46%] flex-col justify-center pl-[5.2cqw]">
        <p className="text-[1.15cqw] font-semibold uppercase tracking-[0.22em] text-[#3E4C5C]" style={lift}>
          Práctica 2
        </p>
        <p className="mt-[0.8cqw] text-[4.3cqw] font-semibold leading-[1.02] tracking-tight text-[#1A2332]" style={lift}>
          Minería de datos
        </p>
        <p className="mt-[2cqw] text-[2.05cqw] font-semibold leading-tight text-[#1A2332]" style={lift}>
          Juan Nicolás Muñoz Tavera
        </p>
        <p className="mt-[0.35cqw] text-[1.5cqw] font-medium text-[#3E4C5C]" style={lift}>
          Ingeniería Informática
        </p>
        <p className="mt-[1.8cqw] text-[1.55cqw] font-medium text-[#3E4C5C]" style={lift}>
          Tres conjuntos. Ocho clasificadores.
        </p>
        <div className="mt-[2.1cqw] flex flex-col gap-[0.85cqw]">
          <DatasetName icon={<GlassIcon />} name="Glass" />
          <DatasetName icon={<WisconsinIcon />} name="Wisconsin" />
          <DatasetName icon={<AmesIcon />} name="Ames" />
        </div>
      </div>
    </div>
  );
}

function Method({ step }: { step: number }) {
  const lines = [
    "Ocho clasificadores: J48, REPTree, JRip, RandomForest, Naive Bayes, MLP, Bagging y AdaBoost.",
    "Glass y Wisconsin: diez repeticiones de validación cruzada estratificada de 10 pliegues.",
    "Ames: una validación cruzada estratificada de 5 pliegues.",
    "Gana el mayor kappa y, si empata, el mayor acierto.",
    "La selección de variables ocurre dentro de cada pliegue.",
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-[1.6cqw]">
      {lines.map((line, i) => (
        <Reveal key={line} show={step >= i} instant={i === 0}>
          <p className={claim}>{line}</p>
        </Reveal>
      ))}
    </div>
  );
}

function GlassModels({ step }: { step: number }) {
  return (
    <div className="grid h-full min-h-0 grid-cols-[0.78fr_1.22fr] gap-[1.2cqw]">
      <div className="flex min-h-0 flex-col gap-[0.7cqw]">
        <Reveal show={step >= 0} instant>
          <p className={claim}>Seis clases. Cuatro tienen menos de 30 instancias.</p>
        </Reveal>
        <Reveal show={step >= 1} instant className="min-h-0 flex-1">
          <Card>
            <RadialBars aria="Instancias por clase en Glass" color={GLASS} data={glassClasses} markBelow={30} />
          </Card>
        </Reveal>
      </div>
      <div className="flex min-h-0 flex-col gap-[0.7cqw]">
        <Reveal show={step >= 2}>
          <p className={claim}>
            Mejor fila de cada algoritmo. Gana RandomForest con 300 árboles: 79,77 %, kappa 0,722.
          </p>
        </Reveal>
        <Reveal show={step >= 3} instant className="min-h-0 flex-1">
          <Card>
            <GroupedBars aria="Acierto y kappa de cada algoritmo en Glass" accent={GLASS} data={glassAlgorithms} />
          </Card>
        </Reveal>
      </div>
    </div>
  );
}

function GlassSeeds({ step }: { step: number }) {
  const best = Math.max(...glassForestSeeds.map((row) => row.accuracy));
  const worst = Math.min(...glassForestSeeds.map((row) => row.accuracy));
  const cell = "border-b border-[#D5DEE8] px-[0.9cqw] py-[0.22cqw] align-middle leading-tight";
  return (
    <div className="flex h-full min-h-0 flex-col gap-[0.65cqw]">
      <p className={claim}>
        RandomForest con 300 árboles. Diez repeticiones de validación cruzada estratificada de 10 pliegues.
      </p>
      <Card className="min-h-0 flex-1">
        <table className="h-full w-full border-collapse text-[1.5cqw]">
          <thead>
            <tr>
              <th className={th}>Semilla</th>
              <th className={th} style={{ textAlign: "right" }}>
                Acierto
              </th>
              <th className={th} style={{ textAlign: "right" }}>
                Kappa
              </th>
            </tr>
          </thead>
          <tbody>
            {glassForestSeeds.map((row, i) => {
              const visible = step > i;
              const tone = row.accuracy === best ? BETTER : row.accuracy === worst ? WORSE : "#1A2332";
              return (
                <tr key={row.seed} className={i % 2 === 1 ? "bg-[#F7F9FB]" : undefined}>
                  {([String(row.seed), formatPct(row.accuracy), formatKappa(row.kappa)] as const).map((value, column) => (
                    <td key={value} className={cell} style={{ textAlign: column === 0 ? "left" : "right" }}>
                      <span
                        className={`font-semibold tabular-nums transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
                        style={{ color: tone }}
                        aria-hidden={!visible}
                      >
                        {value}
                      </span>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <p className={`${claim} ${step >= glassForestSeeds.length ? "" : "invisible"}`}>
        La media de las diez es 79,77 %. La más alta es 81,31 % (174 de 214) y kappa 0,743, en las semillas 6 y 8. La
        más baja es la semilla 3, con 76,64 %.
      </p>
    </div>
  );
}

function GlassSelection({ step }: { step: number }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-[0.8cqw]">
      <Reveal show={step >= 0} instant>
        <p className={claim}>
          El wrapper es el único selector que supera al Bayes sin filtrar: de 49,44 % a 58,32 %, kappa de 0,327 a
          0,408 (<Up>+8,88 puntos</Up>, +19,0 instancias).
        </p>
      </Reveal>
      <Reveal show={step >= 1}>
        <div className="space-y-[0.25cqw]">
          <p className={claim}>Ese mismo wrapper baja a los modelos fuertes.</p>
          <p className={claim}>
            MLP, <Down>−7,48 puntos</Down> (−16,0 instancias). Bagging, <Down>−8,32 puntos</Down> (−17,8
            instancias).
          </p>
          <p className={claim}>
            AdaBoost con J48 y 30 iteraciones, de 77,48 % a <Down>63,97 %</Down>.
          </p>
        </div>
      </Reveal>
      <Reveal show={step >= 2}>
        <p className={claim}>
          Del stump al J48 con 30 iteraciones: <Up>+32,62 puntos</Up> y +69,8 instancias. De 10 a 30 iteraciones:{" "}
          <Up>+2,38 puntos</Up> y +5,1 instancias.
        </p>
      </Reveal>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-[1cqw]">
        <Reveal show={step >= 1} className="min-h-0">
          <Card>
            <div className="mb-[0.35cqw] flex gap-[1.2cqw]">
              <span className="slide-note">
                <Dot color={BETTER} />
                Sube
              </span>
              <span className="slide-note">
                <Dot color={WORSE} />
                Baja
              </span>
            </div>
            <div className="min-h-0 flex-1">
              <SlopeChart
                aria="Acierto antes y después del wrapper en Glass"
                columns={["Sin selector", "Con wrapper"]}
                series={glassShiftSeries}
                format={formatPct}
                domainMin={0}
                domainMax={100}
              />
            </div>
          </Card>
        </Reveal>
        <Reveal show={step >= 3} instant className="min-h-0">
          <Card>
            <p className="slide-note mb-[0.35cqw]">Salto de AdaBoost</p>
            <div className="min-h-0 flex-1">
              <SlopeChart
                aria="Salto de AdaBoost en Glass"
                columns={glassBoostColumns}
                series={glassBoostSeries}
                format={formatPct}
                domainMin={0}
                domainMax={100}
              />
            </div>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}

function WisconsinModels({ step }: { step: number }) {
  return (
    <div className="grid h-full min-h-0 grid-cols-[0.72fr_1.28fr] gap-[1.2cqw]">
      <div className="flex min-h-0 flex-col gap-[0.7cqw]">
        <Reveal show={step >= 0} instant>
          <p className={claim}>Clase benigna, 458 instancias. Clase maligna, 241.</p>
        </Reveal>
        <Reveal show={step >= 1} instant className="min-h-0 flex-1">
          <Card>
            <RadialBars aria="Instancias por clase en Wisconsin" color={WISCONSIN} data={wisconsinClasses} />
          </Card>
        </Reveal>
      </div>
      <div className="flex min-h-0 flex-col gap-[0.7cqw]">
        <Reveal show={step >= 2}>
          <p className={claim}>
            Mejor fila de cada algoritmo. Gana Naive Bayes con núcleo: 97,45 %, kappa 0,944. El modelo simple queda
            delante.
          </p>
        </Reveal>
        <Reveal show={step >= 3} instant className="min-h-0 flex-1">
          <Card>
            <GroupedBars aria="Acierto y kappa de cada algoritmo en Wisconsin" accent={WISCONSIN} data={wisconsinAlgorithms} />
          </Card>
        </Reveal>
      </div>
    </div>
  );
}

function WisconsinSelection({ step }: { step: number }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-[0.8cqw]">
      <Reveal show={step >= 0} instant>
        <p className={claim}>
          ReliefF con Ranker −N 7 gana en el Bayes gaussiano: <Up>+0,44 puntos</Up> y +3,1 instancias.
        </p>
      </Reveal>
      <Reveal show={step >= 1}>
        <p className={claim}>
          En el modelo ya afinado, el mismo selector sube el MLP y sube Bagging <Up>+0,04 puntos</Up>. En AdaBoost con
          J48 y 30 iteraciones, baja.
        </p>
      </Reveal>
      <Reveal show={step >= 2} instant className="min-h-0 flex-1">
        <Card>
          <div className="mb-[0.3cqw] flex flex-wrap gap-x-[1.4cqw]">
            <span className="slide-note">
              <Dot color={BETTER} />
              Sube
            </span>
            <span className="slide-note">
              <Dot color={WORSE} />
              Baja
            </span>
            <span className="slide-note">Eje ajustado: las filas están entre 95,9 % y 96,6 %.</span>
          </div>
          <div className="min-h-0 flex-1">
            <SlopeChart
              aria="Acierto antes y después de ReliefF en Wisconsin"
              columns={["Sin selector", "Con ReliefF"]}
              series={wisconsinShiftSeries}
              format={formatPct}
            />
          </div>
        </Card>
      </Reveal>
    </div>
  );
}

function AmesTime({ step }: { step: number }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-[0.8cqw]">
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-[1.2cqw]">
        <div className="flex min-h-0 flex-col gap-[0.7cqw]">
          <Reveal show={step >= 0} instant>
            <p className={claim}>Cinco intervalos de precio, casi del mismo tamaño.</p>
          </Reveal>
          <Reveal show={step >= 1} instant className="min-h-0 flex-1">
            <Card>
              <RadialBars aria="Casas por intervalo de precio en Ames" color={AMES} data={amesClasses} />
            </Card>
          </Reveal>
        </div>
        <div className="flex min-h-0 flex-col gap-[0.7cqw]">
          <Reveal show={step >= 2}>
            <p className={claim}>El perceptrón tarda 1.329 s en el modelo completo. Naive Bayes, 0,015 s.</p>
          </Reveal>
          <Reveal show={step >= 3} instant className="min-h-0 flex-1">
            <Card>
              <p className="slide-note mb-[0.3cqw]">Segundos, escala logarítmica.</p>
              <div className="min-h-0 flex-1">
                <LogBars aria="Tiempo de construcción en escala logarítmica" accent={AMES} data={amesBuild} />
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
      <Reveal show={step >= 4}>
        <p className={claim}>Por ese coste no se entrenó otra red ni se aplicó el selector al perceptrón.</p>
      </Reveal>
    </div>
  );
}

function AmesModels({ step }: { step: number }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-[0.8cqw]">
      <Reveal show={step >= 0} instant>
        <p className={claim}>
          Mejor fila de cada algoritmo. Con 100 iteraciones, AdaBoost llega a 71,67 % y kappa 0,646. Con 30, a 69,93 % y kappa 0,624.
        </p>
      </Reveal>
      <Reveal show={step >= 1} instant className="min-h-0 flex-1">
        <Card>
          <GroupedBars aria="Acierto y kappa de cada algoritmo en Ames" accent={AMES} data={amesAlgorithms} />
        </Card>
      </Reveal>
      <Reveal show={step >= 2}>
        <p className={claim}>
          Bagging con J48 y 30 iteraciones queda en 69,28 %. RandomForest con 300 árboles, en 69,39 %.
        </p>
      </Reveal>
      <Reveal show={step >= 3}>
        <p className={claim}>
          Con el selector ganador, ese AdaBoost baja de 69,93 % a <Down>67,85 %</Down> (kappa de 0,624 a 0,598).
        </p>
      </Reveal>
      <Reveal show={step >= 4}>
        <p className={claim}>
          Subir a 100 iteraciones sí mejora, y no es ruido de una sola partición: con 10 repeticiones, 30 quedan en
          70,51 % ± 0,56 y kappa 0,631, y 100 en 71,67 % ± 0,45 y kappa 0,646 (+1,16 puntos, unas 34 casas; gana en 9
          de las 10 semillas).
        </p>
      </Reveal>
    </div>
  );
}

function ThreeWinners({ step }: { step: number }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-[0.8cqw]">
      <Reveal show={step >= 0} instant>
        <p className={claim}>El acierto del mejor modelo depende del conjunto.</p>
      </Reveal>
      <Reveal show={step >= 1} instant className="min-h-0 flex-1">
        <Card>
          <Arcs aria="Acierto del ganador en cada conjunto" data={winners} />
        </Card>
      </Reveal>
      <Reveal show={step >= 2}>
        <p className={claim}>
          Kappa: Glass {formatKappa(winners[0].kappa)}, Wisconsin {formatKappa(winners[1].kappa)}, Ames{" "}
          {formatKappa(winners[2].kappa)}.
        </p>
      </Reveal>
    </div>
  );
}

function Repeats({ step }: { step: number }) {
  const lines = [
    "Ningún algoritmo gana en los tres conjuntos.",
    "Donde hay margen, gana un ensemble con una base fuerte: Glass y Ames.",
    "La selección ayuda a Naive Bayes y no pasa a los ensembles de forma predecible.",
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-[1.6cqw]">
      {lines.map((line, i) => (
        <Reveal key={line} show={step >= i} instant={i === 0}>
          <p className={claim}>{line}</p>
        </Reveal>
      ))}
    </div>
  );
}

const th =
  "border-b border-[#D5DEE8] px-[0.9cqw] pb-[0.85cqw] text-left align-bottom text-[0.78em] font-semibold uppercase tracking-[0.08em] text-[#5C6B7C]";
const td = "border-b border-[#D5DEE8] px-[0.85cqw] py-[0.55cqw] align-middle leading-snug text-[#1A2332]";

function TableFrame({ children, text }: { children: React.ReactNode; text: string }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <table className={`h-full w-full border-collapse ${text}`}>{children}</table>
    </div>
  );
}

function Stack({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-[0.42cqw]">{children}</div>;
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-[0.36cqw] bg-[#E7EEF5] px-[0.5cqw] py-[0.22cqw] text-[0.86em] font-semibold leading-none text-[#1A2332]">
      {children}
    </span>
  );
}

function Model({ name, flags, note }: { name: string; flags?: string[]; note?: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-[0.45cqw] gap-y-[0.32cqw] font-semibold leading-snug">
      <span>{name}</span>
      {flags?.map((flag) => (
        <Chip key={flag}>{flag}</Chip>
      ))}
      {note ? <span className="text-[0.88em] font-medium text-[#3E4C5C]">{note}</span> : null}
    </p>
  );
}

function Kappa({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-[0.32cqw] bg-[#F0F3F7] px-[0.42cqw] py-[0.14cqw] text-[0.9em] font-medium tabular-nums leading-none text-[#3E4C5C]">
      {children}
    </span>
  );
}

function Score({ acc, kappa }: { acc: string; kappa: string }) {
  return (
    <p className="flex flex-wrap items-center gap-x-[0.55cqw] gap-y-[0.28cqw] leading-snug">
      <span className="font-semibold tabular-nums">{acc}</span>
      <Kappa>{kappa}</Kappa>
    </p>
  );
}

function DatasetLabel({ color, name, detail }: { color: string; name: string; detail: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[0.4cqw]">
      <span className="text-[1.12em] font-semibold leading-none" style={{ color }}>
        {name}
      </span>
      <span className="flex flex-wrap items-center gap-[0.4cqw] text-[0.92em] text-[#3E4C5C]">{detail}</span>
    </div>
  );
}

function Facts({ label, color, children }: { label: string; color?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-[1.1cqw] gap-y-[0.35cqw] leading-snug">
      <span className="min-w-[6.2em] font-semibold" style={color ? { color } : undefined}>
        {label}
      </span>
      <span className="flex flex-wrap items-center gap-[0.45cqw] text-[#3E4C5C]">{children}</span>
    </div>
  );
}

function Stat({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-[0.32cqw] bg-[#E7EEF5] px-[0.42cqw] leading-snug">
      {children}
    </span>
  );
}

function BestClassifiers({ step }: { step: number }) {
  void step;
  return (
    <TableFrame text="rank-table">
      <thead>
        <tr>
          <th className={th}>Dataset</th>
          <th className={th}>1.º</th>
          <th className={th}>2.º</th>
          <th className={th}>3.º</th>
          <th className={th}>Simple</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className={td}>
            <DatasetLabel color={GLASS} name="Glass" detail={<><span className="tabular-nums">10×10</span><Chip>sin selector</Chip></>} />
          </td>
          <td className={td}>
            <Stack>
              <Model name="RandomForest" flags={["−I 300"]} />
              <Score acc="79,77 %" kappa="κ 0,722" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="AdaBoostM1 J48" flags={["−I 30"]} />
              <Score acc="77,48 %" kappa="κ 0,691" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="Bagging J48" flags={["−I 30"]} />
              <Score acc="74,72 %" kappa="κ 0,655" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="Naive Bayes" flags={["−D"]} />
              <Score acc="72,06 %" kappa="κ 0,617" />
            </Stack>
          </td>
        </tr>
        <tr className="bg-[#F7F9FB]">
          <td className={td}>
            <DatasetLabel color={WISCONSIN} name="Wisconsin" detail={<span className="tabular-nums">10×10</span>} />
          </td>
          <td className={td}>
            <Stack>
              <Model name="Naive Bayes" flags={["−K"]} note="sin selector" />
              <Score acc="97,45 %" kappa="κ 0,944" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="Naive Bayes" flags={["−D"]} />
              <Score acc="97,20 %" kappa="κ 0,939" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="RandomForest" note="por defecto" />
              <Score acc="96,64 %" kappa="κ 0,926" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="Naive Bayes" flags={["−K"]} />
              <Score acc="97,45 %" kappa="κ 0,944" />
            </Stack>
          </td>
        </tr>
        <tr>
          <td className={td}>
            <DatasetLabel color={AMES} name="Ames" detail={<span className="tabular-nums">1×5</span>} />
          </td>
          <td className={td}>
            <Stack>
              <Model name="AdaBoostM1 J48" flags={["−I 30"]} />
              <Score acc="69,93 %" kappa="κ 0,624" />
              <div className="flex flex-col gap-[0.4cqw] border-t border-[#D5DEE8] pt-[0.4cqw]">
                <div className="flex flex-col gap-[0.16cqw]">
                  <p className="flex flex-wrap items-center gap-[0.35cqw]">
                    <span className="font-semibold tabular-nums">10×5</span>
                    <Chip>−I 30</Chip>
                  </p>
                  <span className="tabular-nums text-[#3E4C5C]">70,51 % ± 0,56</span>
                </div>
                <div className="flex flex-col gap-[0.16cqw]">
                  <Chip>−I 100</Chip>
                  <p className="flex flex-wrap items-center gap-[0.4cqw]">
                    <span className="font-semibold tabular-nums">71,67 % ± 0,45</span>
                    <Kappa>κ 0,646</Kappa>
                  </p>
                </div>
              </div>
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="RandomForest" flags={["−I 300"]} />
              <Score acc="69,39 %" kappa="κ 0,617" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="Bagging J48" flags={["−I 30"]} />
              <Score acc="69,28 %" kappa="κ 0,616" />
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <Model name="Naive Bayes" flags={["Wrapper"]} />
              <Score acc="65,43 %" kappa="κ 0,568" />
            </Stack>
          </td>
        </tr>
      </tbody>
    </TableFrame>
  );
}

function BestEvaluators({ step }: { step: number }) {
  void step;
  return (
    <TableFrame text="eval-table">
      <thead>
        <tr>
          <th className={th}>Evaluador</th>
          <th className={th}>Dónde gana</th>
          <th className={th}>Límite</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className={`${td} font-semibold`}>Wrapper</td>
          <td className={td}>
            <Stack>
              <Facts label="Glass" color={GLASS}>
                <Stat>
                  <span className="font-semibold tabular-nums text-[#1A2332]">58,32 %</span>
                </Stat>
                <Stat>
                  <span className="tabular-nums">+19 inst.</span>
                </Stat>
                <Stat>2 atr.</Stat>
              </Facts>
              <Facts label="Ames" color={AMES}>
                <Stat>
                  <span className="font-semibold tabular-nums text-[#1A2332]">65,43 %</span>
                </Stat>
                <Stat>
                  <span className="tabular-nums">+49 inst.</span>
                </Stat>
                <Stat>19 atr.</Stat>
              </Facts>
              <div className="flex flex-wrap gap-[0.5cqw] text-[#3E4C5C]">
                <Stat>
                  J48 <span className="ml-[0.35cqw] font-semibold tabular-nums text-[#1A2332]">+34</span>
                </Stat>
                <Stat>
                  Bagging <span className="ml-[0.35cqw] font-semibold tabular-nums text-[#1A2332]">+77</span>
                </Stat>
              </div>
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <p>
                <span className="font-semibold tabular-nums">1071,8 s</span>{" "}
                <span className="text-[#3E4C5C]">en Ames</span>
              </p>
              <p className="text-[#3E4C5C]">Baja ensembles J48 y MLP en Glass</p>
            </Stack>
          </td>
        </tr>
        <tr className="bg-[#F7F9FB]">
          <td className={`${td} font-semibold`}>ReliefF</td>
          <td className={td}>
            <Stack>
              <Facts label="Wisconsin" color={WISCONSIN}>
                <Stat>
                  <span className="font-semibold tabular-nums text-[#1A2332]">96,57 %</span>
                </Stat>
                <span className="inline-flex items-center gap-[0.4cqw]">
                  Ranker <Chip>−N 7</Chip>
                </span>
              </Facts>
              <Facts label="MLP">
                <Stat>
                  <span className="font-semibold tabular-nums text-[#1A2332]">96,34 %</span>
                </Stat>
              </Facts>
              <Facts label="Bagging">
                <Stat>
                  <span className="font-semibold tabular-nums text-[#1A2332]">96,27 %</span>
                </Stat>
              </Facts>
            </Stack>
          </td>
          <td className={td}>
            <Stack>
              <p className="font-semibold tabular-nums">41,98 s</p>
              <Facts label="Ames" color={AMES}>
                <Stat>
                  <span className="font-semibold tabular-nums text-[#1A2332]">58,26 %</span>
                </Stat>
                <Stat>
                  <span className="tabular-nums">−161 inst.</span>
                </Stat>
              </Facts>
            </Stack>
          </td>
        </tr>
        <tr>
          <td className={`${td} font-semibold`}>
            <span className="block">CFS</span>
            <span className="mt-[0.28cqw] block font-medium text-[#3E4C5C]">y Consistency</span>
          </td>
          <td className={td}>
            <div className="flex items-start gap-[1.2cqw]">
              <span className="min-w-[6.2em] font-semibold" style={{ color: AMES }}>
                Ames
              </span>
              <span className="flex flex-col items-start gap-[0.4cqw] text-[#3E4C5C]">
                <Stat>14 atributos</Stat>
                <Stat>18 atributos</Stat>
              </span>
            </div>
          </td>
          <td className={td}>
            <Stack>
              <p>Sin entrenar</p>
              <p className="text-[#3E4C5C]">
                CFS <span className="font-semibold tabular-nums text-[#1A2332]">1,27 s</span>
              </p>
              <p className="text-[#3E4C5C]">Por debajo del NB sin filtrar</p>
            </Stack>
          </td>
        </tr>
        <tr className="bg-[#F7F9FB]">
          <td className={`${td} font-semibold`}>
            <span className="block">InfoGain</span>
            <span className="mt-[0.28cqw] block">SymmetricalUncert</span>
          </td>
          <td className={td}>
            <Facts label="Ames" color={AMES}>
              <Stat>
                <span className="font-semibold tabular-nums text-[#1A2332]">0,09–0,21 s</span>
              </Stat>
            </Facts>
          </td>
          <td className={td}>Cada atributo por separado</td>
        </tr>
      </tbody>
    </TableFrame>
  );
}

function BestSearches({ step }: { step: number }) {
  void step;
  return (
    <TableFrame text="search-table">
      <thead>
        <tr>
          <th className={th}>Búsqueda</th>
          <th className={th}>Dónde</th>
          <th className={th}>Por qué</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td className={td}>
            <Stack>
              <p className="font-semibold leading-snug">LinearForwardSelection</p>
              <p className="flex flex-wrap gap-[0.5cqw]">
                {["−D 0", "−N 5", "−I", "−K 50", "−T 0"].map((flag) => (
                  <Chip key={flag}>{flag}</Chip>
                ))}
              </p>
            </Stack>
          </td>
          <td className={td}>
            <p className="flex flex-wrap gap-[0.4cqw]">
              <Chip>Ames</Chip>
              <Chip>wrapper</Chip>
            </p>
          </td>
          <td className={td}>
            <Stack>
              <p className="font-semibold">Top 50</p>
              <p className="text-[#3E4C5C]">búsqueda viable</p>
            </Stack>
          </td>
        </tr>
        <tr className="bg-[#F7F9FB]">
          <td className={`${td} font-semibold`}>BestFirst</td>
          <td className={td}>
            <p className="flex flex-wrap gap-[0.4cqw]">
              {["Glass", "Wisconsin", "CFS", "Consistency"].map((place) => (
                <Chip key={place}>{place}</Chip>
              ))}
            </p>
          </td>
          <td className={td}>Puede deshacer un paso</td>
        </tr>
        <tr>
          <td className={`${td} font-semibold`}>Ranker</td>
          <td className={td}>
            <Stack>
              <div className="flex flex-col items-start gap-[0.4cqw]">
                <p className="flex flex-wrap gap-[0.4cqw]">
                  <Chip>Glass</Chip>
                  <Chip>Wisconsin</Chip>
                </p>
                <p className="flex flex-wrap gap-[0.4cqw]">
                  <Chip>−N 7</Chip>
                  <Chip>−N 5</Chip>
                </p>
              </div>
              <p className="flex flex-wrap items-center gap-[0.45cqw]">
                <Chip>Ames</Chip>
                <Chip>−N 20</Chip>
              </p>
            </Stack>
          </td>
          <td className={td}>Corte fijado antes de los aciertos</td>
        </tr>
      </tbody>
    </TableFrame>
  );
}

function Lessons({ step }: { step: number }) {
  const lines = [
    "En el J48 de Glass, −M 1 (kappa 0,572) supera al combinado con −C 0,4 (kappa 0,571).",
    "Los cortes −N 7, −N 5 y −N 20 se fijaron antes de ver los aciertos.",
    "En Ames, el perceptrón completo tarda 1.329 s: el coste cerró esa vía.",
    "El cambio se informa en puntos y en instancias.",
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-[1.5cqw]">
      {lines.map((line, i) => (
        <Reveal key={line} show={step >= i} instant={i === 0}>
          <p className={claim}>
            <span className="mr-[0.7cqw] tabular-nums text-[#8B97A6]">{i + 1}</span>
            {line}
          </p>
        </Reveal>
      ))}
    </div>
  );
}

function Close() {
  return (
    <div className="flex h-full flex-col justify-center gap-[1.2cqw]">
      <p className="text-[4.4cqw] font-semibold leading-none tracking-tight text-[#1A2332]">Gracias.</p>
      <p className="text-[2.3cqw] font-medium text-[#3E4C5C]">¿Preguntas?</p>
    </div>
  );
}
