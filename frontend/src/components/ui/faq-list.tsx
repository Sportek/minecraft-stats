export function FaqList({ items }: Readonly<{ items: { question: string; answer: string }[] }>) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <details key={item.question} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold sm:py-3 [&::-webkit-details-marker]:hidden">
            {item.question}
            <span aria-hidden="true" className="shrink-0 text-lg leading-none text-data transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-4 text-sm leading-relaxed text-ink-muted">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
