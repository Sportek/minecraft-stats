# Bot Discord Minecraft Stats

Bot [discord.js](https://discord.js.org) multi-serveur. Il lit l'API publique du site et garde ses
réglages dans sa propre base Postgres (`discord_bot`), avec son propre utilisateur.

## Commandes

| Commande | Effet |
| --- | --- |
| `/server [name]` | Fiche d'un serveur Minecraft |
| `/top [sort] [edition]` | Classements |
| `/vote [name]` | Lien pour voter |
| `/voters [name]` | Meilleurs voteurs du mois |
| `/remind on`, `/remind off` | Rappel en privé quand on peut revoter |
| `/compare first second` | Deux serveurs côte à côte |
| `/graph [name] [period]` | Courbe des joueurs sur 24 h, 7 j ou 30 j (image) |
| `/search` | Recherche par nom, catégorie, langue, version ou édition |
| `/account` | Ton compte du site lié à ce Discord : serveurs, vérification, votes |
| `/setup server` | Serveur Minecraft par défaut du Discord |
| `/setup status` | Message de statut actualisé toutes les 10 minutes |
| `/setup alerts` | Alertes dans un salon : hors ligne, retour en ligne, record de joueurs |
| `/setup weekly` | Classement publié dans un salon chaque lundi à 16 h UTC |
| `/setup remove` | Arrête les statuts, les alertes et le classement hebdo |
| `/setup language` | Langue des statuts (FR, EN, ES) ; avec `force`, aussi celle de toutes les réponses |

`/setup` demande la permission « Gérer le serveur ». Par défaut, les réponses aux commandes suivent
la langue du membre.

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

## Images

Les messages affichent une bannière quand le site la sert :
`frontend/public/discord/server.png`, `rankings.png` et `vote.png` (format 3:1). Sans image, le
message s'affiche sans bannière.

## Organisation

| Dossier | Rôle |
| --- | --- |
| `src/controllers` | Commandes slash |
| `src/services` | Règles métier, sans dépendance à discord.js |
| `src/repositories` | Requêtes SQL, et nulle part ailleurs |
| `src/database` | Connexion et schéma |
| `src/models` | Types du domaine |
| `src/views` | Messages Discord |
| `src/discord`, `src/jobs` | Événements, publication des statuts, tâches périodiques |
| `src/clients` | API publique du site |

## Invitation

Scopes `bot` et `applications.commands`. Permissions : Voir les salons, Envoyer des messages,
Intégrer des liens, Joindre des fichiers. Aucun intent privilégié.

## Cartes

`/server`, `/top`, `/vote` et les statuts en direct postent une image. Le site fournit son HTML et
son CSS (`/api/discord-cards`, composants dans `frontend/src/components/discord/`), et l'API de rendu
de Kubot en fait un PNG (`POST /render`).

| Variable | Rôle |
| --- | --- |
| `CARDS_URL` | Adresse du frontend, fixée par le compose |
| `RENDER_API_URL` | Adresse de l'API Kubot |
| `RENDER_API_KEY` | Clé déclarée dans `RENDER_API_KEYS` côté Kubot |

Sans ces variables, ou si le rendu échoue, le bot poste la version texte.

## Hébergement

Le bot est un service de la stack (`backend/compose.yaml`) et reçoit son environnement comme les
autres. Sans `DISCORD_BOT_TOKEN`, il reste en veille.

Définir `BOT_DB_PASSWORD` et `DISCORD_BOT_TOKEN` dans Dokploy. Au déploiement, le service
`bot_database` crée la base et l'utilisateur s'ils n'existent pas. `BOT_DB_USER` et
`BOT_DB_DATABASE` valent `discord_bot_<APP_NAME>` par défaut, pour que staging et production ne se
partagent rien même sur le même Postgres ; `BOT_DB_HOST` et `BOT_DB_PORT` reprennent ceux
du site.

Si l'utilisateur du site n'a pas les droits `CREATEROLE` et `CREATEDB`, les créer à la main :

```sql
CREATE ROLE "discord_bot_<APP_NAME>" LOGIN PASSWORD '...';
CREATE DATABASE "discord_bot_<APP_NAME>" OWNER "discord_bot_<APP_NAME>";
```
