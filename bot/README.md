# Bot Discord Minecraft Stats

Bot [discord.js](https://discord.js.org) multi-serveur. Il lit l'API publique du site et garde ses
réglages dans le schéma `discord_bot` de la base Postgres, qu'il crée au démarrage.

## Commandes

| Commande | Effet |
| --- | --- |
| `/server [name]` | Fiche d'un serveur Minecraft |
| `/top [sort] [edition]` | Classements |
| `/vote [name]` | Lien pour voter |
| `/setup server` | Serveur Minecraft par défaut du Discord |
| `/setup status` | Message de statut actualisé toutes les 10 minutes |
| `/setup remove` | Arrête les statuts en direct |
| `/setup language` | Langue des statuts (FR, EN, ES) |

`/setup` demande la permission « Gérer le serveur ». Les réponses aux commandes suivent la langue
du membre.

## Développement

```bash
docker compose -f ../compose.dev.yaml up -d postgres
cp .env.example .env   # DISCORD_BOT_TOKEN : portail développeur Discord
yarn install
yarn dev
```

`API_URL` pointe vers le backend local (`:9000`). `yarn typecheck && yarn test` avant de pousser
(les tests demandent Postgres).

## Invitation

Scopes `bot` et `applications.commands`. Permissions : Voir les salons, Envoyer des messages,
Intégrer des liens. Aucun intent privilégié.

## Préparer le serveur Discord officiel

Crée les rôles et salons manquants, sans modifier ni supprimer l'existant. Active d'abord le mode
communauté pour obtenir des salons forum, et donne au bot la permission Administrateur le temps du
script :

```bash
yarn setup:guild <id du serveur Discord>
```

## Hébergement

Le bot est un service de la stack (`backend/compose.yaml`) et reçoit son environnement comme les
autres. Il suffit de définir `DISCORD_BOT_TOKEN` dans Dokploy. Sans jeton, il reste en veille.

Une seule instance par jeton : staging et production ont besoin de deux applications Discord.

Dans le conteneur, le script du serveur officiel se lance avec `node build/setup_guild.js <id>`.
