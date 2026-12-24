export const LANGUAGES = ['fr', 'en', 'es'] as const
export type Language = (typeof LANGUAGES)[number]

export function toLanguage(locale: string | null | undefined): Language {
  const prefix = locale?.slice(0, 2)
  return LANGUAGES.find((language) => language === prefix) ?? 'en'
}

const en = {
  players: 'Players online',
  peak: 'All-time peak',
  weekly: 'Weekly growth',
  monthlyVotes: 'Votes this month',
  address: 'Address',
  offline: 'Offline or unreachable',
  vote: 'Vote',
  page: 'View stats',
  updated: 'Updated',
  topPlayers: 'Top servers by players online',
  topTrending: 'Fastest growing servers',
  topPeak: 'Highest player records',
  topNewest: 'Newest servers',
  topVotes: 'Most voted servers this month',
  empty: 'No server to show.',
  votePrompt: 'Support **{name}** with a vote.',
  noServer: 'Pick a server, or ask an admin to run `/setup server`.',
  unknownServer: 'No server matches this name on Minecraft Stats.',
  gone: 'This server is no longer listed on Minecraft Stats.',
  serverSaved: '**{name}** is now the default server here.',
  panelCreated: 'Live status posted in {channel}. It refreshes every 10 minutes.',
  panelLimit: 'This Discord server already has {max} live statuses. Delete one first.',
  panelRemoved: 'Live statuses removed: {count}.',
  languageSaved: 'Language set to English.',
  missingPermissions: 'I need View Channel, Send Messages and Embed Links in {channel}.',
  error: 'Something went wrong. Try again in a moment.',
}

export type MessageKey = keyof typeof en

const fr: Record<MessageKey, string> = {
  players: 'Joueurs en ligne',
  peak: 'Record',
  weekly: 'Croissance sur la semaine',
  monthlyVotes: 'Votes ce mois-ci',
  address: 'Adresse',
  offline: 'Hors ligne ou injoignable',
  vote: 'Voter',
  page: 'Voir les stats',
  updated: 'Mis à jour',
  topPlayers: 'Serveurs les plus peuplés',
  topTrending: 'Serveurs qui montent',
  topPeak: 'Records de joueurs',
  topNewest: 'Derniers serveurs ajoutés',
  topVotes: 'Serveurs les plus votés ce mois-ci',
  empty: 'Aucun serveur à afficher.',
  votePrompt: 'Soutiens **{name}** avec un vote.',
  noServer: 'Choisis un serveur, ou demande à un admin de lancer `/setup server`.',
  unknownServer: 'Aucun serveur de ce nom sur Minecraft Stats.',
  gone: 'Ce serveur n’est plus référencé sur Minecraft Stats.',
  serverSaved: '**{name}** est maintenant le serveur par défaut ici.',
  panelCreated: 'Statut en direct publié dans {channel}. Il s’actualise toutes les 10 minutes.',
  panelLimit: 'Ce Discord a déjà {max} statuts en direct. Retires-en un d’abord.',
  panelRemoved: 'Statuts en direct retirés : {count}.',
  languageSaved: 'Langue réglée sur le français.',
  missingPermissions:
    'Il me faut Voir le salon, Envoyer des messages et Intégrer des liens dans {channel}.',
  error: 'Une erreur est survenue. Réessaie dans un instant.',
}

const es: Record<MessageKey, string> = {
  players: 'Jugadores en línea',
  peak: 'Récord',
  weekly: 'Crecimiento semanal',
  monthlyVotes: 'Votos este mes',
  address: 'Dirección',
  offline: 'Desconectado o inaccesible',
  vote: 'Votar',
  page: 'Ver estadísticas',
  updated: 'Actualizado',
  topPlayers: 'Servidores con más jugadores',
  topTrending: 'Servidores en alza',
  topPeak: 'Récords de jugadores',
  topNewest: 'Últimos servidores añadidos',
  topVotes: 'Servidores más votados este mes',
  empty: 'No hay servidores para mostrar.',
  votePrompt: 'Apoya a **{name}** con un voto.',
  noServer: 'Elige un servidor o pide a un admin que use `/setup server`.',
  unknownServer: 'No hay ningún servidor con ese nombre en Minecraft Stats.',
  gone: 'Este servidor ya no figura en Minecraft Stats.',
  serverSaved: '**{name}** es ahora el servidor por defecto aquí.',
  panelCreated: 'Estado en directo publicado en {channel}. Se actualiza cada 10 minutos.',
  panelLimit: 'Este Discord ya tiene {max} estados en directo. Elimina uno primero.',
  panelRemoved: 'Estados en directo eliminados: {count}.',
  languageSaved: 'Idioma configurado en español.',
  missingPermissions: 'Necesito Ver canal, Enviar mensajes e Insertar enlaces en {channel}.',
  error: 'Algo salió mal. Inténtalo de nuevo en un momento.',
}

const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, fr, es }

export function t(language: Language, key: MessageKey, values: Record<string, string | number> = {}) {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(values[name] ?? match)
  )
}
