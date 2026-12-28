import { cn } from "@/lib/utils";
import china from "@/images/flags/cn.svg";
import de from "@/images/flags/de.svg";
import es from "@/images/flags/es.svg";
import fr from "@/images/flags/fr.svg";
import gb from "@/images/flags/gb.svg";
import it from "@/images/flags/it.svg";
import jp from "@/images/flags/jp.svg";
import kr from "@/images/flags/kr.svg";
import nl from "@/images/flags/nl.svg";
import pl from "@/images/flags/pl.svg";
import pt from "@/images/flags/pt.svg";
import ru from "@/images/flags/ru.svg";
import sa from "@/images/flags/sa.svg";
import tr from "@/images/flags/tr.svg";
import { Globe } from "lucide-react";

// Images rather than flag emojis: Windows has no flag glyphs, so Chrome and Edge show letters there.
const FLAGS_BY_LANGUAGE: Partial<Record<string, { src: string }>> = {
  ar: sa,
  de,
  en: gb,
  es,
  fr,
  it,
  ja: jp,
  ko: kr,
  nl,
  pl,
  pt,
  ru,
  tr,
  zh: china,
};

interface LanguageFlagProps {
  code: string;
  /** Accessible name; leave empty when the language name is written next to the flag. */
  label?: string;
  className?: string;
}

export function LanguageFlag({ code, label = "", className }: Readonly<LanguageFlagProps>) {
  const flag = FLAGS_BY_LANGUAGE[code];
  const classes = cn("inline-block h-3.5 w-[1.3125rem] shrink-0", className);

  if (!flag) {
    return <Globe className={classes} aria-hidden={!label} aria-label={label || undefined} role={label ? "img" : undefined} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={flag.src} alt={label} title={label || undefined} className={cn(classes, "rounded-[2px] ring-1 ring-border")} />
  );
}
