/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import swagger from '#config/swagger'
import { cacheHeaders } from '#middleware/cache_headers_middleware'
import router from '@adonisjs/core/services/router'
import AutoSwagger from 'adonis-autoswagger'
import { middleware } from './kernel.js'
import { throttleLight } from './limiter.js'

const PUBLIC_STATS = cacheHeaders({ maxAge: 300, sWR: 600 })
const PUBLIC_PAGINATE = cacheHeaders({ maxAge: 60, sWR: 120 })
const PUBLIC_LONG = cacheHeaders({ maxAge: 3600 })
const NO_STORE = cacheHeaders({ noStore: true })

router.get('/swagger', async () => {
  // On sert le spec en JSON plutôt qu'en YAML : le sérialiseur YAML d'AutoSwagger ne met
  // pas entre guillemets les clés de mapping commençant par `%` (ex. les jetons de
  // placeholder `%PLAYER_COUNT_REALTIME_125%`), ce qui produit un YAML invalide et empêche
  // Scalar (/docs) comme le serveur MCP de charger la doc. JSON gère ces clés nativement.
  return AutoSwagger.default.json(router.toJSON(), swagger)
})

router.get('/docs', async () => {
  return AutoSwagger.default.scalar('/swagger')
})

router
  .group(() => {
    // Gestion des ressources
    router
      .get('servers/paginate', '#controllers/servers_controller.paginate')
      .use([throttleLight('servers.paginate', 50), PUBLIC_PAGINATE])

    router
      .get('servers/:server_id/ranks', '#controllers/servers_controller.ranks')
      .use([throttleLight('servers.ranks', 60), PUBLIC_PAGINATE])
    router
      .get('servers/mine', '#controllers/servers_controller.mine')
      .use([middleware.auth(), throttleLight('servers.mine', 30), NO_STORE])

    router
      .post('servers/preview', '#controllers/servers_controller.preview')
      .use([middleware.auth(), throttleLight('servers.preview', 10), NO_STORE])
    router
      .resource('servers', '#controllers/servers_controller')
      .except(['create', 'edit'])
      .middleware(['destroy', 'store', 'update'], middleware.auth())
      .middleware(['destroy', 'store', 'update'], NO_STORE)
      .middleware('show', [middleware.silentAuth(), NO_STORE])
      .use('*', throttleLight('servers', 35))

    // Votes de serveur (public, anonyme : pseudo Minecraft + consentement RGPD)
    router
      .post('servers/:serverId/vote', '#controllers/server_votes_controller.store')
      .use([throttleLight('servers.vote', 10), NO_STORE])
    router
      .get('servers/:serverId/vote-status', '#controllers/server_votes_controller.status')
      .use([throttleLight('servers.voteStatus', 60), NO_STORE])
    router
      .get('servers/:serverId/votes/check', '#controllers/server_votes_controller.check')
      .use([throttleLight('servers.voteCheck', 120), NO_STORE])
    router
      .get('servers/:serverId/votes/top', '#controllers/server_votes_controller.top')
      .use([throttleLight('servers.voteTop', 60), PUBLIC_PAGINATE])

    router
      .get('bot/accounts/:discordId', '#controllers/bot_accounts_controller.show')
      .use([middleware.bot(), throttleLight('bot.accounts', 120), NO_STORE])

    // Récompenses de vote (webhook signé, Votifier), propriétaire vérifié seulement.
    router
      .get('servers/:id/vote-rewards', '#controllers/server_vote_rewards_controller.show')
      .use([middleware.auth(), throttleLight('servers.voteRewards', 30), NO_STORE])
    router
      .put('servers/:id/vote-rewards', '#controllers/server_vote_rewards_controller.update')
      .use([middleware.auth(), throttleLight('servers.voteRewards.write', 10), NO_STORE])
    router
      .post('servers/:id/vote-rewards/test', '#controllers/server_vote_rewards_controller.test')
      .use([middleware.auth(), throttleLight('servers.voteRewards.test', 5), NO_STORE])

    // Masquage d'un serveur par son propriétaire vérifié (ou un admin).
    router
      .patch('servers/:id/visibility', '#controllers/servers_controller.updateVisibility')
      .use([middleware.auth(), throttleLight('servers.visibility', 10), NO_STORE])

    router
      .post('servers/:id/image', '#controllers/server_images_controller.update')
      .use([middleware.auth(), throttleLight('servers.image', 10), NO_STORE])
    router
      .delete('servers/:id/image', '#controllers/server_images_controller.destroy')
      .use([middleware.auth(), throttleLight('servers.image', 10), NO_STORE])

    router
      .post('servers/:id/events', '#controllers/server_events_controller.store')
      .use([throttleLight('servers.events', 60), NO_STORE])
    router
      .get('servers/:id/events', '#controllers/server_events_controller.index')
      .use([middleware.auth(), throttleLight('servers.events.stats', 60), NO_STORE])

    router
      .post('servers/:id/report', '#controllers/server_reports_controller.store')
      .use([middleware.auth(), throttleLight('servers.report', 10), NO_STORE])

    // Réclamation de propriété d'un serveur (MOTD + DNS self-service + demande manuelle).
    router
      .get('servers/:id/claim', '#controllers/server_ownership_controller.status')
      .use([middleware.auth(), throttleLight('servers.claim.status', 30), NO_STORE])
    router
      .post('servers/:id/claim/motd', '#controllers/server_ownership_controller.startMotd')
      .use([middleware.auth(), throttleLight('servers.claim.motd', 10), NO_STORE])
    router
      .post('servers/:id/claim/motd/verify', '#controllers/server_ownership_controller.verifyMotd')
      .use([middleware.auth(), throttleLight('servers.claim.motdVerify', 15), NO_STORE])
    router
      .post('servers/:id/claim/dns', '#controllers/server_ownership_controller.startDns')
      .use([middleware.auth(), throttleLight('servers.claim.dns', 10), NO_STORE])
    router
      .post('servers/:id/claim/dns/verify', '#controllers/server_ownership_controller.verifyDns')
      .use([middleware.auth(), throttleLight('servers.claim.dnsVerify', 15), NO_STORE])
    router
      .post('servers/:id/claim/manual', '#controllers/server_ownership_controller.submitManual')
      .use([middleware.auth(), throttleLight('servers.claim.manual', 5), NO_STORE])

    router
      .resource('servers.categories', '#controllers/server_categories_controller')
      .only(['index', 'store', 'destroy'])
      .middleware(['store', 'destroy'], NO_STORE)
      .use('*', throttleLight('servers.categories', 8))

    router
      .resource('languages', '#controllers/languages_controller')
      .only(['index'])
      .middleware('index', PUBLIC_LONG)
      .use('*', throttleLight('languages', 8))

    router
      .resource('categories', '#controllers/categories_controller')
      .except(['create', 'edit'])
      .middleware(['destroy', 'store', 'update'], middleware.auth())
      .middleware(['destroy', 'store', 'update'], NO_STORE)
      .middleware('index', PUBLIC_LONG)
      .use('*', throttleLight('categories', 8))

    // Lectures de stats : publiques, mais plus généreuses pour un membre. D'où
    // `silentAuth` — reconnaître l'appelant sans jamais l'obliger à se connecter.
    router
      .resource('servers.stats', '#controllers/stats_controller')
      .only(['index'])
      .middleware('index', middleware.silentAuth())
      .middleware('index', PUBLIC_STATS)
      .use('*', throttleLight('servers.stats', 40))

    router
      .get('servers/:server_id/stats/export', '#controllers/stats_controller.export')
      .use([middleware.silentAuth(), throttleLight('servers.stats.export', 10), NO_STORE])

    router
      .get('servers/:server_id/stats/daily-rhythm', '#controllers/stats_controller.dailyRhythm')
      .use([middleware.silentAuth(), throttleLight('servers.stats.rhythm', 40), PUBLIC_STATS])

    router
      .get('global-stats', '#controllers/stats_controller.globalStats')
      .use([middleware.silentAuth(), throttleLight('global-stats', 40), PUBLIC_STATS])

    router
      .get('entitlements', '#controllers/entitlements_controller.index')
      .use([middleware.silentAuth(), throttleLight('entitlements', 30), NO_STORE])

    router
      .resource('users', '#controllers/users_controller')
      .except(['create', 'edit'])
      .middleware(['index', 'show', 'destroy', 'store', 'update'], middleware.auth())
      .middleware(['index', 'show'], NO_STORE)
      .use('*', throttleLight('users', 8))

    router
      .get('website-stats', '#controllers/website_stats_controller.index')
      .use(throttleLight('website-stats', 10))

    // Authentification et gestion de compte
    router
      .post('/login', '#controllers/auth_controller.login')
      .use([throttleLight('login', 5), NO_STORE])
    router
      .post('/register', '#controllers/auth_controller.register')
      .use([throttleLight('register', 5), NO_STORE])
    router
      .post('/verify-email', '#controllers/auth_controller.verifyEmail')
      .use([throttleLight('verify-email', 5), NO_STORE])
    router
      .post('/forgot-password', '#controllers/auth_controller.forgotPassword')
      .use([throttleLight('forgot-password', 3), NO_STORE])
    router
      .post('/reset-password', '#controllers/auth_controller.resetPassword')
      .use([throttleLight('reset-password', 5), NO_STORE])
    router
      .get('/me', '#controllers/auth_controller.retrieveUser')
      .use(middleware.auth())
      .use([throttleLight('me', 60), NO_STORE])
    router
      .post('/change-password', '#controllers/auth_controller.changePassword')
      .use(middleware.auth())
      .use([throttleLight('change-password', 2), NO_STORE])
    router
      .post('/set-password', '#controllers/auth_controller.setPassword')
      .use(middleware.auth())
      .use([throttleLight('set-password', 3), NO_STORE])
    router
      .post('/change-username', '#controllers/auth_controller.changeUsername')
      .use(middleware.auth())
      .use([throttleLight('change-username', 5), NO_STORE])
    router
      .post('/account/avatar', '#controllers/auth_controller.updateAvatar')
      .use(middleware.auth())
      .use([throttleLight('account.avatar', 5), NO_STORE])
    router
      .patch('/account/locale', '#controllers/auth_controller.updateLocale')
      .use(middleware.auth())
      .use([throttleLight('account.locale', 10), NO_STORE])
    router
      .post('/logout', '#controllers/auth_controller.logout')
      .use(middleware.auth())
      .use([throttleLight('logout', 10), NO_STORE])
    router
      .post('/logout-all', '#controllers/auth_controller.logoutAll')
      .use(middleware.auth())
      .use([throttleLight('logout-all', 5), NO_STORE])

    // Personal API tokens (for automated clients)
    router
      .get('/account/api-tokens', '#controllers/api_tokens_controller.index')
      .use(middleware.auth())
      .use([throttleLight('api-tokens.index', 20), NO_STORE])
    router
      .post('/account/api-tokens', '#controllers/api_tokens_controller.store')
      .use(middleware.auth())
      .use([throttleLight('api-tokens.store', 5), NO_STORE])
    router
      .delete('/account/api-tokens/:id', '#controllers/api_tokens_controller.destroy')
      .use(middleware.auth())
      .use([throttleLight('api-tokens.destroy', 10), NO_STORE])

    router
      .get('/login/:provider', '#controllers/auth_controller.providerLogin')
      .where('provider', /google|discord/)
      .use([throttleLight('provider-login', 5), NO_STORE])
    router
      .get('/callback/google', '#controllers/auth_controller.googleCallback')
      .use([throttleLight('google-callback', 5), NO_STORE])
    router
      .get('/callback/discord', '#controllers/auth_controller.discordCallback')
      .use([throttleLight('discord-callback', 5), NO_STORE])

    // Liaison de providers OAuth (multi-méthodes de connexion par compte)
    router
      .post('/link-provider', '#controllers/user_providers_controller.confirm')
      .use([throttleLight('link-provider', 5), NO_STORE])
    router
      .get('/account/providers', '#controllers/user_providers_controller.index')
      .use(middleware.auth())
      .use([throttleLight('account.providers.index', 20), NO_STORE])
    router
      .delete('/account/providers/:provider', '#controllers/user_providers_controller.destroy')
      .where('provider', /google|discord/)
      .use(middleware.auth())
      .use([throttleLight('account.providers.destroy', 10), NO_STORE])

    // Blog - Posts publics
    router.get('posts', '#controllers/posts_controller.index').use(throttleLight('posts.index', 50))

    router
      .get('posts/:slug', '#controllers/posts_controller.show')
      .use(throttleLight('posts.show', 50))

    // Blog - Placeholders (public)
    router
      .get('posts/placeholders/list', '#controllers/posts_controller.getPlaceholders')
      .use(throttleLight('posts.placeholders.list', 20))

    router
      .post('posts/placeholders/resolve', '#controllers/posts_controller.resolvePlaceholders')
      .use(throttleLight('posts.placeholders.resolve', 60))

    // Blog - Vues & feedback (public, consent-exempt pour le compteur)
    router
      .post('posts/:slug/view', '#controllers/posts_controller.recordView')
      .use([throttleLight('posts.view', 120), NO_STORE])
    router
      .post('posts/:slug/feedback', '#controllers/posts_controller.submitFeedback')
      .use([throttleLight('posts.feedback', 30), NO_STORE])

    // Publicités - Diffusion publique
    router
      .get('advertisements', '#controllers/advertisements_controller.index')
      .use([throttleLight('advertisements.index', 60), PUBLIC_PAGINATE])
    router
      .post(
        'advertisements/:id/impression',
        '#controllers/advertisements_controller.recordImpression'
      )
      .use([throttleLight('advertisements.impression', 120), NO_STORE])
    router
      .get('advertisements/:id/click', '#controllers/advertisements_controller.click')
      .use([throttleLight('advertisements.click', 120), NO_STORE])

    // Analytics first-party — tracking d'usage du site
    router
      .post('analytics/hit', '#controllers/analytics_controller.hit')
      .use([throttleLight('analytics.hit', 240), NO_STORE])
    router
      .post('analytics/pageview', '#controllers/analytics_controller.pageview')
      .use([throttleLight('analytics.pageview', 120), NO_STORE])
    router
      .post('analytics/identify', '#controllers/analytics_controller.identify')
      .use(middleware.auth())
      .use([throttleLight('analytics.identify', 20), NO_STORE])

    // Link pages (public page, owner editor, link types)
    router
      .get('link-pages', '#controllers/link_pages_controller.index')
      .use([middleware.linkPagesEnabled(), throttleLight('linkPages.index', 300), NO_STORE])
    router
      .get('link-pages/:handle', '#controllers/link_pages_controller.show')
      .use([middleware.linkPagesEnabled(), throttleLight('linkPages.show', 300), NO_STORE])
    router
      .post('link-pages/:handle/events', '#controllers/link_pages_controller.recordEvent')
      .use([middleware.linkPagesEnabled(), throttleLight('linkPages.events', 120), NO_STORE])
    router
      .post('link-pages/:handle/report', '#controllers/link_page_reports_controller.store')
      .use([middleware.linkPagesEnabled(), throttleLight('linkPages.report', 5), NO_STORE])
    router
      .get('link-handles/:handle', '#controllers/link_pages_controller.checkHandle')
      .use([
        middleware.linkPagesEnabled(),
        middleware.auth(),
        throttleLight('linkPages.handle', 60),
        NO_STORE,
      ])
    router
      .get('link-platforms', '#controllers/link_platforms_controller.index')
      .use([middleware.linkPagesEnabled(), throttleLight('linkPlatforms.index', 60), NO_STORE])

    router
      .group(() => {
        router
          .get('/', '#controllers/account_link_pages_controller.show')
          .use(throttleLight('account.linkPage.show', 60))
        router
          .get('stats', '#controllers/account_link_pages_controller.stats')
          .use(throttleLight('account.linkPage.stats', 60))
        router
          .get('youtube-channel', '#controllers/account_link_pages_controller.youtubeChannel')
          .use(throttleLight('account.linkPage.youtube', 30))
        router
          .get('twitch-channel', '#controllers/account_link_pages_controller.twitchChannel')
          .use(throttleLight('account.linkPage.twitch', 30))
        router
          .post('/', '#controllers/account_link_pages_controller.store')
          .use(throttleLight('account.linkPage.store', 5))
        router
          .patch('/', '#controllers/account_link_pages_controller.update')
          .use(throttleLight('account.linkPage.update', 20))
        router
          .delete('/', '#controllers/account_link_pages_controller.destroy')
          .use(throttleLight('account.linkPage.destroy', 5))
        router
          .put('blocks', '#controllers/account_link_pages_controller.saveBlocks')
          .use(throttleLight('account.linkPage.blocks', 30))
        router
          .post('images', '#controllers/account_link_pages_controller.uploadImage')
          .use(throttleLight('account.linkPage.images', 10))
      })
      .prefix('account/link-page')
      .use([middleware.linkPagesEnabled(), middleware.auth(), NO_STORE])

    // Blog - Posts management (writers and admins via policy)
    router
      .group(() => {
        router
          .get('posts', '#controllers/posts_controller.adminIndex')
          .use(throttleLight('admin.posts.index', 20))
        router
          .post('posts', '#controllers/posts_controller.store')
          .use(throttleLight('admin.posts.store', 20))
        router
          .put('posts/:id', '#controllers/posts_controller.update')
          .use(throttleLight('admin.posts.update', 20))
        router
          .delete('posts/:id', '#controllers/posts_controller.destroy')
          .use(throttleLight('admin.posts.destroy', 20))
        router
          .post('posts/:id/publish', '#controllers/posts_controller.publish')
          .use(throttleLight('admin.posts.publish', 20))
        router
          .post('posts/:id/unpublish', '#controllers/posts_controller.unpublish')
          .use(throttleLight('admin.posts.unpublish', 20))
        router
          .get('posts/:id/stats', '#controllers/posts_controller.adminStats')
          .use([throttleLight('admin.posts.stats', 30), NO_STORE])
        router
          .get('posts/:id', '#controllers/posts_controller.adminShow')
          .use(throttleLight('admin.posts.show', 30))

        // Placeholders preview (writers and admins)
        router
          .post('posts/placeholders/preview', '#controllers/posts_controller.previewPlaceholder')
          .use(throttleLight('admin.posts.placeholders.preview', 20))

        // Analytics dashboard (admin only)
        router
          .get('analytics', '#controllers/analytics_controller.dashboard')
          .use([middleware.admin(), throttleLight('admin.analytics', 30), NO_STORE])
        router
          .get('analytics/users', '#controllers/analytics_controller.users')
          .use([middleware.admin(), throttleLight('admin.analytics.users', 30), NO_STORE])

        router
          .get('webhooks', '#controllers/webhooks_controller.index')
          .use([middleware.admin(), throttleLight('admin.webhooks.index', 30), NO_STORE])
        router
          .post('webhooks', '#controllers/webhooks_controller.store')
          .use([middleware.admin(), throttleLight('admin.webhooks.write', 20), NO_STORE])
        router
          .patch('webhooks/:id', '#controllers/webhooks_controller.update')
          .use([middleware.admin(), throttleLight('admin.webhooks.write', 20), NO_STORE])
        router
          .delete('webhooks/:id', '#controllers/webhooks_controller.destroy')
          .use([middleware.admin(), throttleLight('admin.webhooks.write', 20), NO_STORE])
        router
          .post('webhooks/:id/test', '#controllers/webhooks_controller.test')
          .use([middleware.admin(), throttleLight('admin.webhooks.test', 10), NO_STORE])

        // Ownership claims — manual review queue (admin only)
        router
          .get('ownership-claims', '#controllers/server_ownership_controller.adminIndex')
          .use([middleware.moderator(), throttleLight('admin.ownership.index', 30), NO_STORE])
        router
          .post('ownership-claims/:id/approve', '#controllers/server_ownership_controller.approve')
          .use([middleware.moderator(), throttleLight('admin.ownership.approve', 20), NO_STORE])
        router
          .post('ownership-claims/:id/reject', '#controllers/server_ownership_controller.reject')
          .use([middleware.moderator(), throttleLight('admin.ownership.reject', 20), NO_STORE])

        // Connectés suspects — file de revue du gonflage de joueurs (admin only)
        router
          .get('boost-reports', '#controllers/server_boost_controller.adminIndex')
          .use([middleware.admin(), throttleLight('admin.boost.index', 30), NO_STORE])
        router
          .post('boost-reports/:id/review', '#controllers/server_boost_controller.review')
          .use([middleware.admin(), throttleLight('admin.boost.review', 20), NO_STORE])

        // Votes : pics quotidiens et invalidation (admin only)
        router
          .get('votes', '#controllers/admin_votes_controller.index')
          .use([middleware.admin(), throttleLight('admin.votes.index', 30), NO_STORE])
        router
          .get('votes/:serverId/:day', '#controllers/admin_votes_controller.show')
          .use([middleware.admin(), throttleLight('admin.votes.show', 60), NO_STORE])
        router
          .patch('votes', '#controllers/admin_votes_controller.update')
          .use([middleware.admin(), throttleLight('admin.votes.update', 30), NO_STORE])

        router
          .get('servers/pending', '#controllers/server_moderation_controller.adminIndex')
          .use([middleware.moderator(), throttleLight('admin.moderation.index', 30), NO_STORE])
        router
          .get('servers/search', '#controllers/server_moderation_controller.search')
          .use([middleware.moderator(), throttleLight('admin.moderation.search', 30), NO_STORE])
        router
          .post('servers/:id/review', '#controllers/server_moderation_controller.review')
          .use([middleware.moderator(), throttleLight('admin.moderation.review', 20), NO_STORE])

        router
          .get('link-pages', '#controllers/admin_link_pages_controller.index')
          .use([
            middleware.linkPagesEnabled(),
            middleware.moderator(),
            throttleLight('admin.linkPages.index', 30),
            NO_STORE,
          ])
        router
          .post('link-pages/:id/suspend', '#controllers/admin_link_pages_controller.suspend')
          .use([
            middleware.linkPagesEnabled(),
            middleware.moderator(),
            throttleLight('admin.linkPages.write', 20),
            NO_STORE,
          ])
        router
          .post('link-pages/:id/restore', '#controllers/admin_link_pages_controller.restore')
          .use([
            middleware.linkPagesEnabled(),
            middleware.moderator(),
            throttleLight('admin.linkPages.write', 20),
            NO_STORE,
          ])
        router
          .post('link-pages/:id/dismiss', '#controllers/admin_link_pages_controller.dismiss')
          .use([
            middleware.linkPagesEnabled(),
            middleware.moderator(),
            throttleLight('admin.linkPages.write', 20),
            NO_STORE,
          ])

        router
          .get('featured-link-pages', '#controllers/admin_featured_link_pages_controller.index')
          .use([
            middleware.linkPagesEnabled(),
            middleware.admin(),
            throttleLight('admin.featuredLinkPages.index', 30),
            NO_STORE,
          ])
        router
          .post('featured-link-pages', '#controllers/admin_featured_link_pages_controller.store')
          .use([
            middleware.linkPagesEnabled(),
            middleware.admin(),
            throttleLight('admin.featuredLinkPages.write', 20),
            NO_STORE,
          ])
        router
          .delete(
            'featured-link-pages/:id',
            '#controllers/admin_featured_link_pages_controller.destroy'
          )
          .use([
            middleware.linkPagesEnabled(),
            middleware.admin(),
            throttleLight('admin.featuredLinkPages.write', 20),
            NO_STORE,
          ])

        router
          .get('servers/reports', '#controllers/server_reports_controller.adminIndex')
          .use([middleware.moderator(), throttleLight('admin.reports.index', 30), NO_STORE])
        router
          .post('servers/reports/:id/resolve', '#controllers/server_reports_controller.resolve')
          .use([middleware.moderator(), throttleLight('admin.reports.resolve', 20), NO_STORE])

        // User management (admin only via policy)
        router
          .get('users', '#controllers/users_controller.adminIndex')
          .use(throttleLight('admin.users.index', 20))
        router
          .get('users/:id', '#controllers/users_controller.adminShow')
          .use([throttleLight('admin.users.show', 30), NO_STORE])
        router
          .patch('users/:id/role', '#controllers/users_controller.updateRole')
          .use(throttleLight('admin.users.updateRole', 10))
        router
          .patch('users/:id/blacklist', '#controllers/users_controller.updateBlacklist')
          .use(throttleLight('admin.users.updateBlacklist', 10))

        router
          .get('link-platforms', '#controllers/link_platforms_controller.adminIndex')
          .use([middleware.admin(), throttleLight('admin.linkPlatforms.index', 30), NO_STORE])
        router
          .post('link-platforms', '#controllers/link_platforms_controller.store')
          .use([middleware.admin(), throttleLight('admin.linkPlatforms.write', 20), NO_STORE])
        router
          .patch('link-platforms/:id', '#controllers/link_platforms_controller.update')
          .use([middleware.admin(), throttleLight('admin.linkPlatforms.write', 20), NO_STORE])
        router
          .post('link-platforms/:id/icon', '#controllers/link_platforms_controller.updateIcon')
          .use([middleware.admin(), throttleLight('admin.linkPlatforms.write', 20), NO_STORE])
        router
          .delete('link-platforms/:id', '#controllers/link_platforms_controller.destroy')
          .use([middleware.admin(), throttleLight('admin.linkPlatforms.write', 20), NO_STORE])

        // Advertisements management (admin only via policy)
        router
          .get('advertisements', '#controllers/advertisements_controller.adminIndex')
          .use([throttleLight('admin.advertisements.index', 30), NO_STORE])
        router
          .get('advertisements/:id/stats', '#controllers/advertisements_controller.stats')
          .use([throttleLight('admin.advertisements.stats', 30), NO_STORE])
        router
          .get('advertisements/:id', '#controllers/advertisements_controller.show')
          .use([throttleLight('admin.advertisements.show', 30), NO_STORE])
        router
          .post('advertisements', '#controllers/advertisements_controller.store')
          .use([throttleLight('admin.advertisements.store', 20), NO_STORE])
        router
          .put('advertisements/:id', '#controllers/advertisements_controller.update')
          .use([throttleLight('admin.advertisements.update', 20), NO_STORE])
        router
          .delete('advertisements/:id', '#controllers/advertisements_controller.destroy')
          .use([throttleLight('admin.advertisements.destroy', 20), NO_STORE])
      })
      .prefix('admin')
      .use(middleware.auth())

    // Blog - Image uploads (writers and admins via policy)
    router
      .post('uploads/image', '#controllers/uploads_controller.uploadImage')
      .use(middleware.auth())
      .use(throttleLight('uploads.image', 10))
  })
  .prefix('/api/v1')
