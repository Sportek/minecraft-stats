import { useTranslations } from "next-intl";

const categoryKey = (name: string) => name.toLowerCase().replaceAll(/[^a-z]/g, "");

const CATEGORY_ICONS: Record<string, string> = {
  survival: "survival",
  pvpfaction: "pvp-factions",
  pvp: "pvp-factions",
  factions: "pvp-factions",
  minigames: "minigames",
  skyblock: "skyblock",
  roleplay: "role-playing",
  mmorpg: "mmorpg",
  creative: "creative",
  boxed: "boxed",
  oneblock: "oneblock",
  prison: "prison",
  genstycoon: "tycoon",
  other: "others",
};

export const categoryIcon = (name: string) => CATEGORY_ICONS[categoryKey(name)] ?? "others";

type CategoryTranslator = ReturnType<typeof useTranslations<"Rankings.categories">>;

/** Categories are admin data: a new one keeps its own name until it gets a translation. */
export function translateCategory(t: CategoryTranslator, name: string) {
  return t.has(categoryKey(name)) ? t(categoryKey(name)) : name;
}

export function useCategoryLabel() {
  const t = useTranslations("Rankings.categories");

  return (name: string) => translateCategory(t, name);
}
