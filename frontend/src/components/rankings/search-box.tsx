import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const COMMIT_DELAY_MS = 300;

/** Keeps the keystrokes local and only commits them once typing pauses. */
export function SearchBox({ value, onCommit }: Readonly<{ value: string; onCommit: (value: string) => void }>) {
  const t = useTranslations("Rankings.filters");
  const [draft, setDraft] = useState(value);
  const [sent, setSent] = useState(value);
  const [seen, setSeen] = useState(value);

  // The address catches up with a delay: our own commit coming back must not overwrite newer keystrokes.
  if (seen !== value) {
    setSeen(value);
    if (value !== sent) {
      setSent(value);
      setDraft(value);
    }
  }

  useEffect(() => {
    if (draft === sent) return;
    const timer = setTimeout(() => {
      setSent(draft);
      onCommit(draft);
    }, COMMIT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, sent, onCommit]);

  return (
    <div className="relative flex min-w-0 flex-1 items-center">
      <Image src="/images/icons/search.webp" alt="" width={26} height={26} className="pointer-events-none absolute left-2.5 size-6.5" />
      <input
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t("search")}
        aria-label={t("search")}
        autoComplete="off"
        maxLength={100}
        className="h-11.5 w-full rounded-md border-2 border-navy bg-page pr-3.5 pl-11 text-base font-medium text-ink placeholder:text-ink-muted focus:outline-[3px] focus:outline-offset-1 focus:outline-(--block-focus) dark:border-[color-mix(in_srgb,var(--navy),white_40%)]"
      />
    </div>
  );
}
