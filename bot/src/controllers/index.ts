import { InteractionContextType } from 'discord.js'
import { compareCommand } from './compare_controller.js'
import { serverCommand } from './server_controller.js'
import { setupCommand } from './setup_controller.js'
import { topCommand } from './top_controller.js'
import type { Command } from './types.js'
import { voteCommand } from './vote_controller.js'

export const commands: Command[] = [
  serverCommand,
  topCommand,
  voteCommand,
  compareCommand,
  setupCommand,
]

export const commandData = commands.map((command) => ({
  ...command.data,
  contexts: [InteractionContextType.Guild],
}))
