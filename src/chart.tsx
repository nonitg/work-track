import { useState } from "preact/hooks";
import { daysBetween, shortDate } from "./dates";

export type Point = { date: string; value: number };

const WIDTH = 340;
const HEIGHT = 150;
const PAD = { top: 12, right: 10, bottom: 24, left: 34 };

function project(points: Point[], width: number, height: number, pad: typeof PAD) {
  const first = points[0]!.date;
  const span = daysBetween(first, points.at(-1)!.date) || 1;
  const values = points.map((point) => point.value);
  const low = Math.min(...values);
  const range = Math.max(...values) - low || 1;
  return points.map((point) => ({
    x: pad.left + (daysBetween(first, point.date) / span) * (width - pad.left - pad.right),
    y: height - pad.bottom - ((point.value - low) / range) * (height - pad.top - pad.bottom),
  }));
}

function toPath(spots: { x: number; y: number }[]): string {
  return spots.map(({ x, y }, i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
}

export function Sparkline({ points }: { points: Point[] }) {
  if (points.length < 2) return <span class="spark" />;
  const pad = { top: 4, right: 4, bottom: 4, left: 4 };
  const spots = project(points, 72, 28, pad);
  const end = spots.at(-1)!;
  return (
    <svg class="spark" viewBox="0 0 72 28" aria-hidden="true">
      <path d={toPath(spots)} />
      <circle cx={end.x} cy={end.y} r="3" />
    </svg>
  );
}

export function LineChart({ points, unit, label }: { points: Point[]; unit: string; label: string }) {
  const [selected, setSelected] = useState(points.length - 1);
  const spots = project(points, WIDTH, HEIGHT, PAD);
  const index = Math.min(selected, points.length - 1);
  const point = points[index]!;
  const spot = spots[index]!;
  const values = points.map((p) => p.value);
  const today = points.at(-1)!.date;

  function pickNearest(event: PointerEvent) {
    const box = (event.currentTarget as SVGElement).getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * WIDTH;
    const distances = spots.map((s) => Math.abs(s.x - x));
    setSelected(distances.indexOf(Math.min(...distances)));
  }

  return (
    <figure class="chart">
      <figcaption>
        <strong>{point.value} {unit}</strong>
        <span>{shortDate(point.date)}</span>
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} onPointerDown={pickNearest} onPointerMove={pickNearest}>
        <line class="axis" x1={PAD.left} x2={WIDTH - PAD.right} y1={HEIGHT - PAD.bottom} y2={HEIGHT - PAD.bottom} />
        <text x={PAD.left - 6} y={PAD.top + 4} text-anchor="end">{Math.max(...values)}</text>
        <text x={PAD.left - 6} y={HEIGHT - PAD.bottom} text-anchor="end">{Math.min(...values)}</text>
        <text x={PAD.left} y={HEIGHT - 6}>{shortDate(points[0]!.date)}</text>
        {points.length > 1 && <text x={WIDTH - PAD.right} y={HEIGHT - 6} text-anchor="end">{shortDate(today)}</text>}
        <line class="cursor" x1={spot.x} x2={spot.x} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
        <path d={toPath(spots)} />
        {spots.map(({ x, y }, i) => <circle key={i} cx={x} cy={y} r={i === index ? 6 : 4} />)}
      </svg>
    </figure>
  );
}
