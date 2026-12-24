import { InteractionContextType } from 'discord.js'
import { serverCommand } from './server.js'
import { setupCommand } from './setup.js'
import { topCommand } from './top.js'
import type { Command } from './types.js'
import { voteCommand } from './vote.js'

export const commands: Command[] = [serverCommand, topCommand, voteCommand, setupCommand]

export const commandData = commands.map((command) => ({
  ...command.data,
  contexts: [InteractionContextType.Guild],
}))
