const WIDTH = 326;
const HEIGHT = 40;

export function Sparkline({ values, label }: Readonly<{ values: number[]; label: string }>) {
  if (values.length < 2) return null;

  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * WIDTH;
    const y = HEIGHT - 4 - ((value - min) / range) * (HEIGHT - 8);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  const line = `M${points.join(" L")}`;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      className="h-10 w-full text-accent"
      role="img"
      aria-label={label}
    >
      <path d={`${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT}Z`} className="fill-current opacity-10" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
