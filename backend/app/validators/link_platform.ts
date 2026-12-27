import vine from '@vinejs/vine'
import { LINK_PLATFORM_GROUPS } from '../constants/link_page.js'

const name = vine.string().trim().minLength(1).maxLength(40)
const color = vine.string().regex(/^#[0-9a-f]{6}$/i)
const group = vine.enum(LINK_PLATFORM_GROUPS)
const domains = vine
  .array(
    vine
      .string()
      .trim()
      .toLowerCase()
      .regex(/^([a-z0-9-]+\.)+[a-z]{2,}$/)
  )
  .maxLength(10)
  .distinct()
const urlExample = vine.string().trim().maxLength(255).nullable()
const position = vine.number().withoutDecimals().min(0).max(1000)

export const CreateLinkPlatformValidator = vine.compile(
  vine.object({
    name,
    color,
    group,
    domains: domains.optional(),
    urlExample: urlExample.optional(),
    position: position.optional(),
    enabled: vine.boolean().optional(),
  })
)

export const UpdateLinkPlatformValidator = vine.compile(
  vine.object({
    name: name.clone().optional(),
    color: color.clone().optional(),
    group: group.clone().optional(),
    domains: domains.clone().optional(),
    urlExample: urlExample.clone().optional(),
    position: position.clone().optional(),
    enabled: vine.boolean().optional(),
  })
)
