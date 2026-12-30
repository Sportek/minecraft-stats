const WIDTH = 780;
const HEIGHT = 150;

export interface CompareSeries {
  points: { time: number; players: number }[];
  className: string;
}

export const CompareChart = ({ series, from, to }: { series: CompareSeries[]; from: number; to: number }) => {
  const high = Math.max(1, ...series.flatMap(({ points }) => points.map(({ players }) => players))) * 1.1;
  const x = (time: number) => (((time - from) / (to - from)) * WIDTH).toFixed(1);
  const y = (players: number) => (HEIGHT - (players / high) * HEIGHT).toFixed(1);

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      {series.map(({ points, className }) => (
        <path
          key={className}
          className={className}
          d={`M${points.map(({ time, players }) => `${x(time)} ${y(players)}`).join(" L")}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3.5}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
};
