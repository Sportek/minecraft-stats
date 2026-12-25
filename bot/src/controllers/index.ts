import { InteractionContextType } from 'discord.js'
import { remindCommand } from './remind_controller.js'
import { compareCommand } from './compare_controller.js'
import { graphCommand } from './graph_controller.js'
import { searchCommand } from './search_controller.js'
import { accountCommand } from './account_controller.js'
import { serverCommand } from './server_controller.js'
import { setupCommand } from './setup_controller.js'
import { topCommand } from './top_controller.js'
import type { Command } from './types.js'
import { voteCommand } from './vote_controller.js'
import { votersCommand } from './voters_controller.js'

export const commands: Command[] = [
  serverCommand,
  topCommand,
  voteCommand,
  votersCommand,
  remindCommand,
  compareCommand,
  graphCommand,
  searchCommand,
  accountCommand,
  setupCommand,
]

export const commandData = commands.map((command) => ({
  ...command.data,
  contexts: [InteractionContextType.Guild],
}))
