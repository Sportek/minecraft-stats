import type {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord.js'
import type { StatsApi } from '../api.js'
import type { Config } from '../config.js'
import type { Language } from '../i18n/index.js'
import type { Store } from '../store.js'

export interface CommandContext {
  config: Config
  api: StatsApi
  store: Store
  /** Language of the member running the command. */
  language: Language
}

export interface Command {
  data: RESTPostAPIChatInputApplicationCommandsJSONBody
  run: (
    interaction: ChatInputCommandInteraction<'cached'>,
    context: CommandContext
  ) => Promise<unknown>
}

export type Autocomplete = (
  interaction: AutocompleteInteraction<'cached'>,
  api: StatsApi
) => Promise<unknown>
