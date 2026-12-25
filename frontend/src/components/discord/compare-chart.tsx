const WIDTH = 736;
const HEIGHT = 240;
const AXIS = 48;

export interface CompareSeries {
  points: { time: number; players: number }[];
  className: string;
}

export const CompareChart = ({ series, from, to, locale }: { series: CompareSeries[]; from: number; to: number; locale: string }) => {
  const high = Math.max(1, ...series.flatMap(({ points }) => points.map(({ players }) => players))) * 1.08;
  const x = (time: number) => (AXIS + ((time - from) / (to - from)) * (WIDTH - AXIS)).toFixed(1);
  const y = (players: number) => (HEIGHT - (players / high) * HEIGHT).toFixed(1);

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <line key={ratio} x1={AXIS} x2={WIDTH} y1={ratio * HEIGHT - 0.5} y2={ratio * HEIGHT - 0.5} className="stroke-border" />
      ))}
      {[0.25, 0.5, 0.75].map((ratio) => (
        <text key={ratio} x={0} y={ratio * HEIGHT + 5} fill="currentColor" className="text-sm text-muted-foreground">
          {Math.round(high * (1 - ratio)).toLocaleString(locale)}
        </text>
      ))}
      {series.map(({ points, className }) => (
        <path
          key={className}
          className={className}
          d={`M${points.map(({ time, players }) => `${x(time)} ${y(players)}`).join(" L")}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
};
