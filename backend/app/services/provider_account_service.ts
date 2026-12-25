import type User from '#models/user'
import UserProvider from '#models/user_provider'
import { DateTime } from 'luxon'

type Provider = UserProvider['provider']

export type LinkOutcome = 'linked' | 'linkedToAnotherUser' | 'anotherIdentityLinked'

export default class ProviderAccountService {
  static async findOwner(
    provider: Provider,
    providerUserId: string,
    email: string
  ): Promise<User | null> {
    const links = await this.confirmedLinks(provider, providerUserId)
    const link = links.find((candidate) => candidate.user.email === email) ?? links[0]
    return link?.user ?? null
  }

  static async link(user: User, provider: Provider, providerUserId: string): Promise<LinkOutcome> {
    const owners = await this.confirmedLinks(provider, providerUserId)
    if (owners.some((owner) => owner.userId !== user.id)) return 'linkedToAnotherUser'

    const current = await UserProvider.query()
      .where('user_id', user.id)
      .where('provider', provider)
      .first()
    if (
      current?.confirmedAt &&
      current.providerUserId &&
      current.providerUserId !== providerUserId
    ) {
      return 'anotherIdentityLinked'
    }

    await UserProvider.updateOrCreate(
      { userId: user.id, provider },
      {
        providerUserId,
        confirmedAt: current?.confirmedAt ?? DateTime.now(),
        linkTokenHash: null,
        linkTokenExpiresAt: null,
      }
    )
    // Une demande par email encore en attente ailleurs rattacherait la même identité deux fois.
    await UserProvider.query()
      .where('provider', provider)
      .where('provider_user_id', providerUserId)
      .whereNull('confirmed_at')
      .delete()

    return 'linked'
  }

  private static confirmedLinks(provider: Provider, providerUserId: string) {
    return UserProvider.query()
      .where('provider', provider)
      .where('provider_user_id', providerUserId)
      .whereNotNull('confirmed_at')
      .orderBy('confirmed_at', 'asc')
      .preload('user')
  }
}
