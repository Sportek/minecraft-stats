"use client";

import { categoryIcon, useCategoryLabel } from "@/components/rankings/categories";
import { useNativeLanguageName } from "@/components/rankings/language-filter";
import { slotClass } from "@/components/rankings/slot";
import { LanguageFlag } from "@/components/ui/language-flag";
import { cn } from "@/lib/utils";
import type { Category, Language } from "@/types/server";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { ReactNode } from "react";

interface ChoicesProps<T> {
  legend: string;
  options: T[];
  selected: string[];
  onChange: (selected: string[]) => void;
  valueOf: (option: T) => string;
  children: (option: T) => ReactNode;
}

/** Widens the last cells so the two or four column grid leaves no hole. */
function fillLastRow(index: number, count: number) {
  const isLast = index === count - 1;
  const rest = count % 4;
  return cn(
    isLast && count % 2 === 1 && "col-span-2",
    isLast && rest === 1 && "sm:col-span-4",
    isLast && rest === 3 && "sm:col-span-2",
    rest === 2 && index >= count - 2 && "sm:col-span-2"
  );
}

function Choices<T>({ legend, options, selected, onChange, valueOf, children }: Readonly<ChoicesProps<T>>) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="grid grid-cols-2 gap-1 rounded-[7px] bg-navy p-1 sm:grid-cols-4">
        {options.map((option, index) => {
          const value = valueOf(option);
          const isSelected = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(isSelected ? selected.filter((other) => other !== value) : [...selected, value])}
              className={cn(
                slotClass,
                fillLastRow(index, options.length),
                "flex min-w-0 cursor-pointer items-center gap-2 rounded-[3px] px-2 py-3 text-left text-sm font-bold aria-pressed:outline-4 aria-pressed:-outline-offset-4 aria-pressed:outline-gold aria-pressed:outline-solid"
              )}
            >
              {children(option)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

type SelectionProps = Readonly<{ selected: string[]; onChange: (selected: string[]) => void }>;

export function CategoryChoices({ categories, ...props }: SelectionProps & Readonly<{ categories: Category[] }>) {
  const t = useTranslations("AddServer.steps");
  const label = useCategoryLabel();

  return (
    <Choices legend={t("categories")} options={categories} valueOf={(category) => category.name} {...props}>
      {(category) => (
        <>
          <Image src={`/images/icons/${categoryIcon(category.name)}.webp`} alt="" width={32} height={32} className="shrink-0" />
          <span className="min-w-0 break-words hyphens-auto">{label(category.name)}</span>
        </>
      )}
    </Choices>
  );
}

export function LanguageChoices({ languages, ...props }: SelectionProps & Readonly<{ languages: Language[] }>) {
  const t = useTranslations("AddServer.steps");
  const languageName = useNativeLanguageName();

  return (
    <Choices legend={t("languages")} options={languages} valueOf={(language) => language.code} {...props}>
      {(language) => (
        <>
          <LanguageFlag code={language.code} />
          <span className="min-w-0 truncate">{languageName(language)}</span>
        </>
      )}
    </Choices>
  );
}
