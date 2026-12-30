const WIDTH = 780;

export const Sparkline = ({ values, height = 150 }: { values: number[]; height?: number }) => {
  const high = Math.max(1, ...values) * 1.12;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * WIDTH;
    const y = height - (value / high) * height;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const line = `M${points.join(" L")}`;

  return (
    <svg width={WIDTH} height={height} viewBox={`0 0 ${WIDTH} ${height}`} className="text-(--card-line)">
      <path d={`${line} L${WIDTH} ${height} L0 ${height}Z`} fill="currentColor" fillOpacity={0.2} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
};
