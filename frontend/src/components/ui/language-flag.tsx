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
import other from "@/images/flags/other.svg";
import pl from "@/images/flags/pl.svg";
import pt from "@/images/flags/pt.svg";
import ru from "@/images/flags/ru.svg";
import sa from "@/images/flags/sa.svg";
import tr from "@/images/flags/tr.svg";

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
}

export function LanguageFlag({ code, label = "" }: Readonly<LanguageFlagProps>) {
  const flag = FLAGS_BY_LANGUAGE[code];

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={(flag ?? other).src} alt={label} title={label || undefined} className={cn("inline-block h-4 shrink-0", flag ? "w-[22px]" : "w-[18px]")} />
  );
}
