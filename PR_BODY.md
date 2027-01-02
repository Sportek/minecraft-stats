<!-- claude-projects-attribution: {"github_login":"Sportek"} -->
_Requested by **Gabriel** · [project thread](https://claude.ai/code/project/chan_01UhoNA5yoe7SrDU18aawKDo?thread=cmsg_01UhoNA5yoe7SrDU18aawKDo11ySHt5Zs8LXyKGyJ88qEs)_

## Summary
Release de `staging` vers `main` : la **refonte complète du site** (nouvelle identité en blocs, nouvelles pages d'accueil, de classement, de serveur et de comparaison), les statistiques de clics des serveurs, les nouveaux blocs des pages de liens et le travail de SEO.

Cette branche contient `staging` et les deux correctifs faits directement sur `main` (liste des langues, fondu des menus), conflit déjà réglé. Fusionner avec un **commit de fusion** (pas de squash).

Les captures « avant » viennent de la prod et les « après » de staging, dont la base est plus petite : les chiffres diffèrent. Le blog et l'espace compte sont capturés sur une copie locale des deux versions, avec les mêmes données de démonstration.

## Ce que la refonte change

### Identité et navigation
Nouveau logo, boutons en blocs, icônes et drapeaux en pixels, en-tête, pied de page et menus refaits (langue et thème regroupés dans les réglages), nouvelle 404. Thème clair et sombre.

### Accueil
Recherche en tête, barre d'inventaire des plus gros serveurs, chiffres en blocs, classement, podium des votes du mois, « En ce moment », ajout rapide, courbe globale, comparaison, catégories, pages de liens et Discord.

![accueil](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/accueil.jpg)

<details><summary>Page complète</summary>

![complet-accueil](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/complet-accueil.jpg)

</details>
<details><summary>Thème sombre</summary>

![sombre-accueil](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/sombre-accueil.jpg)

</details>
<details><summary>Téléphone (clair et sombre)</summary>

![telephone-accueil](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/telephone-accueil.jpg)

</details>

### Serveurs et classements, réunis sur une page
Onglets Joueurs, Tendances, Votes, Records et Nouveaux, recherche, filtres par édition, langue et catégorie, podium sur téléphone.

![classement](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/classement.jpg)

<details><summary>Téléphone</summary>

![telephone-classement](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/telephone-classement.jpg)

</details>

### Fiche serveur
Nouvel en-tête, bouton de vote mis en avant, nouvelles courbes maison (AG Charts retiré), position dans les classements, journée type.

![serveur](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/serveur.jpg)

<details><summary>Page complète</summary>

![complet-serveur](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/complet-serveur.jpg)

</details>
<details><summary>Thème sombre</summary>

![sombre-serveur](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/sombre-serveur.jpg)

</details>
<details><summary>Téléphone (clair et sombre)</summary>

![telephone-serveur](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/telephone-serveur.jpg)

</details>

### Comparaison de serveurs (nouveau)
`/compare` et une page partageable par comparaison.

![comparaison](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/comparaison.jpg)

### Espace compte
Ajout d'un serveur en trois étapes avec vérification de l'adresse, « Mes serveurs », gestion d'un serveur, réglages et jetons d'API, connexion qui ramène à la page demandée.

<details><summary>Mes serveurs, ajout, réglages, connexion</summary>

![mes-serveurs](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/mes-serveurs.jpg)

![ajouter](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/ajouter.jpg)

![reglages](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/reglages.jpg)

![connexion](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/connexion.jpg)

</details>

### Blog, communauté et autres pages
Liste et article refaits (sommaire qui suit la lecture), communauté, à propos, contact, pages de liens, annuaire des créateurs et éditeur. Aperçus de liens, cartes Discord et courriels aux nouvelles couleurs.

<details><summary>Blog, article, communauté, à propos, 404</summary>

![blog](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/blog.jpg)

![article](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/article.jpg)

![communaute](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/communaute.jpg)

![apropos](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/apropos.jpg)

![404](https://raw.githubusercontent.com/Sportek/minecraft-stats/63b04f365048ed3c87c2642baf01f914b65c7807/404.jpg)

</details>

## Aussi dans cette release
- **Clics des serveurs** : copies d'adresse et clics vers le site par jour, visibles par le propriétaire vérifié et les admins
- **Pages de liens** : blocs YouTube et Twitch, affichage compact, mise en avant par les admins, liens ouverts dans un nouvel onglet
- **SEO** : fiches serveur rendues dans le HTML, données structurées, sitemaps refaits, staging caché aux moteurs
- **Correctifs** : les pings ratés ne comptent plus comme zéro joueur, serveurs non publics masqués à la vérification d'adresse

## Migrations
Lancées au démarrage du backend (`migration:run --force`). Elles ne font qu'ajouter des colonnes et une table.
- `alter_link_pages_table` (mise en avant)
- `add_youtube_channel_to_link_items`, `add_latest_only_to_link_blocks`, `add_compact_to_link_blocks`
- `add_show_on_rankings_to_advertisements`, `add_show_on_compare_to_advertisements`
- `create_server_event_daily_table`

## Variables d'environnement (Dokploy prod)
Aucune n'est obligatoire.

| Variable | Service | À faire |
| --- | --- | --- |
| `TWITCH_CLIENT_ID` / `TWITCH_CLIENT_SECRET` | backend | Optionnelles. Vides : le bloc Twitch affiche un simple lien, sans statut en direct |

## Vérifications
- Backend : types, lint, build, doc d'API et 390 tests. Frontend : lint (avertissements seulement), 63 tests et build. Bot : types, tests et build. MCP : types et build
- Migrations : appliquées sur une base au niveau de `main`, puis annulées et rejouées
- Staging : pages publiques en FR, ordinateur et téléphone, clair et sombre, sans débordement ni erreur ; `.com` et `.fr` répondent avec `noindex`
- Déjà présent en prod, non réglé ici : le captcha de connexion est rogné sur téléphone dans les captures automatiques (à vérifier sur un vrai appareil) ; les alertes `npm audit` de niveau élevé (`domutils`, `parse5`, `js-yaml`) portent sur les mêmes versions que `main`

## À vérifier après le déploiement
- [ ] Les 7 migrations apparaissent dans les logs du backend
- [ ] Accueil, classement, fiche serveur et comparaison en `.com` et `.fr`
- [ ] La publicité s'affiche encore à l'accueil et sur les fiches serveur
- [ ] Cocher les emplacements « classements » et « comparaison » des publicités si voulu (désactivés par défaut)
- [ ] Renvoyer les sitemaps dans Search Console

## Après la fusion
Les images viennent de la branche `captures-release-redesign` (images seulement). La supprimer quand la PR ne sert plus ; les captures cesseront alors de s'afficher à la longue.
