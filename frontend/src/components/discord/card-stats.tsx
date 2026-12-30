export interface CardStat {
  label: string;
  value: string;
}

export const CardStats = ({ stats }: { stats: CardStat[] }) => (
  <div className="grid grid-cols-3">
    {stats.map(({ label, value }) => (
      <div key={label} className="flex min-w-0 flex-col">
        <span className="text-[35px] leading-[1.1] font-extrabold tracking-[-0.035em] tabular-nums">{value}</span>
        <span className="truncate text-[21px] text-(--discord-label)">{label}</span>
      </div>
    ))}
  </div>
);
