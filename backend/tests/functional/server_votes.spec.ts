import AnalyticsService from '#services/analytics_service'
import Server from '#models/server'
import ServerVote from '#models/server_vote'
import Visitor from '#models/visitor'
import VoteService from '#services/vote_service'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

// Pseudo au format valide mais très improbablement un vrai compte Mojang :
// `resolveProfile` renvoie alors `null` (aucun appel réseau de rendu de tête).
function fakeUsername() {
  return `test_${randomUUID().replace(/-/g, '').slice(0, 8)}`
}

async function createServer(type: 'java' | 'bedrock' = 'java', address = 'vote.test.example.com') {
  return Server.create({ name: 'Test Vote Server', address, port: 25565, type })
}

test.group('Server votes', (group) => {
  // Chaque test tourne dans une transaction annulée à la fin : rien n'est persisté.
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('renvoie 404 pour un serveur inexistant', async ({ client }) => {
    const response = await client.post('/api/v1/servers/999999999/vote').json({
      username: fakeUsername(),
      visitorId: randomUUID(),
      acceptedTerms: true,
    })

    response.assertStatus(404)
  })

  test('refuse un pseudo invalide (422)', async ({ client }) => {
    const server = await createServer()

    const response = await client.post(`/api/v1/servers/${server.id}/vote`).json({
      username: 'no',
      visitorId: randomUUID(),
      acceptedTerms: true,
    })

    response.assertStatus(422)
  })

  test('exige l’acceptation des conditions (400)', async ({ client }) => {
    const server = await createServer()

    const response = await client.post(`/api/v1/servers/${server.id}/vote`).json({
      username: fakeUsername(),
      visitorId: randomUUID(),
      acceptedTerms: false,
    })

    response.assertStatus(400)
  })

  test('enregistre un vote lié au visiteur puis bloque le second (429)', async ({
    client,
    assert,
  }) => {
    const server = await createServer()
    const visitorId = randomUUID()
    const payload = { username: fakeUsername(), visitorId, acceptedTerms: true }

    const first = await client.post(`/api/v1/servers/${server.id}/vote`).json(payload)
    first.assertStatus(200)
    first.assertBodyContains({ voteCount: 1 })

    await server.refresh()
    assert.equal(server.voteCount, 1)

    // Le vote est bien lié au visiteur tracké (FK non nulle vers `visitors`).
    const vote = await ServerVote.query().where('server_id', server.id).firstOrFail()
    assert.isNotNull(vote.visitorId)

    const second = await client.post(`/api/v1/servers/${server.id}/vote`).json(payload)
    second.assertStatus(429)
  })

  test('le cooldown sur pseudo ignore la casse', async ({ client, assert }) => {
    const server = await createServer()
    const username = fakeUsername()

    const vote = await client.post(`/api/v1/servers/${server.id}/vote`).json({
      username,
      visitorId: randomUUID(),
      acceptedTerms: true,
    })
    vote.assertStatus(200)

    // Même pseudo en MAJUSCULES, identité visiteur/IP différente : seul le volet
    // pseudo peut bloquer, il doit matcher malgré la casse.
    const cooldown = await VoteService.checkCooldown(server.id, {
      visitorPk: null,
      ipHash: 'empreinte-differente',
      username: username.toUpperCase(),
    })
    assert.isFalse(cooldown.allowed)
  })

  test('vote-status renvoie l’état du visiteur', async ({ client }) => {
    const server = await createServer()
    const visitorId = randomUUID()

    const before = await client.get(`/api/v1/servers/${server.id}/vote-status`).qs({ visitorId })
    before.assertStatus(200)
    before.assertBodyContains({ canVote: true, voteCount: 0, monthlyVoteCount: 0 })

    const vote = await client.post(`/api/v1/servers/${server.id}/vote`).json({
      username: fakeUsername(),
      visitorId,
      acceptedTerms: true,
    })
    vote.assertStatus(200)

    const after = await client.get(`/api/v1/servers/${server.id}/vote-status`).qs({ visitorId })
    after.assertStatus(200)
    after.assertBodyContains({ canVote: false, voteCount: 1, monthlyVoteCount: 1 })
  })

  test('le classement par votes expose le compteur mensuel', async ({ client, assert }) => {
    const server = await createServer()

    const vote = await client.post(`/api/v1/servers/${server.id}/vote`).json({
      username: fakeUsername(),
      visitorId: randomUUID(),
      acceptedTerms: true,
    })
    vote.assertStatus(200)

    const response = await client
      .get('/api/v1/servers/paginate')
      .qs({ page: 1, limit: 10, sort: 'votes' })
    response.assertStatus(200)

    const entry = response
      .body()
      .data.find((row: { server: { id: number } }) => row.server.id === server.id)
    assert.equal(entry.monthlyVoteCount, 1)
  })

  test('vote-status refuse un visitorId mal formé (422)', async ({ client }) => {
    const server = await createServer()

    // La colonne `visitors.uuid` est de type PG uuid : sans validation, une valeur
    // arbitraire ferait échouer la requête en 500.
    const response = await client
      .get(`/api/v1/servers/${server.id}/vote-status`)
      .qs({ visitorId: 'pas-un-uuid' })
    response.assertStatus(422)
  })

  test('accepte un gamertag avec espaces sur un serveur Bedrock seulement', async ({ client }) => {
    const bedrock = await createServer('bedrock', 'bedrock.test.example.com')
    const java = await createServer()
    const payload = { username: 'Test Gamer 42', visitorId: randomUUID(), acceptedTerms: true }

    const accepted = await client.post(`/api/v1/servers/${bedrock.id}/vote`).json(payload)
    accepted.assertStatus(200)

    const refused = await client.post(`/api/v1/servers/${java.id}/vote`).json(payload)
    refused.assertStatus(422)
  })

  test('vote-status tient compte du pseudo', async ({ client }) => {
    const server = await createServer()
    const username = fakeUsername()

    const vote = await client
      .post(`/api/v1/servers/${server.id}/vote`)
      .json({ username, visitorId: randomUUID(), acceptedTerms: true })
    vote.assertStatus(200)

    const status = await client
      .get(`/api/v1/servers/${server.id}/vote-status`)
      .header('CF-Connecting-IP', '198.51.100.7')
      .qs({ visitorId: randomUUID(), username })
    status.assertStatus(200)
    status.assertBodyContains({ canVote: false })
  })

  test('un vote refusé par le cooldown ne crée pas de visiteur', async ({ client, assert }) => {
    const server = await createServer()
    const username = fakeUsername()
    const blockedVisitorId = randomUUID()

    const first = await client
      .post(`/api/v1/servers/${server.id}/vote`)
      .json({ username, visitorId: randomUUID(), acceptedTerms: true })
    first.assertStatus(200)

    const second = await client
      .post(`/api/v1/servers/${server.id}/vote`)
      .json({ username, visitorId: blockedVisitorId, acceptedTerms: true })
    second.assertStatus(429)

    assert.isNull(await Visitor.findBy('uuid', blockedVisitorId))
  })
})

test.group('Server votes — vérification', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function votedServer() {
    const server = await createServer()
    const vote = await ServerVote.create({
      serverId: server.id,
      username: 'Notch',
      ipHash: AnalyticsService.hashNetwork('203.0.113.7'),
    })
    return { server, vote, url: `/api/v1/servers/${server.id}/votes/check` }
  }

  test('retrouve un vote récent par pseudo ou par IP', async ({ client }) => {
    const { url } = await votedServer()

    for (const query of [{ username: 'notch' }, { ip: '203.0.113.7' }]) {
      const response = await client.get(url).qs(query)
      response.assertStatus(200)
      response.assertBodyContains({ voted: true })
    }
  })

  test('répond non pour un autre votant', async ({ client }) => {
    const { url } = await votedServer()

    const response = await client.get(url).qs({ username: 'Herobrine', ip: '198.51.100.1' })

    response.assertStatus(200)
    response.assertBody({ voted: false, votedAt: null })
  })

  test('ignore les votes annulés ou de plus de 90 minutes', async ({ client }) => {
    const { vote, url } = await votedServer()

    for (const update of [
      { invalidated_at: DateTime.now().toSQL() },
      { invalidated_at: null, created_at: DateTime.now().minus({ minutes: 91 }).toSQL() },
    ]) {
      await ServerVote.query().where('id', vote.id).update(update)
      const response = await client.get(url).qs({ username: 'Notch' })
      response.assertBodyContains({ voted: false })
    }
  })

  test('exige un pseudo ou une IP (422)', async ({ client }) => {
    const { url } = await votedServer()

    const response = await client.get(url)

    response.assertStatus(422)
  })
})

test.group('Server votes — conservation', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('anonymise les votes de plus de 90 jours', async ({ assert }) => {
    const server = await createServer()
    const vote = (username: string) =>
      ServerVote.create({ serverId: server.id, username, ipHash: 'a'.repeat(64), country: 'CA' })
    const old = await vote('Ancien')
    const recent = await vote('Recent')
    await ServerVote.query()
      .where('id', old.id)
      .update({ created_at: DateTime.now().minus({ days: 91 }).toSQL() })

    assert.equal(await VoteService.anonymizeExpired(), 1)
    assert.equal(await VoteService.anonymizeExpired(), 0)

    await old.refresh()
    await recent.refresh()
    assert.include(old, { username: '', ipHash: null, country: 'CA' })
    assert.equal(recent.username, 'Recent')
  })

  test('classe les votants du mois sans compter les votes annulés', async ({ client }) => {
    const server = await createServer()
    const vote = (username: string, extra: Partial<ServerVote> = {}) =>
      ServerVote.create({ serverId: server.id, username, ...extra })

    await vote('Alex')
    await vote('Steve', { createdAt: DateTime.now().minus({ minutes: 5 }) })
    await vote('steve')
    await vote('Cheater', { invalidatedAt: DateTime.now() })
    await vote('')
    await vote('Ancient', { createdAt: DateTime.now().minus({ months: 2 }) })

    const response = await client.get(`/api/v1/servers/${server.id}/votes/top`)

    response.assertStatus(200)
    response.assertBody([
      { username: 'steve', votes: 2 },
      { username: 'Alex', votes: 1 },
    ])
  })
})
