# Bot Discord Minecraft Stats

Bot [discord.js](https://discord.js.org) multi-serveur. Il lit l'API publique du site et garde ses
réglages dans sa propre base Postgres (`discord_bot`), avec son propre utilisateur.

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

La base du bot est créée par `dev-database.sql` au premier démarrage de Postgres. Sur un volume
déjà initialisé :

```bash
docker compose -f ../compose.dev.yaml exec -T postgres psql -U minecraft_stats < dev-database.sql
```

`API_URL` pointe vers le backend local (`:9000`). `yarn typecheck && yarn test` avant de pousser
(les tests demandent Postgres).

## Invitation

Scopes `bot` et `applications.commands`. Permissions : Voir les salons, Envoyer des messages,
Intégrer des liens. Aucun intent privilégié.

## Hébergement

Le bot est un service de la stack (`backend/compose.yaml`) et reçoit son environnement comme les
autres. Sans `DISCORD_BOT_TOKEN`, il reste en veille.

Avant de définir le jeton, créer sa base une fois sur le Postgres de l'environnement :

```sql
CREATE ROLE discord_bot LOGIN PASSWORD '...';
CREATE DATABASE discord_bot OWNER discord_bot;
```

Puis définir dans Dokploy `BOT_DB_PASSWORD` et `DISCORD_BOT_TOKEN`. `BOT_DB_USER` et
`BOT_DB_DATABASE` valent `discord_bot` par défaut ; `BOT_DB_HOST` et `BOT_DB_PORT` reprennent ceux
du site.

Une seule instance par jeton : staging et production ont besoin de deux applications Discord.
