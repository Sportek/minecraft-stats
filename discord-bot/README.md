# Bot Discord Minecraft Stats

Bot [discord.js](https://discord.js.org) multi-serveur. Il lit l'API publique du site et garde ses
réglages dans un fichier SQLite, sans toucher à la base principale.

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
cp .env.example .env   # DISCORD_TOKEN : portail développeur Discord
yarn install
yarn dev
```

`API_URL` pointe vers le backend local (`:9000`). `yarn typecheck && yarn test` avant de pousser.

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

L'image (`Dockerfile`) conserve les réglages dans le volume `/app/data`. Une seule instance par
jeton.
