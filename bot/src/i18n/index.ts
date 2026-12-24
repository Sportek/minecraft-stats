import { en, type MessageKey } from './en.js'
import { es } from './es.js'
import { fr } from './fr.js'

export type { MessageKey }

export const LANGUAGES = ['fr', 'en', 'es'] as const
export type Language = (typeof LANGUAGES)[number]

const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, fr, es }

export function toLanguage(locale: string | null | undefined): Language {
  const prefix = locale?.slice(0, 2)
  return LANGUAGES.find((language) => language === prefix) ?? 'en'
}

export function t(language: Language, key: MessageKey, values: Record<string, string | number> = {}) {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(values[name] ?? match)
  )
}

export const localizations = (key: MessageKey) => ({ 'fr': fr[key], 'es-ES': es[key] })

export const choice = <Value extends string>(key: MessageKey, value: Value) => ({
  name: en[key],
  value,
  name_localizations: localizations(key),
})

interface Describable {
  setDescription(description: string): unknown
  setDescriptionLocalizations(localizations: Record<string, string>): unknown
}

export function describe<Builder extends Describable>(builder: Builder, key: MessageKey) {
  builder.setDescription(en[key])
  builder.setDescriptionLocalizations(localizations(key))
  return builder
}
