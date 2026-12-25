import type {
  AutocompleteInteraction,
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord.js'
import type { Language } from '../i18n/index.js'
import type { CardRenderer } from '../clients/card_renderer.js'
import type { AlertService } from '../services/alert_service.js'
import type { ReminderService } from '../services/reminder_service.js'
import type { WeeklyService } from '../services/weekly_service.js'
import type { GuildService } from '../services/guild_service.js'
import type { PanelService } from '../services/panel_service.js'
import type { ServerService } from '../services/server_service.js'
import type { SiteLinks } from '../views/links.js'

export interface AppContext {
  links: SiteLinks
  guilds: GuildService
  servers: ServerService
  panels: PanelService
  alerts: AlertService
  reminders: ReminderService
  weekly: WeeklyService
  cards: CardRenderer
}

export interface CommandContext extends AppContext {
  /** Language of the member running the command. */
  language: Language
}

export interface Command {
  autocomplete?: Autocomplete
  data: RESTPostAPIChatInputApplicationCommandsJSONBody
  run: (
    interaction: ChatInputCommandInteraction<'cached'>,
    context: CommandContext
  ) => Promise<unknown>
}

export type Autocomplete = (
  interaction: AutocompleteInteraction<'cached'>,
  context: AppContext
) => Promise<unknown>
