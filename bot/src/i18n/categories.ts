import type { Language } from './index.js'

const CATEGORY_LABELS: Record<Language, Record<string, string>> = {
  en: {
    survival: 'Survival',
    pvpfaction: 'PvP and factions',
    minigames: 'Minigames',
    skyblock: 'Skyblock',
    roleplay: 'Roleplay',
    mmorpg: 'MMORPG',
    creative: 'Creative',
    boxed: 'Boxed',
    oneblock: 'OneBlock',
    prison: 'Prison',
    genstycoon: 'Gens',
    other: 'Other',
  },
  fr: {
    survival: 'Survie',
    pvpfaction: 'PvP / Faction',
    minigames: 'Mini-jeux',
    skyblock: 'Skyblock',
    roleplay: 'RP',
    mmorpg: 'MMORPG',
    creative: 'Créatif',
    boxed: 'Boxed',
    oneblock: 'OneBlock',
    prison: 'Prison',
    genstycoon: 'Gens',
    other: 'Autres',
  },
  es: {
    survival: 'Survival',
    pvpfaction: 'PvP / Factions',
    minigames: 'Minijuegos',
    skyblock: 'Skyblock',
    roleplay: 'Roleplay',
    mmorpg: 'MMORPG',
    creative: 'Creativo',
    boxed: 'Boxed',
    oneblock: 'OneBlock',
    prison: 'Prison',
    genstycoon: 'Gens',
    other: 'Otros',
  },
}

/** Categories are admin data: a new one keeps its own name until it gets a translation. */
export function categoryLabel(language: Language, name: string) {
  return CATEGORY_LABELS[language][name.toLowerCase().replace(/[^a-z]/g, '')] ?? name
}
